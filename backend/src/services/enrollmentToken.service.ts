import { pool } from "../db";
import { generateAgentToken } from "../lib/agent-token";
import { generateEnrollmentToken, hashEnrollmentToken } from "../lib/enrollment-token";
import { hashAgentToken } from "./agent-token.service";
import { emitEnrollmentConnectedEvent } from "../socket/emitter";

interface ConnectServerData{
    token: string,
    hostname: string;
    ipAddress: string;
    osName: string;
    agentVersion: string;
}


interface EnrollmentInput{
    name: string | null;
    groupId: string | null;
}



export async function createEnrollmentToken(userId: string, data: EnrollmentInput ){
    const client = await pool.connect();


    const token = generateEnrollmentToken();
    const tokenHash = hashEnrollmentToken(token);

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    let transactionStarted = false;

    try{
        await client.query("BEGIN");
        transactionStarted = true;


        if(data.groupId){
            const groupResult = await pool.query(
                `SELECT id
                  FROM server_groups
                  WHERE id = $1
                   AND user_id = $2
                `, [data.groupId, userId]
            );

            if(groupResult.rowCount !== 1){
                throw new Error("Invalid server group.");
            }
        }



        const result = await pool.query(
            `INSERT INTO enrollment_tokens
               (user_id, token_hash, expires_at, server_name, group_id)
               VALUEs ($1, $2, $3, $4, $5) RETURNING id
            `, [userId, tokenHash, expiresAt, data.name, data.groupId]);


        const enrollment = result.rows[0];

        if (!enrollment) {
          throw new Error("Failed to create enrollment token.");
        }

        await client.query("COMMIT");
        transactionStarted = false;

        return{
            token,
            expiresAt,
            enrollmentId: enrollment.id
        }


    } catch(error){
        if(transactionStarted){
            await client.query("ROLLBACK");
        }

        throw error;

    } finally{
        client.release();
    }




}




export async function connectServerWithEnrollmentToken(data: ConnectServerData){
    const client = await pool.connect();

    let transactionStarted = false;
    let committed = false;

    let enrollmentUserId: string | null = null;
    let enrollmentId: string | null = null;
    let server: {id: string} | null = null;
    let agentToken: string | null = null;

    try{
        await client.query("BEGIN");

        transactionStarted = true;

        const tokenHash = hashEnrollmentToken(data.token);

        const tokenResult = await client.query(
            `SELECT id, user_id, server_name, group_id, expires_at, used_at FROM enrollment_tokens WHERE token_hash = $1 FOR UPDATE`, [tokenHash]
        );


        if(tokenResult.rows.length === 0){
            throw new Error("Invalid enrollment token");
        }

        const enrollmentToken = tokenResult.rows[0];

        if(enrollmentToken.used_at){
            throw new Error("Enrollment token has already been used");
        }

        if(new Date(enrollmentToken.expires_at)<new Date()){
            throw new Error("Enrollment token has expired");
        }


        const userId: string = enrollmentToken.user_id;
        const tokenId: string = enrollmentToken.id;


        if (!userId || !tokenId) {
            throw new Error("Invalid enrollment token data.");
        }

        enrollmentUserId = userId;
        enrollmentId = tokenId;


        const serverResult = await client.query(
            `INSERT INTO servers
            (
              hostname,
              ip_address,
              os_name,
              agent_version,
              user_id,
              status,
              last_seen,
              display_name,
              group_id
            )
            VALUES ($1, $2, $3, $4, $5, 'online', NOW(), $6, $7) RETURNING id
            `, [
                data.hostname,
                data.ipAddress,
                data.osName,
                data.agentVersion,
                enrollmentUserId,
                enrollmentToken.server_name,
                enrollmentToken.group_id,
            ]
        );

        server = serverResult.rows[0];

        if (!server) {
          throw new Error("Failed to create server");
        }



        // this is use to create unique agent token for this server
        agentToken = generateAgentToken();
        const agentTokenHash = hashAgentToken(agentToken);

        const credentialResult = await client.query(
            `UPDATE servers
             SET agent_token_hash = $1,
             agent_token_created_at = NOW()
             WHERE id = $2
             RETURNING id
            `, [agentTokenHash, server.id]
        );



        if (credentialResult.rowCount !== 1) {
          throw new Error("Failed to save server agent credentials.");
        }


        const consumeResult = await client.query(
            `UPDATE enrollment_tokens
            SET used_at = NOW()
            WHERE id = $1 AND used_at IS NULL
            `, [enrollmentId]
        )


        if(consumeResult.rowCount !== 1){
            throw new Error("Failed to consume enrollment token");
        }




        await client.query("COMMIT");
        transactionStarted = false;
        committed = true;

        // // emit the event to notify the user that server has been enrolled successfully
        // emitEnrollmentConnectedEvent(enrollmentToken.user_id, {
        //     enrollmentId: enrollmentToken.id,
        //     serverId: server.id,
        // })


    } catch(error){
        if(transactionStarted){
            await client.query("ROLLBACK");
        }

        throw error;

    } finally{

        client.release();
    }



    if(committed && enrollmentUserId && enrollmentId && server && agentToken){
        try{
            // emit the event to notify the user that server has been enrolled successfully
            emitEnrollmentConnectedEvent(enrollmentUserId, {
                enrollmentId,
                serverId: server.id,
            });
        } catch(error){
            console.error("Failed to emit enrollment connected event:", error);
        }

        return {server, agentToken};
    }


    throw new Error("Server enrollment did not complete")

}
