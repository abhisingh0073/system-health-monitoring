import { Request, Response } from "express";
import { getServerAllServices, getServerServices, postServices, updateServiceMonitoring } from "../services/services.service";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { AgentAuthenticatedRequest } from "../middleware/agent.middleware";
import { success } from "zod";


export async function postServicesController(req:AgentAuthenticatedRequest, res:Response): Promise<void> {

    const {serverId, userId}= req.agent!;
    const {services} = req.body;

    try{
        await postServices(serverId, userId, services);

        res.status(200).json({
            success: true,
            message: "Services updated",
        })
    } catch(error){
        console.log(error);

        res.status(500).json({
            success: false,
            message: "Failed to update services",
        })
    }
}




export async function getServerServicesController(req: AuthenticatedRequest,res: Response): Promise<void> {
  try {
    const serverId = req.params.id as string;
    const userId = req.user!.userId;

    const services = await getServerServices(serverId, userId);

    res.status(200).json({
      success: true,
      count: services.length,
      data: services,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch services",
    });
  }
}





export async function getServerAllServicesController(req: AuthenticatedRequest, res: Response): Promise<void>{
  const userId = req.user!.userId;
  const serverId = req.params.serverId as string;

  if(!userId){
    res.status(401).json({
      success: false,
      message: "You are not Authenticated"
    });

    return;
  }

  if(!serverId){
    res.status(400).json({
      success: false,
      message: "Some thing went wrong"
    });

    return;
  }

  try{

    const services = await getServerAllServices(serverId, userId);

    res.status(200).json({
      success: true,
      count: services.length,
      data: services,
    });

    return;

  } catch(err){
    console.error("error from getServerAllservicesController", err);

    res.status(500).json({
      success: false,
      message: "Failed to fetch server services"
    })
  }
}







export async function updateServiceMonitoringController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {

  const userId = req.user!.userId;
  const serverId = req.params.serverId as string;
  const rawServiceId = req.params.serviceId as string;
  const { is_monitored } = req.body;

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
    });
    return;
  }

  if (!serverId || !rawServiceId) {
    res.status(400).json({
      success: false,
      message: "Server ID and service ID are required",
    });
    return;
  }

  if (typeof is_monitored !== "boolean") {
    res.status(400).json({
      success: false,
      message: "is_monitored must be a boolean",
    });
    return;
  }

  const serviceId = parseInt(rawServiceId);
  try {
    const service = await updateServiceMonitoring(serverId, serviceId, userId, is_monitored );

    if (!service) {
      res.status(404).json({
        success: false,
        message: "Service not found for this server",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: is_monitored
        ? "Service monitoring enabled"
        : "Service monitoring disabled",
      data: service,
    });

  } catch (error) {
    console.error("Failed to update service monitoring:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update service monitoring",
    });
  }
}
