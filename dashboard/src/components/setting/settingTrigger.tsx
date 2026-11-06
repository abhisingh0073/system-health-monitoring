
"use client";

import { useEffect, useState } from "react";
import { Settings2, X, Server, ShieldCheck } from "lucide-react";
import ServiceMonitoringSettings from "./ServiceMonitoringSetting";
import { GeneralSettingPage } from "./GeneralSetting";
import AlertThresholdSettings from "./alert-threshold-setting";

interface Props {
  serverId: string;
}

export default function SettingTriggerButton({ serverId }: Props) {
  const [openSetting, setOpenSetting] = useState(false);

  const options = ["general", "alerts", "services", "notifications"];
  const [activeOption, setActiveOption] = useState("general");

  console.log("SettingTriggerButton rendered");

console.log("Active option:", activeOption);
console.log("Options:", options);

  useEffect(() => {
    if (!openSetting) return;

    // Prevent the background page from scrolling.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Allow the user to close the modal with Escape.
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenSetting(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openSetting]);

  // console.log("Active settings tab:", activeOption);
  return (
    <>
      {/* Settings button */}
      <button
        type="button"
        onClick={() => setOpenSetting(true)}
        aria-haspopup="dialog"
        aria-expanded={openSetting}
        className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] shadow-sm transition-all hover:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        {/* <Settings2 size={16} /> */}
        {/* Settings */}
        TEST SETTINGS COMPONENTS 123445
      </button>

      {/* Settings modal */}
      {openSetting && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setOpenSetting(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="server-settings-title"
            className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background)] shadow-2xl"
          >
            {/* Modal header */}
            <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--border)] px-5 py-4 sm:px-7">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
                  <Settings2 size={22} />
                </div>

                <div className="min-w-0">
                  <h2
                    id="server-settings-title"
                    className="text-base font-semibold text-[var(--text-primary)] sm:text-lg"
                  >
                    Server settings
                  </h2>

                  <p className="mt-0.5 text-xs text-[var(--text-secondary)] sm:text-sm">
                    Configure service monitoring and alerts
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpenSetting(false)}
                aria-label="Close settings"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <X size={19} />
              </button>
            </header>

            {/* Context bar */}
            <div className="flex shrink-0 items-center gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-5 py-3 sm:px-7">
              <Server
                size={15}
                className="text-[var(--text-secondary)]"
              />
              <span className="text-xs text-[var(--text-secondary)]">
                Server
              </span>

              <span className="max-w-[45%] truncate rounded-md border border-[var(--border)] px-2 py-1 font-mono text-xs text-[var(--text-primary)]">
                {serverId}
              </span>

              <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-emerald-600">
                <ShieldCheck size={14} />
                Monitoring preferences
              </span>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-[var(--border)] p-3">
                {options.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setActiveOption(option)}
                      aria-pressed={activeOption === option}
                      className={`rounded-lg border px-3 py-2 text-sm capitalize transition-colors ${
                        activeOption === option
                          ? "border-blue-500 bg-blue-500/10 text-blue-600"
                          : "border-[var(--border)] bg-[var(--background)] text-[var(--text-secondary)] hover:bg-[var(--surface)]"
                      }`}
                    >{option}</button> 
                ))}
            </div>

<div className="flex gap-3 border border-red-500 p-4">
  <span>GENERAL</span>
  <span>ALERTS</span>
  <span>SERVICES</span>
  <span>NOTIFICATIONS</span>
</div>



            {/* Scrollable settings content */}
            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-7">
                {activeOption === "general" ? (
                  <GeneralSettingPage serverId={serverId} />
                ) : activeOption === "alerts" ? (
                  <AlertThresholdSettings serverId={serverId} />
                ) : activeOption === "services" ? (
                  <ServiceMonitoringSettings serverId={serverId} />
                ) : activeOption === "notifications" ? (
                  <p>Notification settings coming soon</p>
                ) : null}
            </div>

            {/* Footer */}
            <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3 sm:px-7">
             

              <button
                type="button"
                onClick={() => setOpenSetting(false)}
                className="ml-auto rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Done
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
