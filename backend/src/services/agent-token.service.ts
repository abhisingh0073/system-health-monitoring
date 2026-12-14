import crypto from "crypto";
import { pool } from "../db";

interface ServerAgentInfo{
    id: string;
    user_id: string;
}





export async function getServerIdByAgentToken( agentToken: string): Promise<ServerAgentInfo| undefined> {

    const agentTokenHash = hashAgentToken(agentToken);

    const result = await pool.query(
        `SELECT id, user_id
           FROM servers
           WHERE agent_token_hash = $1
            AND lifecycle_status = 'active'
           `, [agentTokenHash]
    );

    if(result.rows.length === 0){
        return undefined;
    }

    return result.rows[0];
}



export async function removeAgentToken( serverId: string): Promise<void> {
    await pool.query(`UPDATE servers SET agent_token_hash = NULL, agent_token_created_at = NULL WHERE id = $1`, [serverId]);
}




export function hashAgentToken(token: string): string{
    return crypto.createHash("sha256").update(token).digest("hex");
}
