
import { pool } from "../db";
import { CreatedGroup, CreateGroupInput, GroupAlertSettings } from "../types/group";
import { createServerConfigurationHistory } from "./server-configuration-history.service";


export class DuplicateGroupNameError extends Error {
    constructor() {
        super("A group with this name already exists.");
        this.name = "DuplicateGroupNameError";
    }
}

const CREATE_GROUP_SQL = `
    INSERT INTO server_groups (user_id, name)
    VALUES ($1, $2)
    RETURNING id, user_id, name, created_at, updated_at
`;

const CREATE_SETTINGS_SQL = `
    INSERT INTO server_group_alert_settings (
        group_id,
        cpu_warning_threshold,
        cpu_critical_threshold,
        memory_warning_threshold,
        memory_critical_threshold,
        disk_warning_threshold,
        disk_critical_threshold,
        offline_timeout_seconds
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING
        cpu_warning_threshold,
        cpu_critical_threshold,
        memory_warning_threshold,
        memory_critical_threshold,
        disk_warning_threshold,
        disk_critical_threshold,
        offline_timeout_seconds
`;

interface GroupRow {
    id: string;
    user_id: string;
    name: string;
    created_at: Date;
    updated_at: Date;
}

interface GroupSettingsRow {
    cpu_warning_threshold: string | number;
    cpu_critical_threshold: string | number;
    memory_warning_threshold: string | number;
    memory_critical_threshold: string | number;
    disk_warning_threshold: string | number;
    disk_critical_threshold: string | number;
    offline_timeout_seconds: number;
}

function normalizeSettings(
    row: GroupSettingsRow
): GroupAlertSettings {
    return {
        cpu_warning_threshold: Number(row.cpu_warning_threshold),
        cpu_critical_threshold: Number(row.cpu_critical_threshold),
        memory_warning_threshold: Number(row.memory_warning_threshold),
        memory_critical_threshold: Number(row.memory_critical_threshold),
        disk_warning_threshold: Number(row.disk_warning_threshold),
        disk_critical_threshold: Number(row.disk_critical_threshold),
        offline_timeout_seconds: Number(row.offline_timeout_seconds),
    };
}



export async function createGroup( input: CreateGroupInput, userId: string): Promise<CreatedGroup> {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const groupResult = await client.query<GroupRow>(
            CREATE_GROUP_SQL,
            [userId, input.name]
        );

        const group = groupResult.rows[0];

        if (!group) {
            throw new Error("Group insert did not return a row.");
        }

        const settingsResult = await client.query<GroupSettingsRow>(
            CREATE_SETTINGS_SQL,
            [
                group.id,
                input.settings.cpu_warning_threshold,
                input.settings.cpu_critical_threshold,
                input.settings.memory_warning_threshold,
                input.settings.memory_critical_threshold,
                input.settings.disk_warning_threshold,
                input.settings.disk_critical_threshold,
                input.settings.offline_timeout_seconds,
            ]
        );

        const settings = settingsResult.rows[0];

        if (!settings) {
            throw new Error("Group settings insert did not return a row.");
        }

        await client.query("COMMIT");

        return {
            ...group,
            server_count: 0,
            settings: normalizeSettings(settings),
        };
        
    } catch (error: unknown) {
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            console.error("Failed to roll back group creation transaction", {
                rollbackError,
            });
        }

        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "23505"
        ) {
            throw new DuplicateGroupNameError();
        }

        throw error;
    } finally {
        client.release();
    }
}


