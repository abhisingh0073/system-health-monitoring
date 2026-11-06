import { pool } from "../db";

export async function getAgentDiagnostics( serverId: string, userId: string) {
    const result = await pool.query(
        `SELECT
            d.server_id,
            d.agent_status,
            d.agent_version,
            d.agent_uptime_seconds,
            d.last_heartbeat,
            d.last_successful_metrics_at,
            d.last_error,
            d.error_count,
            d.created_at,
            d.updated_at
         FROM agent_diagnostics d
         JOIN servers s ON s.id = d.server_id
         WHERE d.server_id = $1
           AND s.user_id = $2
           AND s.lifecycle_status = 'active'
        `,
        [serverId, userId]
    );

    return result.rows[0] ?? null;
}