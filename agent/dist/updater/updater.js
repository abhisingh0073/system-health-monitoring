"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startAgentUpdate = startAgentUpdate;
const child_process_1 = require("child_process");
const util_1 = require("util");
const execFileAsync = (0, util_1.promisify)(child_process_1.execFile);
async function startAgentUpdate() {
    await execFileAsync("systemd-run", [
        "--unit=system-monitor-agent-updater",
        "--collect",
        "/opt/system-monitor-agent/installer/update.sh",
    ]);
}
