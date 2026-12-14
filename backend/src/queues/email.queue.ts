import { Queue } from "bullmq";
import { redisConnection } from "../config/redis";

export interface EmailJobData{
    outboxId?: number;
    to: string;
    subject: string;
    message: string;
}


export const emailQueue = new Queue<EmailJobData>(
    "email-notifications",
    {
        connection: redisConnection,
        defaultJobOptions: {
            attempts: 3,
            backoff: {
                type: "exponential",
                delay: 5000,
            },
            removeOnComplete: 100,
            removeOnFail: 500,
        }
    }
);
