


import { pool } from "../../db";
import { createServerConfigurationHistory } from "../server-configuration-history.service";

export interface AlertSettingsInput {
  cpu_warning_threshold: number;
  cpu_critical_threshold: number;
  memory_warning_threshold: number;
  memory_critical_threshold: number;
  disk_warning_threshold: number;
  disk_critical_threshold: number;
  offline_timeout_seconds: number;
  [key: string]: unknown;
}

const DEFAULT_SETTINGS: AlertSettingsInput = {
  cpu_warning_threshold: 80,
  cpu_critical_threshold: 95,
  memory_warning_threshold: 80,
  memory_critical_threshold: 95,
  disk_warning_threshold: 85,
  disk_critical_threshold: 95,
  offline_timeout_seconds: 120,
};

type AlertSettingsRow = AlertSettingsInput & {
  server_id: string;
};

function validateSettings(settings: AlertSettingsInput): void {
  const pairs = [
    [settings.cpu_warning_threshold, settings.cpu_critical_threshold, "CPU"],
    [settings.memory_warning_threshold, settings.memory_critical_threshold, "Memory"],
    [settings.disk_warning_threshold, settings.disk_critical_threshold, "Disk"],
  ] as const;

  for (const [warning, critical, name] of pairs) {
    if (
      !Number.isFinite(warning) ||
      !Number.isFinite(critical) ||
      warning <= 0 ||
      critical > 100 ||
      warning >= critical
    ) {
      throw new Error(
        `${name} thresholds must satisfy 0 < warning < critical <= 100`
      );
    }
  }

  if (
    !Number.isInteger(settings.offline_timeout_seconds) ||
    settings.offline_timeout_seconds < 30 ||
    settings.offline_timeout_seconds > 3600
  ) {
    throw new Error(
      "Offline timeout must be an integer between 30 and 3600 seconds"
    );
  }
}

function normalizeSettings(
  settings: AlertSettingsInput
): AlertSettingsInput {
  return {
    cpu_warning_threshold: Number(settings.cpu_warning_threshold),
    cpu_critical_threshold: Number(settings.cpu_critical_threshold),
    memory_warning_threshold: Number(settings.memory_warning_threshold),
    memory_critical_threshold: Number(settings.memory_critical_threshold),
    disk_warning_threshold: Number(settings.disk_warning_threshold),
    disk_critical_threshold: Number(settings.disk_critical_threshold),
    offline_timeout_seconds: Number(settings.offline_timeout_seconds),
  };
}

function settingsChanged(
  oldSettings: AlertSettingsInput,
  newSettings: AlertSettingsInput
): boolean {
  return (
    oldSettings.cpu_warning_threshold !== newSettings.cpu_warning_threshold ||
    oldSettings.cpu_critical_threshold !== newSettings.cpu_critical_threshold ||
    oldSettings.memory_warning_threshold !== newSettings.memory_warning_threshold ||
    oldSettings.memory_critical_threshold !== newSettings.memory_critical_threshold ||
    oldSettings.disk_warning_threshold !== newSettings.disk_warning_threshold ||
    oldSettings.disk_critical_threshold !== newSettings.disk_critical_threshold ||
    oldSettings.offline_timeout_seconds !== newSettings.offline_timeout_seconds
  );
}

