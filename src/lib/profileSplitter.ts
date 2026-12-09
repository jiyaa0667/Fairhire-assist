import type { UploadedCandidateDoc } from "../types/fairhire";

function makeSplitId(idx: number): string {
  return `doc_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Splits a block of text containing multiple candidate profiles into individual
 * candidate text chunks. Never splits a single normal resume.
 */
export function splitIntoCandidateChunks(rawText: string): string[] {
  const text = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!text) return [];

  // 1. Explicit horizontal dividers (---, ===, ***, ___)
  const dividerParts = text
    .split(/\n[ \t]*(?:-{3,}|={3,}|\*{3,}|_{3,})[ \t]*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 20);
  if (dividerParts.length >= 2) {
    return dividerParts;
  }

  // 2. Explicit "Candidate 1", "Profile 2", "Applicant #3", "Resume 1" headers
  const headerMarkerRegex =
    /(?=^(?:[ \t]*[#*]*[ \t]*(?:candidate|applicant|profile|resume)\s*(?:#?\d+|[A-Z]\b)?\s*[:\-\n]))/gim;
  const headerMatches = [...text.matchAll(/^(?:[ \t]*[#*]*[ \t]*(?:candidate|applicant|profile|resume)\s*(?:#?\d+|[A-Z]\b)?\s*[:\-])/gim)];
  if (headerMatches.length >= 2) {
    const parts = text
      .split(headerMarkerRegex)
      .map((p) => p.trim())
      .filter((p) => p.length > 20);
    if (parts.length >= 2) {
      return parts;
    }
  }

  // 3. Repeated "Name:" or "Full Name:" lines (2 or more candidates in one paste/file)
  const nameMatches = [...text.matchAll(/^[ \t]*(?:candidate\s+|applicant\s+|full\s+)?name[ \t]*[:\-][ \t]*\S+/gim)];
  if (nameMatches.length >= 2) {
    const parts: string[] = [];
    for (let i = 0; i < nameMatches.length; i++) {
      const start = nameMatches[i].index ?? 0;
      const end =
        i + 1 < nameMatches.length ? (nameMatches[i + 1].index ?? text.length) : text.length;
      const chunk = text.slice(start, end).trim();
      if (chunk.length > 15) parts.push(chunk);
    }
    if (parts.length >= 2) {
      return parts;
    }
  }

  // 4. Numbered candidate blocks (e.g. "1. John Doe..." / "2. Priya Nair..." or "1) ...")
  const numberedStarts = [...text.matchAll(/^[ \t]*\d+[.)][ \t]+[A-Z][^\n]+/gm)];
  if (numberedStarts.length >= 2) {
    const hasResumeSignals = numberedStarts.filter((m, idx) => {
      const start = m.index ?? 0;
      const end =
        idx + 1 < numberedStarts.length
          ? (numberedStarts[idx + 1].index ?? text.length)
          : text.length;
      const chunk = text.slice(start, end);
      return /\b(skills?|experience|years?|education|email|react|python|java|sql|degree|role|developer|engineer|designer|manager|intern)\b/i.test(
        chunk
      );
    });
    if (hasResumeSignals.length >= 2) {
      const parts: string[] = [];
      for (let i = 0; i < numberedStarts.length; i++) {
        const start = numberedStarts[i].index ?? 0;
        const end =
          i + 1 < numberedStarts.length
            ? (numberedStarts[i + 1].index ?? text.length)
            : text.length;
        const chunk = text.slice(start, end).trim();
        if (chunk.length > 20) parts.push(chunk);
      }
      if (parts.length >= 2) return parts;
    }
  }

  // 5. Double-newline separated blocks where >= 2 blocks look like standalone resumes
  const blankLineBlocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter((b) => b.length > 15);
  if (blankLineBlocks.length >= 2) {
    const standaloneResumeBlocks = blankLineBlocks.filter((b) => {
      const lineCount = b.split("\n").length;
      const hasProfileFields =
        /\b(skills?|experience|education|email|phone|years?|months?|degree|b\.?tech|react|python|java|sql)\b/i.test(
          b
        );
      return lineCount >= 2 && hasProfileFields;
    });
    const hasDistinctHeadersPerBlock = blankLineBlocks.every((b) => {
      const firstLine = b.split("\n")[0]?.trim() ?? "";
      return (
        firstLine.length <= 60 &&
        !/^(skills|technical skills|experience|work experience|education|projects|summary|requirements|about the role)\s*:?$/i.test(
          firstLine
        )
      );
    });
    if (standaloneResumeBlocks.length >= 2 && hasDistinctHeadersPerBlock) {
      return blankLineBlocks;
    }
  }

  return [text];
}

function deriveLabelFromChunk(chunk: string, baseLabel: string, index: number, total: number): string {
  const firstLine = chunk.split("\n")[0]?.trim() ?? "";
  const candidateMatch = firstLine.match(
    /^(?:candidate|applicant|profile|resume)\s*[:#-]?\s*([A-Za-z0-9 _.-]{2,30})/i
  );
  if (candidateMatch?.[1]) {
    return `${baseLabel} · ${candidateMatch[1].trim()}`;
  }
  if (total > 1) {
    return `${baseLabel} (Profile ${index + 1})`;
  }
  return baseLabel;
}

export function splitTextToCandidateDocs(
  rawText: string,
  baseLabel: string,
  sourceType: UploadedCandidateDoc["sourceType"]
): UploadedCandidateDoc[] {
  const chunks = splitIntoCandidateChunks(rawText);
  if (chunks.length === 0) {
    return [
      {
        id: makeSplitId(0),
        fileName: baseLabel,
        sourceType,
        parseStatus: "needs-review",
        parseMessage: "No readable text found.",
        rawText: "",
      },
    ];
  }

  return chunks.map((chunk, idx) => ({
    id: makeSplitId(idx),
    fileName: deriveLabelFromChunk(chunk, baseLabel, idx, chunks.length),
    sourceType,
    parseStatus: "parsed",
    parseMessage:
      chunks.length > 1
        ? `Separated profile ${idx + 1} of ${chunks.length} from ${baseLabel}.`
        : `${sourceType} profile loaded.`,
    rawText: chunk,
  }));
}
