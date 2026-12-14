
import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth.middleware";
import {
  addServerToGroup,
    createGroup,
    createGroupFromAddServer,
    deleteGroup,
    DuplicateGroupNameError,
    getAllGroups,
    getAvailableServer,
    getGroupDetail,
    removeServersFromGroup,
    updateGroupDetails,
} from "../services/groups.service";
import { CreateGroupInput, GroupAlertSettings } from "../types/group";
import { success } from "zod";
import { pool } from "../db";

const DEFAULT_SETTINGS: GroupAlertSettings = {
    cpu_warning_threshold: 80,
    cpu_critical_threshold: 95,
    memory_warning_threshold: 80,
    memory_critical_threshold: 95,
    disk_warning_threshold: 85,
    disk_critical_threshold: 95,
    offline_timeout_seconds: 120,
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}



function isValidSettings(settings: GroupAlertSettings): boolean {
    const pairs: Array<[number, number]> = [
        [settings.cpu_warning_threshold, settings.cpu_critical_threshold],
        [settings.memory_warning_threshold, settings.memory_critical_threshold],
        [settings.disk_warning_threshold, settings.disk_critical_threshold],
    ];

    for (const [warning, critical] of pairs) {
        if (
            !Number.isFinite(warning) ||
            !Number.isFinite(critical) ||
            warning <= 0 ||
            warning >= critical ||
            critical > 100
        ) {
            return false;
        }
    }

    return (
        Number.isInteger(settings.offline_timeout_seconds) &&
        settings.offline_timeout_seconds >= 30 &&
        settings.offline_timeout_seconds <= 3600
    );
}


export async function getGroupsListController( req: AuthenticatedRequest,    res: Response): Promise<void> {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const groups = await getAllGroups(userId);

    res.status(200).json({
      success: true,
      groups,
    });
  } catch (err) {
    console.error("Error fetching groups for user:", err);

    res.status(500).json({
      success: false,
      message: "Failed to fetch server groups.",
    });
  }
}



export async function createGroupController(
    req: AuthenticatedRequest,
    res: Response
): Promise<void> {
    const userId = req.user?.userId;

    if (!userId) {
        res.status(401).json({
            success: false,
            message: "Authentication required.",
        });
        return;
    }

    const body: unknown = req.body;

    if (!isRecord(body)) {
        res.status(400).json({
            success: false,
            message: "Request body must be a JSON object.",
        });
        return;
    }

    const name =
        typeof body.name === "string" ? body.name.trim() : "";

    if (name.length < 1 || name.length > 80) {
        res.status(400).json({
            success: false,
            message: "Group name must contain between 1 and 80 characters.",
        });
        return;
    }

    let suppliedSettings: Record<string, unknown> = {};

    if (body.settings !== undefined) {
        if (!isRecord(body.settings)) {
            res.status(400).json({
                success: false,
                message: "Settings must be a JSON object.",
            });
            return;
        }

        suppliedSettings = body.settings;
    }

    const settings = {
        ...DEFAULT_SETTINGS,
        ...suppliedSettings,
    };

    // Reject invalid types rather than silently coercing strings to numbers.
    const numericFields = Object.keys(DEFAULT_SETTINGS) as Array<
        keyof GroupAlertSettings
    >;

    for (const field of numericFields) {
        if (typeof settings[field] !== "number") {
            res.status(400).json({
                success: false,
                message: `Invalid value for ${field}. A number is required.`,
            });
            return;
        }
    }

    const validatedSettings = settings as GroupAlertSettings;

    if (!isValidSettings(validatedSettings)) {
        res.status(400).json({
            success: false,
            message:
                "Invalid alert settings. Warning thresholds must be positive and lower than critical thresholds. Critical thresholds must not exceed 100, and offline timeout must be between 30 and 3600 seconds.",
        });
        return;
    }

    const input: CreateGroupInput = {
        name,
        settings: validatedSettings,
    };

    try {
        const group = await createGroup(input, userId);

        res.status(201).json({
            success: true,
            message: "Group created successfully.",
            group,
        });


    } catch (error: unknown) {
        if (error instanceof DuplicateGroupNameError) {
            res.status(409).json({
                success: false,
                message: "A group with this name already exists.",
            });
            return;
        }

        // Replace with your application's structured logger if available.
        console.error("Failed to create server group", {
            error,
            userId,
        });

        res.status(500).json({
            success: false,
            message: "Unable to create group. Please try again later.",
        });
    }
}




