
import { api } from "@/lib/api";

export type NotificationEventType =
    | "ALERT_CREATED"
    | "ALERT_RESOLVED";

export interface NotificationPreference {
    event_type: NotificationEventType;
    alert_type: string;
    severity: string;
    email_enabled: boolean;
}

interface PreferencesResponse {
    success: boolean;
    data: NotificationPreference[];
}

interface UpdatePreferenceResponse {
    success: boolean;
    message: string;
    data: NotificationPreference;
}

export interface UpdatePreferenceInput {
    eventType: NotificationEventType;
    alertType: string;
    severity: string;
    emailEnabled: boolean;
}

export async function getNotificationPreferences(): Promise<
    NotificationPreference[]
> {
    const response = await api.get<PreferencesResponse>(
        "/notifications/preferences"
    );
    return response.data;
}




export async function updateNotificationPreference(
    input: UpdatePreferenceInput
): Promise<NotificationPreference> {
    const response = await api.put<UpdatePreferenceResponse>(
        "/notifications/preferences",
        input
    );

    return response.data;
}
