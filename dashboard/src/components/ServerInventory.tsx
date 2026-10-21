
"use client";

import { useEffect, useRef, useState } from "react";
import type { Server } from "@/types/server";
import type { PaginationMeta } from "@/types/api";
import { ServerTable } from "@/components/ServerTable";
import { ServerInventoryToolbar } from "@/components/ServerInventoryToolbar";
import { getServerInventory } from "@/services/server-inventory.service";

interface ServerInventoryProps {
  initialServers: Server[];
  initialPagination: PaginationMeta;
}

export function ServerInventory({
  initialServers,
  initialPagination,
}: ServerInventoryProps) {
  const [servers, setServers] = useState(initialServers);
  const [pagination, setPagination] = useState(initialPagination);

  const [searchInput, setSearchInput] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [os, setOs] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const requestId = useRef(0);

  // Debounce text search.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(searchInput.trim());
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch filtered and paginated inventory from the backend.
  useEffect(() => {
    const currentRequest = ++requestId.current;
    let cancelled = false;

    async function loadServers() {
      setLoading(true);
      setError("");

      try {
        const result = await getServerInventory({
          q: q || undefined,
          status: status || undefined,
          os: os.trim() || undefined,
          sortBy,
          sortOrder,
          page,
          limit: pagination.limit,
        });

        if (cancelled || currentRequest !== requestId.current) {
          return;
        }

        setServers(result.data);
        setPagination(result.pagination);
      } catch {
        if (!cancelled && currentRequest === requestId.current) {
          setError("Failed to load servers");
        }
      } finally {
        if (!cancelled && currentRequest === requestId.current) {
          setLoading(false);
        }
      }
    }

    void loadServers();

    return () => {
      cancelled = true;
    };
  }, [q, status, os, sortBy, sortOrder, page, pagination.limit]);

  function handleStatusChange(value: string) {
    setStatus(value);
    setPage(1);
  }

  function handleOsChange(value: string) {
    setOs(value);
    setPage(1);
  }

  function handleSortChange(
    field: string,
    order: "asc" | "desc"
  ) {
    setSortBy(field);
    setSortOrder(order);
    setPage(1);
  }

  return (
    <div className="space-y-4">
      <ServerInventoryToolbar
        onSearch={(value) => {
          setSearchInput(value);
          setPage(1);
        }}
        onStatusChange={handleStatusChange}
        onOsChange={handleOsChange}
        onSortChange={handleSortChange}
      />

      {loading && (
        <p className="text-sm text-[var(--text-secondary)]">
          Loading servers...
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}

      <ServerTable servers={servers} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--text-secondary)]">
          {pagination.total === 0
            ? "No servers found"
            : `Page ${pagination.page} of ${pagination.totalPages} · ${pagination.total} servers`}
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((current) => current - 1)}
            className="rounded-md border cursor-pointer px-3 py-2 text-sm disabled:opacity-50"
          >
            Previous
          </button>

          <button
            type="button"
            disabled={
              page >= pagination.totalPages || loading
            }
            onClick={() => setPage((current) => current + 1)}
            className="rounded-md border cursor-pointer px-3 py-2 text-sm disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
