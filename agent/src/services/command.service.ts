import { execFile } from "child_process";
import { promisify } from "util";
import { AgentCommand } from "../types/command";

const execFileAsync = promisify(execFile);

export async function handleCommand(
    command: AgentCommand,
    agentToken: string
) {
    console.log(`[Command] Handling command: ${command.type}`);

    if (command.type === "UPDATE_AGENT") {
        console.log(
            `[Command] Target version: ${command.targetVersion}`
        );

        try {
            await execFileAsync(
                "systemd-run",
                [
                    "--unit=system-monitor-agent-updater",
                    "--collect",
                    "/usr/local/bin/system-monitor-agent-update.sh",
                ]
            );

            console.log(
                `[Command] Update process started for ${command.targetVersion}`
            );

        } catch (error) {
            console.error(
                "[Command] Failed to start updater:",
                error
            );
        }
    }
}