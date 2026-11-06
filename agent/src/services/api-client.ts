import axios from "axios"
import { AgentCommand, SendMetricsResponse } from "../types/command";
import { ServiceStatus } from "../collectors/services/services";
import { AgentDiagnostics } from "../types/diagnostics";

const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:3456/api"


interface EnrollmentResponse{
    serverId: string;
    agentToken: string;
}








export async function sendMetrics(
    agentToken: string,
    cpuUsage: number,
    memoryUsage: number,
    diskUsage: number,
    uptimeSeconds: number,
    networkIn: number,
    networkOut: number,
    agentVersion: string,
    diagnostics: AgentDiagnostics
): Promise<SendMetricsResponse> {

    const payload = await axios.post(
        `${API_BASE_URL}/metrics`,
        {
            cpuUsage,
            memoryUsage,
            diskUsage,
            uptimeSeconds,
            networkIn,
            networkOut,
            agentVersion,
            diagnostics,
        },
        {
            headers: {
                Authorization: `Bearer ${agentToken}`,
            },
        }
    );

    return payload.data;
}




export async function sendServices(agentToken: string, services: ServiceStatus[]): Promise<void>{
    await axios.post(`${API_BASE_URL}/services`, {services},
        { headers : {
            Authorization: `Bearer ${agentToken}`,
           },
        }
    )
}



export async function connectServer(
    token: string,
    hostname: string,
    ipAddress: string,
    osName: string,
    agentVersion: string
): Promise<EnrollmentResponse>{

    const response = await axios.post(`${API_BASE_URL}/enrollment/connect`, {
        token,
        hostname,
        ipAddress,
        osName,
        agentVersion,
    });

    return response.data.data;
}




export async function getPendingCommand(agentToken: string): Promise<AgentCommand | null> {
    const response = await axios.get(`${API_BASE_URL}/agent/commands`, 
        {
            headers: {
                Authorization: `Bearer ${agentToken}`,
            }
        }
    )

    return response.data.command ?? null;
}



export async function markCommandCompleted(
    agentToken: string,
    commandId: number
): Promise<void> {

    await axios.post(
        `${API_BASE_URL}/agent/commands/${commandId}/completed`,
        {},
        {
            headers: {
                Authorization: `Bearer ${agentToken}`,
            },
        }
    );
}



export async function markCommandFailed(
    agentToken: string,
    commandId: number,
    errorMessage: string
): Promise<void> {

    await axios.post(
        `${API_BASE_URL}/agent/commands/${commandId}/failed`,
        {
            errorMessage,
        },
        {
            headers: {
                Authorization: `Bearer ${agentToken}`,
            },
        }
    );
}