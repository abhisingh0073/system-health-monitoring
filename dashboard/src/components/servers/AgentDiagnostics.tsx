
"use client";

import {
    AgentDiagnosticsType,
    getAgentDiagnostics,
} from "@/lib/diagnostics";

import { useCallback, useEffect, useState } from "react";

import {
    Activity,
    AlertCircle,
    AlertTriangle,
    CheckCircle2,
    Clock3,
    RefreshCw,
    Server,
    ShieldCheck,
} from "lucide-react";

interface Props {
    serverId: string;
}

export default function AgentDiagnostics({ serverId }: Props) {
    const [data, setData] = useState<AgentDiagnosticsType | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchDiagnostics = useCallback(async (manual = false) => {
        if (manual) setRefreshing(true);

        try {
            const result = await getAgentDiagnostics(serverId);
            setData(result);
            setError(null);
        } catch (err: any) {
            const message =
                err.response?.status === 404
                    ? "No diagnostic information available yet."
                    : "Unable to refresh agent diagnostics.";

            setError(message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [serverId]);

    useEffect(() => {
        fetchDiagnostics();

        const interval = setInterval(() => {
            fetchDiagnostics();
        }, 30000);

        return () => clearInterval(interval);
    }, [fetchDiagnostics]);

    const formatDate = (date: string | null) => {
        if (!date) return "Not available";

        const parsed = new Date(date);

        if (Number.isNaN(parsed.getTime())) return "Invalid date";

        return parsed.toLocaleString();
    };

    const formatUptime = (seconds: number | null) => {
        if (seconds === null) return "Not available";

        const days = Math.floor(seconds / 86400);
        const hours = Math.floor((seconds % 86400) / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);

        return `${days}d ${hours}h ${minutes}m`;
    };

    if (loading) {
        return (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 animate-pulse">
                <div className="h-5 w-48 rounded bg-[var(--muted)]" />
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div
                            key={i}
                            className="h-24 rounded-xl bg-[var(--muted)]"
                        />
                    ))}
                </div>
            </div>
        );
    }

    if (!data) {
        return (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6">
                <div className="flex items-center gap-3">
                    <AlertCircle className="text-red-500" size={22} />
                    <div>
                        <h2 className="font-semibold">Agent Diagnostics</h2>
                        <p className="text-sm text-[var(--muted-foreground)] mt-1">
                            {error ?? "No diagnostic data available."}
                        </p>
                    </div>
                </div>

                <button
                    onClick={() => fetchDiagnostics(true)}
                    disabled={refreshing}
                    className="mt-5 flex items-center gap-2 rounded-lg border border-[var(--border)] px-4 py-2 text-sm hover:bg-[var(--muted)] disabled:opacity-50"
                >
                    <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
                    Retry
                </button>
            </div>
        );
    }

    const isRunning = data.agent_status === "running";

    const items = [
        {
            label: "Agent Version",
            value: data.agent_version ?? "Unknown",
            icon: Server,
            color: "text-blue-500",
            bg: "bg-blue-500/10",
        },
        {
            label: "Agent Uptime",
            value: formatUptime(data.agent_uptime_seconds),
            icon: Clock3,
            color: "text-purple-500",
            bg: "bg-purple-500/10",
        },
        {
            label: "Last Heartbeat",
            value: formatDate(data.last_heartbeat),
            icon: Activity,
            color: "text-emerald-500",
            bg: "bg-emerald-500/10",
        },
        {
            label: "Last Successful Metrics",
            value: formatDate(data.last_successful_metrics_at),
            icon: CheckCircle2,
            color: "text-cyan-500",
            bg: "bg-cyan-500/10",
        },
        {
            label: "Total Errors",
            value: String(data.error_count),
            icon: AlertTriangle,
            color: data.error_count > 0 ? "text-orange-500" : "text-emerald-500",
            bg: data.error_count > 0 ? "bg-orange-500/10" : "bg-emerald-500/10",
        },
        {
            label: "Last Updated",
            value: formatDate(data.updated_at),
            icon: Clock3,
            color: "text-slate-400",
            bg: "bg-slate-500/10",
        },
    ];

    return (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 sm:p-6 space-y-6">

            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">

                <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-blue-500/10 p-3">
                        <Activity className="text-blue-500" size={22} />
                    </div>

                    <div>
                        <h2 className="text-lg font-semibold tracking-tight">
                            Agent Diagnostics
                        </h2>

                        <p className="text-sm text-[var(--muted-foreground)]">
                            Monitoring agent health and activity
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <span
                        className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                            isRunning
                                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-500"
                                : "border-red-500/20 bg-red-500/10 text-red-500"
                        }`}
                    >
                        <span className={`h-2 w-2 rounded-full ${
                            isRunning ? "bg-emerald-500" : "bg-red-500"
                        }`} />
                        {data.agent_status}
                    </span>

                    <button
                        onClick={() => fetchDiagnostics(true)}
                        disabled={refreshing}
                        title="Refresh diagnostics"
                        className="rounded-lg border border-[var(--border)] p-2.5 hover:bg-[var(--muted)] transition disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "animate-spin" : ""}
                        />
                    </button>
                </div>
            </div>

            {/* Refresh error */}
            {error && (
                <div className="rounded-lg border border-orange-500/20 bg-orange-500/5 px-4 py-3 text-sm text-orange-500">
                    {error} Showing the last available data.
                </div>
            )}

            {/* Statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {items.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.label}
                            className="group rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 transition-all hover:border-blue-500/40 hover:-translate-y-0.5"
                        >
                            <div className="flex items-center justify-between gap-3">
                                <p className="text-sm text-[var(--muted-foreground)]">
                                    {item.label}
                                </p>

                                <div className={`rounded-lg p-2 ${item.bg}`}>
                                    <Icon size={17} className={item.color} />
                                </div>
                            </div>

                            <p className="mt-4 text-base font-semibold tracking-tight break-words">
                                {item.value}
                            </p>
                        </div>
                    );
                })}
            </div>

            {/* Last Error */}
            <div className={`rounded-xl border p-4 ${
                data.last_error
                    ? "border-red-500/20 bg-red-500/5"
                    : "border-emerald-500/20 bg-emerald-500/5"
            }`}>
                <div className="flex items-start gap-3">

                    <div className={`rounded-lg p-2 ${
                        data.last_error
                            ? "bg-red-500/10"
                            : "bg-emerald-500/10"
                    }`}>
                        {data.last_error ? (
                            <AlertCircle className="text-red-500" size={19} />
                        ) : (
                            <ShieldCheck className="text-emerald-500" size={19} />
                        )}
                    </div>

                    <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold">
                            {data.last_error
                                ? "Last Agent Error"
                                : "Agent Health Check"}
                        </h3>

                        <p className={`mt-2 text-sm break-words ${
                            data.last_error
                                ? "text-red-500"
                                : "text-[var(--muted-foreground)]"
                        }`}>
                            {data.last_error ?? "No errors reported. Agent diagnostics look healthy."}
                        </p>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
                <p className="text-xs text-[var(--muted-foreground)]">
                    Automatically refreshes every 30 seconds
                </p>

                <p className="text-xs text-[var(--muted-foreground)]">
                    {refreshing ? "Refreshing..." : "Diagnostics"}
                </p>
            </div>

        </section>
    );
}