export async function getAllGroups(userId: string) {
  const result = await pool.query(
    `
    SELECT
      g.id,
      g.name,
      g.created_at,
      COUNT(DISTINCT srv.id)::int AS server_count,

      s.cpu_warning_threshold,
      s.cpu_critical_threshold,
      s.memory_warning_threshold,
      s.memory_critical_threshold,
      s.disk_warning_threshold,
      s.disk_critical_threshold,
      s.offline_timeout_seconds

    FROM server_groups g

    LEFT JOIN servers srv
      ON srv.group_id = g.id

    LEFT JOIN server_group_alert_settings s
      ON s.group_id = g.id

    WHERE g.user_id = $1

    GROUP BY
      g.id,
      g.name,
      g.created_at,
      s.cpu_warning_threshold,
      s.cpu_critical_threshold,
      s.memory_warning_threshold,
      s.memory_critical_threshold,
      s.disk_warning_threshold,
      s.disk_critical_threshold,
      s.offline_timeout_seconds

    ORDER BY g.created_at DESC
    `,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    server_count: Number(row.server_count ?? 0),
    created_at: row.created_at,
    settings: {
      cpu_warning_threshold: Number(row.cpu_warning_threshold ?? 80),
      cpu_critical_threshold: Number(row.cpu_critical_threshold ?? 95),
      memory_warning_threshold: Number(row.memory_warning_threshold ?? 80),
      memory_critical_threshold: Number(row.memory_critical_threshold ?? 95),
      disk_warning_threshold: Number(row.disk_warning_threshold ?? 85),
      disk_critical_threshold: Number(row.disk_critical_threshold ?? 95),
      offline_timeout_seconds: Number(row.offline_timeout_seconds ?? 120),
    },
  }));
}





export async function deleteGroup(userId: string, groupIds: string[]): Promise<number> {
  if (groupIds.length === 0) {
    return 0;
  }

  const result = await pool.query(
    `
    DELETE FROM server_groups
    WHERE id = ANY($1::uuid[])
      AND user_id = $2
    RETURNING id
    `,
    [groupIds, userId]
  );

  return result.rowCount ?? 0;
}





export async function getGroupDetail( userId: string, groupId: string) {
  
  const groupResult = await pool.query(
    `
    SELECT
      g.id,
      g.name,
      g.created_at,
      COUNT(DISTINCT srv.id)::int AS server_count,

      s.cpu_warning_threshold,
      s.cpu_critical_threshold,
      s.memory_warning_threshold,
      s.memory_critical_threshold,
      s.disk_warning_threshold,
      s.disk_critical_threshold,
      s.offline_timeout_seconds

    FROM server_groups g

    LEFT JOIN servers srv
      ON srv.group_id = g.id

    LEFT JOIN server_group_alert_settings s
      ON s.group_id = g.id

    WHERE g.id = $1
      AND g.user_id = $2

    GROUP BY
      g.id,
      g.name,
      g.created_at,
      s.cpu_warning_threshold,
      s.cpu_critical_threshold,
      s.memory_warning_threshold,
      s.memory_critical_threshold,
      s.disk_warning_threshold,
      s.disk_critical_threshold,
      s.offline_timeout_seconds
    `,
    [groupId, userId]
  );

  if (groupResult.rows.length === 0) {
    return null;
  }

  const row = groupResult.rows[0];

  const group = {
    id: row.id,
    name: row.name,
    created_at: row.created_at,
    server_count: Number(row.server_count ?? 0),
    settings: {
      cpu_warning_threshold: Number(row.cpu_warning_threshold ?? 80),
      cpu_critical_threshold: Number(row.cpu_critical_threshold ?? 95),
      memory_warning_threshold: Number(row.memory_warning_threshold ?? 80),
      memory_critical_threshold: Number(row.memory_critical_threshold ?? 95),
      disk_warning_threshold: Number(row.disk_warning_threshold ?? 85),
      disk_critical_threshold: Number(row.disk_critical_threshold ?? 95),
      offline_timeout_seconds: Number(row.offline_timeout_seconds ?? 120),
    },
  };

  // 2. Fetch servers assigned to this group.
  const serversResult = await pool.query(
    `
    SELECT
      id,
      hostname,
      display_name,
      ip_address,
      status
    FROM servers
    WHERE group_id = $1
    ORDER BY hostname ASC
    `,
    [groupId]
  );

  const servers = serversResult.rows.map((server) => ({
    id: server.id,
    display_name: server.display_name,
    hostname: server.hostname,
    ip_address: server.ip_address,
    status: server.status,
  }));

  return {
    group,
    servers,
  };
}






