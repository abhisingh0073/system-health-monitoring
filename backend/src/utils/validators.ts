import { z } from "zod";

export const RegisterServerSchema = z.object({
  hostname: z.string().trim().min(1, "Hostname is required"),
  ipAddress: z.ipv4({ message: "Invalid IPv4 address" }), 
  osName: z.string().trim().min(1, "OS name is required"),
  agentVersion: z.string().trim().min(1, "Agent version is required"),
});



const AgentDiagnosticsSchema = z.object({
    agent_status: z.enum(["running", "error"]),
    agent_version: z.string().min(1).max(50),
    agent_uptime_seconds: z.number().int().min(0),
    last_heartbeat: z.string().datetime(),
    last_successful_metrics_at: z.string().datetime().nullable(),
    last_error: z.string().nullable(),
    error_count: z.number().int().min(0),
});



export const PostMetricsSchema = z.object({
//   serverId: z.uuid(),

  cpuUsage: z.number().min(0).max(100),

  memoryUsage: z.number().min(0).max(100),

  diskUsage: z.number().min(0).max(100),

  uptimeSeconds: z.number().nonnegative(),

  networkIn: z.number().nonnegative(),

  networkOut: z.number().nonnegative(),

  agentVersion: z.string(),

  diagnostics: AgentDiagnosticsSchema,

});











export const RegisterUserSchema = z.object({
    name: z.string().trim().min(1, "Name is required"),

    email: z
        .string()
        .trim()
        .email("Invalid email address"),

    password: z
        .string()
        .min(8, "Password must be at least 8 characters"),
});




export const LoginUserSchema = z.object({
    email: z
        .string()
        .trim()
        .email("Invalid email address"),

    password: z
        .string()
        .min(1, "Password is required"),
});






export const ServerGeneralSettingsSchema = z.object({
  display_name: z.string().trim().min(1).max(100).nullable(),
  description: z.string().trim().max(1000).nullable(),
  environment: z.enum([
    "Production",
    "Staging",
    "Development"
  ]).nullable(),
  tags: z.array(
    z.string().trim().min(1).max(30)
  ).max(10)
}).strict();