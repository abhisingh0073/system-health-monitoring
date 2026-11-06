import { api } from "@/lib/api";
import type { PaginatedResponse } from "@/types/api";
import type { Server, ServerStateResponse } from "@/types/server";

export interface ServerInventoryParams {
  q?: string;
  status?: string;
  os?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export async function getServerInventory(
  params: ServerInventoryParams = {}
): Promise<PaginatedResponse<Server[]>> {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      query.set(key, String(value));
    }
  });

  const suffix = query.toString();

  return api.get<PaginatedResponse<Server[]>>(
    `/servers${suffix ? `?${suffix}` : ""}`
  );
}




export async function updateServerDisplayName(serverId: string, displayName: string){
  return api.put(`/servers/update/${serverId}`, {displayName})
}



export async function decommissionServer(serverId: string) {
    const response = await api.put(
        `/servers/${serverId}/decommission`, {}
    );

    return response;
}


export async function deleteServer(serverId: string){
  const response = await api.delete(`/servers/${serverId}`);
  return response;
}


export async function getServerState(serverId: string): Promise<ServerStateResponse>{
  const response = await api.get<ServerStateResponse>(`/servers/${serverId}/server-state`);
  return response;
} 
