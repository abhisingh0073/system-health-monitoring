import { NextFunction, Request, Response } from "express";
import { decommissionServer, deleteServer, getAllServers, getServerAlerts, getServerById, getServerGeneralSettings, getServerMetrics, getServerState, registerServer, updateServerDisplayName, updateServerGeneralSettings } from "../services/server.service";
import { RegisterServerSchema, ServerGeneralSettingsSchema } from "../utils/validators";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { success } from "zod";
import { METRICS_RANGE_CONFIG, MetricsRange } from "../services/metrics/metrics.config";
import { getAggregatedMetrics } from "../services/metrics.service";
import { getAlertSettings, updateAlertSettings } from "../services/alerts/alert-setting.service";
import { getServerConfigurationHistory } from "../services/server-configuration-history.service";
import { exportHistoryAsCsv, exportHistoryAsExcel } from "../services/server-configuration-history-export.service";


export async function registerServerController(req: AuthenticatedRequest, res: Response): Promise<any> {
    const userId = req.user!.userId;

    const { hostname, ipAddress, osName, agentVersion } = req.body;

    // to check every data should be valid
    const result = RegisterServerSchema.safeParse(req.body);
        if(!result.success){
            return res.status(400).json({
                success: false,
                message: "validation failed",
                error: result.error.flatten(),
            });
        }

    try{
        const id = await registerServer(hostname, ipAddress, osName, agentVersion, userId)
        res.status(201).json({success: true, serverId: id});
    }
    catch(error){
        res.status(500).json({error: 'Failed to register server'});
    }
}



export async function getAllServersController(req: AuthenticatedRequest, res: Response){
    try{
        const {
            q,
            status,
            os,
            sortBy = "name",
            sortOrder = "desc",
            page = "1",
            limit = "10",
        } = req.query;

        const allowedStatuses = ["online", "offline", "unknown"];
        const allowedSortFields = ["name", "last_seen", "cpu_usage", "disk_usage"];

        if(q !== undefined && typeof q !== "string"){
            res.status(400).json({
                success: false,
                message: "Invalid search query",
            });

            return;
        }

        if(os !== undefined && typeof os !== "string"){
            res.status(400).json({
                success: false,
                message: "Invalid operating system filter",
            });

            return;
        }

        if(status !== undefined && (typeof status !== "string" || !allowedStatuses.includes(status))){
            res.status(400).json({
                success: false,
                message: "Invalid status filter",
            });

            return;
        }

        if(typeof sortBy !== "string" || !allowedSortFields.includes(sortBy)){
             res.status(400).json({
                success: false,
                message: "Invalid sort field",
              })    
              return; 
        }


        if (typeof sortOrder !== "string" ||
            !["asc", "desc"].includes(sortOrder.toLowerCase())
          ) {
            res.status(400).json({
              success: false,
              message: "Invalid sort order",
            });
            return;
        }

        const parsedPage = Number(page);
        const parsedLimit = Number(limit);


        if (
          typeof page !== "string" ||
          !Number.isInteger(parsedPage) ||
          parsedPage < 1 ||
          typeof limit !== "string" ||
          !Number.isInteger(parsedLimit) ||
          parsedLimit < 1 ||
          parsedLimit > 100
        ) {

          res.status(400).json({
            success: false,
            message: "Page must be positive; limit must be between 1 and 100",
          });
          return;
        }


        const userId = req.user?.userId;

        if(!userId){
            return res.status(401).json({
                success: true,
                message: "You are not authenticated"
            });
        }

        const result = await getAllServers(
            userId,
            q, 
            status, 
            os, 
            sortBy, 
            sortOrder.toLowerCase(), 
            {
              page: parsedPage, 
              limit: parsedLimit
            }
        );


        return res.status(200).json({
            success: true,
            data: result.data,
            pagination: result.pagination
        })



    } catch(err){
        console.error("Failed to fetch servers:", err);

        res.status(500).json({
            success: false,
            message: "Failed to fetch servers",
        })
    }
}

