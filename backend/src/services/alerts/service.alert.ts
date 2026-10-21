// import { ALERT_CONFIG } from "./alert.config";
// import { createAlert, getActiveAlert, getServerUserId, resolveAlert } from "./alert.helper";


// export async function evaluateServiceAlert(
//     serverId: string,
//     userId: string,
//     serviceName: string,
//     status: string
// ): Promise<void> {
   
//     const alertType = "SERVICE_DOWN";
//     const config = ALERT_CONFIG.SERVICE_DOWN

//     const activeAlert = await getActiveAlert(
//         serverId,
//         alertType,
//         serviceName
//     )

//     if(status !== "stopped" && status !== "failed"){
//         if(status === "running" && activeAlert){
//             await resolveAlert({
//                 alertId: activeAlert.id,
//                 userId,
//             })
//         }
//         return;
//     }



//     if(activeAlert){
//         return;
//     }


//         await createAlert({
//             serverId,
//             userId,
//             alertType,
//             serviceName,
//             severity: config.severity,
//             message: `Service ${serviceName} is stopped`,
//         });
// }







import { pool } from "../../db";
import { ALERT_CONFIG } from "./alert.config";
import {
  createAlert,
  getActiveAlert,
  resolveAlert,
} from "./alert.helper";

export async function evaluateServiceAlert(
     serverId: string,
     userId: string,
     serviceName: string,
     status: string
): Promise<void> {

      const result = await pool.query(
        `
        SELECT is_monitored, expected_state
        FROM services
        WHERE server_id = $1
          AND service_name = $2
        `,
        [serverId, serviceName]
      );
    
      // The service may not exist in the database.
      if (result.rows.length === 0) return;
    
      const { is_monitored, expected_state } = result.rows[0];
    
      // Discovery does not mean the user wants monitoring.
      if (!is_monitored) return;
    
      // Only make alert decisions using stable, known states.
      const knownStates = ["running", "stopped", "failed"];
    
      if (!knownStates.includes(status)) return;
    
      const alertType = "SERVICE_DOWN";
      const config = ALERT_CONFIG.SERVICE_DOWN;
    
      const activeAlert = await getActiveAlert(
        serverId,
        alertType,
        serviceName
      );
    
      // The service is in its configured expected state.
      if (status === expected_state) {
        if (activeAlert) {
          await resolveAlert({
            alertId: activeAlert.id,
            userId,
          });
        }
        return;
      }
    
      // The service is in a known state that differs from expectations.
      if (activeAlert) return;
    
      await createAlert({
        serverId,
        userId,
        alertType,
        serviceName,
        severity: config.severity,
        message: `Service ${serviceName} is ${status}; expected ${expected_state}`,
      });
}
