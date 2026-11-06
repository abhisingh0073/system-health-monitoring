let agentStartedAt = Date.now();

let lastError: string | null = null;
let errorCount = 0;
let lastSuccessfulMetricsAt: string | null = null;

export function recordAgentError(error: unknown) {
    lastError =
        error instanceof Error ? error.message : String(error);

    errorCount++;
}

export function recordSuccessfulMetrics() {
    lastSuccessfulMetricsAt = new Date().toISOString();
}

export function getDiagnostics(agentVersion: string) {
    return {
        agent_status: "running" as const,
        agent_version: agentVersion,
        agent_uptime_seconds: Math.floor(
            (Date.now() - agentStartedAt) / 1000
        ),
        last_heartbeat: new Date().toISOString(),
        last_successful_metrics_at: lastSuccessfulMetricsAt,
        last_error: lastError,
        error_count: errorCount,
    };
}