export async function getServerByIdController(req: AuthenticatedRequest, res:Response){
    const serverId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    try{
        const userId = req.user!.userId;

        if(!userId){
            return res.status(401).json({
                success:false,
                message: "You are not authenticated"
            });
        }

        const data = await getServerById(serverId, userId);

        if(!data) {
            res.status(404).json({success: false, message: "Server not found"});
            return;
        }

        res.status(200).json({success: true, data});

    } catch(error){
        res.status(500).json({error: "failed to fetch server"})
    }
}



export async function getServerMetricsController(req: AuthenticatedRequest, res:Response){
    
    try{
        const serverId = req.params.id as string;
        const userId = req.user!.userId;

        if(!userId){
            return res.status(401).json({
                success: false,
                message: "You are not authenticated"
            })
        }


        const range = (req.query.range as string) || "24h";

        if(!(range in METRICS_RANGE_CONFIG)){
            return res.status(400).json({
                success: false,
                message: "Invalid metrics range",
            })
        }


        const metrics = await getAggregatedMetrics(serverId, userId, range as MetricsRange);

        return res.status(200).json({
            success: true,
            range,
            count: metrics.length,
            data: metrics,
        })

        
    }catch(error){
        console.error("Error fetching server metrics: ", error);
        res.status(500).json({error: " failed to fetch server metrics"})
    }
}




export async function getServerAlertController(req: AuthenticatedRequest, res: Response){
    try{
        const serverId = req.params.id as string;
        const userId = req.user?.userId;

        if(!userId){
            return res.status(401).json({
                success: false,
                message: "You are not authenticated"
            })
        }



        const alerts = await getServerAlerts(serverId, userId);

        return res.status(200).json({
            success: true,
            count: alerts.length,
            data: alerts,
        });

    } catch(error){
        console.error("Error fetching server Alerts:", error);


        return res.status(500).json({
            success: false,
            message: "Failed to fetch server alerts",
        });
    }
}



export async function updateDisplayNameController(req: AuthenticatedRequest, res:Response){
    const userId = req.user?.userId;
    const serverId = req.params.id as string;

    if(!userId){
        return res.status(401).json({
            success: false,
            message: "You are not authenticated",
        });
    }
    
    const { displayName } = req.body;

    if(typeof displayName !== "string"){
        return res.status(400).json({
            success: false,
            message: "Display name must be string",
        });
    }

    const trimmedName = displayName.trim();

    if(trimmedName.length === 0 || trimmedName.length>100){
        return res.status(400).json({
            success: false,
            message: "Display name must be Contain 1-100 characters",
        });
    }

    try{

        const server = await updateServerDisplayName(serverId, userId, trimmedName);

        if(!server){
            return res.status(404).json({
                success: false,
                message: "Server not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Server renamed SuccessFully",
            data: server,
        });

        
    } catch(err){
        console.log("error from update server controller", err);
        return res.status(500).json({
            success: false,
            message: "Failed to rename server",
        })
    }
}



export async function deleteServerController(req: AuthenticatedRequest, res: Response){
    try{
        const serverId = req.params.serverId as string;
        const userId = req.user?.userId;

        if(!userId){
           return res.status(401).json({success: false, message: "you are not authenticated"})
        }

        const deleted = await deleteServer(serverId, userId);

        if(!deleted){
            return res.status(404).json({success: false, message: "Server not found"})
        }


        return res.status(200).json({
            success: true,
            message:"Server deleted successfully"
        });


    } catch(error){
        console.log("Error in deleteserverController ", error);
        res.status(500).json({ success: false, error: error instanceof Error ? error.message : "Failed to delete server" });
    }
}


export async function decommissionServerController(req: AuthenticatedRequest, res:Response){
    try{
        const serverId = req.params.serverId as string;
        const userId = req.user?.userId;

        if(!userId){
            return res.status(401).json({
                success: false,
                message: "You are not authenticated"
            })
        }

        const decommissioned = await decommissionServer(serverId, userId);

        if(!decommissioned){
            return res.status(404).json({
                success: false,
                message: "Server not found or already decommissioned"
            })
        }

        return res.status(200).json({
            success: true,
            message: "Server decommisioned successfully"
        });

    } catch(err){
        console.error("error from decommissionController", err);

        return res.status(500).json({
            success: false,
            message: "something went wrong"
        })
    }
}


export async function getServerStateController(
  req: AuthenticatedRequest,
  res: Response
) {
  try {
    const serverId = req.params.serverId as string;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Not authenticated"
      });
    }

    const state = await getServerState(serverId, userId);

    return res.status(200).json({
      success: true,
      ...state
    });

  } catch (error) {
    return res.status(404).json({
      success: false,
      message: "Server not found"
    });
  }
}




