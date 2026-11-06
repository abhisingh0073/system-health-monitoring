
"use client";

import { LoaderCircle, Plus, Search, X } from "lucide-react";
import { useState } from "react";
import type { GroupServer } from "./GroupServerRow";

interface AddServerPanelProps {
  servers: GroupServer[];
  loading: boolean;
  adding: boolean;
  onAdd: (serverId: string) => Promise<void>;
  onClose: () => void;
}

export default function AddServerPanel({
  servers,
  loading,
  adding,
  onAdd,
  onClose,
}: AddServerPanelProps) {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");

  const filtered = servers.filter((server) => {
    const query = search.trim().toLowerCase();
    return (
      server.hostname.toLowerCase().includes(query) ||
      (server.ip_address ?? "").toLowerCase().includes(query)
    );
  });

  async function handleAdd() {

    if (!selectedId || adding) return;
    
    try {
      await onAdd(selectedId);
      setSelectedId("");
      
    } catch {
      // The parent component displays the API error.
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">Available Servers</h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Choose a server to add to this group.
          </p>
        </div>

        <button
          type="button"
          aria-label="Close add server panel"
          onClick={onClose}
          className="rounded-lg border border-[var(--border)] p-2 hover:bg-[var(--muted)]"
        >
          <X size={17} />
        </button>
      </div>

      <label className="relative block">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
        />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search available servers..."
          className="w-full rounded-lg border border-[var(--border)] bg-transparent py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
        />
      </label>

      {loading ? (
        <p className="flex items-center gap-2 py-4 text-sm text-[var(--text-secondary)]">
          <LoaderCircle size={16} className="animate-spin" />
          Loading servers...
        </p>
      ) : filtered.length === 0 ? (
        <p className="py-4 text-sm text-[var(--text-secondary)]">
          No available servers found.
        </p>
      ) : (
        <div className="max-h-64 space-y-2 overflow-y-auto">
          {filtered.map((server) => (
            <label
              key={server.id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${
                selectedId === server.id
                  ? "border-blue-500 bg-blue-500/5"
                  : "border-[var(--border)]"
              }`}
            >
              <input
                type="radio"
                name="available-server"
                checked={selectedId === server.id}
                onChange={() => setSelectedId(server.id)}
                className="accent-blue-600"
              />

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {server.hostname}
                </p>
                <p className="truncate text-xs text-[var(--text-secondary)]">
                  {server.ip_address || "IP address unavailable"}
                </p>
              </div>
            </label>
          ))}
        </div>
      )}

      <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm"
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={!selectedId || adding || loading}
          onClick={() => void handleAdd()}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {adding ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <Plus size={16} />
          )}
          Add Server
        </button>
      </div>
    </section>
  );
}
