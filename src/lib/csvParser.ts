import type { UploadedCandidateDoc } from "../types/fairhire";

function makeCsvDocId(): string {
  return `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * RFC-4180 compliant CSV parser returning rows of cells.
 */
export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        currentRow.push(currentField.trim());
        currentField = "";
      } else if (ch === "\n") {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = "";
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

/**
 * Converts a CSV file into one candidate document per data row.
 */
export function parseCsvTextToDocs(
  csvText: string,
  fileName: string
): UploadedCandidateDoc[] {
  const rows = parseCsvRows(csvText);
  if (rows.length === 0) {
    return [
      {
        id: makeCsvDocId(),
        fileName,
        sourceType: "CSV",
        parseStatus: "error",
        parseMessage: "CSV file was empty. Paste or edit text manually.",
        rawText: "",
      },
    ];
  }

  if (rows.length === 1) {
    return [
      {
        id: makeCsvDocId(),
        fileName,
        sourceType: "CSV",
        parseStatus: "needs-review",
        parseMessage: "Only one row found in CSV. Verify extracted text.",
        rawText: rows[0].join(" | "),
      },
    ];
  }

  const headers = rows[0].map((h, idx) => h || `Column_${idx + 1}`);
  const dataRows = rows.slice(1);

  return dataRows.map((row, rowIdx) => {
    const lines: string[] = [];
    let revealName: string | undefined;

    headers.forEach((header, colIdx) => {
      const value = (row[colIdx] ?? "").trim();
      const lowerHeader = header.toLowerCase();
      if (
        lowerHeader === "candidate_ref" ||
        lowerHeader === "ref" ||
        lowerHeader === "candidate_id"
      ) {
        if (value) lines.push(`${header}: ${value}`);
      } else if (
        lowerHeader === "display_alias" ||
        lowerHeader === "alias"
      ) {
        if (value) revealName = value;
      } else {
        lines.push(`${header}: ${value || "Not provided"}`);
      }
    });

    const rawText = lines.join("\n");
    return {
      id: makeCsvDocId(),
      fileName: `${fileName} (Row ${rowIdx + 1})`,
      sourceType: "CSV",
      parseStatus: rawText.trim().length > 0 ? "parsed" : "needs-review",
      parseMessage: `Extracted CSV row ${rowIdx + 1} of ${dataRows.length}.`,
      rawText,
      sampleRevealName: revealName,
    };
  });
}
