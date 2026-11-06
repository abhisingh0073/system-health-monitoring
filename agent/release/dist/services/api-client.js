"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendMetrics = sendMetrics;
exports.sendServices = sendServices;
exports.connectServer = connectServer;
exports.getPendingCommand = getPendingCommand;
exports.markCommandCompleted = markCommandCompleted;
exports.markCommandFailed = markCommandFailed;
const axios_1 = __importDefault(require("axios"));
const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:3456/api";
async function sendMetrics(agentToken, cpuUsage, memoryUsage, diskUsage, uptimeSeconds, networkIn, networkOut, agentVersion, diagnostics) {
    const payload = await axios_1.default.post(`${API_BASE_URL}/metrics`, {
        cpuUsage,
        memoryUsage,
        diskUsage,
        uptimeSeconds,
        networkIn,
        networkOut,
        agentVersion,
        diagnostics,
    }, {
        headers: {
            Authorization: `Bearer ${agentToken}`,
        },
    });
    return payload.data;
}
async function sendServices(agentToken, services) {
    await axios_1.default.post(`${API_BASE_URL}/services`, { services }, { headers: {
            Authorization: `Bearer ${agentToken}`,
        },
    });
}
async function connectServer(token, hostname, ipAddress, osName, agentVersion) {
    const response = await axios_1.default.post(`${API_BASE_URL}/enrollment/connect`, {
        token,
        hostname,
        ipAddress,
        osName,
        agentVersion,
    });
    return response.data.data;
}
async function getPendingCommand(agentToken) {
    const response = await axios_1.default.get(`${API_BASE_URL}/agent/commands`, {
        headers: {
            Authorization: `Bearer ${agentToken}`,
        }
    });
    return response.data.command ?? null;
}
async function markCommandCompleted(agentToken, commandId) {
    await axios_1.default.post(`${API_BASE_URL}/agent/commands/${commandId}/completed`, {}, {
        headers: {
            Authorization: `Bearer ${agentToken}`,
        },
    });
}
async function markCommandFailed(agentToken, commandId, errorMessage) {
    await axios_1.default.post(`${API_BASE_URL}/agent/commands/${commandId}/failed`, {
        errorMessage,
    }, {
        headers: {
            Authorization: `Bearer ${agentToken}`,
        },
    });
}
