export interface AgentDiagnostics {
    agent_status: "running" | "error";
    agent_version: string;
    agent_uptime_seconds: number;
    last_heartbeat: string;
    last_successful_metrics_at: string | null;
    last_error: string | null;
    error_count: number;
}