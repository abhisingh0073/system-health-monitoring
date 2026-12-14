import { pool } from "../db";

export interface NotificationPreferenceInput{
    userId: string;
    eventType: "ALERT_CREATED" | "ALERT_RESOLVED";
    alertType: string;
    severity: string;
    emailEnabled: boolean;
}



export async function isEmailNotificationEnabled({
     userId,
    eventType,
    alertType,
    severity,
}: {
    userId: string;
    eventType: "ALERT_CREATED" | "ALERT_RESOLVED";
    alertType: string;
    severity: string;
}): Promise<boolean> {

    const result = await pool.query(
        `
        SELECT email_enabled
        FROM notification_preferences
        WHERE user_id = $1
          AND event_type = $2
          AND alert_type = $3
          AND severity = $4
        LIMIT 1
        `,
        [userId, eventType, alertType, severity]
    );


    if(result.rows.length === 0){
        return true;
    }

    return result.rows[0].email_enabled;
}



export async function updateNotificationPreference({
    userId,
    eventType,
    alertType,
    severity,
    emailEnabled,
}: NotificationPreferenceInput){

    const result = await pool.query(
        `
        INSERT INTO notification_preferences (
            user_id,
            event_type,
            alert_type,
            severity,
            email_enabled
        )
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (
            user_id,
            event_type,
            alert_type,
            severity
        )
        DO UPDATE SET
            email_enabled = EXCLUDED.email_enabled,
            updated_at = NOW()
        RETURNING *
        `,
        [
            userId,
            eventType,
            alertType,
            severity,
            emailEnabled,
        ]
    );


    return result.rows[0];
}



export async function getUserNotificationPreferences(userId: string){
    const result = await pool.query(
        `
        SELECT
            event_type,
            alert_type,
            severity,
            email_enabled,
            created_at,
            updated_at
        FROM notification_preferences
        WHERE user_id = $1
        ORDER BY event_type, alert_type, severity
        `,
        [userId]
    );

    return result.rows;
}
