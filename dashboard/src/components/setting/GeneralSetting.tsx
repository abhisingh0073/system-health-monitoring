"use client";

import ServerMetadata from "./GeneralSettingMetadata";
import MaintenanceSettings from "./MaintenanceSettings";
import { DecommissionButton } from "./ServerLifeCycleActions";

interface Props {
  serverId: string;
}

export function GeneralSettingPage({ serverId}: Props) {

  return (
    <section className="space-y-6 text-[var(--text-primary)]">
      <ServerMetadata serverId={serverId} />

      <div className="border-b border-[var(--border)] py-3" />

      <MaintenanceSettings serverId={serverId} />

      <div className="border-b border-[var(--border)] py-3" />

      <div className="border-b border-[var(--border)] py-3" />
        <DecommissionButton
          serverId={serverId}
        />
    
    </section>
  );
}