
"use client";

import { useCallback, useEffect, useState } from "react";

import {
    Clock,
    History,
    Loader2,
    RefreshCw,
    FileSpreadsheet,
    FileText,
    Download,
    CalendarDays,
} from "lucide-react";

import {
    getConfigurationHistory,
    downloadConfigurationHistory,
    type ConfigurationHistory as HistoryRecord,
    type HistoryFilters,
} from "@/services/configuration-history-api";

interface Props {
    serverId: string;
}

const PAGE_SIZE = 20;

function readableAction(action: string) {
    return action
        .toLowerCase()
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function formatDate(date: string) {
    return new Date(date).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
    });
}

function getErrorMessage(error: unknown) {
    const err = error as {
        response?: {
            data?: {
                message?: string;
            };
        };
    };

    return (
        err.response?.data?.message ||
        "Something went wrong. Please try again."
    );
}

export default function ConfigurationHistory({ serverId }: Props) {
    const [records, setRecords] = useState<HistoryRecord[]>([]);

    // Date input values
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");

    // Applied filters
    const [appliedFrom, setAppliedFrom] = useState("");
    const [appliedTo, setAppliedTo] = useState("");

    // Pagination
    const [offset, setOffset] = useState(0);
    const [total, setTotal] = useState(0);
    const [hasMore, setHasMore] = useState(false);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [exporting, setExporting] = useState<
        "csv" | "excel" | null
    >(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const timeZone =
        Intl.DateTimeFormat().resolvedOptions().timeZone;

    const filters: HistoryFilters = {
        from: appliedFrom || undefined,
        to: appliedTo || undefined,
        timeZone,
    };

    // Fetch first page
    const loadHistory = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            setSuccess("");

            const result = await getConfigurationHistory(
                serverId,
                {
                    from: appliedFrom || undefined,
                    to: appliedTo || undefined,
                    timeZone,
                },
                PAGE_SIZE,
                0
            );

            setRecords(result.data);
            setOffset(result.data.length);
            setTotal(result.pagination.total);
            setHasMore(result.pagination.hasMore);
        } catch (err) {
            setError(getErrorMessage(err));
            setRecords([]);
            setTotal(0);
            setHasMore(false);
        } finally {
            setLoading(false);
        }
    }, [serverId, appliedFrom, appliedTo, timeZone]);

    useEffect(() => {
        void loadHistory();
    }, [loadHistory]);

    // Apply date filters
    function handleApplyFilters() {
        if (from && to && from > to) {
            setError("From date cannot be after To date.");
            return;
        }

        setError("");
        setAppliedFrom(from);
        setAppliedTo(to);
    }

    // Clear filters
    function handleClearFilters() {
        setFrom("");
        setTo("");
        setAppliedFrom("");
        setAppliedTo("");
        setError("");
    }

    // Load next 20 records
    async function handleLoadMore() {
        try {
            setLoadingMore(true);
            setError("");

            const result = await getConfigurationHistory(
                serverId,
                filters,
                PAGE_SIZE,
                offset
            );

            setRecords((previous) => [
                ...previous,
                ...result.data,
            ]);

            setOffset((previous) => previous + result.data.length);
            setTotal(result.pagination.total);
            setHasMore(result.pagination.hasMore);
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoadingMore(false);
        }
    }

    // Download CSV or Excel
    async function handleDownload(format: "csv" | "excel") {
        try {
            setExporting(format);
            setError("");
            setSuccess("");

            await downloadConfigurationHistory(
                serverId,
                format,
                filters
            );

            setSuccess(
                `Configuration history downloaded as ${format.toUpperCase()}.`
            );
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setExporting(null);
        }
    }

    return (
        <section className="space-y-5 rounded-xl border border-[var(--border)] p-5">

            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <History size={21} />

                    <div>
                        <h2 className="font-semibold">
                            Configuration History
                        </h2>

                        <p className="text-sm text-[var(--text-secondary)]">
                            Track changes made to this server.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => void loadHistory()}
                    disabled={loading}
                    className="rounded-lg border border-[var(--border)] p-2 disabled:opacity-50"
                    title="Refresh history"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                </button>
            </div>

            {/* Date filters and exports */}
            <div className="space-y-4 rounded-lg border border-[var(--border)] p-4">

                <div className="flex items-center gap-2">
                    <CalendarDays size={17} />
                    <h3 className="text-sm font-semibold">
                        Filter by date
                    </h3>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">

                    <div className="space-y-1">
                        <label className="text-sm font-medium">
                            From date
                        </label>

                        <input
                            type="date"
                            value={from}
                            max={to || undefined}
                            onChange={(e) => setFrom(e.target.value)}
                            className="w-full rounded-lg border border-[var(--border)] bg-transparent p-2.5 text-sm"
                        />
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm font-medium">
                            To date
                        </label>

                        <input
                            type="date"
                            value={to}
                            min={from || undefined}
                            onChange={(e) => setTo(e.target.value)}
                            className="w-full rounded-lg border border-[var(--border)] bg-transparent p-2.5 text-sm"
                        />
                    </div>

                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={handleApplyFilters}
                            disabled={loading}
                            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                        >
                            Apply filters
                        </button>

                        <button
                            type="button"
                            onClick={handleClearFilters}
                            disabled={loading}
                            className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm disabled:opacity-50"
                        >
                            Clear
                        </button>
                    </div>

                    <div className="flex flex-wrap gap-2">

                        <button
                            type="button"
                            onClick={() => void handleDownload("csv")}
                            disabled={exporting !== null}
                            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm disabled:opacity-50"
                        >
                            {exporting === "csv" ? (
                                <Loader2 size={15} className="animate-spin" />
                            ) : (
                                <FileText size={15} />
                            )}
                            CSV
                        </button>

                        <button
                            type="button"
                            onClick={() => void handleDownload("excel")}
                            disabled={exporting !== null}
                            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm disabled:opacity-50"
                        >
                            {exporting === "excel" ? (
                                <Loader2 size={15} className="animate-spin" />
                            ) : (
                                <FileSpreadsheet size={15} />
                            )}
                            Excel
                        </button>

                    </div>
                </div>

                <p className="text-xs text-[var(--text-secondary)]">
                    Downloads include all records matching the applied
                    date filters, not just the records currently displayed.
                </p>
            </div>

            {/* Messages */}
            {error && (
                <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">
                    {error}
                </p>
            )}

            {success && (
                <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-600">
                    {success}
                </p>
            )}

            {/* Record count */}
            {!loading && (
                <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">
                        History records
                    </p>

                    <p className="text-xs text-[var(--text-secondary)]">
                        Showing {records.length} of {total}
                    </p>
                </div>
            )}

            {/* History list */}
            {loading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-[var(--text-secondary)]">
                    <Loader2 size={17} className="animate-spin" />
                    Loading history...
                </div>
            ) : records.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--border)] p-6 text-center">
                    <History
                        size={25}
                        className="mx-auto mb-2 text-[var(--text-secondary)]"
                    />

                    <p className="text-sm font-medium">
                        No configuration changes found
                    </p>

                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Try changing your date filters or clear them
                        to see all available history.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">

                    {records.map((record) => (
                        <details
                            key={record.id}
                            className="group rounded-lg border border-[var(--border)] p-4"
                        >
                            <summary className="flex cursor-pointer list-none items-start justify-between gap-3">

                                <div className="min-w-0 space-y-1">

                                    <h3 className="text-sm font-semibold">
                                        {readableAction(record.action)}
                                    </h3>

                                    <p className="text-sm text-[var(--text-secondary)]">
                                        {record.description ||
                                            "Configuration changed"}
                                    </p>

                                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                                        <Clock size={13} />

                                        {formatDate(record.created_at)}

                                        <span>·</span>

                                        User ID: {record.changed_by}
                                    </div>

                                </div>

                                <span className="shrink-0 text-xs text-[var(--text-secondary)] group-open:hidden">
                                    View details
                                </span>

                                <span className="hidden shrink-0 text-xs text-[var(--text-secondary)] group-open:inline">
                                    Hide details
                                </span>

                            </summary>

                            <div className="mt-4 space-y-3 border-t border-[var(--border)] pt-3">

                                {record.old_value && (
                                    <div>
                                        <p className="mb-1 text-xs font-semibold text-[var(--text-secondary)]">
                                            Previous values
                                        </p>

                                        <pre className="overflow-x-auto rounded-lg bg-[var(--surface-secondary)] p-3 text-xs">
                                            {JSON.stringify(
                                                record.old_value,
                                                null,
                                                2
                                            )}
                                        </pre>
                                    </div>
                                )}

                                {record.new_value && (
                                    <div>
                                        <p className="mb-1 text-xs font-semibold text-[var(--text-secondary)]">
                                            New values
                                        </p>

                                        <pre className="overflow-x-auto rounded-lg bg-[var(--surface-secondary)] p-3 text-xs">
                                            {JSON.stringify(
                                                record.new_value,
                                                null,
                                                2
                                            )}
                                        </pre>
                                    </div>
                                )}

                            </div>
                        </details>
                    ))}

                    {/* Load more */}
                    {hasMore && (
                        <div className="flex justify-center pt-3">
                            <button
                                type="button"
                                onClick={() => void handleLoadMore()}
                                disabled={loadingMore}
                                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-5 py-2 text-sm disabled:opacity-50"
                            >
                                {loadingMore && (
                                    <Loader2
                                        size={15}
                                        className="animate-spin"
                                    />
                                )}

                                {loadingMore
                                    ? "Loading..."
                                    : "Load More"}
                            </button>
                        </div>
                    )}

                </div>
            )}

        </section>
    );
}
