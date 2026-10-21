"use client";

import { AgentUpdateEvent } from "@/types/agent";
import { Alert } from "@/types/alert";
import { EnrollmentConnectedEvent } from "@/types/enrollmentConnect";
import { ServerOfflineData } from "@/types/server";
import { ServiceStatus } from "@/types/service";
import { createContext, useContext } from "react";

export type Metrics = {
  serverId: string;
  cpuUsage: number;
  memoryUsage: number;
  diskUsage: number;
  uptimeSeconds: number;
  networkIn: number;
  networkOut: number;
  created_at: string;
};

export type LiveService = {
  service: string;
  status: ServiceStatus;
};

export type Services = {
  serverId: string;
  services: LiveService[];
};


export type SocketContextType = {
  metricsByServer: Record<string, Metrics>;
  servicesByServer: Record<string, Services>;
  offlineServers: Record<string, ServerOfflineData>;
  metricsHistoryByServer: Record<string, Metrics[]>;
  alerts: Alert[];
  agentUpdateStatus: Record<string, AgentUpdateEvent>;
  enrollmentConnected: Record<string, EnrollmentConnectedEvent>;
};

export const SocketContext = createContext<SocketContextType>({
  metricsByServer: {},
  servicesByServer: {},
  offlineServers: {},
  metricsHistoryByServer: {},
  alerts: [],
  agentUpdateStatus: {},
  enrollmentConnected: {},
});

export function useSocketData() {
  return useContext(SocketContext);
}

