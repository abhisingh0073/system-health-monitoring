
import type { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { getUserNotificationPreferences, updateNotificationPreference } from "../services/notification-preference.service";

const ALLOWED_EVENT_TYPES = [
    "ALERT_CREATED",
    "ALERT_RESOLVED",
] as const;

const ALLOWED_SEVERITIES = [
    "warning",
    "critical",
] as const;





export async function getNotificationPreferencesController(
    req: AuthenticatedRequest,
    res: Response
) {
    try {
        const userId = req.user?.userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        const preferences = await getUserNotificationPreferences(userId);

        return res.status(200).json({
            success: true,
            data: preferences,
        });
    } catch (error) {
        console.error("Get notification preferences error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch notification preferences",
        });
    }
}






export async function updateNotificationPreferenceController(
    req: AuthenticatedRequest,
    res: Response
) {
    try {
        const userId = req.user?.userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        const {
            eventType,
            alertType,
            severity,
            emailEnabled,
        } = req.body;

        if (
            !eventType ||
            !alertType ||
            !severity ||
            typeof emailEnabled !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification preference data",
            });
        }

        if (!ALLOWED_EVENT_TYPES.includes(eventType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event type",
            });
        }

        if (!ALLOWED_SEVERITIES.includes(severity)) {
            return res.status(400).json({
                success: false,
                message: "Invalid severity",
            });
        }

        if (
            typeof alertType !== "string" ||
            alertType.trim().length === 0 ||
            alertType.length > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid alert type",
            });
        }

        const preference = await updateNotificationPreference({
            userId,
            eventType,
            alertType: alertType.trim(),
            severity,
            emailEnabled,
        });

        return res.status(200).json({
            success: true,
            message: "Notification preference updated successfully",
            data: preference,
        });
    } catch (error) {
        console.error("Update notification preference error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update notification preference",
        });
    }
}
