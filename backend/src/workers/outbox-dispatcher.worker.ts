import "dotenv/config";
import { dispatchPendingNotifications } from "../services/notification-outbox.service";


const POLL_INTERVAL = 10_000;

let isRunning = false;
let isShuttingDown = false;



async function runDispatcher(){

    if(isRunning || isShuttingDown){
        return;
    }

    isRunning = true;

    try{
        const count = await dispatchPendingNotifications();

        if(count > 0){
            console.log(`${count} notification(s) dispatched`);
        }
    } catch(error){
        console.log("Outbox dispatcher error:", error);
    } finally{
        isRunning = false;
    }
}



console.log("outbox dispatcher started");

void runDispatcher();

const interval = setInterval(() => {
    void runDispatcher();
}, POLL_INTERVAL);




async function shutdown(){
    if(isShuttingDown) return;

    isShuttingDown = true;

    console.log("Shutting down outbox dispatcher...");

    clearInterval(interval);

    while(isRunning){
        await new Promise(resolve => setTimeout(resolve, 100))
    }

    console.log("Outbox dispatcher stopped");

    process.exit(0);
}





process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
