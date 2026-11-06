
import ExcelJS from "exceljs";
import { getAllConfigurationHistoryForExport, type HistoryFilter } from "./server-configuration-history.service";

function safeCsvValue(value: unknown): string {
    let text: string;

    if (value === null || value === undefined) {
        text = "";
    } else if (typeof value === "object") {
        text = JSON.stringify(value);
    } else {
        text = String(value);
    }

    // Prevent spreadsheet formula injection.
    if (/^[\s]*[=+\-@]/.test(text)) {
        text = `'${text}`;
    }

    return `"${text.replace(/"/g, '""')}"`;
}

export async function exportHistoryAsCsv(filter: HistoryFilter) {
    const records = await getAllConfigurationHistoryForExport(filter);

    const columns = [
        "Record ID",
        "Server ID",
        "Server Name",
        "Changed By",
        "Action",
        "Description",
        "Old Value",
        "New Value",
        "Created At",
    ];

    const rows = records.map((record) => [
        record.id,
        record.server_id,
        record.server_name_snapshot,
        record.changed_by,
        record.action,
        record.description,
        record.old_value,
        record.new_value,
        record.created_at,
    ]);

    const csv = [
        columns.map(safeCsvValue).join(","),
        ...rows.map((row) => row.map(safeCsvValue).join(",")),
    ].join("\r\n");

    return {
        buffer: Buffer.from(`\uFEFF${csv}`, "utf8"),
        count: records.length,
    };
}

export async function exportHistoryAsExcel(filter: HistoryFilter) {
    const records = await getAllConfigurationHistoryForExport(filter);

    const workbook = new ExcelJS.Workbook();

    workbook.creator = "System Health Monitor";
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet("Configuration History");

    worksheet.columns = [
        { header: "Record ID", key: "id", width: 38 },
        { header: "Server ID", key: "server_id", width: 38 },
        { header: "Server Name", key: "server_name_snapshot", width: 28 },
        { header: "Changed By", key: "changed_by", width: 38 },
        { header: "Action", key: "action", width: 28 },
        { header: "Description", key: "description", width: 45 },
        { header: "Old Value", key: "old_value", width: 45 },
        { header: "New Value", key: "new_value", width: 45 },
        { header: "Created At", key: "created_at", width: 25 },
    ];

    worksheet.getRow(1).font = {
        bold: true,
    };

    worksheet.views = [
        { state: "frozen", ySplit: 1 },
    ];

    for (const record of records) {
        worksheet.addRow({
            id: record.id,
            server_id: record.server_id,
            server_name_snapshot: record.server_name_snapshot,
            changed_by: record.changed_by,
            action: record.action,
            description: record.description,
            old_value: record.old_value
                ? JSON.stringify(record.old_value)
                : "",
            new_value: record.new_value
                ? JSON.stringify(record.new_value)
                : "",
            created_at: record.created_at,
        });
    }

    worksheet.autoFilter = {
        from: "A1",
        to: "I1",
    };

    const buffer = await workbook.xlsx.writeBuffer();

    return {
        buffer: Buffer.from(buffer),
        count: records.length,
    };
}
