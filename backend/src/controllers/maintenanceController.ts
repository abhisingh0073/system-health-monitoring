import { Response, NextFunction } from "express";
import {
  scheduleServerMaintenance,
  getServerMaintenanceWindows,
  cancelServerMaintenance,
} from "../services/maintenance.service";
import { AuthenticatedRequest } from "../middleware/auth.middleware";



export async function scheduleMaintenanceController( req:AuthenticatedRequest , res: Response, next: NextFunction) {
  try {
    const { serverId } = req.params as { serverId: string };
    const userId = req.user?.userId;

    if(!userId){
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        })
    }

    const result = await scheduleServerMaintenance(
      serverId,
      userId,
      req.body
    );

    return res.status(201).json({
      success: true,
      message: "Maintenance scheduled successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}



export async function getMaintenanceController( req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { serverId } = req.params as { serverId: string };
    const userId = req.user?.userId;

    if(!userId){
      return res.status(401).json({
          success: false,
          message: "Authentication required",
      })
    }

    const result = await getServerMaintenanceWindows( serverId, userId);

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}



export async function cancelMaintenanceController( req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { serverId, maintenanceId } = req.params as { serverId: string; maintenanceId: string };
    const userId = req.user?.userId;

    if(!userId){
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        })
    }

    await cancelServerMaintenance( serverId, maintenanceId, userId);

    return res.status(200).json({
      success: true,
      message: "Maintenance cancelled successfully",
    });
  } catch (error) {
    next(error);
  }
}