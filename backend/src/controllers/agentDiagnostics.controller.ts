import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { getAgentDiagnostics } from "../services/agentDiagnostics.service";
import { success } from "zod";

export async function getAgentDiagnosticsController(
    req: AuthenticatedRequest,
    res: Response
): Promise<any> {
    try {
        const { serverId } = req.params;
        const userId = req.user?.userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });

        }



        const diagnostics = await getAgentDiagnostics( serverId as string, userId);

        if (!diagnostics) {
            return res.status(404).json({
                success: false,
                message: "Server diagnostics not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: diagnostics,
        });

    } catch (error) {
        console.error("Error fetching agent diagnostics:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}