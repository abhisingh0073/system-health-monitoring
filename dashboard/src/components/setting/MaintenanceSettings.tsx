"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarClock,
  CalendarDays,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Wrench,
} from "lucide-react";
import {
  cancelMaintenance,
  getMaintenanceWindows,
  MaintenanceWindow,
  scheduleMaintenance,
} from "@/services/maintenance-api";

interface Props {
  serverId: string;
}

interface MaintenanceForm {
  startedAt: string;
  endsAt: string;
  reason: string;
}

const initialForm: MaintenanceForm = {
  startedAt: "",
  endsAt: "",
  reason: "",
};

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getErrorMessage(error: unknown): string {
  const err = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    err.response?.data?.message ||
    err.message ||
    "Something went wrong. Please try again."
  );
}

export default function MaintenanceSettings({ serverId }: Props) {
  const [form, setForm] = useState<MaintenanceForm>(initialForm);
  const [windows, setWindows] = useState<MaintenanceWindow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadWindows = useCallback(async () => {
    try {
      setError("");
      const data = await getMaintenanceWindows(serverId);
      setWindows(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [serverId]);

  useEffect(() => {
    void loadWindows();
  }, [loadWindows]);

  function updateForm(field: keyof MaintenanceForm, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSchedule(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    const start = new Date(form.startedAt);
    const end = new Date(form.endsAt);

    if (!form.startedAt || !form.endsAt) {
      setError("Please select both start and end dates.");
      return;
    }

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      setError("Please enter valid dates.");
      return;
    }

    if (start <= new Date()) {
      setError("Maintenance must start in the future.");
      return;
    }

    if (end <= start) {
      setError("End time must be after start time.");
      return;
    }

    if (form.reason.trim().length > 500) {
      setError("Reason cannot exceed 500 characters.");
      return;
    }

    try {
      setSaving(true);

      await scheduleMaintenance(serverId, {
        startedAt: start.toISOString(),
        endsAt: end.toISOString(),
        reason: form.reason.trim() || null,
      });

      setForm(initialForm);
      setSuccess("Maintenance window scheduled successfully.");

      await loadWindows();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleCancel(maintenanceId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this maintenance window?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      setCancellingId(maintenanceId);

      await cancelMaintenance(serverId, maintenanceId);

      setSuccess("Maintenance window cancelled successfully.");

      await loadWindows();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section className="space-y-6 rounded-xl border border-[var(--border)] p-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-[var(--surface-secondary)] p-2 text-[var(--text-primary)]">
          <Wrench size={20} />
        </div>

        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Maintenance Mode
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Schedule maintenance windows and suppress alerts during them.
          </p>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-600">
          {success}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSchedule} className="space-y-4">
        <h3 className="text-sm font-medium text-[var(--text-primary)]">
          Schedule maintenance
        </h3>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">
              Start date and time
            </label>
            <input
              type="datetime-local"
              required
              value={form.startedAt}
              onChange={(e) => updateForm("startedAt", e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent p-3 text-xs text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--border)]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)]">
              End date and time
            </label>
            <input
              type="datetime-local"
              required
              min={form.startedAt || undefined}
              value={form.endsAt}
              onChange={(e) => updateForm("endsAt", e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-transparent p-3 text-xs text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--border)]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[var(--text-secondary)]">
            Reason (optional)
          </label>
          <textarea
            value={form.reason}
            onChange={(e) => updateForm("reason", e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Example: Database upgrade or server patching"
            className="w-full resize-none rounded-lg border border-[var(--border)] bg-transparent p-3 text-xs text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--border)]"
          />
          <p className="text-right text-[11px] text-[var(--text-secondary)]">
            {form.reason.length}/500
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-60 transition-opacity hover:opacity-90"
        >
          {saving ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Plus size={15} />
          )}
          {saving ? "Scheduling..." : "Schedule maintenance"}
        </button>
      </form>

      <div className="border-t border-[var(--border)]" />

      {/* Existing Windows List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-[var(--text-primary)]">
            Maintenance windows
          </h3>
          <button
            type="button"
            onClick={() => void loadWindows()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-50"
          >
            <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-6 text-xs text-[var(--text-secondary)]">
            <Loader2 size={15} className="animate-spin" />
            Loading maintenance windows...
          </div>
        ) : windows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--border)] p-6 text-center">
            <CalendarDays
              size={22}
              className="mx-auto mb-2 text-[var(--text-secondary)] opacity-60"
            />
            <p className="text-xs font-medium text-[var(--text-primary)]">
              No maintenance windows
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Scheduled and active maintenance windows will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {windows.map((window) => {
              const isActive = window.window_status === "active";

              return (
                <div
                  key={window.id}
                  className="flex flex-col justify-between gap-4 rounded-lg border border-[var(--border)] p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                          isActive
                            ? "bg-green-500/10 text-green-600"
                            : "bg-blue-500/10 text-blue-600"
                        }`}
                      >
                        {isActive ? "Active" : "Upcoming"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-primary)]">
                      <div className="flex items-center gap-1.5">
                        <CalendarClock
                          size={14}
                          className="shrink-0 text-[var(--text-secondary)]"
                        />
                        <span>{formatDate(window.started_at)}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Clock
                          size={14}
                          className="shrink-0 text-[var(--text-secondary)]"
                        />
                        <span className="text-[var(--text-secondary)]">
                          Until {formatDate(window.ends_at)}
                        </span>
                      </div>
                    </div>

                    {window.reason && (
                      <p className="break-words text-xs text-[var(--text-secondary)]">
                        {window.reason}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCancel(window.id)}
                    disabled={cancellingId === window.id || isActive}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-xs text-red-500 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                    title={
                      isActive
                        ? "Active maintenance cannot be cancelled from this interface"
                        : "Cancel maintenance"
                    }
                  >
                    {cancellingId === window.id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                    Cancel
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}