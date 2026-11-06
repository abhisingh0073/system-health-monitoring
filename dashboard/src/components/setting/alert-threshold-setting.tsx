"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
  Save,
  ShieldCheck,
} from "lucide-react";

import {
  getAlertSettings,
  saveAlertSettings,
  type AlertSettings,
} from "@/lib/alert-settings";

interface Props {
  serverId: string;
}

interface ThresholdPairProps {
  title: string;
  description: string;
  warning: number;
  critical: number;
  onWarningChange: (value: number) => void;
  onCriticalChange: (value: number) => void;
}

export function ThresholdPair({
  title,
  description,
  warning,
  critical,
  onWarningChange,
  onCriticalChange,
}: ThresholdPairProps) {
  const inputClass =
    "mt-2 w-full rounded-lg border border-[var(--border)] " +
    "bg-[var(--background)] px-3 py-2.5 text-sm outline-none " +
    "focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15";

  return (
    <div className="rounded-xl border border-[var(--border)] p-4 sm:p-5">
      <div className="mb-4">
        <h4 className="font-semibold">{title}</h4>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {description}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            Warning threshold
          </span>

          <div className="relative">
            <input
              type="number"
              min={0.01}
              max={100}
              step={0.5}
              value={Number.isFinite(warning) ? warning : ""}
              onChange={(event) =>
                onWarningChange(event.currentTarget.valueAsNumber)
              }
              className={inputClass}
              aria-label={`${title} warning threshold`}
            />
            <span className="absolute right-3 top-1/2 mt-1 -translate-y-1/2 text-[var(--text-secondary)]">
              %
            </span>
          </div>
        </label>

        <label className="block text-sm font-medium">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-red-500" />
            Critical threshold
          </span>

          <div className="relative">
            <input
              type="number"
              min={0.01}
              max={100}
              step={0.5}
              value={Number.isFinite(critical) ? critical : ""}
              onChange={(event) =>
                onCriticalChange(event.currentTarget.valueAsNumber)
              }
              className={inputClass}
              aria-label={`${title} critical threshold`}
            />
            <span className="absolute right-3 top-1/2 mt-1 -translate-y-1/2 text-[var(--text-secondary)]">
              %
            </span>
          </div>
        </label>
      </div>

      <p className="mt-3 text-xs text-[var(--text-secondary)]">
        Critical must be greater than warning. Both thresholds must be at
        most 100%.
      </p>
    </div>
  );
}

