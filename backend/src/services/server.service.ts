import { pool } from "../db";

type ServerPagination = {
  page: number;
  limit: number;
};



export async function registerServer(hostname: string, ipAddress: string, osName: string, agentVersion:string, userId:string): Promise<string>{

    const foundIp = await pool.query('SELECT id FROM servers WHERE ip_address = $1', [ipAddress]);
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


// export async function getAllServers(userId: string) {
//   const result = await pool.query(`
//     SELECT
//       s.id,
//       s.hostname,
//        COALESCE(NULLIF(BTRIM(s.display_name), ''), s.hostname)
//         AS display_name,
//       s.status,
//       s.last_seen,
//       s.ip_address,
//       m.cpu_usage,
//       m.memory_usage,
//       m.disk_usage
//     FROM servers s
//     LEFT JOIN LATERAL (
//       SELECT
//         cpu_usage,
//         memory_usage,
//         disk_usage
//       FROM metrics
//       WHERE server_id = s.id
//       ORDER BY created_at DESC
//       LIMIT 1
//     ) m ON true

//     WHERE s.user_id = $1
//     ORDER BY s.created_at DESC
//   `, [userId]);

//   return result.rows.map(row => ({
//     ...row,
//     cpu_usage: row.cpu_usage !== null ? Number(row.cpu_usage) : null,
//     memory_usage: row.memory_usage !== null ? Number(row.memory_usage) : null,
//     disk_usage: row.disk_usage !== null ? Number(row.disk_usage) : null,
//   }));
// }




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



export async function deleteServer(serverId: string, userId: string): Promise<boolean> {
  try{
    const result = await pool.query(
      `DELETE FROM servers WHERE id = $1
       AND user_id = $2
       RETURNING id
      `, [serverId, userId]
    );

    return result.rowCount === 1;

  } catch(error){
    console.log("Error deleting server:", error);
    throw new Error("Failed to delete server");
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
  const result = await pool.query(
    `UPDATE servers
      SET display_name =  $1,
      updated_at = NOW()
     WHERE id = $2
     AND user_id = $3
     Returning id, display_name
    `, [displayName, serverId, userId]
  );

  return result.rows[0] ?? null;
}



export async function decommissionServer(
  serverId: string,
  userId: string
) : Promise<boolean> {

  const client = await pool.connect();

  try{
    await client.query("BEGIN");

    const result = await client.query(
      `UPDATE servers
        SET lifecycle_status = 'decommissioned',
        status = 'offline',
        updated_at = NOW()
      WHERE id = $1
        AND user_id = $2
        AND lifecycle_status = 'active'
      RETURNING id
      `, [serverId, userId]
    );

    await client.query("COMMIT");

    return result.rowCount === 1;

  } catch(error){
    try{
      await client.query("ROLLBACK");

    } catch(rollbackError) {
      console.error("Decommision rollback failed:", rollbackError);
    }

    console.error("Error decommissioning server:", error);
    throw error;

  } finally{
    client.release();
  }
}