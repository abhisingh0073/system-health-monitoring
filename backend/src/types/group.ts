export interface GroupAlertSettings {
    cpu_warning_threshold: number;
    cpu_critical_threshold: number;
    memory_warning_threshold: number;
    memory_critical_threshold: number;
    disk_warning_threshold: number;
    disk_critical_threshold: number;
    offline_timeout_seconds: number;
}

export interface CreateGroupInput {
    name: string;
    settings: GroupAlertSettings;
}

export interface CreatedGroup {
    id: string;
    user_id: string;
    name: string;
    created_at: Date;
    updated_at: Date;
    server_count: number;
    settings: GroupAlertSettings;
}