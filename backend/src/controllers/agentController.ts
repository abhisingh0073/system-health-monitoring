import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { claimPendingAgentCommand, completeAgentCommand, createUpdateAgentCommand, failAgentCommand, getUpdatedVersionAvalilable } from "../services/agentVersion.service";
import { pool } from "../db";
import { AGENT_RELEASE } from "../config/agent-release";
import { emitAgentUpdateEvent } from "../socket/emitter";



export async function getLatestAgentReleaseController(req: AuthenticatedRequest, res: Response){
    try{
        const userId = req.user?.userId;
        const serverId = req.query.serverId as string;

        if(!userId){
            return res.status(401).json({success: false, message: "You are not Logged in"});
        }

        if(!serverId){
            return res.json(400)
               .json({success: false, message: "Something went wrong."});
        }


        const data = await getUpdatedVersionAvalilable(userId, serverId);

        if(!data){
            return res.status(404).json({
                success: false,
                message: "Server not found"
            })
        }

        return res.status(200).json({
            success: true, 
            // latestAgentVersion: data.latestAgentVersion,
            // updateAvailable: data.updateAvailable,
            ...data,
        });


    } catch(error){
        console.error("Error occur in getting agen version", error);

        return res.status(500).json({success: false, message: "Something went wrong"});
    }
}



export async function requestAgentUpdateController(req: AuthenticatedRequest, res: Response){

    try{
        const userId = req.user?.userId;
        const { serverId } = req.body;

        if(!userId){
            return res.status(401).json({
                success: false,
                message: "You are not logged in"
            })
        }

        if(!serverId){
            return res.status(400).json({
                success: false,
                message: "Something went wrong."
            })
        }

        const  serverResult = await pool.query(
            `SELECT id, agent_version FROM servers
             WHERE id = $1
             AND user_id = $2
            `, [serverId, userId]
        );

        if(serverResult.rows.length === 0){
            return res.status(404).json({
                success: false,
                message: "Server not found"
            });
        }

        const server = serverResult.rows[0];

        if(server.agent_version === AGENT_RELEASE.version){
            return res.status(400).json({
                success: false,
                message: "Agent is already up to date",
            })
        }

        const exitingCommand = await pool.query(
            `SELECT
                id,
                command_type,
                target_version,
                status
            FROM agent_commands
            WHERE server_id = $1
              AND command_type = 'UPDATE_AGENT'
              AND status IN ('pending', 'processing')
            ORDER BY created_at DESC
            LIMIT 1
            `, [serverId]
        )

        if(exitingCommand.rows.length > 0){
            return res.status(200).json({
                success: true,
                message: "Agent update is already in progress",
                command: exitingCommand.rows[0],
            })
        }

        const command = await createUpdateAgentCommand(serverId, AGENT_RELEASE.version);

        return res.status(201).json({
            success: true,
            message: "Agent update requested",
            command: {
                id: command.id,
                type: command.command_type,
                targetVersion: command.target_version,
                status: command.status
            }
        })
    } catch(error){
        console.log("Error requesting agent update: ", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
}



export async function getAgentCommandController( req: any, res: Response) {
    try {
        const serverId = req.agent?.serverId;

        if (!serverId) {
            return res.status(401).json({
                success: false,
                message: "You are not logged in",
            });
        }

        const command =
            await claimPendingAgentCommand(serverId);

        if (!command) {
            return res.status(200).json({
                success: true,
                command: null,
            });
        }

        return res.status(200).json({
            success: true,
            command: {
                id: command.id,
                type: command.command_type,
                targetVersion: command.target_version,
            },
        });

    } catch (error) {
        console.error(
            "Error getting agent command:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to get agent command",
        });
    }
}



export async function completeAgentCommandController(
    req: any,
    res: Response
) { console.log("checking completecommand controller");
    try {
        const serverId = req.agent?.serverId;
        const userId = req.agent?.userId;
        const commandId = Number(req.params.commandId);

        if (!serverId) {
            return res.status(401).json({
                success: false,
                message: "Invalid agent authentication",
            });
        }

        if (!Number.isInteger(commandId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid command ID",
            });
        }

        const command = await completeAgentCommand( commandId, serverId );

        if (!command) {
            return res.status(404).json({
                success: false,
                message: "Command not found",
            });
        }


        /// sending live data to frontend via socket.io if agent update is completed
        emitAgentUpdateEvent({
            serverId,
            commandId: command.id,
            status: "completed",
            targetVersion: command.target_version,
            message: "Agent update successfully",
        }, userId);

        return res.status(200).json({
            success: true,
            message: "Command marked as completed",
        });

    } catch (error) {
        console.error(
            "Error completing agent command:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to complete command",
        });
    }
}




export async function failAgentCommandController(
    req: any,
    res: Response
) {
    try {
        const serverId = req.agent?.serverId;
        const commandId = Number(req.params.commandId);
        const { errorMessage } = req.body;

        if (!serverId) {
            return res.status(401).json({
                success: false,
                message: "Invalid agent authentication",
            });
        }

        if (!Number.isInteger(commandId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid command ID",
            });
        }

        const command = await failAgentCommand(
            commandId,
            serverId,
            errorMessage || "Agent update failed"
        );

        if (!command) {
            return res.status(404).json({
                success: false,
                message: "Command not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Command marked as failed",
        });

    } catch (error) {
        console.error(
            "Error failing agent command:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to mark command as failed",
        });
    }
}


