
"use client";

import { Server } from "lucide-react";

export interface GroupServer {
  id: string;
  hostname: string;
  ip_address?: string | null;
  status?: string | null;
}

interface GroupServerRowProps {
  server: GroupServer;
  selected: boolean;
  onToggle: (serverId: string) => void;
}

export default function GroupServerRow({
  server,
  selected,
  onToggle,
}: GroupServerRowProps) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition ${
        selected
          ? "border-blue-500 bg-blue-500/5"
          : "border-[var(--border)] hover:border-blue-500/50"
      }`}
    >
      <input
        type="checkbox"
        checked={selected}
        onChange={() => onToggle(server.id)}
        aria-label={`Select ${server.hostname}`}
        className="h-4 w-4 shrink-0 accent-blue-600"
      />

      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500">
        <Server size={18} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{server.hostname}</p>
        <p className="truncate text-xs text-[var(--text-secondary)]">
          {server.ip_address || "IP address unavailable"}
        </p>
      </div>

      <span className="rounded-full border border-[var(--border)] px-2 py-1 text-xs">
        {server.status || "Unknown"}
      </span>
    </label>
  );
}
