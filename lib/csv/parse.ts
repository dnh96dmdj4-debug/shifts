import { importedWorkerSchema, type ImportedWorker } from "@/lib/validation/workers";

export function parseCsv(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];

    if (inQuotes) {
      if (char === '"' && input[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.replace(/\r$/, ""));
    rows.push(row);
  }

  return rows.filter((r) => r.some((value) => value.trim() !== ""));
}

export type WorkerCsvResult = {
  workers: ImportedWorker[];
  errors: string[];
};

export function parseWorkerCsv(text: string): WorkerCsvResult {
  const rows = parseCsv(text);
  if (rows.length < 2) {
    return { workers: [], errors: ["CSV must include a header and at least one row"] };
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const nameIndex = headers.indexOf("name");
  const emailIndex = headers.indexOf("email");
  const phoneIndex = headers.indexOf("phone");

  if (nameIndex === -1 || emailIndex === -1) {
    return { workers: [], errors: ["CSV needs name and email columns"] };
  }

  const workers: ImportedWorker[] = [];
  const errors: string[] = [];

  rows.slice(1).forEach((row, index) => {
    const candidate = {
      fullName: row[nameIndex] ?? "",
      email: row[emailIndex] ?? "",
      phone: phoneIndex >= 0 ? (row[phoneIndex] ?? "") : "",
    };
    const parsed = importedWorkerSchema.safeParse(candidate);
    if (parsed.success) {
      workers.push(parsed.data);
    } else {
      errors.push(
        `Row ${index + 2}: ${parsed.error.issues[0]?.message ?? "Invalid row"}`,
      );
    }
  });

  return { workers, errors };
}
