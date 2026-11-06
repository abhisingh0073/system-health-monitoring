"use client";

import type { GroupSettings } from "@/types/groups";
import { inputClass } from "./group-constants";
// import { inputClass } from "./group-constants.ts";

interface Props {
  settings: GroupSettings;
  onChange: <K extends keyof GroupSettings>(key: K, value: GroupSettings[K]) => void;
}

interface ThresholdInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
}

function ThresholdInput({ label, value, onChange }: ThresholdInputProps) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{label}</span>
      <div className="relative">
        <input
          type="number"
          min={1}
          max={100}
          step={1}
          required
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) =>
            onChange(e.target.value === "" ? Number.NaN : e.target.valueAsNumber)
          }
          className={`${inputClass} pr-9`}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[var(--text-secondary)]">
          %
        </span>
      </div>
    </label>
  );
}

export default function ThresholdSettingsFields({ settings, onChange }: Props) {
  const metrics = [
    {
      key: "cpu",
      label: "CPU usage",
      warning: "cpu_warning_threshold" as keyof GroupSettings,
      critical: "cpu_critical_threshold" as keyof GroupSettings,
    },
    {
      key: "memory",
      label: "Memory usage",
      warning: "memory_warning_threshold" as keyof GroupSettings,
      critical: "memory_critical_threshold" as keyof GroupSettings,
    },
    {
      key: "disk",
      label: "Disk usage",
      warning: "disk_warning_threshold" as keyof GroupSettings,
      critical: "disk_critical_threshold" as keyof GroupSettings,
    },
  ] as const;

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold">Metrics alert settings</h3>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          These thresholds apply to servers assigned to this group.
        </p>
      </div>

      {metrics.map((metric) => (
        <div key={metric.key} className="rounded-xl border border-[var(--border)] p-4">
          <h4 className="mb-3 text-sm font-medium">{metric.label}</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            <ThresholdInput
              label="Warning threshold"
              value={settings[metric.warning] as number}
              onChange={(v) => onChange(metric.warning, v)}
            />
            <ThresholdInput
              label="Critical threshold"
              value={settings[metric.critical] as number}
              onChange={(v) => onChange(metric.critical, v)}
            />
          </div>
        </div>
      ))}

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Server offline timeout</span>
        <div className="flex items-center gap-3">
          <input
            type="number"
            min={30}
            max={3600}
            step={1}
            required
            className={inputClass}
            value={
              Number.isFinite(settings.offline_timeout_seconds)
                ? settings.offline_timeout_seconds
                : ""
            }
            onChange={(e) =>
              onChange(
                "offline_timeout_seconds",
                e.target.value === "" ? Number.NaN : e.target.valueAsNumber
              )
            }
          />
          <span className="shrink-0 text-sm text-[var(--text-secondary)]">
            seconds
          </span>
        </div>
        <span className="block text-xs text-[var(--text-secondary)]">
          Allowed range: 30–3600 seconds.
        </span>
      </label>
    </div>
  );
}