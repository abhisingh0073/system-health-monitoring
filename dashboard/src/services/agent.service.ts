import { api } from "@/lib/api";
import {  AgentVersionUpdateResponse } from "@/types/agent";


export async function getAgentVersionUpdate(serverId: string) {
  return api.get<AgentVersionUpdateResponse>(
    `/agent/releases/latest?serverId=${serverId}`,
  );
}

// export async function getAgentUpdateStatus(serverId: string) {
//     return api.get(`/agent/releases/status?serverId=${serverId}`
//     );
// }


export async function updateAgentVersion(serverId: string){
  return api.post("/agent/releases/update", {serverId});
}