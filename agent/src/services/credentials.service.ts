// import path from "path";
// import os from "os";
// import { chmod, mkdir, readFile, rm, writeFile } from "fs/promises";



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







import path from "path";
import os from "os";
import { chmod, mkdir, readFile, rm, writeFile } from "fs/promises";

export interface AgentCredentials {
    serverId: string;
    agentToken: string;
}

// Check if the process is running as root (e.g., systemd service)
const isRoot = typeof process.getuid === "function" && process.getuid() === 0;

// Use system paths for root/production, and home directory for local development
const CREDENTIALS_DIR = isRoot
    ? "/var/lib/system-monitor-agent"
    : path.join(os.homedir(), ".system-health-monitor");

const CREDENTIALS_PATH = path.join(CREDENTIALS_DIR, "credentials.json");

const CONFIG_PATH = isRoot
    ? "/etc/system-monitor-agent/config.env"
    : path.join(os.homedir(), ".system-health-monitor", "config.env");

export async function saveCredentials(credentials: AgentCredentials): Promise<void> {
    await mkdir(CREDENTIALS_DIR, { recursive: true });

    await writeFile(CREDENTIALS_PATH, JSON.stringify(credentials, null, 2), "utf-8");

    // chmod may fail on certain mounted home directory filesystems, so wrap in try/catch or skip if not root
    try {
        await chmod(CREDENTIALS_PATH, 0o600);
    } catch {
        // Ignore chmod errors on filesystems that don't support standard unix permissions
    }

    await rm(CONFIG_PATH, { force: true });
}

export async function loadCredentials(): Promise<AgentCredentials | null> {
    try {
        const data = await readFile(CREDENTIALS_PATH, "utf-8");

        const credentials = JSON.parse(data);

        if (!credentials.serverId || !credentials.agentToken) {
            return null;
        }

        return credentials;
        
    } catch {
        return null;
    }
}