import { api } from "@/lib/api";

export interface MaintenanceWindow {
  id: string;
  server_id: string;
  started_at: string;
  ends_at: string;
  reason: string | null;
  created_at: string;
  window_status: "active" | "upcoming";
}

export interface ScheduleMaintenanceInput {
  startedAt: string;
  endsAt: string;
  reason: string | null;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export async function scheduleMaintenance( serverId: string, payload: ScheduleMaintenanceInput) {
  const response = await api.post<ApiResponse<MaintenanceWindow>>(
    `/servers/${serverId}/maintenance`,
    payload
  );

  return response.data;
}


export async function getMaintenanceWindows(serverId: string): Promise<MaintenanceWindow[]> {
  const response = await api.get<ApiResponse<MaintenanceWindow[]>>(
    `/servers/${serverId}/maintenance`
  );

  return response.data;
}


export async function cancelMaintenance( serverId: string, maintenanceId: string) {
  const response = await api.delete<ApiResponse<null>>(
    `/servers/${serverId}/maintenance/${maintenanceId}`
  );

  return response.data;
}
