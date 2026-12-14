import { Worker } from "bullmq";
import { EmailJobData } from "../queues/email.queue";
import { redisConnection } from "../config/redis";
import { sendEmail } from "../services/email.service";
import { pool } from "../db";

const worker = new Worker<EmailJobData>(
    "email-notifications",
    async (job) => {
        console.log("Processing email job: ", job.id);

        await sendEmail({
            to: job.data.to,
            subject: job.data.subject,
            message: job.data.message,
        });


        if(job.data.outboxId != null){
            await pool.query(
             `UPDATE notification_outbox
              SET status = 'sent',
                  processed_at = NOW(),
                  locked_at = NULL,
                  last_error = NULL
              WHERE id = $1
                AND status = 'processing'
             `, [job.data.outboxId]
            );

              console.log(
                `Outbox notification ${job.data.outboxId} marked as sent`
            );

        } else{
            console.log("Standalone test email sent successfully");
        }


    },
    {
        connection: redisConnection,
        concurrency: 5,
    }
);


worker.on("ready", () => {
    console.log("Email worker connected to Redis");
});


worker.on("completed", (job) => {
    console.log(`Email job ${job.id} completed`);
});



worker.on("failed", async (job, error) => {
    console.error(`Email job ${job?.id} failed:`, error.message);

    if (!job || job.data.outboxId == null) return;

    const maxAttempts = job.opts.attempts ?? 1;

    /////marking permanently status failed
    if(job.attemptsMade >= maxAttempts){
        try{
            await pool.query(
                `UPDATE notification_outbox
                SET
                   status = 'failed',
                   locked_at = NULL,
                   last_error = $2
                WHERE id = $1
                 AND status <> 'sent'
                `, [job.data.outboxId, error.message]
            );

             console.log(
                    `Outbox notification ${job.data.outboxId} marked as failed`
                );

        } catch(dbError){
            console.error("Failed to update outbox failure status:", dbError);
        }
    }
});




worker.on("error", (error) => {
    console.error("Email worker error:", error);
});

console.log("Email worker started");