export async function getAlertSettings(
  serverId: string,
  userId: string
) {
  const result = await pool.query(
    `
    SELECT
      s.id AS server_id,
      COALESCE(a.cpu_warning_threshold, $3) AS cpu_warning_threshold,
      COALESCE(a.cpu_critical_threshold, $4) AS cpu_critical_threshold,
      COALESCE(a.memory_warning_threshold, $5) AS memory_warning_threshold,
      COALESCE(a.memory_critical_threshold, $6) AS memory_critical_threshold,
      COALESCE(a.disk_warning_threshold, $7) AS disk_warning_threshold,
      COALESCE(a.disk_critical_threshold, $8) AS disk_critical_threshold,
      COALESCE(a.offline_timeout_seconds, $9) AS offline_timeout_seconds
    FROM servers s
    LEFT JOIN server_alert_settings a
      ON a.server_id = s.id
    WHERE s.id = $1
      AND s.user_id = $2
    `,
    [
      serverId,
      userId,
      DEFAULT_SETTINGS.cpu_warning_threshold,
      DEFAULT_SETTINGS.cpu_critical_threshold,
      DEFAULT_SETTINGS.memory_warning_threshold,
      DEFAULT_SETTINGS.memory_critical_threshold,
      DEFAULT_SETTINGS.disk_warning_threshold,
      DEFAULT_SETTINGS.disk_critical_threshold,
      DEFAULT_SETTINGS.offline_timeout_seconds,
    ]
  );

  if (result.rows.length === 0) {
    throw new Error("Server not found");
  }

  return result.rows[0];
}

export async function updateAlertSettings(
  serverId: string,
  userId: string,
  settings: AlertSettingsInput
) {
  const newSettings = normalizeSettings(settings);
  validateSettings(newSettings);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock and verify server ownership.
    const serverResult = await client.query(
      `
      SELECT id, hostname, display_name
      FROM servers
      WHERE id = $1
        AND user_id = $2
      FOR UPDATE
      `,
      [serverId, userId]
    );

    if (serverResult.rows.length === 0) {
      throw new Error("Server not found");
    }

    const server = serverResult.rows[0];

    // Lock existing settings, if present.
    const existingResult = await client.query(
      `
      SELECT
        cpu_warning_threshold,
        cpu_critical_threshold,
        memory_warning_threshold,
        memory_critical_threshold,
        disk_warning_threshold,
        disk_critical_threshold,
        offline_timeout_seconds
      FROM server_alert_settings
      WHERE server_id = $1
      FOR UPDATE
      `,
      [serverId]
    );

    const oldSettings: AlertSettingsInput = existingResult.rows.length
      ? normalizeSettings(existingResult.rows[0])
      : { ...DEFAULT_SETTINGS };

    // Avoid unnecessary DB writes and audit records.
    if (!settingsChanged(oldSettings, newSettings)) {
      await client.query("COMMIT");
      return {
        server_id: serverId,
        ...oldSettings,
      };
    }

    const updateResult = await client.query(
      `
      INSERT INTO server_alert_settings (
        server_id,
        cpu_warning_threshold,
        cpu_critical_threshold,
        memory_warning_threshold,
        memory_critical_threshold,
        disk_warning_threshold,
        disk_critical_threshold,
        offline_timeout_seconds,
        updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
      ON CONFLICT (server_id)
      DO UPDATE SET
        cpu_warning_threshold = EXCLUDED.cpu_warning_threshold,
        cpu_critical_threshold = EXCLUDED.cpu_critical_threshold,
        memory_warning_threshold = EXCLUDED.memory_warning_threshold,
        memory_critical_threshold = EXCLUDED.memory_critical_threshold,
        disk_warning_threshold = EXCLUDED.disk_warning_threshold,
        disk_critical_threshold = EXCLUDED.disk_critical_threshold,
        offline_timeout_seconds = EXCLUDED.offline_timeout_seconds,
        updated_at = NOW()
      RETURNING *
      `,
      [
        serverId,
        newSettings.cpu_warning_threshold,
        newSettings.cpu_critical_threshold,
        newSettings.memory_warning_threshold,
        newSettings.memory_critical_threshold,
        newSettings.disk_warning_threshold,
        newSettings.disk_critical_threshold,
        newSettings.offline_timeout_seconds,
      ]
    );

    const updatedSettings = updateResult.rows[0] as AlertSettingsRow;

    await createServerConfigurationHistory(client, {
      serverId,
      serverName: server.display_name || server.hostname,
      userId,
      action: "THRESHOLD_UPDATED",
      oldValue: oldSettings,
      newValue: newSettings,
      description: "Server alert thresholds updated",
    });

    await client.query("COMMIT");

    return updatedSettings;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}