export async function createGroupControllerForAddServer( req: AuthenticatedRequest, res: Response
): Promise<void> {
    const userId = req.user?.userId;

    if (!userId) {
        res.status(401).json({
            success: false,
            message: "Authentication required.",
        });
        return;
    }

    const {serverName} = req.body;


    const name = typeof serverName === "string" ? serverName.trim() : "";

    if (name.length < 1 || name.length > 80) {
        res.status(400).json({
            success: false,
            message: "Group name must contain between 1 and 80 characters.",
        });
        return;
    }


    try {
        const group = await createGroupFromAddServer(name, userId);

        res.status(201).json({
            success: true,
            message: "Group created successfully.",
            data: group,
        });


    } catch (error: unknown) {
        if (error instanceof DuplicateGroupNameError) {
            res.status(409).json({
                success: false,
                message: "A group with this name already exists.",
            });
            return;
        }

        // Replace with your application's structured logger if available.
        console.error("Failed to create server group", {
            error,
            userId,
        });

        res.status(500).json({
            success: false,
            message: "Unable to create group. Please try again later.",
        });
    }
}




export async function deleteGroupController( req: AuthenticatedRequest, res: Response): Promise<void> {

  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const { groupIds } = req.body as {
      groupIds?: unknown;
    };

    if ( !Array.isArray(groupIds) || groupIds.length === 0
        || !groupIds.every(
             (id): id is string =>
             typeof id === "string" &&
             /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
         )
    ) {
      res.status(400).json({
        success: false,
        message: "Provide a non-empty array of valid group IDs.",
      });
      return;
    }

    const deletedCount = await deleteGroup(userId, groupIds);

    res.status(200).json({
      success: true,
      message: `${deletedCount} group(s) deleted successfully.`,
      deletedCount,
    });

  } catch (error) {
    console.error("Error deleting groups:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete groups.",
    });
  }
}




export async function getGroupControllerDetail( req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    // const { groupId } = req.params;
    const groupId = req.params.groupId as string;


    if (
      !groupId ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        groupId
      )
    ) {
      res.status(400).json({
        success: false,
        message: "A valid group ID is required.",
      });
      return;
    }

    const result = await getGroupDetail(userId, groupId);

    if (!result) {
      res.status(404).json({
        success: false,
        message: "Group not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      group: result.group,
      servers: result.servers,
    });
  } catch (error) {
    console.error("Error fetching group details:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load group details.",
    });
  }
}





export async function updateGroupDetailsController( req: AuthenticatedRequest, res: Response): Promise<void> {


  const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const { groupId } = req.params;

    console.log("this is from updategroup controller",groupId);

    const isUuid =
      typeof groupId === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        groupId
      );

    if (!isUuid) {
      res.status(400).json({
        success: false,
        message: "A valid group ID is required.",
      });
      return;
    }


  try {


    const body: unknown = req.body;


    if (!isRecord(body)) {
        res.status(400).json({
            success: false,
            message: "Request body must be a JSON object.",
        });
        return;
    }

    const name =
        typeof body.name === "string" ? body.name.trim() : "";

    if (name.length < 1 || name.length > 80) {
        res.status(400).json({
            success: false,
            message: "Group name must contain between 1 and 80 characters.",
        });
        return;
    }

    let suppliedSettings: Record<string, unknown> = {};

    if (body.settings !== undefined) {
        if (!isRecord(body.settings)) {
            res.status(400).json({
                success: false,
                message: "Settings must be a JSON object.",
            });
            return;
        }

        suppliedSettings = body.settings;
    }

    const settings = {
        ...DEFAULT_SETTINGS,
        ...suppliedSettings,
    };

    // Reject invalid types rather than silently coercing strings to numbers.
    const numericFields = Object.keys(DEFAULT_SETTINGS) as Array<
        keyof GroupAlertSettings
    >;


    for (const field of numericFields) {
        if (typeof settings[field] !== "number") {
            res.status(400).json({
                success: false,
                message: `Invalid value for ${field}. A number is required.`,
            });
            return;
        }
    }

    const validatedSettings = settings as GroupAlertSettings;

    if (!isValidSettings(validatedSettings)) {
        res.status(400).json({
            success: false,
            message:
                "Invalid alert settings. Warning thresholds must be positive and lower than critical thresholds. Critical thresholds must not exceed 100, and offline timeout must be between 30 and 3600 seconds.",
        });
        return;
    }


    const input: CreateGroupInput = {
        name,
        settings: validatedSettings,
    };



    const updatedGroup = await updateGroupDetails(userId, groupId, input)


    res.status(200).json({
      success: true,
      message: "Group details updated successfully.",
      group: updatedGroup,
    });

  }  catch (error: unknown) {
        if (error instanceof DuplicateGroupNameError) {
            res.status(409).json({
                success: false,
                message: "A group with this name already exists.",
            });
            return;
        }

        // Replace with your application's structured logger if available.
        console.error("Failed to Update the group", {
            error,
            userId,
        });

        res.status(500).json({
            success: false,
            message: "Unable to update group. Please try again later.",
        });
    }
}





