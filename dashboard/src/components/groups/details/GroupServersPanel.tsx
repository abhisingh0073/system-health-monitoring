
"use client";

import { Plus, Trash2 } from "lucide-react";
import GroupServerRow from "./GroupServerRow";
import type { GroupServer } from "./GroupServerRow";

interface GroupServersPanelProps {
  servers: GroupServer[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onRemove: () => void;
  onAddServerClick: () => void;
  removing: boolean;
}

export default function GroupServersPanel({
  servers,
  selectedIds,
  onToggle,
  onToggleAll,
  onRemove,
  onAddServerClick,
  removing,
}: GroupServersPanelProps) {
  const allSelected =
    servers.length > 0 &&
    servers.every((server) => selectedIds.includes(server.id));

  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] p-4 sm:p-5">
        <div>
          <h2 className="font-semibold">Group Servers</h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {servers.length} assigned {servers.length === 1 ? "server" : "servers"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRemove}
            disabled={selectedIds.length === 0 || removing}
            className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-600 hover:bg-red-500/5 disabled:opacity-40"
          >
            <Trash2 size={16} />
            {removing ? "Removing..." : `${selectedIds.length} Remove`}
          </button>

          <button
            type="button"
            onClick={onAddServerClick}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Plus size={16} />
            Add Server
          </button>
        </div>
      </div>

      <div className="border-b border-[var(--border)] px-4 py-3 sm:px-5">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={onToggleAll}
            className="h-4 w-4 accent-blue-600"
          />
          Select All
        </label>
      </div>

      <div className="space-y-2 p-4 sm:p-5">
        {servers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] px-4 py-10 text-center">
            <p className="font-medium">No servers assigned</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Use Add Server to assign an existing server to this group.
            </p>
          </div>
        ) : (
          servers.map((server) => (
            <GroupServerRow
              key={server.id}
              server={server}
              selected={selectedIds.includes(server.id)}
              onToggle={onToggle}
            />
          ))
        )}
      </div>
    </section>
  );
}
