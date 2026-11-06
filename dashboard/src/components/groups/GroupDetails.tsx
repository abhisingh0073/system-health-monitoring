"use client";

import { Settings2 } from "lucide-react";
import type { GroupServer, ServerGroup } from "@/types/groups";
import GroupServersTable from "./GroupServerTable";

interface GroupDetailsProps {
  group: ServerGroup;
  servers: GroupServer[];
  loading: boolean;
}

interface StatProps {
  label: string;
  value: number;
  tone?: "green" | "red";
}

interface SettingProps {
  label: string;
  value: string;
}

export default function GroupDetails({
  group,
  servers,
  loading,
}: GroupDetailsProps) {
  const online = servers.filter((s) => s.status === "online").length;
  const offline = servers.filter((s) => s.status === "offline").length;
  const settings = group.settings;

  return (
    <section className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Servers in group" value={servers.length} />
        <Stat label="Online" value={online} tone="green" />
        <Stat label="Offline" value={offline} tone="red" />
      </div>

      <div className="flex items-center gap-2">
        <Settings2 className="h-5 w-5" />
        <h2 className="text-lg font-semibold">Group alert settings</h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Setting
          label="CPU warning / critical"
          value={`${settings?.cpu_warning_threshold ?? "—"}% / ${
            settings?.cpu_critical_threshold ?? "—"
          }%`}
        />
        <Setting
          label="Memory warning / critical"
          value={`${settings?.memory_warning_threshold ?? "—"}% / ${
            settings?.memory_critical_threshold ?? "—"
          }%`}
        />
        <Setting
          label="Disk warning / critical"
          value={`${settings?.disk_warning_threshold ?? "—"}% / ${
            settings?.disk_critical_threshold ?? "—"
          }%`}
        />
        <Setting
          label="Offline timeout"
          value={`${settings?.offline_timeout_seconds ?? "—"} seconds`}
        />
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Servers</h2>
        <GroupServersTable servers={servers} loading={loading} />
      </div>
    </section>
  );
}

function Stat({ label, value, tone }: StatProps) {
  const color =
    tone === "green"
      ? "text-green-600"
      : tone === "red"
      ? "text-red-600"
      : "";

  return (
    <div className="rounded-xl border border-[var(--border)] p-4">
      <p className="text-sm text-[var(--text-secondary)]">{label}</p>
      <p className={`mt-2 text-2xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}

function Setting({ label, value }: SettingProps) {
  return (
    <div className="rounded-lg border border-[var(--border)] p-4">
      <p className="text-sm text-[var(--text-secondary)]">{label}</p>
      <p className="mt-2 font-semibold">{value}</p>
    </div>
  );
}