import { pool } from "../../db";

export interface ServerAlertThresholds {
    cpu: {
        cpu_warning_threshold: number;
        cpu_critical_threshold: number;
    },
    memory: {
        memory_warning_threshold: number;
        memory_critical_threshold: number;
    },
    disk: {
        disk_warning_threshold: number;
        disk_critical_threshold: number;
    }
  offline_timeout_seconds: number;
}

const DEFAULT_THRESHOLDS: ServerAlertThresholds = {
    cpu:{
        cpu_warning_threshold: 80,
        cpu_critical_threshold: 95,
    },
    memory: {
        memory_warning_threshold: 80,
        memory_critical_threshold: 95,
    },
    disk: {
        disk_warning_threshold: 85,
        disk_critical_threshold: 95,
    },
    offline_timeout_seconds: 120,
};




export async function getServerAlertThresholds(
  serverId: string
): Promise<ServerAlertThresholds> {

    const serverResult = await pool.query(
        `SELECT group_id
         FROM servers
         WHERE id = $1
        `, [serverId]
    );

    if(serverResult.rows.length === 0){
        throw new Error("SERVER_NOW_FOUND");
    }

    const groupId: string | null = serverResult.rows[0].group_id;


    // group threshold setting
    if(groupId){
        const groupResult = await pool.query(
         `SELECT
            cpu_warning_threshold,
            cpu_critical_threshold,
            memory_warning_threshold,
            memory_critical_threshold,
            disk_warning_threshold,
            disk_critical_threshold,
            offline_timeout_seconds
          FROM server_group_alert_settings
          WHERE group_id = $1`,
         [groupId]            
        );

    if (groupResult.rows.length > 0) {
      const row = groupResult.rows[0];

      return {
        cpu: {
          cpu_warning_threshold: Number(row.cpu_warning_threshold),
          cpu_critical_threshold: Number(row.cpu_critical_threshold),
        },
        memory: {
          memory_warning_threshold: Number(row.memory_warning_threshold),
          memory_critical_threshold: Number(row.memory_critical_threshold),
        },
        disk: {
          disk_warning_threshold: Number(row.disk_warning_threshold),
          disk_critical_threshold: Number(row.disk_critical_threshold),
        },
        offline_timeout_seconds: Number(row.offline_timeout_seconds),
      };
    }



    throw new Error("GROUP_ALERT_SETTINGS_NOT_FOUND");

    }




// server threshold settings
  const serverSettingsResult = await pool.query(
    `SELECT
       cpu_warning_threshold,
       cpu_critical_threshold,
       memory_warning_threshold,
       memory_critical_threshold,
       disk_warning_threshold,
       disk_critical_threshold,
       offline_timeout_seconds
     FROM server_alert_settings
     WHERE server_id = $1`,
    [serverId]
  );

  if (serverSettingsResult.rows.length === 0) {
    return { ...DEFAULT_THRESHOLDS };
  }

  const row = serverSettingsResult.rows[0];

  return {
    cpu: {
        cpu_warning_threshold: Number(row.cpu_warning_threshold),
        cpu_critical_threshold: Number(row.cpu_critical_threshold),
    },
    memory: {
        memory_warning_threshold: Number(row.memory_warning_threshold),
        memory_critical_threshold: Number(row.memory_critical_threshold),
    }, 
    disk: {
        disk_warning_threshold: Number(row.disk_warning_threshold),
        disk_critical_threshold: Number(row.disk_critical_threshold),
    },
    offline_timeout_seconds: Number(row.offline_timeout_seconds),
  };
}
