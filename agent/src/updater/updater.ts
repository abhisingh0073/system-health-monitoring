import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);


export async function startAgentUpdate(): Promise<void> {
    await execFileAsync(
        "systemd-run",
        [
            "--unit=system-monitor-agent-updater",
            "--collect",
            "/opt/system-monitor-agent/installer/update.sh",
        ]
    )
}