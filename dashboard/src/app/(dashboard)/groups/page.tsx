"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Folder,
  FolderOpen,
  Layers3,
  Plus,
  Search,
  Server,
  Trash2,
  X,
} from "lucide-react";

import {
  createServerGroup,
  deleteSelectedGroup,
  fetchGroups,
} from "@/lib/group-api";
import type {
  GroupSettings,
  ServerGroup,
} from "@/types/groups";
import { api } from "@/lib/api";
import CreateGroupModal from "@/components/groups/CreateGroupModal";

export default function GroupsPage() {
  const router = useRouter();

  const [groups, setGroups] = useState<ServerGroup[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const [creating, setCreating] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadGroups = useCallback(async () => {
    try {
      setError("");
      const data = await fetchGroups();
      setGroups(data);

      // Drop selections for groups that no longer exist.
      setSelected((current) =>
        current.filter((id) => data.some((group) => group.id === id))
      );
    } catch (err) {
      console.error(err);
      setError("Unable to load groups. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);



  useEffect(() => {
    void loadGroups();
  }, [loadGroups]);



  const filteredGroups = groups.filter((group) =>
    group.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  const allFilteredSelected =
    filteredGroups.length > 0 &&
    filteredGroups.every((group) => selected.includes(group.id));

  const totalServers = groups.reduce(
    (total, group) => total + (group.server_count ?? 0),
    0
  );

  function toggleGroup(id: string) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }


  function toggleAll() {
    if (allFilteredSelected) {
      const filteredIds = new Set(filteredGroups.map((group) => group.id));
      setSelected((current) =>
        current.filter((id) => !filteredIds.has(id))
      );
    } else {
      setSelected((current) =>
        Array.from(
          new Set([...current, ...filteredGroups.map((group) => group.id)])
        )
      );
    }
  }


  async function deleteSelected() {
    if (!selected.length || deleting) return;

    if (!window.confirm(
        `Delete ${selected.length} selected group(s)? This action may affect their server assignments.`
      )) {
      return;
    }

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      // Requires a backend bulk-delete endpoint.
      await  deleteSelectedGroup(selected);
      setSelected([]);
      setSuccess("Selected groups deleted successfully.");
      await loadGroups();
      
    } catch (err) {
      console.error(err);
      setError("Unable to delete selected groups.");
    } finally {
      setDeleting(false);
    }
  }




  async function handleCreate( name: string, settings: GroupSettings) {
    setCreating(true);
    setError("");
    setSuccess("");

    try {
      await createServerGroup(name, settings);
      setShowCreateModal(false);
      await loadGroups();
      setSuccess(`Group "${name}" created successfully.`);

    } catch (cause) {
      throw new Error(
        cause instanceof Error
          ? cause.message
          : "Failed to create the group. Please try again."
      );
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-[var(--muted)]" />
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-24 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--card)]"
            />
          ))}
        </div>
        <div className="h-16 animate-pulse rounded-xl bg-[var(--muted)]" />
        <div className="h-16 animate-pulse rounded-xl bg-[var(--muted)]" />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-7 p-4 sm:p-6 lg:p-8">
      {/* Page heading */}
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-[var(--text-secondary)]">
            <Layers3 size={16} />
            <span>Infrastructure</span>
            <span>/</span>
            <span>Groups</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Server Groups
          </h1>

          <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
            Organize your servers into groups and manage their monitoring
            thresholds in one place.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          <Plus size={18} />
          Create Group
        </button>
      </header>

      {/* Summary cards */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
          <div className="rounded-xl bg-blue-500/10 p-3 text-blue-500">
            <FolderOpen size={23} />
          </div>
          <div>
            <p className="text-sm text-[var(--text-secondary)]">
              Total groups
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {groups.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
          <div className="rounded-xl bg-violet-500/10 p-3 text-violet-500">
            <Server size={23} />
          </div>
          <div>
            <p className="text-sm text-[var(--text-secondary)]">
              Servers in groups
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">
              {totalServers}
            </p>
          </div>
        </div>
      </section>

      {/* Notifications */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-600"
        >
          <X size={18} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => void loadGroups()}
            className="font-medium underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-green-500/30 bg-green-500/5 p-4 text-sm text-green-600"
        >
          <Check size={18} />
          <span className="flex-1">{success}</span>
          <button
            type="button"
            aria-label="Dismiss success message"
            onClick={() => setSuccess("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Groups list */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)]">
        <div className="flex flex-col gap-4 border-b border-[var(--border)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="font-semibold">Your groups</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {groups.length} {groups.length === 1 ? "group" : "groups"}{" "}
              configured
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <label className="relative block sm:w-64">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search groups..."
                aria-label="Search groups"
                className="w-full rounded-xl border border-[var(--border)] bg-transparent py-2.5 pl-9 pr-3 text-sm outline-none transition placeholder:text-[var(--text-secondary)] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
              />
            </label>

            {selected.length > 0 && (
              <button
                type="button"
                onClick={deleteSelected}
                disabled={deleting}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-500/5 disabled:opacity-50"
              >
                <Trash2 size={16} />
                {deleting ? "Deleting..." : `Delete (${selected.length})`}
              </button>
            )}
          </div>
        </div>

        {groups.length > 0 && (
          <div className="flex items-center gap-3 border-b border-[var(--border)] bg-[var(--muted)]/30 px-4 py-3 sm:px-5">
            <input
              id="select-all-groups"
              aria-label="Select all filtered groups"
              type="checkbox"
              checked={allFilteredSelected}
              onChange={toggleAll}
              className="h-4 w-4 cursor-pointer rounded accent-blue-600"
            />
            <label
              htmlFor="select-all-groups"
              className="cursor-pointer text-sm text-[var(--text-secondary)]"
            >
              Select all
              {search.trim() ? " matching groups" : ""}
            </label>

            <span className="ml-auto text-xs text-[var(--text-secondary)]">
              {filteredGroups.length} shown
            </span>
          </div>
        )}

        <div className="divide-y divide-[var(--border)]">
          {groups.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-500">
                <Folder size={27} />
              </div>
              <h3 className="font-semibold">No groups yet</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--text-secondary)]">
                Create your first server group to organize your infrastructure
                and configure shared alert thresholds.
              </p>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                <Plus size={17} />
                Create your first group
              </button>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <Search className="mx-auto mb-3 h-7 w-7 text-[var(--text-secondary)]" />
              <p className="font-medium">No matching groups</p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Try another search term.
              </p>
              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-3 text-sm font-medium text-blue-600 hover:underline"
              >
                Clear search
              </button>
            </div>
          ) : (
            filteredGroups.map((group) => {
              const isSelected = selected.includes(group.id);

              return (
                <div
                  key={group.id}
                  className={`group flex flex-wrap items-center gap-3 px-4 py-4 transition-colors sm:gap-4 sm:px-5 ${
                    isSelected
                      ? "bg-blue-500/5"
                      : "hover:bg-[var(--muted)]/30"
                  }`}
                >
                  <input
                    aria-label={`Select ${group.name}`}
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleGroup(group.id)}
                    className="h-4 w-4 cursor-pointer rounded accent-blue-600"
                  />

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500 transition group-hover:bg-blue-500/15">
                    <Folder size={21} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{group.name}</p>
                    {/* <p className="mt-1 truncate text-sm text-[var(--text-secondary)]">
                      {group.description || "Server monitoring group"}
                    </p> */}
                  </div>

                  <div className="flex shrink-0 items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2">
                    <Server
                      size={15}
                      className="text-[var(--text-secondary)]"
                    />
                    <span className="text-sm font-medium tabular-nums">
                      {group.server_count ?? 0}
                    </span>
                    <span className="hidden text-sm text-[var(--text-secondary)] sm:inline">
                      servers
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      router.push(`/groups/${group.id}?name=${encodeURIComponent(group.name)}`)
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2 text-sm font-medium transition hover:border-blue-500 hover:bg-blue-500/5 hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  >
                    Open
                    <ArrowRight
                      size={16}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {groups.length > 0 && (
          <footer className="border-t border-[var(--border)] px-4 py-3 text-xs text-[var(--text-secondary)] sm:px-5">
            Showing {filteredGroups.length} of {groups.length} groups
            {selected.length > 0 && ` · ${selected.length} selected`}
          </footer>
        )}
      </section>

      <CreateGroupModal
        open={showCreateModal}
        creating={creating}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreate}
      />
    </main>
  );
}
