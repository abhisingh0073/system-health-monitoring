import { ALERT_CONFIG } from "./alert.config";
import { createAlert, getActiveAlert, getServerUserId, resolveAlert } from "./alert.helper";


const MEMORY_THRESHOLD = 80;

export async function evaluateMemoryAlert(userId: string, serverId:string, memoryUsage: number, threshold:{
    memory_warning_threshold: number,
    memory_critical_threshold: number,
}) {
    
    const alertType = "HIGH_MEMORY";
    let severity: "warning" | "critical" | null = null;
  
    if(memoryUsage >= threshold.memory_critical_threshold){
      severity = "critical";
    } else if(memoryUsage >= threshold.memory_warning_threshold){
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
            alertType,
            severity,
            message: `Memory usage is ${memoryUsage.toFixed(2)}%`
        })
    }



    if(activeAlert){
        await resolveAlert({
            alertId: activeAlert.id,
            userId,
        });
    }

}