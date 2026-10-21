
// // "use client";

// // import { useState } from "react";
// // import { Settings, X } from "lucide-react";
// // import ServiceMonitoringSettings from "@/components/ServiceMonitoringSetting";

// // interface Props {
// //   serverId: string;
// // }

// // export default function SettingTrigger({ serverId }: Props) {
// //   const [openSetting, setOpenSetting] = useState(false);

// //   return (
// //     <div className="relative">
// //       <button
// //         type="button"
// //         onClick={() => setOpenSetting((prev) => !prev)}
// //         aria-expanded={openSetting}
// //         className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors"
// //       >
// //         {openSetting ? <X size={16} /> : <Settings size={16} />}
// //       </button>

// //       {openSetting && (
// //         <div className="absolute right-0 top-full z-50 mt-2 w-[min(90vw,80rem)] h-screen override-none rounded-xl border bg-[var(--background)] p-4 shadow-xl">
// //           <ServiceMonitoringSettings serverId={serverId} />
// //         </div>
// //       )}
// //     </div>
// //   );
// // }




// "use client";

// import { useState } from "react";
// import { Settings, X } from "lucide-react";
// import ServiceMonitoringSettings from "@/components/setting/ServiceMonitoringSetting";

// interface Props {
//   serverId: string;
// }

// export default function SettingTrigger({ serverId }: Props) {
//   const [openSetting, setOpenSetting] = useState(false);

//   return (
//     <>
//       <button
//         type="button"
//         onClick={() => setOpenSetting(true)}
//         aria-expanded={openSetting}
//         className="inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
//         title="Open Service Settings"
//       >
//         <Settings size={16} />
//         <span>Settings</span>
//       </button>

//       {openSetting && (
//         <div 
//         //  onClick={() => setOpenSetting((prev) => !prev)}
//         className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
//           <div className="relative w-full max-w-5xl max-h-[85vh] flex flex-col rounded-2xl border border-[var(--text-secondary)] bg-[var(--background)] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
//             {/* Modal Header */}
//             <div className="flex items-center justify-between border-b px-6 py-4">
//               <h2 className="text-lg font-semibold flex items-center gap-2">
//                 <Settings className="h-5 w-5 text-primary" />
//                 Service Monitoring Settings
//               </h2>
//               <button
//                 type="button"
//                 onClick={() => setOpenSetting(false)}
//                 className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
//               >
//                 <X size={20} />
//               </button>
//             </div>

//             {/* Modal Body (Scrollable) */}
//             <div className="flex-1 overflow-y-auto p-6">
//               <ServiceMonitoringSettings serverId={serverId} />
//             </div>

//           </div>
//         </div>
//       )}
//     </>
//   );
// }





"use client";

import { useEffect, useState } from "react";
import { Settings2, X, Server, ShieldCheck } from "lucide-react";
import ServiceMonitoringSettings from "./ServiceMonitoringSetting";
// import ServiceMonitoringSettings from "@/components/ServiceMonitoringSetting";

interface Props {
  serverId: string;
}

export default function SettingTrigger({ serverId }: Props) {
  const [openSetting, setOpenSetting] = useState(false);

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
        <Settings2 size={16} />
        Settings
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
            className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--background)] shadow-2xl"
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

            {/* Scrollable settings content */}
            <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-7">
              <ServiceMonitoringSettings serverId={serverId} />
            </div>

            {/* Footer */}
            <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3 sm:px-7">
              {/* <p className="hidden text-xs text-[var(--text-secondary)] sm:block">
                Changes are saved when you update a service.
              </p> */}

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
