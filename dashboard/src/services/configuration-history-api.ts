import { api } from "@/lib/api";

export interface ConfigurationHistory {
    id: string;
    server_id: string;
    server_name_snapshot: string | null;
    changed_by: string;
    action: string;
    old_value: Record<string, unknown> | null;
    new_value: Record<string, unknown> | null;
    description: string | null;
    created_at: string;
}

export interface HistoryPagination {
    limit: number;
    offset: number;
    total: number;
    hasMore: boolean;
}

export interface HistoryResponse {
    data: ConfigurationHistory[];
    pagination: HistoryPagination;
}

export interface HistoryFilters {
    from?: string;
    to?: string;
    timeZone?: string;
}



export async function getConfigurationHistory(
    serverId: string,
    filters: HistoryFilters = {},
    limit = 20,
    offset = 0
): Promise<HistoryResponse> {
    const query = new URLSearchParams();

    query.set("limit", String(limit));
    query.set("offset", String(offset));

    if (filters.from) query.set("from", filters.from);
    if (filters.to) query.set("to", filters.to);

    if (filters.timeZone) {
        query.set("timeZone", filters.timeZone);
    }

    const response = await api.get(
        `/servers/${serverId}/configuration-history?${query.toString()}`
    );

    return response as HistoryResponse;
}





export async function downloadConfigurationHistory(
    serverId: string,
    format: "csv" | "excel",
    filters: HistoryFilters = {}
): Promise<void> {
    const query = new URLSearchParams();

    if (filters.from) {
        query.set("from", filters.from);
    }

    if (filters.to) {
        query.set("to", filters.to);
    }

    if (filters.timeZone) {
        query.set("timeZone", filters.timeZone);
    }

    const queryString = query.toString();

    const endpoint =
        `/servers/${encodeURIComponent(serverId)}` +
        `/configuration-history/export/${format}` +
        (queryString ? `?${queryString}` : "");

    // Uses the same API client as other requests
    const blob = await api.getBlob(endpoint);

    if (blob.size === 0) {
        throw new Error("The exported file is empty.");
    }

    const extension = format === "csv" ? "csv" : "xlsx";

    const mimeType =
        format === "csv"
            ? "text/csv;charset=utf-8"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    const file = new Blob([blob], { type: mimeType });

    const objectUrl = URL.createObjectURL(file);

    const link = document.createElement("a");

    const date = new Date().toISOString().slice(0, 10);

    link.href = objectUrl;
    link.download =
        `configuration-history-${serverId}-${date}.${extension}`;

    try {
        document.body.appendChild(link);
        link.click();
    } finally {
        link.remove();

        // Allow the browser to begin the download before cleanup.
        window.setTimeout(() => {
            URL.revokeObjectURL(objectUrl);
        }, 1000);
    }
}

