import Link from "next/link";
import { ArrowLeft, Folder} from "lucide-react";
import { getServerById, getServerMetrics, getServerServices } from "@/services/server.service";
import type { AggregatedMetric } from "@/types/metrics";
import type { Server } from "@/types/server";
import type { Service } from "@/types/service";
import { notFound } from "next/navigation";
import LiveServerDetail from "@/components/LiveServerDetail";
import AgentUpdateButton from "@/components/AgentUpdateButton";
import AgentDiagnostics from "@/components/servers/AgentDiagnostics";
import SettingTriggerButton from "@/components/setting/SettingTrigger";

async function getData(
  id: string
): Promise<{ server: Server; metrics: AggregatedMetric[]; services: Service[] } | null> {
  try {
    const [serverResponse, metricsResponse, servicesResponse] = await Promise.all([
      getServerById(id),
      getServerMetrics(id, "24h"),
      getServerServices(id).catch(() => ({ data: [] as Service[] })),
    ]);

    return {
      server: serverResponse.data,
      metrics: metricsResponse.data,
      services: servicesResponse.data,
    };
  } catch(error) {
    console.error("Failed to load server:", error);
    return null;
  }
}

export default async function ServerDetailPage({params}: {
  params: Promise<{ id: string }>;
}) {

  const { id } = await params;
  const data = await getData(id);

  if (!data) {
    notFound();
  }

  const { server, metrics, services } = data;


  return (
    <div className="space-y-6">
      <div className="flex justify-between">
        {/* Back link */}

        <Link
          href="/servers"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft size={12} />
          Back to Servers
        </Link>

        <div className="flex gap-2">
          {server.group_name && (
              <Link
              href={`/groups/${server.group_id}`}
              >
              <span className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm border-[var(--border)] ">
                <Folder size={15} />
                {server.group_name}
              </span>

              </Link>
          )}

          <AgentUpdateButton serverId={id} />
          <SettingTriggerButton serverId={id}/>
        </div>


      </div>




      <div>
  <p className="text-sm text-[var(--text-secondary)]">
    Server Group
  </p>

  {server.group_name ? (
    <span className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm">
      <Folder size={15} />
      {server.group_name}
    </span>
  ) : (
    <span className="text-sm text-[var(--text-secondary)]">
      Not assigned to any group
    </span>
  )}
</div>


      <LiveServerDetail
        server={server}
        metrics={metrics}
        services={services}
      />

      <AgentDiagnostics serverId={id}/>
    </div>
  );
}
