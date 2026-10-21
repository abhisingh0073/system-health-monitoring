import { ServiceStatus } from "../services/services.service";

export function getServiceStatus(service: ServiceStatus): string {
  if (service.loadState === "not-found") {
    return "not_found";
  }

  if (service.loadState !== "loaded") {
    return "unknown";
  }

  if (service.activeState === "failed") {
    return "failed";
  }

  if (service.activeState === "active") {
    return "running";
  }

  if (service.activeState === "inactive") {
    return "stopped";
  }

  if (
    service.activeState === "activating" ||
    service.activeState === "deactivating" ||
    service.activeState === "reloading"
  ) {
    return "transitioning";
  }

  return "unknown";
}