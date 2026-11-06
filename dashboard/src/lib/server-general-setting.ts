import { api } from "./api";


export type Environment =
    | "Production"
    | "Staging"
    | "Development";

export interface ServerMetadata {
    id: string;
    hostname: string;
    ip_address: string;
    os_name: string | null;
    agent_version: string | null;
    display_name: string | null;
    description: string | null;
    environment: Environment | null;
    tags: string[];
    status: string;
    lifecycle_status: "active" | "decommissioned";
    last_seen: string | null;
    created_at: string;
}

export interface GeneralSettingsMetadataResponse {
    success: boolean;
    data: ServerMetadata;
}

export async function getMetaDataGeneralSetting(serverId: string): Promise<ServerMetadata> {
    const response = await api.get<GeneralSettingsMetadataResponse>(
            `/servers/${serverId}/general-settings-metadata`
        );

    return response.data;
}





export async function updateMetaDataGeneralSetting(
    serverId: string,
    payload: {
        display_name: string | null;
        description: string | null;
        environment: Environment | null;
        tags: string[];
    }
): Promise<ServerMetadata> {
    const response =
        await api.put<GeneralSettingsMetadataResponse>(
            `/servers/${serverId}/general-settings-metadata`,
            payload
        );

    return response.data;
}

