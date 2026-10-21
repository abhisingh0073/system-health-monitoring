
import { api } from "./api";

export interface ServerService {
  id: number;
  server_id: string;
  service_name: string;
  status: string;
  load_state: string;
  active_state: string;
  sub_state: string;
  is_monitored: boolean;
  expected_state: string;
  first_seen_at: string;
  last_seen_at: string;
  last_state_change_at: string | null;
  last_checked: string | null;
}

interface ServicesResponse {
  success: boolean;
  count: number;
  data: ServerService[];
}

interface UpdateMonitoringResponse {
  success: boolean;
  message: string;
  data: Pick<
    ServerService,
    | "id"
    | "server_id"
    | "service_name"
    | "status"
    | "is_monitored"
    | "expected_state"
  >;
}



export async function getAllServerServices(
  serverId: string
): Promise<ServerService[]> {
  const response = await api.get<ServicesResponse>(
    `/services/${serverId}/getAllServices`
  );

  return response.data;
}



export async function updateServiceMonitoring(
  serverId: string,
  serviceId: number,
  isMonitored: boolean
) {
  const response = await api.patch<UpdateMonitoringResponse>(
    `/services/${serverId}/services/${serviceId}/monitoring`,
    { is_monitored: isMonitored }
  );

  return response.data;
}
