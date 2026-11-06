import {pool} from "../db";
import { createServerConfigurationHistory } from "./server-configuration-history.service";


export interface ScheduleMaintenanceInput {
  startedAt: string;
  endsAt: string;
  reason?: string | null;
}



function validateMaintenanceDates(startedAt: string, endsAt: string) {
  const start = new Date(startedAt);
  const end = new Date(endsAt);

  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    end <= start
  ) {
    throw new Error("INVALID_MAINTENANCE_WINDOW");
  }

  if (start <= new Date()) {
    throw new Error("MAINTENANCE_START_MUST_BE_FUTURE");
  }

  return { start, end };
}



// 1. Schedule maintenance
export async function scheduleServerMaintenance(
    serverId: string,
    userId: string,
    input: {
        startedAt: string;
        endsAt: string;
        reason: string | null;
    }
) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const serverResult = await client.query(
            `SELECT id, hostname, display_name, lifecycle_status
             FROM servers
             WHERE id = $1 AND user_id = $2
             FOR UPDATE`,
            [serverId, userId]
        );

        if (serverResult.rowCount === 0) {
            throw new Error("SERVER_NOT_FOUND");
        }

        const server = serverResult.rows[0];

        if (server.lifecycle_status !== "active") {
            throw new Error("SERVER_NOT_ACTIVE");
        }

        const start = new Date(input.startedAt);
        const end = new Date(input.endsAt);

        if (
            Number.isNaN(start.getTime()) ||
            Number.isNaN(end.getTime()) ||
            end <= start
        ) {
            throw new Error("INVALID_MAINTENANCE_WINDOW");
        }

        if (start <= new Date()) {
            throw new Error("MAINTENANCE_START_MUST_BE_FUTURE");
        }

        if (input.reason && input.reason.length > 500) {
            throw new Error("MAINTENANCE_REASON_TOO_LONG");
        }

        const overlap = await client.query(
            `SELECT id
             FROM server_maintenance_windows
             WHERE server_id = $1
               AND cancelled_at IS NULL
               AND started_at < $3
               AND ends_at > $2
             LIMIT 1`,
            [serverId, start, end]
        );

        if (overlap.rowCount && overlap.rowCount > 0) {
            throw new Error("MAINTENANCE_WINDOW_OVERLAP");
        }

        const insertResult = await client.query(
            `INSERT INTO server_maintenance_windows (
                server_id,
                started_at,
                ends_at,
                reason,
                created_by
             )
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [serverId, start, end, input.reason, userId]
        );

        const maintenance = insertResult.rows[0];

        await createServerConfigurationHistory(client, {
            serverId,
            serverName: server.display_name || server.hostname,
            userId: userId,
            action: "MAINTENANCE_SCHEDULED",
            oldValue: null,
            newValue: {
                maintenance_id: maintenance.id,
                started_at: maintenance.started_at,
                ends_at: maintenance.ends_at,
                reason: maintenance.reason,
            },
            description: "Scheduled a server maintenance window",
        });

        await client.query("COMMIT");

        return maintenance;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}




// 2. Fetch active and upcoming maintenance windows
export async function getServerMaintenanceWindows(
  serverId: string,
  userId: string
) {
  const result = await pool.query(
    `SELECT
       mw.id,
       mw.server_id,
       mw.started_at,
       mw.ends_at,
       mw.reason,
       mw.created_at,
       CASE
         WHEN mw.started_at <= NOW()
           AND mw.ends_at > NOW()
           THEN 'active'
         ELSE 'upcoming'
       END AS window_status
     FROM server_maintenance_windows mw
     INNER JOIN servers s
       ON s.id = mw.server_id
     WHERE mw.server_id = $1
       AND s.user_id = $2
       AND mw.cancelled_at IS NULL
       AND mw.ends_at > NOW()
     ORDER BY mw.started_at ASC`,
    [serverId, userId]
  );

  return result.rows;
}




// 3. Cancel an active or upcoming maintenance window
export async function cancelServerMaintenance(
  serverId: string,
  maintenanceId: string,
  userId: string
): Promise<boolean> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Verify ownership and serialize lifecycle changes.
    const serverResult = await client.query(
      `SELECT id, hostname, display_name
       FROM servers
       WHERE id = $1
         AND user_id = $2
       FOR UPDATE`,
      [serverId, userId]
    );

    if (serverResult.rowCount !== 1) {
      throw new Error("SERVER_NOT_FOUND");
    }

    const server = serverResult.rows[0];

    const windowResult = await client.query(
        `SELECT *
         FROM server_maintenance_windows
         WHERE id = $1
           AND server_id = $2
           AND cancelled_at IS NULL
           AND ends_at > NOW()
         FOR UPDATE`,
        [maintenanceId, serverId]
    );

    if (windowResult.rowCount === 0) {
        throw new Error("MAINTENANCE_WINDOW_NOT_FOUND");
    }

    const maintenance = windowResult.rows[0];

    const result = await client.query(
      `UPDATE server_maintenance_windows
       SET cancelled_at = NOW()
       WHERE id = $1
         AND server_id = $2
         AND cancelled_at IS NULL
         AND ends_at > NOW()
       RETURNING id`,
      [maintenanceId, serverId]
    );

    if (result.rowCount !== 1) {
      throw new Error("MAINTENANCE_WINDOW_NOT_FOUND_OR_ALREADY_ENDED");
    }

    const updateResult = result.rows[0];

    await createServerConfigurationHistory(client, {
        serverId,
        serverName: server.display_name || server.hostname,
        userId: userId,
        action: "MAINTENANCE_CANCELLED",
        oldValue: {
            maintenance_id: maintenance.id,
            started_at: maintenance.started_at,
            ends_at: maintenance.end_at,
            reason: maintenance.reason,
        },

        newValue: {
            maintenance_id: maintenance.id,
            cancelled_at: updateResult.cancelled_at,
        },
        description: "Cancelled a scheduled server maintenance window",
    });


    await client.query("COMMIT");

    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}



// 4. Check whether maintenance is currently active
export async function isServerInMaintenance(
  serverId: string
): Promise<boolean> {
  const result = await pool.query(
    `SELECT EXISTS (
       SELECT 1
       FROM server_maintenance_windows
       WHERE server_id = $1
         AND cancelled_at IS NULL
         AND started_at <= NOW()
         AND ends_at > NOW()
     ) AS is_active`,
    [serverId]
  );

  return result.rows[0].is_active;
}
