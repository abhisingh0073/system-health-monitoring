import { pool } from "../db";
import { UpdateServerGeneralSettingsInput } from "../types/server";
import { createServerConfigurationHistory } from "./server-configuration-history.service";

type ServerPagination = {
  page: number;
  limit: number;
};



export async function registerServer(hostname: string, ipAddress: string, osName: string, agentVersion:string, userId:string): Promise<string>{

    const foundIp = await pool.query(
      `SELECT id
        FROM servers
        WHERE ip_address = $1
        AND user_id = $2
       `, [ipAddress, userId]
    )

    if(foundIp.rows.length > 0){
        return foundIp.rows[0].id;
    }

    const result  = await pool.query(
        'INSERT INTO servers (hostname, ip_address, os_name, agent_version, status, last_seen, user_id) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id',
        [hostname, ipAddress, osName, agentVersion, 'online', new Date(), userId]
    );

    console.log("server registered data:", result.rows[0]);
    return result.rows[0].id;
}



export async function getAllServers(
  userId: string,
  q: string | undefined,
  status: string | undefined,
  os: string | undefined,
  sortBy: string,
  sortOrder: string,
  pagination: ServerPagination
) {
  const { page, limit } = pagination;
  const offset = (page - 1) * limit;

  // Only these predefined SQL expressions can be used for sorting.
  const sortColumns: Record<string, string> = {
    name: "display_name",
    last_seen: "last_seen",
    cpu_usage: "cpu_usage",
    memory_usage: "memory_usage",
    disk_usage: "disk_usage",
  };

  const sortColumn = sortColumns[sortBy] ?? "display_name";
  const direction = sortOrder.toLowerCase() === "asc" ? "ASC" : "DESC";

  const values: unknown[] = [userId];
  const conditions: string[] = ["s.user_id = $1"];

  if (q?.trim()) {
    values.push(`%${q.trim()}%`);
    const index = values.length;

    conditions.push(`
      (
        COALESCE(NULLIF(BTRIM(s.display_name), ''), s.hostname)
          ILIKE $${index}
        OR s.hostname ILIKE $${index}
      )
    `);
  }

  if (status) {
    values.push(status);
    const index = values.length;

    conditions.push(`
      CASE
        WHEN m.metric_last_seen IS NULL THEN 'unknown'
        ELSE COALESCE(s.status, 'unknown')
      END = $${index}
    `);
  }

  if (os?.trim()) {
    values.push(`%${os.trim()}%`);
    const index = values.length;

    conditions.push(`s.os_name ILIKE $${index}`);
  }

  const fromAndJoins = `
    FROM servers s
    LEFT JOIN LATERAL (
      SELECT
        cpu_usage,
        memory_usage,
        disk_usage,
        created_at AS metric_last_seen
      FROM metrics
      WHERE server_id = s.id
      ORDER BY created_at DESC
      LIMIT 1
    ) m ON TRUE
  `;

  const whereClause = `WHERE ${conditions.join(" AND ")}`;

  // Count filtered records before applying pagination.
  const countResult = await pool.query(
    `
      SELECT COUNT(*)::int AS total
      ${fromAndJoins}
      ${whereClause}
    `,
    values
  );

  const total = Number(countResult.rows[0].total);

  // Add pagination values after the filter parameters.
  const dataValues = [...values, limit, offset];
  const limitIndex = values.length + 1;
  const offsetIndex = values.length + 2;

  const result = await pool.query(
    `
      SELECT
        s.id,
        s.hostname,
        COALESCE(NULLIF(BTRIM(s.display_name), ''), s.hostname)
          AS display_name,
        s.ip_address,
        s.os_name,
        s.agent_version,
        CASE
          WHEN m.metric_last_seen IS NULL THEN 'unknown'
          ELSE COALESCE(s.status, 'unknown')
        END AS status,
        s.last_seen,
        m.cpu_usage,
        m.memory_usage,
        m.disk_usage
      ${fromAndJoins}
      ${whereClause}
      ORDER BY ${sortColumn} ${direction} NULLS LAST
      LIMIT $${limitIndex}
      OFFSET $${offsetIndex}
    `,
    dataValues
  );

  const servers = result.rows.map((row) => ({
    ...row,
    cpu_usage: row.cpu_usage != null ? Number(row.cpu_usage) : null,
    memory_usage:
      row.memory_usage != null ? Number(row.memory_usage) : null,
    disk_usage: row.disk_usage != null ? Number(row.disk_usage) : null,
  }));

  return {
    data: servers,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}



export async function getServerById(serverId: string, userId: string){
    // const result = await pool.query(
    //     `SELECT * FROM servers WHERE id = $1 AND user_id = $2`, [serverId, userId]
    // )

    const result = await pool.query(
      `SELECT
       id,
       hostname,
       ip_address,
       os_name,
       display_name,
       agent_version,
       status,
       last_seen,
       created_at,
       updated_at
       FROM servers WHERE id = $1
         AND user_id = $2
      `, [serverId, userId]
    )

    return result.rows[0] ?? null;
}



export async function getServerMetrics(serverId: string, userId: string, limit: string){
    const result = await pool.query(
          `SELECT m.* FROM metrics m
           INNER JOIN servers s
               ON s.id = m.server_id
           WHERE m.server_id = $1 AND s.user_id = $2
           ORDER BY m.created_at DESC
           LIMIT $3
           `,
           [serverId, userId, limit]
       );

    return result.rows.map(row => ({
        ...row,
        cpu_usage: Number(row.cpu_usage),
        memory_usage: Number(row.memory_usage),
        disk_usage: Number(row.disk_usage)
    }));
}




export async function deleteServer(
  serverId: string,
  userId: string
): Promise<boolean> {

  const client = await pool.connect();

  try {

    await client.query("BEGIN");

    const serverResult = await client.query(
      `SELECT display_name,
              hostname,
              lifecycle_status
        FROM servers
        WHERE id = $1
          AND user_id = $2
        FOR UPDATE
      `, [serverId, userId]
    );

    if(serverResult.rowCount === 0){
      await client.query("ROLLBACK");
      return false;
    }

    const server = serverResult.rows[0];

    if(server.lifecycle_status !== "decommissioned"){
      await client.query("ROLLBACK");
      throw new Error("Server must be decommissioned before deletion");
    }



    const deleteResult = await client.query(
      `
      DELETE FROM servers
      WHERE id = $1
        AND user_id = $2
        AND lifecycle_status = 'decommissioned'
      RETURNING id
      `,
      [serverId, userId]
    );


    if(deleteResult.rowCount !== 1){
      await client.query("ROLLBACK");
      return false;
    }


    await createServerConfigurationHistory(client, {
      serverId,
      serverName: serverResult.rows[0].display_name || serverResult.rows[0].hostname,
      userId,
      action: "SERVER_DELETED",
      oldValue: {
          display_name:server.display_name,
          hostname: server.hostname,
          lifecycle_status: server.lifecycle_status,
        },
      newValue: null,
      description: `Server Deleted: ${server.hostname} `,
    })


    await client.query("COMMIT");

    return (deleteResult.rowCount ?? 0) === 1;

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Error deleting server:", error);

    throw error;
  } finally{
    client.release();
  }
}



export async function getServerAlerts(serverId: string, userId: string){

  const result = await pool.query(
    `SELECT
      a.id,
      a.server_id,
      a.alert_type,
      a.service_name,
      a.severity,
      a.message,
      a.status,
      a.triggered_at,
      a.resolved_at
    FROM alerts a
    JOIN servers s
     ON S.id = a.server_id
    WHERE a.server_id = $1
     AND s.user_id = $2
     ORDER BY a.triggered_at DESC
    `, [serverId, userId]
  );

  return result.rows;
}



export async function updateServerDisplayName(serverId: string, userId: string, displayName: string){
  const client = await pool.connect();

  try{

    const oldServerResult = await client.query(
      `SELECT display_name, hostname
        FROM servers
        WHERE id = $1
        AND user_id = $2
      `, [serverId, userId]
    );


    const result = await client.query(
      `UPDATE servers
        SET display_name =  $1,
        updated_at = NOW()
       WHERE id = $2
       AND user_id = $3
       Returning id, display_name
      `, [displayName, serverId, userId]
    );

    const oldDisplayName = oldServerResult.rows[0]?.display_name ?? null;

    const changes = [
      {
        filed: "display_name",
        oldValue: oldDisplayName,
        newValue: displayName
      }
    ].filter(change => change.oldValue !== change.newValue);


    if(changes.length > 0){
      const oldValue: Record<string, unknown> = {};
      const newValue: Record<string, unknown> = {};

      oldValue["display_name"] = oldDisplayName;
      newValue["display_name"] = displayName;

      await createServerConfigurationHistory(client, {
        serverId,
        serverName: displayName,
        userId,
        action: "SERVER_RENAMED",
        oldValue,
        newValue,
        description: `Server renamed from ${oldDisplayName ?? "N/A"} to ${displayName}`
      })
    }

    await client.query("COMMIT");

    return result.rows[0] ?? null;

  } catch(error){
    await client.query("ROLLBACK");
    console.error("Error updating server display name:", error);
    throw error;

  } finally{
    client.release();
  }

}




export async function decommissionServer( serverId: string, userId: string): Promise<boolean> {

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const serverResult = await client.query(
      `
        SELECT
          id,
          hostname,
          display_name,
          lifecycle_status
        FROM servers
        WHERE id = $1
          AND user_id = $2
          AND lifecycle_status IN ('active', 'decommissioned')
        FOR UPDATE
      `,
      [serverId, userId]
    );

    if(serverResult.rowCount === 0){
      throw new Error("Server not found or invalid lifecydle state");
    }

    const server = serverResult.rows[0];

    const oldLifecycleStatus = server.lifecycle_status;

    const newLifecycleStatus = oldLifecycleStatus === "active" ? "decommissioned": "active";


    const updateResult = await client.query(
      `
      UPDATE servers
      SET
        lifecycle_status = CASE
          WHEN lifecycle_status = 'active'
            THEN 'decommissioned'
          ELSE 'active'
        END,
        status = 'offline',
        updated_at = NOW()
      WHERE id = $1
        AND user_id = $2
        AND lifecycle_status IN ('active', 'decommissioned')
      RETURNING lifecycle_status
      `,
      [serverId, userId]
    );

    if (updateResult.rowCount !== 1) {
      throw new Error("Server not found or invalid lifecycle state");
    }


   await createServerConfigurationHistory(client, {
        serverId,
        serverName: server.display_name || server.hostname,
        userId,
        action:
          newLifecycleStatus === "decommissioned"
            ? "SERVER_DECOMMISSIONED"
            : "SERVER_RECOMMISSIONED",
        oldValue: {
          lifecycle_status: oldLifecycleStatus,
        },
        newValue: {
          lifecycle_status: newLifecycleStatus,
        },
        description:
          newLifecycleStatus === "decommissioned"
            ? "Server was decommissioned"
            : "Server was recommissioned",
    });

    // 4. Commit both operations
    await client.query("COMMIT");

    return true; 



  } catch (error) {

    await client.query("ROLLBACK");

    console.error("Lifecycle update failed:", error);

    throw error;

  } finally {
    client.release();
  }
}



