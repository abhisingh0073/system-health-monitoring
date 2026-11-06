import { Response } from 'express';
import { postMetrics } from '../services/metrics.service';
import { PostMetricsSchema } from '../utils/validators';
import { AgentAuthenticatedRequest } from '../middleware/agent.middleware';
import { SendMetricsResponse } from '../types/metrics';

export async function postMetricsController(req: AgentAuthenticatedRequest, res: Response): Promise<any> {

    
    try{
    const {serverId, userId}= req.agent!;

    // to check every data should be valid
        const result = PostMetricsSchema.safeParse(req.body);
        
        if(!result.success){
            return res.status(400).json({
                success: false,
                message: "validation failed",
                error: result.error.flatten(),
            });
        }

        const {cpuUsage , memoryUsage, diskUsage, uptimeSeconds, networkIn, networkOut, agentVersion, diagnostics} = result.data;


        const response = await postMetrics(serverId, userId, cpuUsage, memoryUsage, diskUsage, uptimeSeconds, networkIn, networkOut, agentVersion, diagnostics);

        // res.status(201).json({id});
        return res.status(200).json({
            success: true,
            metricsId: response.metricsId,
            command: response.command,
        });


        } catch (error) {
            if (error instanceof Error && error.name === "ServerNotActiveError") {
                return res.status(410).json({
                    success: false,
                    error: "This server has been decommissioned.",
                });
            }
        
            console.error("Error posting metrics:", error);
        
            return res.status(500).json({
                success: false,
                 error: "Internal server error"
            });
        }

}