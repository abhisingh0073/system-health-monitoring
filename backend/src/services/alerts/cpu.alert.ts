import { pool } from "../../db";
import { isServerInMaintenance } from "../maintenance.service";
import { ALERT_CONFIG } from "./alert.config";
import { createAlert, getActiveAlert, resolveAlert } from "./alert.helper";


export async function evaluateCpuAlert(
    userId: string,
    serverId: string,
    cpuUsage: number,
    threshold: {
        cpu_warning_threshold: number,
        cpu_critical_threshold: number,
    }
) {

   const alertType = "HIGH_CPU";
   let severity: "warning" | "critical" | null = null;
   
   if(cpuUsage >= threshold.cpu_critical_threshold){
     severity = "critical";
   } else if(cpuUsage >= threshold.cpu_warning_threshold){
     severity = "warning";
   }

    const activeAlert = await getActiveAlert(serverId, alertType);

    if(severity !== null){
        
        if(activeAlert){
            return;
        }

        await createAlert({
            serverId,
            userId,
            alertType: alertType,
            severity,
            message: `CPU usage is ${cpuUsage.toFixed(2)}%`
        });

        return;
    }


    if(activeAlert){
        await resolveAlert({
            alertId: activeAlert.id,
            userId,
        });
    }
}

