
import type { Server } from "@/types/server";
import { StatusBadge } from "@/components/StatusBadge";
import { MetricBar } from "@/components/MetricBar";
import { Monitor, Clock, Globe, Cpu, Settings, Check, Pencil, X, Archive } from "lucide-react";
import { formatLastSeen, formatUptime } from "@/services/utils";
import { LatestMetric, } from "@/types/metrics";
import { use, useEffect, useState } from "react";
import { decommissionServer, updateServerDisplayName } from "@/services/server-inventory.service";

interface ServerCardProps {
  server: Server;
  latestMetric?: LatestMetric | null;
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof Monitor; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <Icon size={14} className="text-[var(--text-muted)] shrink-0" />
      <span className="text-xs text-[var(--text-secondary)] w-20 shrink-0">{label}</span>
      <span className="text-xs font-mono text-[var(--text-primary)]">{value}</span>
    </div>
  );
}

export function ServerCard({ server, latestMetric }: ServerCardProps) {

const [name, setName] = useState(server.display_name?.trim() || server.hostname);
const [draftName, setDraftName] = useState(name);
const [isEdit, setIsEdit] = useState(false);
const [loading, setLoading] = useState(false);
const [error, setError] = useState("");

const [isDecommissioning, setIsDecommissioning] = useState(false);
const [decommissionError, setDecommissionError] = useState("");



const handleDecommission = async () => {
    const confirmed = window.confirm(
        `Decommission "${name}"? The agent will lose access, and the server's historical data will be preserved.`
    );

    if (!confirmed) return;

    try {
        setIsDecommissioning(true);
        setDecommissionError("");

        await decommissionServer(server.id);

        // Refresh the inventory after successful decommissioning.
        window.location.reload();
        
    } catch (error) {
        console.error("Failed to decommission server:", error);
        setDecommissionError("Failed to decommission server. Please try again.");
    } finally {
        setIsDecommissioning(false);
    }
};




const startEditing = () => {
  setDraftName(name);
  setError("");
  setIsEdit(true);
};
  
const cancelEditing = () => {
  setDraftName(name);
  setError("");
  setIsEdit(false);
};
  
const handleSave = async () => {
const trimmedName = draftName.trim();
  
if (!trimmedName) {
  setError("Server name cannot be empty.");
  return;
}
  
if (trimmedName.length > 100) {
  setError("Server name cannot exceed 100 characters.");
  return;
}
  
if (trimmedName === name) {
  setIsEdit(false);
  setError("");
  return;
}
  
try {
  setLoading(true);
  setError("");
  
  await updateServerDisplayName(server.id, trimmedName);
  
  setName(trimmedName);
  setIsEdit(false);
  
} catch(err) {
  setError("Failed to update server name. Please try again.");
  console.log("failed to load the server ", err);
} finally {
  setLoading(false);
}
};


return (
  <div>
    <div
      className="rounded-lg p-6"
      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
    >
    <div className="flex items-start justify-between mb-6">

    {isEdit ? (
      <div className="space-y-2">
        <input
          autoFocus
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          maxLength={100}
          disabled={loading}
          aria-label="Server display name"
          className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter") void handleSave();
            if (e.key === "Escape") cancelEditing();
          }}
        />
  
    <div className="flex items-center gap-2">
      <button
        onClick={() => void handleSave()}
        disabled={loading}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm"
      >
        <Check size={14} />
        {loading ? "Saving..." : "Save"}
      </button>
  
      <button
        onClick={cancelEditing}
        disabled={loading}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm"
      >
        <X size={14} />
        Cancel
      </button>
    </div>

    {error && (
      <p role="alert" className="text-sm text-red-500">
        {error}
      </p>
    )}
  </div>

) : (
  <div>
    <div className="flex items-center gap-2">
      <h1 className="text-xl font-semibold text-[var(--text-primary)]">
        {name}
      </h1>

      <button
        onClick={startEditing}
        aria-label="Edit server display name"
        title="Edit server name"
        className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-2)]"
      >
        <Pencil size={14} />
      </button>
    </div>

    <p className="text-sm font-mono text-[var(--text-secondary)]">
      {server.hostname}
    </p>

    <p className="mt-0.5 text-sm text-[var(--text-muted)]">
      {server.os_name}
    </p>
  </div>

)}

<StatusBadge status={server.status} />
    </div>

       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         {/* Server info */}
         <div className="space-y-3">
           <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)] mb-3">
             Server Info
           </p>
           <InfoRow icon={Globe} label="IP Address" value={server.ip_address} />
           <InfoRow icon={Monitor} label="OS" value={server.os_name} />
           <InfoRow
            icon={Clock}
            label="Last Seen"
            value={formatLastSeen(server.last_seen)}
          />
          <InfoRow icon={Settings} label="Agent Version" value={server.agent_version}/>
          {latestMetric && (
            <InfoRow
              icon={Cpu}
              label="Uptime"
               value={
                  latestMetric.uptime_seconds !== undefined
                    ? formatUptime(latestMetric.uptime_seconds)
                    : "—"
                }
            />
          )}
        </div>

        {/* Latest metrics */}
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)] mb-3">
            Current Metrics
          </p>
          <div className="space-y-3">
            <MetricBar label="CPU" value={latestMetric?.cpu_usage} />
            <MetricBar label="Memory" value={latestMetric?.memory_usage} />
            <MetricBar label="Disk" value={latestMetric?.disk_usage} />
          </div>
        </div>
      </div>
    </div>




  <div className="mt-6 border-t border-[var(--border)] pt-4">
      <button
          onClick={() => void handleDecommission()}
          disabled={isDecommissioning || loading}
          className="inline-flex items-center gap-2 rounded-md border border-red-500/40 px-3 py-2 text-sm text-red-500 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
      >
          <Archive size={15} />
          {isDecommissioning ? "Decommissioning..." : "Decommission server"}
      </button>
  
      {decommissionError && (
          <p role="alert" className="mt-2 text-sm text-red-500">
              {decommissionError}
          </p>
      )}
  </div>
</div>

 
  );
}

