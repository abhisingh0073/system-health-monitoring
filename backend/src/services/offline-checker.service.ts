import { pool } from "../db";
import { emitServerOffline } from "../socket/emitter";
import { evaluateOfflineServerAlert } from "./alerts/server-offline.alert";
import { isServerInMaintenance } from "./maintenance.service";

interface OfflineServer {
    id: string;
    hostname: string;
    user_id: string;
    last_seen: Date;
    offline_timeout_seconds: number;
}


export async function offlineCheck() {
    try{

        const servers  = await getServersThatShouldBeOffline();

        let markedOfflineCount = 0;

        for(const server of servers){

            const result = await pool.query(
                `UPDATE servers
                 SET status = 'offline'
                 WHERE id = $1
                  AND status <> 'offline'
                  AND last_seen < NOW() - ($2 * INTERVAL '1 second')
                  RETURNING id
                `, [server.id, server.offline_timeout_seconds]
            );



            // Skip servers that were already offline or have sent a new heartbeat.
            if(result.rowCount === 0) continue;

            markedOfflineCount++;

             emitServerOffline({
                serverId: server.id,
                hostname: server.hostname,
                lastSeen: server.last_seen,
                
            }, server.user_id);

            if(!(await isServerInMaintenance(server.id))){
              
              await evaluateOfflineServerAlert(
                  server.id,
                  server.user_id,
                  true
              );
            }

        }

        return markedOfflineCount;

    } catch(error){
        console.error("something went wrong checking for offline servers", error);
    }
}







export async function getServersThatShouldBeOffline(): Promise<
  OfflineServer[]
> {
  const result = await pool.query<OfflineServer>(`
    SELECT
      s.id,
      s.hostname,
      s.user_id,
      s.last_seen,
      COALESCE(
        CASE
          WHEN s.group_id IS NOT NULL
            THEN group_settings.offline_timeout_seconds
          ELSE server_settings.offline_timeout_seconds
        END,
        120
      ) AS offline_timeout_seconds
    FROM servers AS s
    LEFT JOIN server_alert_settings AS server_settings
      ON server_settings.server_id = s.id
    LEFT JOIN server_group_alert_settings AS group_settings
      ON group_settings.group_id = s.group_id
    WHERE
      s.status <> 'offline'
      AND s.lifecycle_status = 'active'
      AND s.last_seen IS NOT NULL
      AND s.last_seen <
        NOW() - (
          COALESCE(
            CASE
              WHEN s.group_id IS NOT NULL
                THEN group_settings.offline_timeout_seconds
              ELSE server_settings.offline_timeout_seconds
            END,
            120
          ) * INTERVAL '1 second'
        )
  `);

  return result.rows;
}


