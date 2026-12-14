"use client";

import { useEffect, useState } from "react";
import {
    getNotificationPreferences,
    updateNotificationPreference,
    type NotificationPreference,
} from "@/services/notification-preference.service";

const ALERT_TYPES = [
    {
        value: "cpu",
        label: "CPU Usage",
        description: "Triggered when processor load exceeds configured thresholds.",
        icon: (
            <svg className="h-4 w-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
            </svg>
        ),
    },
    {
        value: "memory",
        label: "Memory Usage",
        description: "Triggered when RAM utilization approaches capacity.",
        icon: (
            <svg className="h-4 w-4 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
        ),
    },
    {
        value: "disk",
        label: "Disk Space",
        description: "Triggered when mounted storage volumes run low.",
        icon: (
            <svg className="h-4 w-4 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
            </svg>
        ),
    },
    {
        value: "offline",
        label: "Server Offline",
        description: "Triggered when a host stops sending telemetry heartbeats.",
        icon: (
            <svg className="h-4 w-4 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a4.978 4.978 0 01-1.414-2.83m-1.414 5.658a9 9 0 01-2.167-9.238m7.824 2.167a1 1 0 111.414 1.414m-1.414-1.414L3 3m8.293 8.293l1.414 1.414" />
            </svg>
        ),
    },
    {
        value: "service",
        label: "Service Failure",
        description: "Triggered when a monitored systemd unit or process stops.",
        icon: (
            <svg className="h-4 w-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
        ),
    },
] as const;

