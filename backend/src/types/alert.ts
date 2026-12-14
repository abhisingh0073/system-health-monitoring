const ALERT_TYPE_MAP: Record<string, string> = {
    HIGH_CPU: "cpu",
    HIGH_MEMORY: "memory",
    HIGH_DISK: "disk",
    SERVER_OFFLINE: "offline",
    SERVICE_FAILURE: "service",
};

export function normalizeAlertType(alertType: string): string {
    return ALERT_TYPE_MAP[alertType] ?? alertType;
}
