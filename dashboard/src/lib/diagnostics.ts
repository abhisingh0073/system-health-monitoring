import { api } from "./api";

export interface AgentDiagnosticsType {
    server_id: string;
    agent_status: "running" | "error" | "unknown";
    agent_version: string | null;
    agent_uptime_seconds: number | null;
    last_heartbeat: string | null;
    last_successful_metrics_at: string | null;
    last_error: string | null;
    error_count: number;
    created_at: string;
    updated_at: string;
}

interface AgentDiagnosticsResponse {
    success: boolean;
    data: AgentDiagnosticsType;
}

export async function getAgentDiagnostics(serverId: string): Promise<AgentDiagnosticsType> {
    const response = await api.get<AgentDiagnosticsResponse>(
        `/servers/${serverId}/diagnostics`
    );

    return response.data;
}