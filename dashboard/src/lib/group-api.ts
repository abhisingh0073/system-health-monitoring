
import { api } from "@/lib/api";
import type { AvailableServersResponse, BackendResponse, GroupDetailsResponse, GroupSettings, GroupsResponse, ServerGroup } from "@/types/groups";

export async function fetchGroups(): Promise<ServerGroup[]> {
  const response = await api.get<GroupsResponse>("/groups/server-groups");
  return response.groups ?? [];
}

export async function createServerGroup(name: string, settings: GroupSettings): Promise<ServerGroup> {
  const response = await api.post<{ group: ServerGroup }>("/groups/create-server-group", { name, settings });
  return response.group;
}


export async function createNewGroupFromAddServer(name: string){
  const response = await api.post<{
    success: boolean;
    message: string;
    data: {
      id: string;
      name: string;
    };
  }>("/groups/create-server-group-for-addserver", {serverName: name});
  return response;
}

export async function deleteSelectedGroup(groupIds: string[]){
  return await api.delete(`/groups/group-delete`, { groupIds });
}

export function fetchGroupDetails(groupId: string): Promise<GroupDetailsResponse> {
  return api.get<GroupDetailsResponse>(`/groups/${encodeURIComponent(groupId)}/group-detail`);
}


export function saveGroupDetails(groupId: string, name: string, settings: GroupSettings): Promise<GroupDetailsResponse>{
  return api.put<GroupDetailsResponse>(`/groups/${encodeURIComponent(groupId)}/update-group`,{name, settings} )
}



export function getAvailableServers(): Promise<AvailableServersResponse>{
  return api.get<AvailableServersResponse>("/groups/get-available-server");
}



export async function addServers(groupId: string, servers: string[]): Promise<void>{
   await api.put<void>(`/groups/${encodeURIComponent(groupId)}/add-server`, {servers});

}


export async function removeServersFromGroup(groupId: string, servers: string[]): Promise<void>{
  await api.delete<void>(`/groups/${encodeURIComponent(groupId)}/remove-server`, {servers});
}