export async function getAlertSettingsController( req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    const { serverId } = req.params ;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "You are Unauthorized",
      });
    }

    const settings = await getAlertSettings(serverId as string, userId);

    return res.status(200).json({
      success: true,
      data: settings,
    });

  } catch (error) {
    if (error instanceof Error && error.message === "Server not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Failed to fetch alert settings:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch alert settings",
    });
  }
}




export async function updateAlertSettingsController( req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user?.userId;
    const { serverId } = req.params;
    const settings = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const updatedSettings = await updateAlertSettings( serverId as string, userId, settings);

    return res.status(200).json({
      success: true,
      message: "Alert settings updated successfully",
      data: updatedSettings,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("thresholds must satisfy")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (
      error instanceof Error &&
      error.message.includes("Offline timeout")
    ) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (error instanceof Error && error.message === "Server not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Failed to update alert settings:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update alert settings",
    });
  }
}




export async function getServerGeneralSettingsController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const userId = req.user?.userId;
  const serverId = req.params.serverId as string;

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Authentication required"
    });
    return;
  }

  try {
    const server = await getServerGeneralSettings( serverId, userId );

    if (!server) {
      res.status(404).json({
        success: false,
        message: "Server not found"
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: server
    });
  } catch (error) {
    console.error("Failed to fetch general settings:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch server general settings"
    });
  }
}




export async function updateServerGeneralSettingsController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const userId = req.user?.userId;
  const serverId = req.params.serverId as string;

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Authentication required"
    });
    return;
  }

  const parsed = ServerGeneralSettingsSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Invalid server settings",
      errors: parsed.error.flatten()
    });
    return;
  }

  try {
    const updatedServer = await updateServerGeneralSettings(
      serverId,
      userId,
      parsed.data
    );

    if (!updatedServer) {
      res.status(404).json({
        success: false,
        message: "Active server not found"
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Server general settings updated successfully",
      data: updatedServer
    });
  } catch (error) {
    console.error("Failed to update general settings:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update server general settings"
    });
  }
}







////server configuration history


function getHistoryFilters(req: AuthenticatedRequest) {
    const serverId = req.params.serverId as string;
    const userId = req.user?.userId;

    if (!userId) {
        throw new Error("AUTHENTICATION_REQUIRED");
    }

    const from = typeof req.query.from === "string"
        ? req.query.from
        : undefined;

    const to = typeof req.query.to === "string"
        ? req.query.to
        : undefined;

    const timeZone = typeof req.query.timeZone === "string"
        ? req.query.timeZone
        : "UTC";

    return {
        serverId,
        userId,
        from,
        to,
        timeZone,
    };
}



export async function getConfigurationHistoryController(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) {
    try {
        const filters = getHistoryFilters(req);

        const limit = Math.min(
            Math.max(Number(req.query.limit) || 20, 1),
            100
        );

        const offset = Math.max(
            Number(req.query.offset) || 0,
            0
        );

        const result = await getServerConfigurationHistory({
            ...filters,
            limit,
            offset,
        });

        return res.status(200).json({
            success: true,
            data: result.records,
            pagination: result.pagination,
        });
    } catch (error) {
        next(error);
    }
}



export async function exportConfigurationHistoryCsvController(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) {
    try {
        const filters = getHistoryFilters(req);
        const result = await exportHistoryAsCsv(filters);

        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader(
            "Content-Disposition",
            'attachment; filename="server-configuration-history.csv"'
        );
        res.setHeader("X-Export-Count", String(result.count));

        return res.send(result.buffer);
    } catch (error) {
        next(error);
    }
}



export async function exportConfigurationHistoryExcelController(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) {
    try {
        const filters = getHistoryFilters(req);
        const result = await exportHistoryAsExcel(filters);

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="server-configuration-history.xlsx"'
        );

        res.setHeader("X-Export-Count", String(result.count));

        return res.send(result.buffer);
    } catch (error) {
        next(error);
    }
}

