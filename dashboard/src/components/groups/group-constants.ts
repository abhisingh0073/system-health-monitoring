import { GroupSettings } from "@/types/groups";

export const DEFAULT_GROUP_SETTINGS: 
GroupSettings = {
  cpu_warning_threshold: 80, cpu_critical_threshold: 95,
  memory_warning_threshold: 80, memory_critical_threshold: 95,
  disk_warning_threshold: 85, disk_critical_threshold: 95,
  offline_timeout_seconds: 120,
};

export const inputClass = "w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500";
export const buttonClass = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50";
export function formatLastSeen(value?: string | null) {
  if (!value) return "Never";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleString();
}
