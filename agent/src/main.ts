import dotenv from "dotenv";
import axios from "axios";

dotenv.config();
import os from "os";
import { getCPUUsage } from "./collectors/cpu/cpu";
import { getDiskUsage } from "./collectors/disk/disk";
import { getHostname } from "./collectors/hostnames/hostname";
import { getMemoryUsage } from "./collectors/memory/memory";
import { getUptime } from "./collectors/uptime/uptime";
import { connectServer, getPendingCommand, markCommandCompleted, sendMetrics, sendServices } from "./services/api-client";
import { getNetworkUsage } from "./collectors/network/network";
import { getServicesStatus } from "./collectors/services/services";
import { loadCredentials, saveCredentials } from "./services/credentials.service";

import { AGENT_VERSION } from "./config/version";
import { handleCommand } from "./services/command.service";
import { getDiagnostics, recordAgentError, recordSuccessfulMetrics } from "./collectors/diagnostics/diagnostics";



async function collectAndSendMetrics(serverId: string, agentToken: string){
    try{
        const cpuUsage = await getCPUUsage();
        const memoryUsage =  getMemoryUsage();
        const diskUsage = getDiskUsage();
        const uptimeSeconds =  getUptime();

        const {networkIn, networkOut} = getNetworkUsage();

        const services = getServicesStatus();

        const snapshot = {
            cpuUsage,
            memoryUsage,
            diskUsage,
            uptimeSeconds,
            networkIn,
            networkOut,
            services,
        };
        
        console.log(snapshot);

        const diagnostics = getDiagnostics(AGENT_VERSION);

        const response = await sendMetrics(
            agentToken,
            cpuUsage,
            memoryUsage,
            diskUsage,
            uptimeSeconds,
            networkIn,
            networkOut,
            AGENT_VERSION,
            diagnostics
        );

        recordSuccessfulMetrics();

        await sendServices(agentToken, snapshot.services);

        console.log("Metrics sent successfully");

        return response.command;

    } catch (error) {
        recordAgentError(error);

        // console.error("failsed to send metrics:", error);
        if (axios.isAxiosError(error)) {
            console.error(
                `[Metrics] Failed: ${error.response?.status} - ${
                    error.response?.data?.message || error.message
                }`
            );
        } else {
            console.error("[Metrics] Unexpected error:", error);
        }
    }
}







async function startAgent(){

    const metricsInterval = Number(process.env.METRIC_INTERVAL_SECONDS || 30) * 1000;

    try{
        console.log("System Health Monitoring Agent Started");

        const credentials = await loadCredentials();

        if(credentials){
            console.log("Existing server credentials found");

            await metricsLoop(credentials.serverId, metricsInterval, credentials.agentToken);
            return;
        }

        


        const token = process.env.ENROLLMENT_TOKEN;
    
        if(!token){
            throw new Error("Enrollment_token is not configured");
        }

        const hostname= getHostname();

        const ipAddress = Object.values(os.networkInterfaces())
              .flat()
              .find(
              (net) =>
                net &&
                net.family === "IPv4" &&
                !net.internal
            )?.address || "127.0.0.1";

        const {serverId, agentToken} = await connectServer(
            token,
            hostname,
            ipAddress,
            os.platform(),
            AGENT_VERSION,
        );

        ///// SAVING CREDENTIALS LOCALLY IN JASON FILE 
        await saveCredentials({serverId, agentToken});
        

        console.log("Agent enrolled successfully with server");

        await metricsLoop(serverId, metricsInterval, agentToken);

    } catch (error) {
        // console.error("Error starting agent:", error);
        if (axios.isAxiosError(error)) {
            console.error(
                `[Metrics] Failed: ${error.response?.status} - ${
                    error.response?.data?.message || error.message
                }`
            );
        } else {
            console.error("[Metrics] Unexpected error:", error);
        }
    }
}




async function metricsLoop(serverId: string, interval: number, agentToken: string) {
    while (true) {
        const command = await collectAndSendMetrics(serverId, agentToken);

        if(command){
            await handleCommand(command, agentToken);
        }

        await new Promise((resolve) =>
            setTimeout(resolve, interval)
        );
    }
}




// async function checkCommands(agentToken: string) {
//     try {
//         const command = await getPendingCommand(agentToken);

//         if (!command) {
//             return;
//         }

//         console.log(
//             `[Command] Received ${command.type}`
//         );

//         if (command.type === "UPDATE_AGENT") {

//             console.log(
//                 `[Command] Update requested: ${command.targetVersion}`
//             );

//             /*
//              * TEMPORARY:
//              * Do not actually update yet.
//              */
//             console.log( `[Command] Update execution will happen here` );


//             await markCommandCompleted(agentToken, command.id );

//             console.log(
//                 `[Command] Command ${command.id} completed`
//             );
//         }

//     } catch (error) {

//         if (axios.isAxiosError(error)) {
//             console.error(
//                 `[Command] Failed: ${
//                     error.response?.status
//                 } - ${
//                     error.response?.data?.message ||
//                     error.message
//                 }`
//             );
//         } else {
//             console.error(
//                 "[Command] Unexpected error:",
//                 error
//             );
//         }
//     }
// }


startAgent();

