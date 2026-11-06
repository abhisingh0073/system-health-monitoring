"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordAgentError = recordAgentError;
exports.recordSuccessfulMetrics = recordSuccessfulMetrics;
exports.getDiagnostics = getDiagnostics;
let agentStartedAt = Date.now();
let lastError = null;
let errorCount = 0;
let lastSuccessfulMetricsAt = null;
function recordAgentError(error) {
    lastError =
        error instanceof Error ? error.message : String(error);
    errorCount++;
}
function recordSuccessfulMetrics() {
    lastSuccessfulMetricsAt = new Date().toISOString();
}
function getDiagnostics(agentVersion) {
    return {
        agent_status: "running",
        agent_version: agentVersion,
        agent_uptime_seconds: Math.floor((Date.now() - agentStartedAt) / 1000),
        last_heartbeat: new Date().toISOString(),
        last_successful_metrics_at: lastSuccessfulMetricsAt,
        last_error: lastError,
        error_count: errorCount,
    };
}
