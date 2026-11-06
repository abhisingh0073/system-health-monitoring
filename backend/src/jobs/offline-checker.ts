
import dotenv from "dotenv";
dotenv.config();

import { offlineCheck } from "../services/offline-checker.service";

export function startOfflineChecker() {
    const intervalTime =
        Number(process.env.OFFLINE_CHECK_INTERVAL_SECONDS || "10") * 1000;

    let isRunning = false;

    setInterval(async () => {
        if (isRunning) return;

        isRunning = true;

        try {
            const count = await offlineCheck();

            if (count && count > 0) {
                console.log(`${count} servers marked offline`);
            }
        } finally {
            isRunning = false;
        }
        
    }, intervalTime);
}
