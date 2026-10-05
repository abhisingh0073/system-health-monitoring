interface MetricsPayload {
    serverId: string;
    cpuUsage: number;
    memoryUsage: number;
    diskUsage: number;
    uptimeSeconds: number;
}


export interface AgentCommand{
    id: number;
    type: "UPDATE_AGENT";
    targetVersion: string;
}

export interface SendMetricsResponse{
    success: boolean;
    metricsId: number;
    command: AgentCommand | null;
}