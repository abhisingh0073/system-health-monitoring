
import { api } from "@/lib/api";

export interface AlertSettings {
  cpu_warning_threshold: number;
  cpu_critical_threshold: number;
  memory_warning_threshold: number;
  memory_critical_threshold: number;
  disk_warning_threshold: number;
  disk_critical_threshold: number;
  offline_timeout_seconds: number;
}

const DEFAULT_SETTINGS: AlertSettings = {
  cpu_warning_threshold: 80,
  cpu_critical_threshold: 95,
  memory_warning_threshold: 80,
  memory_critical_threshold: 95,
  disk_warning_threshold: 85,
  disk_critical_threshold: 95,
  offline_timeout_seconds: 120,
};

function unwrapSettings(response: unknown): AlertSettings {
  const payload = response as {
    settings?: AlertSettings;
    data?: AlertSettings;
  };

  // Supports either a raw settings object or a wrapped API response.
  const settings =
    payload?.settings ??
    payload?.data ??
    (response as AlertSettings);

  return {
    cpu_warning_threshold: Number(settings.cpu_warning_threshold),
    cpu_critical_threshold: Number(settings.cpu_critical_threshold),
    memory_warning_threshold: Number(settings.memory_warning_threshold),
    memory_critical_threshold: Number(settings.memory_critical_threshold),
    disk_warning_threshold: Number(settings.disk_warning_threshold),
    disk_critical_threshold: Number(settings.disk_critical_threshold),
    offline_timeout_seconds: Number(settings.offline_timeout_seconds),
  };
}

export async function getAlertSettings(
  serverId: string
): Promise<AlertSettings> {
  const response = await api.get<unknown>(
    `/servers/${encodeURIComponent(serverId)}/alert-settings`
  );

  const settings = unwrapSettings(response);

  // Protect against malformed API responses.
  if (
    Object.values(settings).some((value) => !Number.isFinite(value))
  ) {
    throw new Error("The server returned invalid alert settings.");
  }

  return settings;
}

export async function saveAlertSettings(
  serverId: string,
  settings: AlertSettings
): Promise<AlertSettings> {
  const response = await api.put<unknown>(
    `/servers/${encodeURIComponent(serverId)}/alert-settings`,
    settings
  );

  return unwrapSettings(response);
}

export { DEFAULT_SETTINGS };
