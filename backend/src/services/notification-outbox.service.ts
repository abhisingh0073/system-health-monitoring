import "dotenv/config";
import { pool } from "../db";
import { emailQueue } from "../queues/email.queue";
import { isEmailNotificationEnabled } from "./notification-preference.service";
import { normalizeAlertType } from "../types/alert";

const BATCH_SIZE = 20;

interface AlertPayload {
    alert_id: number;
    server_id: string;
    alert_type: string;
    severity: string;
    message: string;
    service_name: string | null;
    triggered_at: string;
}





export async function dispatchPendingNotifications() {
    const client = await pool.connect();

    let notifications: any[] = [];

    try {
        await client.query("BEGIN");

        const result = await client.query(
            `
            WITH candidates AS (
                SELECT id
                FROM notification_outbox
                WHERE status = 'pending'
                    OR (
                        status = 'processing'
                        AND locked_at < NOW() - INTERVAL '2 minutes'
                    )
                ORDER BY created_at
                LIMIT $1
                FOR UPDATE SKIP LOCKED
            )
            UPDATE notification_outbox AS n
            SET
                status = 'processing',
                locked_at = NOW(),
                attempts = attempts + 1
            FROM candidates
            WHERE n.id = candidates.id
            RETURNING n.*
            `,
            [BATCH_SIZE]
        );

        notifications = result.rows;

        await client.query("COMMIT");
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }



    for (const notification of notifications) {
        try {

            const userResult = await pool.query(
                `SELECT email FROM users WHERE id = $1`,
                [notification.user_id]
            );

            const userEmail = userResult.rows[0]?.email;

            const payload = notification.payload as AlertPayload;

            const isEnabled = await isEmailNotificationEnabled({
                userId: notification.user_id,
                eventType: notification.event_type,
                alertType: normalizeAlertType(payload.alert_type),
                severity: payload.severity,
            });


            const email =
                process.env.NODE_ENV === "development" &&
                process.env.NOTIFICATION_TEST_EMAIL
                    ? process.env.NOTIFICATION_TEST_EMAIL
                    : userEmail;

            if (!email) {
                throw new Error(
                    `Email not found for user ${notification.user_id}`
                );
            }


            //============ if not enabled =====================================
            if(!isEnabled){
                await pool.query(
                    `
                    UPDATE notification_outbox
                    SET
                        status = 'skipped',
                        processed_at = NOW(),
                        locked_at = NULL,
                        last_error = NULL
                    WHERE id = $1
                      AND status = 'processing'
                    `,
                    [notification.id]
                );

                console.log(
                    `Notification ${notification.id} skipped: user preference disabled`
                );

                continue;
            }

            const subject =
                `[${payload.severity.toUpperCase()}] ${payload.alert_type} Alert`;

            const message = `
                System Health Monitor Alert

                Alert ID: ${payload.alert_id}
                Server ID: ${payload.server_id}
                Alert Type: ${payload.alert_type}
                Severity: ${payload.severity}
                Service: ${payload.service_name ?? "N/A"}

                Message:
                ${payload.message}

                Triggered At: ${payload.triggered_at}
            `.trim();


//=============adding messages in the queue=======================================================================
            await emailQueue.add(
                "email-notifications",
                {
                    outboxId: notification.id,
                    to: email,
                    subject,
                    message,
                },
                {
                    // jobId: `outbox-${notification.id}`,
                    jobId: `outbox-${notification.id}`,
                }
            );

            console.log(
                `Notification ${notification.id} queued successfully`
            );
        } catch (error) {
            const errorMessage =
                error instanceof Error
                    ? error.message
                    : "Unknown dispatch error";

            console.error(
                `Notification ${notification.id} dispatch failed:`,
                errorMessage
            );

            await pool.query(
                `
                UPDATE notification_outbox
                SET
                    status = 'pending',
                    locked_at = NULL,
                    last_error = $2
                WHERE id = $1
                  AND status = 'processing'
                `,
                [notification.id, errorMessage]
            );
        }
    }

    return notifications.length;
}
