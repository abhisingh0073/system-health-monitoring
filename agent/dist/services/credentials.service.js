"use strict";
// import path from "path";
// import os from "os";
// import { chmod, mkdir, readFile, rm, writeFile } from "fs/promises";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveCredentials = saveCredentials;
exports.loadCredentials = loadCredentials;
// export interface AgentCredentials{
//     serverId : string;
//     agentToken: string;
// }
// // const CREDENTIALS_DIR = path.join(
// //     os.homedir(), ".system-health-monitor"
// // );
// // const CREDENTIALS_PATH = path.join(
// //     CREDENTIALS_DIR, "credentials.json"
// // );
// const CREDENTIALS_DIR = "/var/lib/system-monitor-agent";
// const CREDENTIALS_PATH = path.join(
//     CREDENTIALS_DIR, "credentials.json");
// const CONFIG_PATH = "/etc/system-monitor-agent/config.env";
// export async function saveCredentials(credentials: AgentCredentials): Promise<void> {
//     await mkdir(CREDENTIALS_DIR, { recursive: true});
//     await writeFile(CREDENTIALS_PATH, JSON.stringify(credentials, null, 2), "utf-8");
//     await chmod(CREDENTIALS_PATH, 0o600);
//     await rm(CONFIG_PATH, { force: true});
// }
// export async function loadCredentials(): Promise<AgentCredentials | null>{
//     try{
//         const data = await readFile(CREDENTIALS_PATH, "utf-8");
//         const credentials = JSON.parse(data);
//         if(!credentials.serverId || !credentials.agentToken){
//             return null;
//         }
//         return credentials;
//     } catch{
//         return null;
//     }
// }
const path_1 = __importDefault(require("path"));
const os_1 = __importDefault(require("os"));
const promises_1 = require("fs/promises");
// Check if the process is running as root (e.g., systemd service)
const isRoot = typeof process.getuid === "function" && process.getuid() === 0;
// Use system paths for root/production, and home directory for local development
const CREDENTIALS_DIR = isRoot
    ? "/var/lib/system-monitor-agent"
    : path_1.default.join(os_1.default.homedir(), ".system-health-monitor");
const CREDENTIALS_PATH = path_1.default.join(CREDENTIALS_DIR, "credentials.json");
const CONFIG_PATH = isRoot
    ? "/etc/system-monitor-agent/config.env"
    : path_1.default.join(os_1.default.homedir(), ".system-health-monitor", "config.env");
async function saveCredentials(credentials) {
    await (0, promises_1.mkdir)(CREDENTIALS_DIR, { recursive: true });
    await (0, promises_1.writeFile)(CREDENTIALS_PATH, JSON.stringify(credentials, null, 2), "utf-8");
    // chmod may fail on certain mounted home directory filesystems, so wrap in try/catch or skip if not root
    try {
        await (0, promises_1.chmod)(CREDENTIALS_PATH, 0o600);
    }
    catch {
        // Ignore chmod errors on filesystems that don't support standard unix permissions
    }
    await (0, promises_1.rm)(CONFIG_PATH, { force: true });
}
async function loadCredentials() {
    try {
        const data = await (0, promises_1.readFile)(CREDENTIALS_PATH, "utf-8");
        const credentials = JSON.parse(data);
        if (!credentials.serverId || !credentials.agentToken) {
            return null;
        }
        return credentials;
    }
    catch {
        return null;
    }
}