export async function updateGroupDetails(
  userId: string,
  groupId: string,
  input: CreateGroupInput
): Promise<CreatedGroup> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock and fetch the existing group.
    const existingGroupResult = await client.query(
      `
        SELECT id, name
        FROM server_groups
        WHERE id = $1 AND user_id = $2
        FOR UPDATE
      `,
      [groupId, userId]
    );

    if (existingGroupResult.rowCount !== 1) {
      throw new Error("GROUP_NOT_FOUND");
    }

    const oldGroup = existingGroupResult.rows[0];

    // Fetch existing group thresholds.
    const oldSettingsResult = await client.query<GroupSettingsRow>(
      `
        SELECT
          cpu_warning_threshold,
          cpu_critical_threshold,
          memory_warning_threshold,
          memory_critical_threshold,
          disk_warning_threshold,
          disk_critical_threshold,
          offline_timeout_seconds
        FROM server_group_alert_settings
        WHERE group_id = $1
        FOR UPDATE
      `,
      [groupId]
    );

    const oldSettings = oldSettingsResult.rows[0] ?? null;

    const groupResult = await client.query(
      `
        UPDATE server_groups
        SET name = $1,
            updated_at = NOW()
        WHERE id = $2 AND user_id = $3
        RETURNING id, user_id, name, created_at, updated_at
      `,
      [input.name.trim(), groupId, userId]
    );

    const group = groupResult.rows[0];

    if (!group) {
      throw new Error("GROUP_UPDATE_FAILED");
    }

    const newSettingsInput = {
      cpu_warning_threshold: input.settings.cpu_warning_threshold,
      cpu_critical_threshold: input.settings.cpu_critical_threshold,
      memory_warning_threshold: input.settings.memory_warning_threshold,
      memory_critical_threshold: input.settings.memory_critical_threshold,
      disk_warning_threshold: input.settings.disk_warning_threshold,
      disk_critical_threshold: input.settings.disk_critical_threshold,
      offline_timeout_seconds: input.settings.offline_timeout_seconds,
    };

    let settingsResult;

    if (oldSettings) {
      settingsResult = await client.query<GroupSettingsRow>(
        `
          UPDATE server_group_alert_settings
          SET
            cpu_warning_threshold = $1,
            cpu_critical_threshold = $2,
            memory_warning_threshold = $3,
            memory_critical_threshold = $4,
            disk_warning_threshold = $5,
            disk_critical_threshold = $6,
            offline_timeout_seconds = $7,
            updated_at = NOW()
          WHERE group_id = $8
          RETURNING
            cpu_warning_threshold,
            cpu_critical_threshold,
            memory_warning_threshold,
            memory_critical_threshold,
            disk_warning_threshold,
            disk_critical_threshold,
            offline_timeout_seconds
        `,
        [
          newSettingsInput.cpu_warning_threshold,
          newSettingsInput.cpu_critical_threshold,
          newSettingsInput.memory_warning_threshold,
          newSettingsInput.memory_critical_threshold,
          newSettingsInput.disk_warning_threshold,
          newSettingsInput.disk_critical_threshold,
          newSettingsInput.offline_timeout_seconds,
          groupId,
        ]
      );
    } else {
      settingsResult = await client.query<GroupSettingsRow>(
        `
          INSERT INTO server_group_alert_settings (
            group_id,
            cpu_warning_threshold,
            cpu_critical_threshold,
            memory_warning_threshold,
            memory_critical_threshold,
            disk_warning_threshold,
            disk_critical_threshold,
            offline_timeout_seconds
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          RETURNING
            cpu_warning_threshold,
            cpu_critical_threshold,
            memory_warning_threshold,
            memory_critical_threshold,
            disk_warning_threshold,
            disk_critical_threshold,
            offline_timeout_seconds
        `,
        [
          groupId,
          newSettingsInput.cpu_warning_threshold,
          newSettingsInput.cpu_critical_threshold,
          newSettingsInput.memory_warning_threshold,
          newSettingsInput.memory_critical_threshold,
          newSettingsInput.disk_warning_threshold,
          newSettingsInput.disk_critical_threshold,
          newSettingsInput.offline_timeout_seconds,
        ]
      );
    }

    const settings = settingsResult.rows[0];

    if (!settings) {
      throw new Error("GROUP_SETTINGS_UPDATE_FAILED");
    }

    // Find servers affected by this group configuration.
    const serversResult = await client.query(
      `
        SELECT id, hostname, display_name
        FROM servers
        WHERE group_id = $1
          AND user_id = $2
        FOR UPDATE
      `,
      [groupId, userId]
    );

    const servers = serversResult.rows;

    const oldGroupName = oldGroup.name;
    const newGroupName = group.name;

    const groupRenamed = oldGroupName !== newGroupName;

    const oldThresholds = oldSettings
      ? {
          cpu_warning_threshold: oldSettings.cpu_warning_threshold,
          cpu_critical_threshold: oldSettings.cpu_critical_threshold,
          memory_warning_threshold: oldSettings.memory_warning_threshold,
          memory_critical_threshold: oldSettings.memory_critical_threshold,
          disk_warning_threshold: oldSettings.disk_warning_threshold,
          disk_critical_threshold: oldSettings.disk_critical_threshold,
          offline_timeout_seconds: oldSettings.offline_timeout_seconds,
        }
      : null;

    const newThresholds = {
      cpu_warning_threshold: settings.cpu_warning_threshold,
      cpu_critical_threshold: settings.cpu_critical_threshold,
      memory_warning_threshold: settings.memory_warning_threshold,
      memory_critical_threshold: settings.memory_critical_threshold,
      disk_warning_threshold: settings.disk_warning_threshold,
      disk_critical_threshold: settings.disk_critical_threshold,
      offline_timeout_seconds: settings.offline_timeout_seconds,
    };

    const thresholdsChanged =
      !oldThresholds ||
      JSON.stringify(oldThresholds) !== JSON.stringify(newThresholds);

    // Record group rename for every server in the group.
    for (const server of servers) {
      const serverName =
        server.display_name || server.hostname;

      if (groupRenamed) {
        await createServerConfigurationHistory(client, {
          serverId: server.id,
          serverName,
          userId,
          action: "GROUP_RENAMED",
          oldValue: {
            group_id: groupId,
            group_name: oldGroupName,
          },
          newValue: {
            group_id: groupId,
            group_name: newGroupName,
          },
          description: `Server's group renamed from ${oldGroupName} to ${newGroupName}`,
        });
      }

      if (thresholdsChanged) {
        await createServerConfigurationHistory(client, {
          serverId: server.id,
          serverName,
          userId,
          action: "GROUP_THRESHOLD_UPDATED",
          oldValue: oldThresholds,
          newValue: newThresholds,
          description: `Threshold settings updated for group ${newGroupName}`,
        });
      }
    }

    const countResult = await client.query<{ server_count: number }>(
      `
        SELECT COUNT(*)::int AS server_count
        FROM servers
        WHERE group_id = $1
          AND user_id = $2
      `,
      [groupId, userId]
    );

    await client.query("COMMIT");

    return {
      ...group,
      server_count: Number(countResult.rows[0]?.server_count ?? 0),
      settings: normalizeSettings(settings),
    };
  } catch (error: unknown) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Failed to roll back group update:", rollbackError);
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new DuplicateGroupNameError();
    }

    throw error;
  } finally {
    client.release();
  }
}





