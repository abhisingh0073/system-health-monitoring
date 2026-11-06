import { PoolClient } from "pg";
import { pool } from "../db";

export interface CreateServerConfigurationHistoryInput {
  serverId: string;
  serverName: string;
  userId: string;
  action: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  description?: string;
}


export interface HistoryFilter {
    serverId: string;
    userId: string;
    from?: string;
    to?: string;
    limit?: number;
    offset?: number;
    timeZone?: string;
}



export async function createServerConfigurationHistory(
  client: PoolClient,
  data: CreateServerConfigurationHistoryInput
): Promise<void> {
  const {
    serverId,
    serverName,
    userId,
    action,
    oldValue,
    newValue,
    description,
  } = data;

  await client.query(
    `
      INSERT INTO server_configuration_history (
        server_id,
        server_name_snapshot,
        changed_by,
        action,
        old_value,
        new_value,
        description
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `,
    [
      serverId,
      serverName,
      userId,
      action,
      oldValue ? JSON.stringify(oldValue) : null,
      newValue ? JSON.stringify(newValue) : null,
      description ?? null,
    ]
  );
}




// export async function getServerConfigurationHistory(
//     serverId: string,
//     userId: string,
//     limit = 20,
//     offset = 0
// ) {
//     const result = await pool.query(
//         `SELECT
//             h.id,
//             h.server_id,
//             h.server_name_snapshot,
//             h.changed_by,
//             h.action,
//             h.old_value,
//             h.new_value,
//             h.description,
//             h.created_at
//          FROM server_configuration_history h
//          INNER JOIN servers s ON s.id = h.server_id
//          WHERE h.server_id = $1
//            AND s.user_id = $2
//          ORDER BY h.created_at DESC
//          LIMIT $3 OFFSET $4`,
//         [serverId, userId, limit, offset]
//     );

//     return result.rows;
// }







function validateHistoryFilter(filter: HistoryFilter) {
    const { from, to, timeZone } = filter;

    if (from && !/^\d{4}-\d{2}-\d{2}$/.test(from)) {
        throw new Error("INVALID_FROM_DATE");
    }

    if (to && !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
        throw new Error("INVALID_TO_DATE");
    }

    if (from && Number.isNaN(Date.parse(`${from}T00:00:00Z`))) {
        throw new Error("INVALID_FROM_DATE");
    }

    if (to && Number.isNaN(Date.parse(`${to}T00:00:00Z`))) {
        throw new Error("INVALID_TO_DATE");
    }

    if (from && to && from > to) {
        throw new Error("FROM_DATE_AFTER_TO_DATE");
    }

    if (timeZone) {
        try {
            new Intl.DateTimeFormat("en-US", { timeZone });
        } catch {
            throw new Error("INVALID_TIME_ZONE");
        }
    }
}



function buildHistoryWhereClause(filter: HistoryFilter) {
    const values: unknown[] = [filter.serverId, filter.userId];

    let where = `
        WHERE h.server_id = $1
          AND s.user_id = $2
    `;

    if (filter.from) {
        values.push(filter.from);

        const dateParam = `$${values.length}`;

        where += `
            AND h.created_at >= (
                ${dateParam}::date::timestamp
                AT TIME ZONE $${values.length + 1}
            )
        `;

        values.push(filter.timeZone || "UTC");
    }

    if (filter.to) {
        values.push(filter.to);

        const dateParam = `$${values.length}`;

        where += `
            AND h.created_at < (
                (${dateParam}::date + 1)::timestamp
                AT TIME ZONE $${values.length + 1}
            )
        `;

        values.push(filter.timeZone || "UTC");
    }

    return { where, values };
}



export async function getServerConfigurationHistory(
    filter: HistoryFilter
) {
    validateHistoryFilter(filter);

    const limit = Math.min(Math.max(filter.limit ?? 20, 1), 100);
    const offset = Math.max(filter.offset ?? 0, 0);

    const { where, values } = buildHistoryWhereClause(filter);

    const countResult = await pool.query(
        `
        SELECT COUNT(*)::int AS total
        FROM server_configuration_history h
        INNER JOIN servers s ON s.id = h.server_id
        ${where}
        `,
        values
    );

    const total = countResult.rows[0].total;

    const historyResult = await pool.query(
        `
        SELECT
            h.id,
            h.server_id,
            h.server_name_snapshot,
            h.changed_by,
            h.action,
            h.old_value,
            h.new_value,
            h.description,
            h.created_at
        FROM server_configuration_history h
        INNER JOIN servers s ON s.id = h.server_id
        ${where}
        ORDER BY h.created_at DESC, h.id DESC
        LIMIT $${values.length + 1}
        OFFSET $${values.length + 2}
        `,
        [...values, limit, offset]
    );

    return {
        records: historyResult.rows,
        pagination: {
            limit,
            offset,
            total,
            hasMore: offset + historyResult.rows.length < total,
        },
    };
}



export async function getAllConfigurationHistoryForExport(
    filter: HistoryFilter
) {
    validateHistoryFilter(filter);

    const { where, values } = buildHistoryWhereClause(filter);

    const result = await pool.query(
        `
        SELECT
            h.id,
            h.server_id,
            h.server_name_snapshot,
            h.changed_by,
            h.action,
            h.old_value,
            h.new_value,
            h.description,
            h.created_at
        FROM server_configuration_history h
        INNER JOIN servers s ON s.id = h.server_id
        ${where}
        ORDER BY h.created_at DESC, h.id DESC
        `,
        values
    );

    return result.rows;
}