export async function getServerState(
  serverId: string,
  userId: string
) {
  const result = await pool.query(
    `
    SELECT lifecycle_status
    FROM servers
    WHERE id = $1 AND user_id = $2
    `,
    [serverId, userId]
  );

  if (result.rows.length === 0) {
    throw new Error("Server not found");
  }

  return result.rows[0];
}





export async function getServerGeneralSettings(serverId: string, userId: string){
  const result = await pool.query(
    `SELECT id,
            hostname,
            ip_address,
            os_name,
            agent_version,
            display_name,
            description,
            environment,
            tags,
            status,
            lifecycle_status,
            last_seen,
            created_at
        FROM servers
        WHERE id = $1
        AND user_id = $2
    `, [serverId, userId]
  );

  return result.rows[0] ?? null;
}



export async function updateServerGeneralSettings(
  serverId: string,
  userId: string,
  input: UpdateServerGeneralSettingsInput
){

  const client = await pool.connect();

  try{

    await client.query("BEGIN");

    const serverResult = await client.query(
      ` SELECT
          id,
          hostname,
          display_name,
          description,
          environment,
          tags
        FROM servers
        WHERE id = $1
          AND user_id = $2
          AND lifecycle_status = 'active'
        FOR UPDATE
      `, [serverId, userId]
    );

    if(serverResult.rowCount === 0){
      await client.query("ROLLBACK");
      return null;
    }

    const oldServer = serverResult.rows[0];


//// updating the server with new data
    const updateResult = await client.query(
      `UPDATE servers
      SET display_name = $1,
          description = $2,
          environment = $3,
          tags = $4::text[],
          updated_at = NOW()
        WHERE id = $5
        AND user_id = $6
        AND lifecycle_status = 'active'
      RETURNING 
           id,
           hostname,
           display_name,
           description,
           environment,
           tags,
           updated_at
      `, [
        input.display_name,
        input.description,
        input.environment,
        input.tags,
        serverId,
        userId
      ]
    );

    const updatedServer = updateResult.rows[0];

    if(!updatedServer){
      await client.query("ROLLBACK");
      return null;
    }




    const changes = [
          {
            field: "display_name",
            oldValue: oldServer.display_name,
            newValue: updatedServer.display_name,
          },
          {
            field: "description",
            oldValue: oldServer.description,
            newValue: updatedServer.description,
          },
          {
            field: "environment",
            oldValue: oldServer.environment,
            newValue: updatedServer.environment,
          },
          {
            field: "tags",
            oldValue: oldServer.tags ?? [],
            newValue: updatedServer.tags ?? [],
          },
        ].filter(
          (change) =>
            JSON.stringify(change.oldValue) !==
            JSON.stringify(change.newValue)
        );



         if (changes.length > 0) {
           const oldValue: Record<string, unknown> = {};
           const newValue: Record<string, unknown> = {};
     
           for (const change of changes) {
             oldValue[change.field] = change.oldValue;
             newValue[change.field] = change.newValue;
           }
     
           const action =
             changes.length === 1 &&
             changes[0].field === "display_name"
               ? "SERVER_RENAMED"
               : "SERVER_METADATA_UPDATED";
     
           await createServerConfigurationHistory(client, {
             serverId,
             serverName:
               updatedServer.display_name || updatedServer.hostname,
             userId,
             action,
             oldValue,
             newValue,
             description:
               `Updated server configuration: ${changes
                 .map((change) => change.field)
                 .join(", ")}`,
           });
         }


        await client.query("COMMIT");

        return updatedServer ?? null;
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Error updating server general settings:", error);
    throw error;

  } finally {
    client.release();
  }
}