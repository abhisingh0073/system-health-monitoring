"use client";

import { Server } from "lucide-react";
import type { GroupServer } from "@/types/groups";
import { formatLastSeen } from "./group-constants";

interface GroupServersTableProps {
  servers: GroupServer[];
  loading: boolean;
}

export default function GroupServersTable({
  servers,
  loading,
}: GroupServersTableProps) {
  if (loading) {
    return (
      <p className="py-8 text-sm text-[var(--text-secondary)]">
        Loading servers...
      </p>
    );
  }

  if (!servers.length) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center">
        <Server className="mx-auto h-8 w-8 text-[var(--text-secondary)]" />
        <p className="mt-3 font-medium">No servers in this group</p>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Assign a server from its General Settings.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
      <table className="w-full text-left text-sm">
        <thead className="bg-[var(--surface-secondary)]">
          <tr>
            <th className="px-4 py-3 font-medium">Server</th>
            <th className="px-4 py-3 font-medium">IP address</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Last seen</th>
          </tr>
        </thead>
        <tbody>
          {servers.map((server) => (
            <tr key={server.id} className="border-t border-[var(--border)]">
              <td className="px-4 py-3">
                <div className="font-medium">
                  {server.display_name || server.hostname}
                </div>
                {server.display_name && (
                  <div className="mt-1 text-xs text-[var(--text-secondary)]">
                    {server.hostname}
                  </div>
                )}
              </td>
              <td className="px-4 py-3">{server.ip_address || "—"}</td>
              <td className="px-4 py-3">
                <span
                  className={
                    server.status === "online"
                      ? "rounded-full bg-green-500/10 px-2.5 py-1 text-xs text-green-600"
                      : "rounded-full bg-red-500/10 px-2.5 py-1 text-xs text-red-600"
                  }
                >
                  {server.status}
                </span>
              </td>
              <td className="px-4 py-3 text-[var(--text-secondary)]">
                {formatLastSeen(server.last_seen)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}