const SEVERITIES = [
    { value: "warning", label: "Warning", badgeClass: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
    { value: "critical", label: "Critical", badgeClass: "bg-rose-500/10 text-rose-400 border-rose-500/20" },
] as const;

export default function NotificationPreferences() {
    const [preferences, setPreferences] = useState<NotificationPreference[]>([]);
    const [loading, setLoading] = useState(true);
    const [savingKey, setSavingKey] = useState<string | null>(null);
    const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

    useEffect(() => {
        async function loadPreferences() {
            try {
                const data = await getNotificationPreferences();
                setPreferences(data);
            } catch (err) {
                setToast({
                    type: "error",
                    message: err instanceof Error ? err.message : "Unable to load notification preferences.",
                });
            } finally {
                setLoading(false);
            }
        }
        void loadPreferences();
    }, []);

    // Auto-clear success messages after 3 seconds
    useEffect(() => {
        if (!toast || toast.type === "error") return;
        const timer = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(timer);
    }, [toast]);

    function getPreference(alertType: string, severity: string): boolean {
        const preference = preferences.find(
            (item) =>
                item.event_type === "ALERT_CREATED" &&
                item.alert_type === alertType &&
                item.severity === severity
        );
        return preference?.email_enabled ?? true;
    }

    async function handleToggle(alertType: string, alertLabel: string, severity: string, severityLabel: string) {
        const key = `${alertType}-${severity}`;
        const previousValue = getPreference(alertType, severity);
        const nextValue = !previousValue;

        setSavingKey(key);
        setToast(null);

        // Optimistic UI update
        setPreferences((current) => {
            const exists = current.some(
                (item) =>
                    item.event_type === "ALERT_CREATED" &&
                    item.alert_type === alertType &&
                    item.severity === severity
            );

            if (exists) {
                return current.map((item) =>
                    item.event_type === "ALERT_CREATED" &&
                    item.alert_type === alertType &&
                    item.severity === severity
                        ? { ...item, email_enabled: nextValue }
                        : item
                );
            }

            return [
                ...current,
                {
                    event_type: "ALERT_CREATED",
                    alert_type: alertType,
                    severity,
                    email_enabled: nextValue,
                } as NotificationPreference,
            ];
        });

        try {
            const updatedPreference = await updateNotificationPreference({
                eventType: "ALERT_CREATED",
                alertType,
                severity,
                emailEnabled: nextValue,
            });

            setPreferences((current) => {
                const filtered = current.filter(
                    (item) =>
                        !(
                            item.event_type === "ALERT_CREATED" &&
                            item.alert_type === alertType &&
                            item.severity === severity
                        )
                );
                return [...filtered, updatedPreference];
            });

            setToast({
                type: "success",
                message: `${alertLabel} (${severityLabel}) emails ${nextValue ? "enabled" : "muted"}.`,
            });
        } catch (err) {
            // Rollback on failure
            setPreferences((current) =>
                current.map((item) =>
                    item.event_type === "ALERT_CREATED" &&
                    item.alert_type === alertType &&
                    item.severity === severity
                        ? { ...item, email_enabled: previousValue }
                        : item
                )
            );
            setToast({
                type: "error",
                message: err instanceof Error ? err.message : "Failed to update preference.",
            });
        } finally {
            setSavingKey(null);
        }
    }

    if (loading) {
        return (
            <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                <div className="divide-y divide-[var(--border)]">
                    {[...Array(5)].map((_, idx) => (
                        <div key={idx} className="flex items-center justify-between p-5 animate-pulse">
                            <div className="flex items-center gap-3.5">
                                <div className="h-9 w-9 rounded-lg bg-[var(--surface-2)]" />
                                <div className="space-y-2">
                                    <div className="h-4 w-32 rounded bg-[var(--surface-2)]" />
                                    <div className="h-3 w-56 rounded bg-[var(--surface-2)]" />
                                </div>
                            </div>
                            <div className="flex gap-8">
                                <div className="h-6 w-11 rounded-full bg-[var(--surface-2)]" />
                                <div className="h-6 w-11 rounded-full bg-[var(--surface-2)]" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Status Banner */}
            <div className="flex min-h-11 items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm">
                <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
                    <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                    <span>All alerts default to enabled. Changes save automatically.</span>
                </div>

                {toast && (
                    <div
                        role={toast.type === "error" ? "alert" : "status"}
                        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all ${
                            toast.type === "error"
                                ? "bg-rose-500/15 text-rose-400"
                                : "bg-emerald-500/15 text-emerald-400"
                        }`}
                    >
                        <span>{toast.type === "error" ? "!" : "✓"}</span>
                        <span>{toast.message}</span>
                    </div>
                )}
            </div>

            {/* Matrix Card */}
            <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
                {/* Desktop Column Headers */}
                <div className="hidden grid-cols-[1fr_110px_110px] items-center border-b border-[var(--border)] bg-[var(--surface-2)]/60 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] sm:grid">
                    <div>Alert Category</div>
                    <div className="text-center">Warning</div>
                    <div className="text-center">Critical</div>
                </div>

                {/* Alert Rows */}
                <div className="divide-y divide-[var(--border)]">
                    {ALERT_TYPES.map((alert) => (
                        <div
                            key={alert.value}
                            className="grid grid-cols-1 items-center gap-4 px-5 py-4 transition-colors hover:bg-[var(--surface-2)]/30 sm:grid-cols-[1fr_110px_110px]"
                        >
                            {/* Alert Info */}
                            <div className="flex items-start gap-3.5">
                                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)]">
                                    {alert.icon}
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                                        {alert.label}
                                    </h3>
                                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                                        {alert.description}
                                    </p>
                                </div>
                            </div>

                            {/* Severity Switches */}
                            <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 sm:contents sm:border-0 sm:pt-0">
                                {SEVERITIES.map((severity) => {
                                    const key = `${alert.value}-${severity.value}`;
                                    const enabled = getPreference(alert.value, severity.value);
                                    const isSaving = savingKey === key;

                                    return (
                                        <div
                                            key={key}
                                            className="flex items-center gap-2.5 sm:justify-center"
                                        >
                                            {/* Mobile Label */}
                                            <span
                                                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium sm:hidden ${severity.badgeClass}`}
                                            >
                                                {severity.label}
                                            </span>

                                            <button
                                                type="button"
                                                role="switch"
                                                aria-checked={enabled}
                                                aria-label={`${alert.label} ${severity.label} email notifications`}
                                                disabled={isSaving}
                                                onClick={() =>
                                                    void handleToggle(
                                                        alert.value,
                                                        alert.label,
                                                        severity.value,
                                                        severity.label
                                                    )
                                                }
                                                className={`group relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] disabled:cursor-wait disabled:opacity-60 ${
                                                    enabled
                                                        ? "bg-[var(--accent)]"
                                                        : "bg-[var(--surface-2)] border-[var(--border)]"
                                                }`}
                                            >
                                                <span
                                                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                                                        enabled ? "translate-x-6" : "translate-x-1"
                                                    }`}
                                                />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
