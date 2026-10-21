// import { serverService } from "@/services/server.service";
import { cookies } from "next/headers";
import { StatCard } from "@/components/StatCard";
import { ServerTable } from "@/components/ServerTable";
import type { Server } from "@/types/server";
import { getAllServers } from "@/services/server.service";
import { LiveOverview } from "@/components/LiveOverview";



async function getServers(): Promise<Server[]> {
  try {
    const response = await getAllServers();
    return response.data;
  
  } catch (error) {
    console.error("Failed to get servers:", error);
    return [];
  }
}


export default async function OverviewPage() {

  const [servers] = await Promise.all([
    getServers(),
  ])

  return (
    <div className="space-y-8">

      <div>
        <h2>
          Live Metrics
        </h2>
        
        <LiveOverview servers={servers} />
      </div>
    </div>
  );
}
