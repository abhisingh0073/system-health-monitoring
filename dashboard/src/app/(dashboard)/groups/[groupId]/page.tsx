
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { api } from "@/lib/api";
import { addServers, fetchGroupDetails, getAvailableServers, removeServersFromGroup, saveGroupDetails } from "@/lib/group-api";
import type { GroupSettings, ServerGroup } from "@/types/groups";

import GroupSettingsForm from "@/components/groups/details/GroupSettingsForm";
import GroupServersPanel from "@/components/groups/details/GroupServersPanel";
import AddServerPanel from "@/components/groups/details/AddServerPanel";
import type { GroupServer } from "@/components/groups/details/GroupServerRow";

// interface ServersResponse {
//   success: boolean;
//   servers?: GroupServer[];
//   groupServers?: GroupServer[];
// }

// interface AvailableServersResponse {
//   success: boolean;
//   servers?: GroupServer[];
// }

export default function GroupDetailsPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const nameFromUrl = searchParams.get("name");

  const [group, setGroup] = useState<ServerGroup | null>(null);
  const [name, setName] = useState("");
  const [settings, setSettings] = useState<GroupSettings | null>(null);
  const [servers, setServers] = useState<GroupServer[]>([]);
  const [availableServers, setAvailableServers] = useState<GroupServer[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingAvailable, setLoadingAvailable] = useState(false);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [showAddPanel, setShowAddPanel] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");


const loadDetails = useCallback(async () => {
  setLoading(true);
  setError("");

  try {
    const result = await fetchGroupDetails(groupId);

    if (!result.success || !result.group) {
      setGroup(null);
      setSettings(null);
      setServers([]);
      setError(result.message || "Group not found.");
      return;
    }

    setGroup(result.group);
    setName(result.group.name);
    setSettings({ ...result.group.settings });

    const serverList = result.servers ?? [];

    setServers(serverList);

    setSelectedIds((current) =>
      current.filter((id) =>
        serverList.some((server) => server.id === id)
      )
    );

  } catch (cause) {
    console.error("Failed to load group details:", cause);
    setGroup(null);
    setSettings(null);
    setServers([]);
    setError("Unable to load group details.");
  } finally {
    setLoading(false);
  }
}, [groupId]);




  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);



  async function saveSettings() {
    if (!settings || !name.trim() || saving) {
      setError("Please enter a group name.");
      return;
    }

    const pairs = [
      ["CPU", settings.cpu_warning_threshold, settings.cpu_critical_threshold],
      ["Memory", settings.memory_warning_threshold, settings.memory_critical_threshold],
      ["Disk", settings.disk_warning_threshold, settings.disk_critical_threshold],
    ] as const;

    for (const [label, warning, critical] of pairs) {
        if (
          !Number.isFinite(warning) ||
          !Number.isFinite(critical) ||
          warning < 0 ||
          warning > 100 ||
          critical < 0 ||
          critical > 100 ||
          warning >= critical
        ) {
          setError(
            `${label} thresholds must be between 0 and 100, with warning no greater than critical.`
          );
          return;
        }
    }

    if (
      !Number.isFinite(settings.offline_timeout_seconds) ||
      settings.offline_timeout_seconds < 10
    ) {
      setError("Offline timeout must be at least 10 seconds.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {

        
        await saveGroupDetails(groupId, name, settings);

      setSuccess("Group settings saved.");
      await loadDetails();
    } catch (cause) {
      console.error(cause);
      setError("Unable to save group settings.");
    } finally {
      setSaving(false);
    }
  }



  async function loadAvailableServers() {
    setLoadingAvailable(true);
    setError("");

    try {

    const response = await getAvailableServers();

      setAvailableServers(response.servers ?? []);
      setShowAddPanel(true);

      if(response.servers.length === 0){
        setSuccess("No unassigned servers are available");
      }

    } catch (cause) {
      console.error(cause);
      setError("Unable to load available servers.");

    } finally {
      setLoadingAvailable(false);
    }
  }



  async function addServer(serverId: string) {
    setAdding(true);
    setError("");
    setSuccess("");

    try {
     await addServers(groupId, [serverId]);

      setShowAddPanel(false);
      setSuccess("Server added to group.");

      await loadDetails();

    } catch (cause) {
      console.error(cause);
      setError("Unable to add server to group.");
      throw cause;

    } finally {
      setAdding(false);
    }
  }



  function toggleServer(id: string) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }



  function toggleAllServers() {
    setSelectedIds(
      servers.length > 0 && servers.every((server) => selectedIds.includes(server.id))
        ? []
        : servers.map((server) => server.id)
    );
  }



  async function removeSelectedServers() {
    if (!selectedIds.length || removing) return;

    if (!window.confirm(`Remove ${selectedIds.length} server(s) from this group?`)) {
      return;
    }

    setRemoving(true);
    setError("");
    setSuccess("");

    try {
      // Requires DELETE /groups/:groupId/servers with { serverIds }.

      await removeServersFromGroup(groupId, selectedIds);

      setSelectedIds([]);
      setSuccess("Selected servers removed from the group.");
      await loadDetails();
    } catch (cause) {
      console.error(cause);
      setError("Unable to remove selected servers.");
    } finally {
      setRemoving(false);
    }
  }



  if (loading) {
    return <main className="mx-auto max-w-5xl space-y-5 p-6">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-[var(--muted)]" />
      <div className="h-72 animate-pulse rounded-2xl border border-[var(--border)]" />
      <div className="h-56 animate-pulse rounded-2xl border border-[var(--border)]" />
    </main>;
  }



  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <button
        type="button"
        onClick={() => router.push("/groups")}
        className="inline-flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-blue-600"
      >
        <ArrowLeft size={16} />
        Back to groups
      </button>

      <header>
        <p className="mb-2 text-sm text-[var(--text-secondary)]">
          Groups / {group?.name ?? nameFromUrl ?? "Group"}
        </p>
        <h1 className="text-2xl font-bold sm:text-3xl">
          {group?.name ?? nameFromUrl ?? "Group Details"}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Configure thresholds and manage servers assigned to this group.
        </p>
      </header>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl border border-green-500/30 bg-green-500/5 p-3 text-sm text-green-600">
          {success}
        </div>
      )}

      {!group || !settings ? (
        <div className="rounded-xl border border-[var(--border)] p-6">
          <p>{error || "Group not found."}</p>
          <button
            type="button"
            onClick={() => void loadDetails()}
            className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm text-white"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          <GroupSettingsForm
            name={name}
            settings={settings}
            saving={saving}
            onNameChange={setName}
            onSettingChange={(key, value) =>
              setSettings((current) =>
                current ? { ...current, [key]: value } : current
              )
            }
            onSave={() => void saveSettings()}
          />

          <GroupServersPanel
            servers={servers}
            selectedIds={selectedIds}
            onToggle={toggleServer}
            onToggleAll={toggleAllServers}
            onRemove={() => void removeSelectedServers()}
            onAddServerClick={() => void loadAvailableServers()}
            removing={removing}
          />

          {showAddPanel && (
            <AddServerPanel
              servers={availableServers}
              loading={loadingAvailable}
              adding={adding}
              onAdd={addServer}
              onClose={() => setShowAddPanel(false)}
            />
          )}
        </>
      )}
    </main>
  );
}
