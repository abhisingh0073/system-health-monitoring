"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleCommand = handleCommand;
const child_process_1 = require("child_process");
const util_1 = require("util");
const execFileAsync = (0, util_1.promisify)(child_process_1.execFile);
async function handleCommand(command, agentToken) {
    console.log(`[Command] Handling command: ${command.type}`);
    if (command.type === "UPDATE_AGENT") {
        console.log(`[Command] Target version: ${command.targetVersion}`);
        try {
            await execFileAsync("systemd-run", [
                "--unit=system-monitor-agent-updater",
                "--collect",
                "/usr/local/bin/system-monitor-agent-update.sh",
            ]);
            console.log(`[Command] Update process started for ${command.targetVersion}`);
        }
        catch (error) {
            console.error("[Command] Failed to start updater:", error);
        }
    }
}
