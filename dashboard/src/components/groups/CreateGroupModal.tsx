"use client";

import { useState } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";
import type { GroupSettings } from "@/types/groups";
import ThresholdSettingsFields from "./ThresholdSettingsFields";
import { buttonClass, DEFAULT_GROUP_SETTINGS, inputClass } from "./group-constants";

interface Props {
  open: boolean;
  creating: boolean;
  onClose: () => void;
  onCreate: (name: string, settings: GroupSettings) => Promise<void>;
}

export default function CreateGroupModal({ open, creating, onClose, onCreate }: Props) {
  const [name, setName] = useState("");
  const [settings, setSettings] = useState<GroupSettings>({ ...DEFAULT_GROUP_SETTINGS });
  const [error, setError] = useState("");

  if (!open) return null;

  function updateSetting<K extends keyof GroupSettings>(key: K, value: GroupSettings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  function validate() {
    for (const [label, warning, critical] of [
      ["CPU", settings.cpu_warning_threshold, settings.cpu_critical_threshold],
      ["Memory", settings.memory_warning_threshold, settings.memory_critical_threshold],
      ["Disk", settings.disk_warning_threshold, settings.disk_critical_threshold],
    ] as const) {
      if (!Number.isFinite(warning) || !Number.isFinite(critical) || warning < 1 || critical > 100 || warning >= critical) {
        return `${label}: warning must be between 1 and 99 and lower than critical.`;
      }
    }

    if (!Number.isInteger(settings.offline_timeout_seconds) || settings.offline_timeout_seconds < 30 || settings.offline_timeout_seconds > 3600) {
      return "Offline timeout must be between 30 and 3600 seconds.";
    }

    return "";
  }

  
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();

    if (!cleanName || cleanName.length > 80) {
      setError("Group name must contain between 1 and 80 characters.");
      return;
    }

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");

    try {
      await onCreate(cleanName, settings);
      setName("");
      setSettings({ ...DEFAULT_GROUP_SETTINGS });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to create group.");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !creating) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-group-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--background)] shadow-xl"
      >
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border)] bg-[var(--background)] p-5">
          <div>
            <h2 id="create-group-title" className="text-lg font-semibold">
              Create server group
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Choose a name and shared alert thresholds.
            </p>
          </div>

          <button
            type="button"
            aria-label="Close dialog"
            disabled={creating}
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-[var(--surface-secondary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6 p-5">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Group name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Production"
              maxLength={80}
              required
              className={inputClass}
            />
          </label>

          <ThresholdSettingsFields settings={settings} onChange={updateSetting} />

          <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 p-3 text-sm text-[var(--text-secondary)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            The backend must apply these settings when evaluating alerts for group servers.
          </div>

          {error && (
            <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <footer className="flex justify-end gap-3 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              disabled={creating}
              onClick={onClose}
              className={`${buttonClass} border border-[var(--border)]`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
            >
              {creating && <Loader2 className="h-4 w-4 animate-spin" />}
              Create group
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}