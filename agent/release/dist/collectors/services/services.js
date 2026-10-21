"use strict";
// import { execFile, execFileSync, execSync } from "node:child_process";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getServicesStatus = getServicesStatus;
// interface ServiceStatus{
//     service: string;
//     status: string;
// }
// export function getServicesStatus():ServiceStatus[]{
//         try{
//             const output = execFileSync(
//                 "systemctl",
//                   [
//                     "list-units",
//                     "--type=service",
//                     "--all",
//                     "--no-legend",
//                     "--plain",
//                     "--no-pager",
//                   ],
//                   {
//                     encoding: "utf-8",
//                     timeout: 10_000,
//                   }
//             );
//             return output
//                     .split("\n")
//                     .filter((line) => line.trim().length>0)
//                     .map((line) => {
//                         const columns = line.trim().split(/\s+/);
//                         const service = columns[0];
//                         const activeState = columns[2];
//                         return{
//                             service,
//                             status: activeState === "active" ? "running" : "stopped",
//                         }
//                     });
//         } catch(error){
//             console.error("Failed to discover systemd services:", error);
//             throw error;
//         }
// }
const node_child_process_1 = require("node:child_process");
function getServicesStatus() {
    try {
        const output = (0, node_child_process_1.execFileSync)("systemctl", [
            "list-units",
            "--type=service",
            "--all",
            "--no-legend",
            "--plain",
            "--no-pager",
        ], {
            encoding: "utf-8",
            timeout: 10000,
        });
        const serviceNames = output
            .split("\n")
            .filter((line) => line.trim().length > 0)
            .map((line) => line
            .trim()
            .split(/\s+/)[0])
            .filter((name) => Boolean(name));
        return serviceNames.map((service) => {
            try {
                const properties = (0, node_child_process_1.execFileSync)("systemctl", [
                    "show",
                    service,
                    "-p",
                    "LoadState",
                    "-p",
                    "ActiveState",
                    "-p",
                    "SubState",
                    "--no-pager",
                ], {
                    encoding: "utf-8",
                    timeout: 5000,
                });
                const values = Object.fromEntries(properties
                    .trim()
                    .split("\n")
                    .map((line) => {
                    const separator = line.indexOf("=");
                    return [
                        line.slice(0, separator),
                        line.slice(separator + 1),
                    ];
                }));
                return {
                    service,
                    loadState: values.LoadState ?? "unknown",
                    activeState: values.ActiveState ?? "unknown",
                    subState: values.SubState ?? "unknown",
                };
            }
            catch (error) {
                console.error(`Failed to inspect ${service}:`, error);
                return {
                    service,
                    loadState: "unknown",
                    activeState: "unknown",
                    subState: "unknown",
                };
            }
        });
    }
    catch (error) {
        console.error("Failed to discover systemd services:", error);
        throw error;
    }
}
