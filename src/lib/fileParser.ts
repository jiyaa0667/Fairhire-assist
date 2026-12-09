import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import mammoth from "mammoth";
import type { UploadedCandidateDoc } from "../types/fairhire";
import { parseCsvRows, parseCsvTextToDocs } from "./csvParser";

export { parseCsvRows, parseCsvTextToDocs };

if (typeof window !== "undefined" && typeof pdfWorkerUrl === "string") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

function makeDocId(): string {
  return `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function extractPdfText(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    const strings = textContent.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean);
    pageTexts.push(strings.join(" "));
  }

  return pageTexts.join("\n\n").trim();
}

async function extractDocxText(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return (result.value ?? "").trim();
}

export async function parseCandidateFile(
  file: File
): Promise<UploadedCandidateDoc[]> {
  const lower = file.name.toLowerCase();

  try {
    if (lower.endsWith(".pdf")) {
      const text = await extractPdfText(file);
      if (!text) {
        return [
          {
            id: makeDocId(),
            fileName: file.name,
            sourceType: "PDF",
            parseStatus: "needs-review",
            parseMessage:
              "PDF appears scanned or empty. Edit text manually if needed.",
            rawText: "",
          },
        ];
      }
      return [
        {
          id: makeDocId(),
          fileName: file.name,
          sourceType: "PDF",
          parseStatus: "parsed",
          parseMessage: "PDF text extracted in browser.",
          rawText: text,
        },
      ];
    }

    if (lower.endsWith(".docx")) {
      const text = await extractDocxText(file);
      return [
        {
          id: makeDocId(),
          fileName: file.name,
          sourceType: "DOCX",
          parseStatus: text ? "parsed" : "needs-review",
          parseMessage: text
            ? "DOCX text extracted in browser."
            : "DOCX contained no readable text. Edit manually if needed.",
          rawText: text,
        },
      ];
    }

    if (lower.endsWith(".csv")) {
      const text = await file.text();
      return parseCsvTextToDocs(text, file.name);
    }

    if (lower.endsWith(".txt") || file.type.startsWith("text/")) {
      const text = (await file.text()).trim();
      return [
        {
          id: makeDocId(),
          fileName: file.name,
          sourceType: "TXT",
          parseStatus: text ? "parsed" : "needs-review",
          parseMessage: text
            ? "TXT file loaded in browser."
            : "TXT file was empty. Paste or type text below.",
          rawText: text,
        },
      ];
    }

    return [
      {
        id: makeDocId(),
        fileName: file.name,
        sourceType: "TXT",
        parseStatus: "error",
        parseMessage:
          "Unsupported file type. Upload PDF, DOCX, TXT, CSV, or edit text manually.",
        rawText: "",
      },
    ];
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not read file cleanly.";
    return [
      {
        id: makeDocId(),
        fileName: file.name,
        sourceType: lower.endsWith(".pdf")
          ? "PDF"
          : lower.endsWith(".docx")
          ? "DOCX"
          : lower.endsWith(".csv")
          ? "CSV"
          : "TXT",
        parseStatus: "error",
        parseMessage: `Extraction error (${message}). You can edit or paste text below.`,
        rawText: "",
      },
    ];
  }
}

export async function parseJobDescriptionFile(file: File): Promise<string> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".pdf")) {
    return extractPdfText(file);
  }
  if (lower.endsWith(".docx")) {
    return extractDocxText(file);
  }
  return (await file.text()).trim();
}
