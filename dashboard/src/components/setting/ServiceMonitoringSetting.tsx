

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Check,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  X,
} from "lucide-react";

import {
  getAllServerServices,
  updateServiceMonitoring,
  type ServerService,
} from "@/lib/services";

interface Props {
  serverId: string;
}

function statusStyles(status: string) {
  switch (status) {
    case "running":
      return "border-emerald-500/20 bg-emerald-500/10 text-emerald-600";
    case "stopped":
    case "failed":
      return "border-red-500/20 bg-red-500/10 text-red-600";
    case "transitioning":
      return "border-amber-500/20 bg-amber-500/10 text-amber-600";
    case "not_found":
      return "border-gray-500/20 bg-gray-500/10 text-gray-500";
    default:
      return "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]";
  }
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

export default function ServiceMonitoringSettings({ serverId }: Props) {
  const [services, setServices] = useState<ServerService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(false);
  const [pendingIds, setPendingIds] = useState<Set<number>>(
    () => new Set()
  );

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAllServerServices(serverId);
      setServices(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load discovered services."
      );
    } finally {
      setLoading(false);
    }
  }, [serverId]);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  const filteredServices = useMemo(() => {
    const query = search.trim().toLowerCase();

    return services.filter((service) =>{

      if(selected && !service.is_monitored){
        return false;
      }

      if(query && !service.service_name.toLowerCase().includes(query)){
        return false;
      }

      return true
    });
  }, [services, search, selected]);

  const monitoredCount = services.filter(
    (service) => service.is_monitored
  ).length;



  async function handleToggle(service: ServerService) {
    if (pendingIds.has(service.id)) return;

    setError("");
    setPendingIds((previous) => new Set(previous).add(service.id));

    try {
      const updated = await updateServiceMonitoring(
        serverId,
        service.id,
        !service.is_monitored
      );

      setServices((previous) =>
        previous.map((item) =>
          item.id === service.id
            ? { ...item, is_monitored: updated.is_monitored }
            : item
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Could not update ${service.service_name}.`
      );
    } finally {
      setPendingIds((previous) => {
        const next = new Set(previous);
        next.delete(service.id);
        return next;
      });
    }
  }

  return (
    <section className="space-y-6 text-[var(--text-primary)]">
      {/* Intro */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-600">
            <Activity size={13} />
            Service configuration
          </div>

          <h3 className="text-xl font-semibold tracking-tight">
            Monitoring preferences
          </h3>

          <p className="mt-1 max-w-lg text-sm leading-6 text-[var(--text-secondary)]">
            Choose which system services should trigger alerts when their
            status differs from the expected state.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadServices()}
          disabled={loading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 text-sm font-medium transition hover:bg-[var(--surface)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Service list */}
      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--background)]">
        <div className="border-b border-[var(--border)] p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h4 className="font-semibold">System services</h4>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Select services to enable service-specific alerts.
              </p>
            </div>


            <div className="relative w-full sm:max-w-xs">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search services..."
                aria-label="Search services"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-9 pr-9 text-sm outline-none transition placeholder:text-[var(--text-secondary)] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--border)]"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {!loading && services.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
              <button
               onClick={() => setSelected(false)}
               className={`rounded-md cursor-pointer border px-2.5 py-1 font-medium transition-colors ${
                  !selected 
                    ? "border-blue-500 bg-blue-500/10 text-blue-600"
                    : "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface)]"
                }`}
              >
                  {services.length} discovered
              </button>

              <button
                onClick={() => setSelected(true)}
                className={`rounded-md cursor-pointer border px-2.5 py-1 font-medium transition-colors ${
                  selected 
                    ? "border-emerald-500 bg-emerald-500/10 text-emerald-600"
                    : "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface)]"
                }`}
              >
                  {monitoredCount} monitored
              </button>

            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="mx-4 mt-4 flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-600 sm:mx-5"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <p className="flex-1">{error}</p>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
              className="rounded p-0.5 hover:bg-red-500/10"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3">
            <LoaderCircle size={28} className="animate-spin text-blue-500" />
            <p className="text-sm text-[var(--text-secondary)]">
              Discovering services...
            </p>
          </div>
        ) : services.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <Server size={26} className="text-[var(--text-secondary)]" />
            </div>
            <h4 className="mt-4 font-medium">No services discovered</h4>
            <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--text-secondary)]">
              Check that your monitoring agent is running and has reported
              its discovered services.
            </p>
            <button
              type="button"
              onClick={() => void loadServices()}
              className="mt-4 rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-medium transition hover:bg-[var(--surface)]"
            >
              Try again
            </button>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center px-6 text-center">
            <Search size={22} className="text-[var(--text-secondary)]" />
            <p className="mt-3 text-sm font-medium">No matching services</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Try a different service name.
            </p>
          </div>
        ) : (
          <div className="max-h-[360px] divide-y divide-[var(--border)] overflow-y-auto">
            {filteredServices.map((service) => {
              const pending = pendingIds.has(service.id);

              return (
                <div
                  key={service.id}
                  className="flex items-center gap-3 px-4 py-4 transition-colors hover:bg-[var(--surface)] sm:gap-4 sm:px-5"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                      service.is_monitored
                        ? "border-blue-500/20 bg-blue-500/10 text-blue-600"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]"
                    }`}
                  >
                    <Activity size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      title={service.service_name}
                      className="truncate text-sm font-medium"
                    >
                      {service.service_name}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium capitalize ${statusStyles(service.status)}`}
                      >
                        {service.status === "running" && (
                          <CheckCircle2 size={12} />
                        )}
                        {formatStatus(service.status)}
                      </span>

                      {service.is_monitored && (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-600">
                          <Check size={12} />
                          Alerts enabled
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={service.is_monitored}
                      aria-label={`Monitor ${service.service_name}`}
                      disabled={pending}
                      onClick={() => void handleToggle(service)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-wait disabled:opacity-60 ${
                        service.is_monitored
                          ? "bg-blue-600"
                          : "bg-gray-400 dark:bg-gray-600"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                          service.is_monitored
                            ? "translate-x-6"
                            : "translate-x-1"
                        }`}
                      />
                    </button>

                    <span className="min-w-14 text-right text-[11px] text-[var(--text-secondary)]">
                      {pending
                        ? "Saving..."
                        : service.is_monitored
                          ? "Enabled"
                          : "Disabled"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loading && services.length > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--text-secondary)] sm:px-5">
            <span>
              Showing {filteredServices.length} of {services.length} services
            </span>
            <span className="hidden sm:inline">
              Changes save automatically
            </span>
          </div>
        )}
      </div>

    </section>
  );
}
