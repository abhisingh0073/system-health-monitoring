

export interface AgentCommand{
    id: number;
    type: "UPDATE_AGENT";
    targetVersion: string;
}


export interface SendMetricsResponse{
    success:boolean;
    metricsId: number;
    command: AgentCommand | null;
}