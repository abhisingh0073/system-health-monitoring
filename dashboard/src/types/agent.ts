
export interface AgentVersionUpdateResponse{
    success: boolean;
    currentAgentVersion: string;
    latestAgentVersion: string;
    updateAvailable: boolean;

}



export interface AgentUpdateEvent{
   serverId: string;
   commandId: number;
   status: "pending" | "processing" | "completed" | "failed";
   targetVersion: string;
   message?: string;
}
