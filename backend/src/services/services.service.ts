import { pool } from "../db";
import { getServiceStatus } from "../jobs/getServiceStatus";
import { emitServicesUpdated } from "../socket/emitter";
import { getActiveAlert, resolveAlert } from "./alerts/alert.helper";
import { evaluateServiceAlert } from "./alerts/service.alert";

export interface ServiceStatus {
  service: string;
  activeState: string;
  subState: string;
  loadState: string;
}



export async function postServices( serverId: string, userId: string, services: ServiceStatus[]): Promise<void> {
  const client = await pool.connect();

  let authenticatedUserId: string | null = null;
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const serverResult = await client.query(
      `SELECT lifecycle_status, user_id
       FROM servers
       WHERE id = $1
       FOR UPDATE
      `, [serverId]
    );

    if(serverResult.rows.length === 0){
      throw new Error("SERVER_NOT_FOUND");
    }

    const server = serverResult.rows[0];

    if(server.lifecycle_status !== "active"){
      throw new Error("SERVER_NOT_ACTIVE");
    }

    if(!server.user_id || server.user_id !== userId){
      throw new Error("SERVER_OWNER_MISMATCH");
    }

    authenticatedUserId = server.user_id;


    for (const service of services) {

      const status = getServiceStatus(service);

      await client.query(
        `
        INSERT INTO services (
          server_id,
          service_name,
          status,
          load_state,
          active_state,
          sub_state,
          last_checked,
          first_seen_at,
          last_seen_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW(), NOW())
        ON CONFLICT (server_id, service_name)
        DO UPDATE SET
          status = EXCLUDED.status,
          load_state = EXCLUDED.load_state,
          active_state = EXCLUDED.active_state,
          sub_state = EXCLUDED.sub_state,
          last_checked = NOW(),
          last_seen_at = NOW(),
          last_state_change_at = CASE
            WHEN services.active_state IS DISTINCT FROM EXCLUDED.active_state
              OR services.sub_state IS DISTINCT FROM EXCLUDED.sub_state
              OR services.load_state IS DISTINCT FROM EXCLUDED.load_state
            THEN NOW()
            ELSE services.last_state_change_at
          END
        `,
        [
          serverId,
          service.service,
          status,
          service.loadState,
          service.activeState,
          service.subState,
        ]
      );

    }

    await client.query("COMMIT");
    transactionStarted = false;



  } catch (error) {
    if(transactionStarted){
      try{
        await client.query("ROLLBACK");
      } catch(rollbackError){
        console.error("Servic transaction rollback failed:", rollbackError);
      }
    }
    console.error("Failed to save services:", error);
    throw error;

  } finally{
    client.release();
  }


  if(!authenticatedUserId){
    throw new Error("Service ingestion did not complete.");
  }


  for(const service of services){
    const status = getServiceStatus(service);

    await evaluateServiceAlert(
      serverId,
      userId,
      service.service,
      status
    );
  }


    const monitoredResult = await pool.query(
      `
      SELECT
        service_name AS service,
        status,
        load_state AS "loadState",
        active_state AS "activeState",
        sub_state AS "subState"
      FROM services
      WHERE server_id = $1
        AND is_monitored = true
      ORDER BY service_name
      `,
      [serverId]
    );


    emitServicesUpdated(
      {
        serverId,
        services: monitoredResult.rows,
      },
      userId
    );
}



export async function getServerServices(serverId: string, userId: string) {
  const result = await pool.query(
  `SELECT sv.id,
       sv.service_name,
       sv.status,
       sv.last_checked
    FROM services sv
    INNER JOIN servers s
        ON s.id = sv.server_id
    WHERE sv.server_id = $1
    AND s.user_id = $2
    AND sv.is_monitored = true
    ORDER BY sv.service_name
    `,
    [serverId, userId]
  );



  console.log(result);

  return result.rows;
}





export async function getServerAllServices(
  serverId: string,
  userId: string
) {
  const result = await pool.query(
    `
    SELECT
      sv.id,
      sv.server_id,
      sv.service_name,
      sv.status,
      sv.load_state,
      sv.active_state,
      sv.sub_state,
      sv.is_monitored,
      sv.expected_state,
      sv.first_seen_at,
      sv.last_seen_at,
      sv.last_state_change_at,
      sv.last_checked
    FROM services sv
    INNER JOIN servers s
      ON s.id = sv.server_id
    WHERE sv.server_id = $1
      AND s.user_id = $2
    ORDER BY sv.service_name
    `,
    [serverId, userId]
  );

  return result.rows;
}





export async function updateServiceMonitoring(
  serverId: string,
  serviceId: number,
  userId: string,
  isMonitored: boolean
) {
  const result = await pool.query(
    `
    UPDATE services AS sv
    SET is_monitored = $3
    FROM servers AS s
    WHERE sv.id = $1
      AND sv.server_id = $2
      AND s.id = sv.server_id
      AND s.user_id = $4
    RETURNING
      sv.id,
      sv.server_id,
      sv.service_name,
      sv.status,
      sv.is_monitored,
      sv.expected_state
    `,
    [serviceId, serverId, isMonitored, userId]
  );

  if (result.rows.length === 0) {
    return null;
  }

  const service = result.rows[0];

  if (!isMonitored) {
    const activeAlert = await getActiveAlert(
      serverId,
      "SERVICE_DOWN",
      service.service_name
    );

    if (activeAlert) {
      await resolveAlert({
        alertId: activeAlert.id,
        userId,
        reason: "monitoring_disabled",
      });
    }
  }

  return service;
}
