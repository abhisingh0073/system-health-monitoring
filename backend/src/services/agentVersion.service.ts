import { AGENT_RELEASE } from "../config/agent-release";
import { pool } from "../db";
import { compareVersion } from "../utils/version";


export async function getUpdatedVersionAvalilable(userId: string, serverId: string){
    const latestAgentVersion = AGENT_RELEASE.version;

    const result = await pool.query(
        `SELECT agent_version FROM servers
        WHERE id = $1
        AND user_id = $2
        `, [serverId, userId]
    )

    if(result.rows.length === 0){
        return null;
    }

    const server = result.rows[0];

    const updateAvailable = compareVersion(server.agent_version, latestAgentVersion) < 0;

    return {
        currentAgentVersion: server.agent_version,
        latestAgentVersion:latestAgentVersion,
        updateAvailable: updateAvailable
    }
}



export async function createUpdateAgentCommand(serverId: string, targetVersion: string){
    const result = await pool.query(
        `INSERT INTO agent_commands
          (server_id, command_type, target_version, status)
        VALUES
          ($1, 'UPDATE_AGENT', $2, 'pending')
        RETURNING *
        `, [serverId, targetVersion]
    );

    return result.rows[0];
}




export async function claimPendingAgentCommand(serverId: string){
    const client = await pool.connect();

    try{
        await client.query("BEGIN");

        const serverResult = await client.query(
            `SELECT id
              FROM servers
              WHERE id = $1
               AND lifecycle_status = 'active'
             FOR UPDATE
            `, [serverId]
        )

        if(serverResult.rows.length === 0){
            await client.query("COMMIT");
            return null;
        }
        
        const result = await client.query(
            `SELECT id, server_id,
                command_type,
                target_version,
                status,
                created_at
            FROM agent_commands
            WHERE server_id = $1
               AND status = 'pending'
            ORDER BY created_at ASC
            LIMIT 1
            FOR UPDATE SKIP LOCKED
            `, [serverId]
        );

        if(result.rows.length === 0){
            await client.query("COMMIT");
            return null;
        }


        const command = result.rows[0];

        const updateResult = await client.query(
            `UPDATE agent_commands
            SET status = 'processing',
                sent_at = NOW()
            WHERE id = $1
            RETURNING
              id,
              server_id,
              command_type,
              target_version,
              status,
              created_at,
              sent_at
            `, [command.id]
        )

        await client.query("COMMIT");

        return updateResult.rows[0];

    } catch(error){
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            console.error("Command transaction rollback failed:", rollbackError);
        }

        throw error;
    } finally{
        client.release();
    }
}



export async function completeAgentCommand(
    commandId: number,
    serverId: string
) {
    const result = await pool.query(
        `
        UPDATE agent_commands
        SET
            status = 'completed',
            executed_at = NOW(),
            error_message = NULL
        WHERE id = $1
          AND server_id = $2
          AND status = 'processing'
        RETURNING *
        `,
        [commandId, serverId]
    );

    return result.rows[0] ?? null;
}




export async function failAgentCommand(
    commandId: number,
    serverId: string,
    errorMessage: string
) {
    const result = await pool.query(
        `
        UPDATE agent_commands
        SET
            status = 'failed',
            executed_at = NOW(),
            error_message = $3
        WHERE id = $1
          AND server_id = $2
          AND status = 'processing'
        RETURNING *
        `,
        [commandId, serverId, errorMessage]
    );

    return result.rows[0] ?? null;
}