export async function getAvailableServer(userId: string) {
  const result = await pool.query(
    `
      SELECT
        id,
        hostname,
        ip_address,
        status
      FROM servers
      WHERE group_id IS NULL
        AND user_id = $1
      ORDER BY hostname ASC
    `,
    [userId]
  );

  return result.rows;
}






export async function addServerToGroup(
  userId: string,
  servers: string[],
  groupId: string
): Promise<string[]> {
  const uniqueServerIds = [...new Set(servers)];

  if (uniqueServerIds.length === 0) {
    throw new Error("At least one server must be selected.");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const groupResult = await client.query(
      `
        SELECT id, name
        FROM server_groups
        WHERE id = $1 AND user_id = $2
        FOR UPDATE
      `,
      [groupId, userId]
    );

    if (groupResult.rowCount !== 1) {
      throw new Error("GROUP_NOT_FOUND");
    }

    const group = groupResult.rows[0];

    const serversResult = await client.query(
      `
        SELECT id, hostname, display_name
        FROM servers
        WHERE id = ANY($1::uuid[])
          AND user_id = $2
          AND group_id IS NULL
        FOR UPDATE
      `,
      [uniqueServerIds, userId]
    );

    if (serversResult.rows.length !== uniqueServerIds.length) {
      throw new Error("SOME_SERVERS_UNAVAILABLE");
    }

    const updateResult = await client.query(
      `
        UPDATE servers
        SET group_id = $1,
            updated_at = NOW()
        WHERE id = ANY($2::uuid[])
          AND user_id = $3
          AND group_id IS NULL
        RETURNING id
      `,
      [groupId, uniqueServerIds, userId]
    );

    if (updateResult.rowCount !== uniqueServerIds.length) {
      throw new Error("SOME_SERVERS_UNAVAILABLE");
    }

    for (const server of serversResult.rows) {
      await createServerConfigurationHistory(client, {
        serverId: server.id,
        serverName: server.display_name || server.hostname,
        userId,
        action: "GROUP_CHANGED",
        oldValue: {
          group_id: null,
          group_name: null,
        },
        newValue: {
          group_id: groupId,
          group_name: group.name,
        },
        description: `Server added to group ${group.name}`,
      });
    }

    await client.query("COMMIT");

    return updateResult.rows.map((row) => row.id as string);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}






export async function removeServersFromGroup(
  userId: string,
  groupId: string,
  servers: string[]
): Promise<number> {
  const uniqueServerIds = [...new Set(servers)];

  if (uniqueServerIds.length === 0) {
    throw new Error("At least one server must be selected.");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const groupResult = await client.query(
      `
        SELECT id, name
        FROM server_groups
        WHERE id = $1 AND user_id = $2
        FOR UPDATE
      `,
      [groupId, userId]
    );

    if (groupResult.rowCount !== 1) {
      throw new Error("GROUP_NOT_FOUND");
    }

    const group = groupResult.rows[0];

    const serversResult = await client.query(
      `
        SELECT id, hostname, display_name
        FROM servers
        WHERE id = ANY($1::uuid[])
          AND user_id = $2
          AND group_id = $3
        FOR UPDATE
      `,
      [uniqueServerIds, userId, groupId]
    );

    if (serversResult.rows.length !== uniqueServerIds.length) {
      throw new Error("SOME_SERVERS_UNAVAILABLE");
    }

    const updateResult = await client.query(
      `
        UPDATE servers
        SET group_id = NULL,
            updated_at = NOW()
        WHERE id = ANY($1::uuid[])
          AND user_id = $2
          AND group_id = $3
        RETURNING id
      `,
      [uniqueServerIds, userId, groupId]
    );

    if (updateResult.rowCount !== uniqueServerIds.length) {
      throw new Error("SOME_SERVERS_UNAVAILABLE");
    }

    for (const server of serversResult.rows) {
      await createServerConfigurationHistory(client, {
        serverId: server.id,
        serverName: server.display_name || server.hostname,
        userId,
        action: "GROUP_CHANGED",
        oldValue: {
          group_id: groupId,
          group_name: group.name,
        },
        newValue: {
          group_id: null,
          group_name: null,
        },
        description: `Server removed from group ${group.name}`,
      });
    }

    await client.query("COMMIT");

    return updateResult.rowCount ?? 0;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

