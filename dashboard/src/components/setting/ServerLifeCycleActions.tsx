
"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

import {
  Archive,
  Trash2,
  Loader2,
  CircleHelp,
  X,
  AlertTriangle,
  Info,
} from "lucide-react";

import {
  decommissionServer,
  deleteServer,
  getServerState,
} from "@/services/server-inventory.service";

interface Props {
  serverId: string;
}

type LifecycleStatus = "active" | "decommissioned";

export function DecommissionButton({ serverId }: Props) {
  const router = useRouter();
  const infoButtonRef = useRef<HTMLButtonElement>(null);

  const [loading, setLoading] = useState<
    "decommission" | "delete" | null
  >(null);

  const [error, setError] = useState("");
  const [infoBox, setInfoBox] = useState(false);

  const [popoverPosition, setPopoverPosition] = useState({
    top: 0,
    left: 0,
  });

  const [currentState, setCurrentState] =
    useState<LifecycleStatus | null>(null);

  const [fetchingState, setFetchingState] = useState(true);

  const isBusy = loading !== null;
  const isDecommissioned = currentState === "decommissioned";

  // Fetch server lifecycle state
  useEffect(() => {
    let cancelled = false;

    async function fetchServerState() {
      try {
        setFetchingState(true);
        setError("");

        const response = await getServerState(serverId);

        if (!cancelled) {
          if (
            response.lifecycle_status !== "active" &&
            response.lifecycle_status !== "decommissioned"
          ) {
            throw new Error("Invalid lifecycle status");
          }

          setCurrentState(response.lifecycle_status);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to fetch server state:", err);
          setError("Failed to fetch server lifecycle state.");
        }
      } finally {
        if (!cancelled) {
          setFetchingState(false);
        }
      }
    }

    fetchServerState();

    return () => {
      cancelled = true;
    };
  }, [serverId]);

  // Close information popover using Escape
  useEffect(() => {
    if (!infoBox) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setInfoBox(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [infoBox]);

  // Information popover positioning
  const toggleInfoBox = () => {
    if (infoBox) {
      setInfoBox(false);
      return;
    }

    const rect = infoButtonRef.current?.getBoundingClientRect();

    if (!rect) return;

    const width = 320;
    const height = 210;
    const gap = 10;

    const left = Math.max(
      12,
      Math.min(
        rect.right - width,
        window.innerWidth - width - 12
      )
    );

    const top =
      rect.bottom + gap + height > window.innerHeight
        ? Math.max(12, rect.top - height - gap)
        : rect.bottom + gap;

    setPopoverPosition({ top, left });
    setInfoBox(true);
  };

  // Decommission / Recommission
  const handleDecommission = async () => {
    if (!currentState) return;

    const nextAction = isDecommissioned
      ? "recommission"
      : "decommission";

    const confirmed = window.confirm(
      isDecommissioned
        ? "Are you sure you want to recommission this server?\n\nMonitoring will be enabled again."
        : "Are you sure you want to decommission this server?\n\nMonitoring will stop and agent access will be revoked. Historical data will be preserved."
    );

    if (!confirmed) return;

    try {
      setLoading("decommission");
      setError("");

      await decommissionServer(serverId);

      const nextState: LifecycleStatus = isDecommissioned
        ? "active"
        : "decommissioned";

      setCurrentState(nextState);

      router.refresh();

    } catch (err) {
      console.error("Lifecycle operation failed:", err);
      setError("Failed to update server lifecycle. Please try again.");
    } finally {
      setLoading(null);
    }
  };

  // Permanent deletion
  const handleDelete = async () => {
    if (!isDecommissioned) {
      setError("Decommission the server before deleting it.");
      return;
    }

    const confirmation = window.prompt(
      "This action is permanent and cannot be undone.\n\n" +
      "Type DELETE to permanently remove this server:"
    );

    if (confirmation !== "DELETE") return;

    try {
      setLoading("delete");
      setError("");

      await deleteServer(serverId);

      router.replace("/servers");
      router.refresh();

    } catch (err) {
      console.error("Failed to delete server:", err);
      setError("Failed to delete server. Please try again.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-4">

      {/* Section heading */}
      <div className="flex items-center justify-between gap-3">

        <div>
          <h2 className="text-base font-semibold">
            Server lifecycle
          </h2>

          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Manage the monitoring and deletion lifecycle of this server.
          </p>
        </div>

        <button
          ref={infoButtonRef}
          type="button"
          onClick={toggleInfoBox}
          aria-label="Server lifecycle information"
          aria-expanded={infoBox}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--text-primary)]"
        >
          <CircleHelp size={17} />
        </button>
      </div>

      {/* Floating information popover */}
      {infoBox &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <div
              className="fixed inset-0 z-[9998]"
              onMouseDown={() => setInfoBox(false)}
            />

            <div
              role="dialog"
              aria-label="Server lifecycle information"
              className="fixed z-[9999] w-80 max-w-[calc(100vw-24px)] rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 shadow-2xl"
              style={{
                top: popoverPosition.top,
                left: popoverPosition.left,
              }}
              onMouseDown={(event) => event.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Info size={16} className="text-blue-500" />

                  <h4 className="text-sm font-semibold">
                    Lifecycle information
                  </h4>
                </div>

                <button
                  type="button"
                  onClick={() => setInfoBox(false)}
                  aria-label="Close information"
                  className="rounded-md p-1 hover:bg-[var(--surface)]"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="space-y-3 text-xs leading-relaxed text-[var(--text-secondary)]">

                <div className="flex items-start gap-2">
                  <Archive size={15} className="mt-0.5 shrink-0 text-amber-500" />

                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      Decommissioning
                    </p>

                    <p>
                      Stops monitoring and revokes agent access.
                      Historical metrics and alerts are preserved.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Trash2 size={15} className="mt-0.5 shrink-0 text-red-500" />

                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      Permanent deletion
                    </p>

                    <p>
                      Removes the server and its associated data.
                      This action cannot be undone.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 p-2">
                  <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-500" />

                  <p>
                    Decommission the server before deleting it.
                  </p>
                </div>

              </div>
            </div>
          </>,
          document.body
        )}

      {/* Action buttons */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

        {/* Decommission / Recommission */}
        <button
          type="button"
          onClick={handleDecommission}
          disabled={isBusy || fetchingState || currentState === null}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 text-sm font-medium text-amber-600 transition-colors hover:bg-amber-500/15 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading === "decommission" || fetchingState ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Archive size={16} />
          )}

          {fetchingState
            ? "Loading state..."
            : loading === "decommission"
              ? isDecommissioned
                ? "Recommissioning..."
                : "Decommissioning..."
              : isDecommissioned
                ? "Recommission server"
                : "Decommission server"}
        </button>

        {/* Permanent deletion */}
        <button
          type="button"
          onClick={handleDelete}
          disabled={
            isBusy ||
            fetchingState ||
            !isDecommissioned
          }
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-red-500/40 bg-red-500/5 px-3 text-sm font-medium text-red-500 transition-colors hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading === "delete" ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Trash2 size={16} />
          )}

          {loading === "delete"
            ? "Deleting..."
            : "Delete server permanently"}
        </button>

      </div>

      {/* Current lifecycle status */}
      {!fetchingState && currentState && (
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[var(--text-secondary)]">
            Current status:
          </span>

          <span
            className={
              isDecommissioned
                ? "rounded-md bg-amber-500/10 px-2 py-1 font-medium text-amber-600"
                : "rounded-md bg-emerald-500/10 px-2 py-1 font-medium text-emerald-600"
            }
          >
            {currentState}
          </span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-500"
        >
          <AlertTriangle size={16} className="shrink-0" />
          {error}
        </div>
      )}

    </div>
  );
}
