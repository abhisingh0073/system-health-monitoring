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

// export async function postServices(serverId: string, userId: string, services: ServiceStatus[]): Promise<void> {
//   try {
//     for (const service of services) {
//       const status = getServiceStatus(service);

//       await pool.query(
//         `
//         INSERT INTO services
//         (server_id, service_name, status, last_checked)
//         VALUES ($1, $2, $3, NOW())
//         ON CONFLICT (server_id, service_name)
//         DO UPDATE SET
//           status = EXCLUDED.status,
//           last_checked = NOW()
//         `,
//         [ serverId, service.service, status,]
//       );


//       await evaluateServiceAlert(serverId, userId, service.service, status);
//     }

//     // const serverResponse = await pool.query(`SELECT user_id FROM servers WHERE id = $1`, [serverId]);
//     // const userId = serverResponse.rows[0].user_id;

//       //websocket
//       emitServicesUpdated({
//         serverId,
//         services: services.map((service) => ({
//           ...service,
//           status: getServiceStatus(service),
//         })),

//       }, userId);
      
//   } catch (error) {
//     console.error("Failed to save services:", error);
//     throw error;
//   }
// }



export async function postServices(
  serverId: string,
  userId: string,
  services: ServiceStatus[]
): Promise<void> {
  try {
    for (const service of services) {

      const status = getServiceStatus(service);

      await pool.query(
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

    // emitServicesUpdated(
    //   {
    //     serverId,
    //     services: fillteredService.map((service) => ({
    //       ...service,
    //       status: getServiceStatus(service),
    //     })),
    //   },
    //   userId
    // );

    emitServicesUpdated(
      {
        serverId,
        services: monitoredResult.rows,
      },
      userId
    );
  } catch (error) {
    console.error("Failed to save services:", error);
    throw error;
  }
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





// export async function getServerServices(
//   serverId: string,
//   userId: string
// ) {
//   const result = await pool.query(
//     `
//     SELECT
//       sv.id,
//       sv.service_name,
//       sv.status,
//       sv.is_monitored,
//       sv.expected_state,
//       sv.last_checked
//     FROM services sv
//     INNER JOIN servers s
//       ON s.id = sv.server_id
//     WHERE sv.server_id = $1
//       AND s.user_id = $2
//       AND sv.is_monitored = true
//     ORDER BY sv.service_name
//     `,
//     [serverId, userId]
//   );

//   return result.rows;
// }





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




// export async function updateServiceMonitoring(
//   serverId: string,
//   serviceId: string,
//   userId: string,
//   isMonitored: boolean
// ){
//   const result = await pool.query(
//     `UPDATE services AS sv
//      SET is_monitored = $4
//      FROM servers AS s
//      WHERE sv.id = $1
//        AND sv.server_id = $2
//        AND s.id = sv.server_id
//        AND s.user_id = $3
//     RETURNING
//       sv.id,
//       sv.server_id,
//       sv.service_name,
//       sv.status,
//       sv.is_monitored,
//       sv.expected_state
//     `,  [serviceId, serverId, userId, isMonitored]
//   );

//   if (result.rows.length === 0) {
//     return null;
//   }

//   return result.rows[0];
// }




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

