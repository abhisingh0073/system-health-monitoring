

export const DEFAULT_SETTINGS: GroupSettings = {
  cpu_warning_threshold: 80,
  cpu_critical_threshold: 95,
  memory_warning_threshold: 80,
  memory_critical_threshold: 95,
  disk_warning_threshold: 85,
  disk_critical_threshold: 95,
  offline_timeout_seconds: 120,
};



export interface GroupSettings {
  cpu_warning_threshold: number;
  cpu_critical_threshold: number;
  memory_warning_threshold: number;
  memory_critical_threshold: number;
  disk_warning_threshold: number;
  disk_critical_threshold: number;
  offline_timeout_seconds: number;
}

export interface ServerGroup {
  id: string;
  name: string;
  server_count?: number;
  created_at?: string;
  settings: GroupSettings;
}

export interface GroupServer {
  id: string;
  hostname: string;
  display_name?: string | null;
  ip_address?: string | null;
  status?: string | null;
  last_seen?: string | null;
}


export interface AvailableServer {
  id: string;
  hostname: string;
  ip_address?: string;
  status?: string;
}

export interface GroupsResponse {
   groups: ServerGroup[]; 
  }
  


  export interface GroupDetailsResponse {
  success: boolean;
  message?: string;
  group: ServerGroup;
  servers: GroupServer[];
}


export interface AvailableServersResponse{
  success: boolean;
  message: string;
  servers: GroupServer[];
}



export interface BackendResponse{
  success?: boolean;
  message?: string;
}
