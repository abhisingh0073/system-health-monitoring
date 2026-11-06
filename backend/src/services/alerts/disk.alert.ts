import { cpuUsage } from "node:process";
import { ALERT_CONFIG } from "./alert.config";
import {
  getServerUserId,
  getActiveAlert,
  createAlert,
  resolveAlert,
} from "./alert.helper";




export async function evaluateDiskAlert(
  userId: string,
  serverId: string,
  diskUsage: number,
  threshold: {
    disk_warning_threshold: number,
    disk_critical_threshold: number,
  }
) {
  
  const alertType = "HIGH_DISK";
  let severity: "warning" | "critical" | null = null;

  if(diskUsage >= threshold.disk_critical_threshold){
    severity = "critical";
  } else if(diskUsage >= threshold.disk_warning_threshold){
    severity = "warning";
  }

  const activeAlert = await getActiveAlert( serverId,  alertType);

  if (severity !== null) {

    if (activeAlert) {
      return;
    }

    await createAlert({
      serverId,
      userId,
      alertType: alertType,
      severity,
      message: `Disk usage is ${diskUsage.toFixed(2)}%`,
    });

    return;
  }

  if (activeAlert) {
    await resolveAlert({
      alertId: activeAlert.id,
      userId,
    });
  }
}