export default function AlertThresholdSettings({ serverId }: Props) {
  const [settings, setSettings] = useState<AlertSettings | null>(null);
  const [savedSettings, setSavedSettings] =
    useState<AlertSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const data = await getAlertSettings(serverId);
      setSettings({ ...data });
      setSavedSettings({ ...data });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load alert settings."
      );
    } finally {
      setLoading(false);
    }
  }, [serverId]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  function updateSetting(key: keyof AlertSettings, value: number) {
    setSettings((previous) =>
      previous ? { ...previous, [key]: value } : previous
    );
    setError("");
    setSuccess("");
  }

  
  function validate(): string | null {
    if (!settings) {
      return "Alert settings have not loaded.";
    }

    const pairs = [
      {
        name: "CPU",
        warning: settings.cpu_warning_threshold,
        critical: settings.cpu_critical_threshold,
      },
      {
        name: "Memory",
        warning: settings.memory_warning_threshold,
        critical: settings.memory_critical_threshold,
      },
      {
        name: "Disk",
        warning: settings.disk_warning_threshold,
        critical: settings.disk_critical_threshold,
      },
    ];

    for (const pair of pairs) {
      if (
        !Number.isFinite(pair.warning) ||
        !Number.isFinite(pair.critical) ||
        pair.warning <= 0 ||
        pair.warning >= pair.critical ||
        pair.critical > 100
      ) {
        return `${pair.name}: warning must be greater than 0%, and critical must be greater than warning and at most 100%.`;
      }
    }

    if (
      !Number.isInteger(settings.offline_timeout_seconds) ||
      settings.offline_timeout_seconds < 30 ||
      settings.offline_timeout_seconds > 3600
    ) {
      return "Offline timeout must be a whole number between 30 and 3600 seconds.";
    }

    return null;
  }

  async function handleSave() {
    if (!settings || saving) return;

    setError("");
    setSuccess("");

    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);

    try {
      const updated = await saveAlertSettings(serverId, settings);
      setSettings({ ...updated });
      setSavedSettings({ ...updated });
      setSuccess("Alert settings saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save alert settings."
      );
    } finally {
      setSaving(false);
    }
  }

  const hasChanges =
    settings !== null &&
    savedSettings !== null &&
    Object.keys(settings).some(
      (key) =>
        settings[key as keyof AlertSettings] !==
        savedSettings[key as keyof AlertSettings]
    );

  if (loading) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-[var(--text-secondary)]">
        <LoaderCircle size={28} className="animate-spin text-blue-500" />
        <p className="text-sm">Loading alert settings...</p>
      </div>
    );
  }

  if (!settings) {
    return (
      <section className="space-y-4 text-[var(--text-primary)]">
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-600"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p className="flex-1">
            {error || "Could not load alert settings."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadSettings()}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm font-medium hover:bg-[var(--surface)]"
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-6 text-[var(--text-primary)]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-600">
            <ShieldCheck size={13} />
            Alert configuration
          </div>

          <h3 className="text-xl font-semibold tracking-tight">
            Alert thresholds
          </h3>

          <p className="mt-1 max-w-lg text-sm leading-6 text-[var(--text-secondary)]">
            Configure when this server should generate warning and critical
            alerts for resource usage.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadSettings()}
          disabled={saving || loading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-[var(--border)] px-3.5 py-2.5 text-sm font-medium hover:bg-[var(--surface)] disabled:opacity-50"
        >
          <RefreshCw size={15} />
          Reload
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-600"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm text-emerald-600"
        >
          <CheckCircle2 size={17} />
          {success}
        </div>
      )}

      <div className="space-y-4">
        <ThresholdPair
          title="CPU usage"
          description="Monitor processor utilization."
          warning={settings.cpu_warning_threshold}
          critical={settings.cpu_critical_threshold}
          onWarningChange={(value) =>
            updateSetting("cpu_warning_threshold", value)
          }
          onCriticalChange={(value) =>
            updateSetting("cpu_critical_threshold", value)
          }
        />

        <ThresholdPair
          title="Memory usage"
          description="Monitor physical memory utilization."
          warning={settings.memory_warning_threshold}
          critical={settings.memory_critical_threshold}
          onWarningChange={(value) =>
            updateSetting("memory_warning_threshold", value)
          }
          onCriticalChange={(value) =>
            updateSetting("memory_critical_threshold", value)
          }
        />

        <ThresholdPair
          title="Disk usage"
          description="Monitor disk space utilization."
          warning={settings.disk_warning_threshold}
          critical={settings.disk_critical_threshold}
          onWarningChange={(value) =>
            updateSetting("disk_warning_threshold", value)
          }
          onCriticalChange={(value) =>
            updateSetting("disk_critical_threshold", value)
          }
        />
      </div>

      <div className="rounded-xl border border-[var(--border)] p-4 sm:p-5">
        <h4 className="font-semibold">Server offline timeout</h4>

        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Trigger an offline alert when the server stops reporting metrics.
        </p>

        <label className="mt-4 block max-w-sm text-sm font-medium">
          Timeout duration

          <div className="mt-2 flex items-center gap-3">
            <input
              type="number"
              min={30}
              max={3600}
              step={1}
              value={
                Number.isFinite(settings.offline_timeout_seconds)
                  ? settings.offline_timeout_seconds
                  : ""
              }
              onChange={(event) =>
                updateSetting(
                  "offline_timeout_seconds",
                  event.currentTarget.valueAsNumber
                )
              }
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
            />

            <span className="text-sm text-[var(--text-secondary)]">
              seconds
            </span>
          </div>
        </label>

        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          Allowed range: 30 seconds to 1 hour.
        </p>
      </div>

      <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[var(--text-secondary)]">
          {hasChanges
            ? "You have unsaved changes."
            : "Your settings are up to date."}
        </p>

        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving || !hasChanges}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <Save size={16} />
          )}
          {saving ? "Saving..." : "Save changes"}
        </button>
      </div>
    </section>
  );
}