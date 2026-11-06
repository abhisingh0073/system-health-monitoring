"use client";

import { Save, LoaderCircle, ChevronDown } from "lucide-react";
import type { GroupSettings } from "@/types/groups";
import { useState } from "react";

interface GroupSettingsFormProps {
  name: string;
  settings: GroupSettings;
  saving: boolean;
  onNameChange: (name: string) => void;
  onSettingChange: (key: keyof GroupSettings, value: number) => void;
  onSave: () => void;
}

const fields: {
  label: string;
  key: keyof GroupSettings;
  min: number;
  max?: number;
}[] = [
  { label: "CPU warning threshold (%)", key: "cpu_warning_threshold", min: 0, max: 100 },
  { label: "CPU critical threshold (%)", key: "cpu_critical_threshold", min: 0, max: 100 },
  { label: "Memory warning threshold (%)", key: "memory_warning_threshold", min: 0, max: 100 },
  { label: "Memory critical threshold (%)", key: "memory_critical_threshold", min: 0, max: 100 },
  { label: "Disk warning threshold (%)", key: "disk_warning_threshold", min: 0, max: 100 },
  { label: "Disk critical threshold (%)", key: "disk_critical_threshold", min: 0, max: 100 },
  { label: "Server offline timeout (seconds)", key: "offline_timeout_seconds", min: 10 },
];

export default function GroupSettingsForm({
  name,
  settings,
  saving,
  onNameChange,
  onSettingChange,
  onSave,
}: GroupSettingsFormProps) {
  // Swapped to true by default so the content displays on initial load
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6">
      <div 
        className="flex justify-between items-center mb-5 cursor-pointer select-none"
        onClick={() => setIsOpen(!isOpen)}
      >
        <h2 className="text-lg font-semibold">Group Settings</h2>
        <button 
          type="button"
          aria-label="Toggle settings visibility"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--border)]/30 hover:text-[var(--text-primary)] transition-colors focus:outline-none"
        >
          <ChevronDown
            size={18}
            className={`transform transition-transform duration-200 ease-in-out ${
              isOpen ? "rotate-180" : "rotate-0"
            }`}
          />
        </button>
      </div>

      {isOpen && (
        <div>
          <div className="mb-5 max-w-sm">
            <label htmlFor="group-name" className="mb-2 block text-sm font-medium">
              Group name
            </label>
            <input
              id="group-name"
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              maxLength={100}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
              placeholder="Enter group name"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <label key={field.key} className="block">
                <span className="mb-2 block text-sm text-[var(--text-secondary)]">
                  {field.label}
                </span>
                <input
                  type="number"
                  min={field.min}
                  max={field.max}
                  value={settings[field.key]}
                  onChange={(event) =>
                    onSettingChange(field.key, Number(event.target.value))
                  }
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                />
              </label>
            ))}
          </div>

          <div className="mt-5 flex justify-end border-t border-[var(--border)] pt-4">
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