export async function getAvailableServerController(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const userId = req.user?.userId;

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  try {
    const servers = await getAvailableServer(userId);

    res.status(200).json({
      success: true,
      servers,
    });
  } catch (error: unknown) {
    console.error(
      "Failed to fetch available servers",
      error
    );

    res.status(500).json({
      success: false,
      message: "Unable to load available servers.",
    });
  }
}





export async function addServerToGroupController( req: AuthenticatedRequest, res: Response ): Promise<void> {
  const userId = req.user?.userId;

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  const groupId = req.params.groupId as string;
  const body: unknown = req.body;

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!groupId || !uuidRegex.test(groupId)) {
    res.status(400).json({
      success: false,
      message: "A valid group ID is required.",
    });
    return;
  }

  if (
    !isRecord(body) ||
    !Array.isArray(body.servers) ||
    body.servers.length === 0 ||
    !body.servers.every(
      (id): id is string =>
        typeof id === "string" && uuidRegex.test(id)
    ) ||
    new Set(body.servers).size !== body.servers.length
  ) {
    res.status(400).json({
      success: false,
      message: "Provide a non-empty array of unique, valid server IDs.",
    });
    return;
  }


  try {
    const assignedServers = await addServerToGroup( userId, body.servers, groupId );

    res.status(200).json({
      success: true,
      message: "Servers added to group successfully.",
      servers: assignedServers,
    });

  } catch (error: unknown) {
    if (error instanceof Error && error.message === "GROUP_NOT_FOUND") {
      res.status(404).json({
        success: false,
        message: "Group not found.",
      });
      return;
    }

    if (
      error instanceof Error &&
      error.message === "SOME_SERVERS_UNAVAILABLE"
    ) {
      res.status(409).json({
        success: false,
        message:
          "One or more servers are already assigned or unavailable. Refresh the server list and try again.",
      });
      return;
    }

    console.error("Failed to add servers to group:", error);

    res.status(500).json({
      success: false,
      message: "Failed to add servers to group.",
    });
  }
}






export async function removeServerFromGroupController(req: AuthenticatedRequest, res: Response): Promise<void> {
  const userId = req.user?.userId;

  if(!userId){
    res.status(401).json({
      success: false,
      message: "Authentication required"
    });

    return;
  }

  const groupId = req.params.groupId as string;
  const body: unknown = req.body;

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!groupId || !uuidRegex.test(groupId)) {
    res.status(400).json({
      success: false,
      message: "A valid group ID is required.",
    });
    return;
  }

  if (
    !isRecord(body) ||
    !Array.isArray(body.servers) ||
    body.servers.length === 0 ||
    !body.servers.every(
      (id): id is string =>
        typeof id === "string" && uuidRegex.test(id)
    ) ||
    new Set(body.servers).size !== body.servers.length
  ) {
    res.status(400).json({
      success: false,
      message: "Provide a non-empty array of unique, valid server IDs.",
    });

    return;
  }


  try{
    const result = await removeServersFromGroup(userId, groupId, body.servers);

    res.status(200).json({
      success: true,
      message: "Server removed from Group",
      removedCount: result,
    });

  } catch (err: unknown) {
    if (err instanceof Error && err.message === "SOME_SERVERS_UNAVAILABLE") {
      res.status(409).json({
        success: false,
        message:
          "One or more servers are not assigned to this group or are unavailable.",
      });
      return;
    }

    console.error("Failed to remove servers from group:", err);

    res.status(500).json({
      success: false,
      message: "Failed to remove servers from group.",
    });
  }
}
