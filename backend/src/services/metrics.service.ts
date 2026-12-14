import { pool } from '../db';
import { emitMetricsUpdated } from '../socket/emitter';
import { getActiveAlert, resolveAlert } from './alerts/alert.helper';
import { evaluateCpuAlert } from './alerts/cpu.alert';
import { evaluateDiskAlert } from './alerts/disk.alert';
import { evaluateMemoryAlert } from './alerts/memory.alert';
import { METRICS_RANGE_CONFIG, MetricsRange } from './metrics/metrics.config';
import { claimPendingAgentCommand } from './agentVersion.service';
import { AgentDiagnostics, SendMetricsResponse } from '../types/metrics';
import { getServerAlertThresholds } from './alerts/alert-thresholds.service';
import { isServerInMaintenance } from './maintenance.service';




export async function postMetrics(serverId: string,
    userId: string,
    cpuUsage: number,
    memoryUsage: number, diskUsage: number,
    uptimeSeconds: number,
    networkIn:number,
    networkOut: number,
    agentVersion: string,
    diagnostics: AgentDiagnostics
): Promise<SendMetricsResponse> {

    const client = await pool.connect();

    let metricsResult;
    let command;
    let transactionStarted = false;

    try{
        await client.query("BEGIN");
        transactionStarted = true;

        const serverResult = await client.query(
            `SELECT lifecycle_status, user_id
              FROM servers
              WHERE id = $1
              FOR UPDATE
            `, [serverId]
        );

        if(serverResult.rows.length == 0){
            const error = new Error("SERVER_NOT_FOUND");
            error.name = "ServerNotActiveError";
            throw error;
        }


        const server = serverResult.rows[0];


        if(serverResult.rows[0].lifecycle_status !== "active"){
            const error = new Error("SERVER_NOT_ACTIVE");
            error.name = "ServerNotActiveError";
            throw error;
        }

        if (!server.user_id || server.user_id !== userId) {
            const error = new Error("SERVER_OWNER_MISMATCH");
            error.name = "ServerOwnerMismatchError";
            throw error;
        }



        // saving metrics
        metricsResult = await client.query(
          `INSERT INTO metrics
            ( server_id, cpu_usage, memory_usage, disk_usage, uptime_seconds, network_in, network_out )
               VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, created_at`,
                  [
                    serverId,
                    cpuUsage,
                    memoryUsage,
                    diskUsage,
                    uptimeSeconds,
                    networkIn,
                    networkOut
                ]);


        // save agent_diagnostics
        await client.query(
            `INSERT INTO agent_diagnostics (
                server_id,
                agent_status,
                agent_version,
                agent_uptime_seconds,
                last_heartbeat,
                last_successful_metrics_at,
                last_error,
                error_count,
                updated_at
            )
            VALUES ($1, $2, $3, $4, NOW(), NOW(), $5, $6, NOW())

            ON CONFLICT (server_id)
            DO UPDATE SET
                agent_status = EXCLUDED.agent_status,
                agent_version = EXCLUDED.agent_version,
                agent_uptime_seconds = EXCLUDED.agent_uptime_seconds,
                last_heartbeat = NOW(),
                last_successful_metrics_at = NOW(),
                last_error = EXCLUDED.last_error,
                error_count = EXCLUDED.error_count,
                updated_at = NOW()
            `,
            [
                serverId,
                diagnostics.agent_status,
                diagnostics.agent_version,
                diagnostics.agent_uptime_seconds,
                diagnostics.last_error,
                diagnostics.error_count,
            ]
        );


        // updating server is live and last seen time
         await client.query(
            "UPDATE servers SET agent_version = $1, last_seen = NOW(), status = 'online' WHERE id = $2 ", [agentVersion, serverId]);



        // updating agent command status that is processing to completed in database
        await client.query(
            `UPDATE agent_commands
              SET status = 'completed',
                  executed_at = NOW(),
                  error_message = NULL
              WHERE server_id = $1
                AND command_type = 'UPDATE_AGENT'
                AND status = 'processing'
                AND target_version = $2
            `, [serverId, agentVersion]
        );



        await client.query("COMMIT");

        transactionStarted = false;


    } catch (error) {
        if(transactionStarted){
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Transaction rollback failed:", rollbackError);
            }

        }

        console.error("Error inserting metrics:", error);
        throw error;

    } finally {
        client.release();
    }



    const offlineAlert = await getActiveAlert(serverId, "SERVER_OFFLINE");

    if(offlineAlert){
        await resolveAlert({
            alertId: offlineAlert.id,
            userId,
        })
    }

    // Sending live data to the frontend via socket.io
    emitMetricsUpdated({
        serverId,
        cpuUsage,
        memoryUsage,
        diskUsage,
        uptimeSeconds,
        networkIn,
        networkOut,
        created_at: metricsResult.rows[0].created_at,
    }, userId);



    if(!(await isServerInMaintenance(serverId))){

        // evaluating alert based on the threshold if(cpuUsage >= 80)

        const thresholds = await getServerAlertThresholds(serverId); // getting threshold setting data from database

        await evaluateCpuAlert(userId, serverId, cpuUsage, thresholds.cpu);
        await evaluateMemoryAlert(userId, serverId, memoryUsage, thresholds.memory);
        await evaluateDiskAlert(userId, serverId, diskUsage, thresholds.disk);

    }



    command = await claimPendingAgentCommand(serverId);

      return {
        success: true,
        metricsId: metricsResult.rows[0].id,
        command: command ? {
            id: command.id,
            type: command.command_type,
            targetVersion: command.target_version,
        } : null
    }
}




export async function getAggregatedMetrics(serverId: string, userId: string, range: MetricsRange) {
    const config = METRICS_RANGE_CONFIG[range];

    const result = await pool.query(
        `SELECT
           date_bin(
             $1::interval,
             m.created_at,
             TIMESTAMP '2000-01-01'
           ) AS timestamp,

           ROUND(AVG(m.cpu_usage)::numeric, 2) AS cpu_usage,
           ROUND(AVG(m.memory_usage)::numeric, 2) AS memory_usage,
           ROUND(AVG(m.disk_usage)::numeric, 2) AS disk_usage,

           AVG(m.network_in) AS network_in,
           AVG(m.network_out) AS network_out

           FROM metrics m

           JOIN servers s
             ON s.id = m.server_id

            WHERE m.server_id = $2
             AND s.user_id = $3
             AND m.created_at >= NOW() - $4::interval

            GROUP BY timestamp

            ORDER BY timestamp ASC
        `,
         [config.bucket, serverId, userId, config.duration]
    );


    return result.rows;
}
