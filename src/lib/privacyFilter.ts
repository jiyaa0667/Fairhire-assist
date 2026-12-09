import type {
  PrivacyFilterResult,
  RedactionSpan,
  SensitiveCategory,
} from "../types/fairhire";

const NON_NAME_HEADER_WORDS = new Set([
  "resume",
  "curriculum",
  "vitae",
  "cv",
  "profile",
  "candidate",
  "portfolio",
  "summary",
  "objective",
  "skills",
  "experience",
  "education",
  "projects",
  "certifications",
  "software",
  "engineer",
  "developer",
  "designer",
  "analyst",
  "manager",
  "intern",
  "document",
  "reference",
  "application",
  "full-stack",
  "frontend",
  "backend",
]);

/**
 * Browser-side privacy & bias filter.
 * Runs BEFORE any scoring or AI call.
 * Detects and redacts:
 *   Name, Email, Phone, Address, Photo, Age / DOB, Gender,
 *   Marital Status, Religion / Caste, Nationality, Disability.
 * Reports "Ignored: <type>" ONLY for categories actually found in the file.
 */
export function runPrivacyFilter(rawText: string): PrivacyFilterResult {
  let text = rawText;
  const spans: RedactionSpan[] = [];
  const foundSet = new Set<SensitiveCategory>();
  let detectedName: string | null = null;

  const recordSpan = (category: SensitiveCategory, originalSnippet: string) => {
    const clean = originalSnippet.trim();
    if (!clean) return;
    foundSet.add(category);
    spans.push({ category, originalSnippet: clean });
  };

  // 1. Explicit Name lines (e.g., "Name: Vikram Rao", "Full Name: ...")
  text = text.replace(
    /\b(Full[ \t]*Name|Candidate[ \t]*Name|Applicant[ \t]*Name|Name)[ \t]*[:\-][ \t]*([^\n,;]+)/gi,
    (_m, label: string, val: string) => {
      const trimmed = val.trim();
      if (trimmed && !/^not\s+provided$/i.test(trimmed)) {
        if (!detectedName) detectedName = trimmed;
        recordSpan("Name", `${label}: ${trimmed}`);
        return `${label}: [REDACTED_NAME]`;
      }
      return `${label}: ${val}`;
    }
  );

  // Heuristic first-line personal name (only when first line looks like a person's name and not a generic heading)
  const lines = text.split("\n");
  if (!detectedName && lines.length > 0) {
    const firstLine = lines[0].trim();
    const words = firstLine.split(/\s+/);
    const looksLikePersonName =
      words.length >= 2 &&
      words.length <= 4 &&
      firstLine.length <= 42 &&
      !firstLine.includes(":") &&
      !firstLine.includes("|") &&
      !firstLine.includes("[REDACTED") &&
      words.every((w) => /^[A-Z][a-z'.-]{1,20}$/.test(w)) &&
      !words.some((w) => NON_NAME_HEADER_WORDS.has(w.toLowerCase()));

    if (looksLikePersonName) {
      detectedName = firstLine;
      recordSpan("Name", firstLine);
      lines[0] = "[REDACTED_NAME]";
      text = lines.join("\n");
    }
  }

  // 2. Email addresses
  text = text.replace(
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    (match: string) => {
      recordSpan("Email", match);
      return "[REDACTED_EMAIL]";
    }
  );

  // 3. Phone numbers (labeled or international/local formats >= 10 digits)
  text = text.replace(
    /\b(Phone|Mobile|Tel|Contact[ \t]*No\.?|Telephone)[ \t]*[:\-][ \t]*([^\n]+)/gi,
    (_m, label: string, val: string) => {
      const trimmed = val.trim();
      if (trimmed && !/^not\s+provided$/i.test(trimmed)) {
        recordSpan("Phone", `${label}: ${trimmed}`);
        return `${label}: [REDACTED_PHONE]`;
      }
      return `${label}: ${val}`;
    }
  );
  text = text.replace(
    /(?:\+?\d{1,3}[ \t.-]?)?(?:\(?\d{3,5}\)?[ \t.-]?)?\d{3,5}[ \t.-]?\d{4,5}\b/g,
    (match: string) => {
      const digits = match.replace(/\D/g, "");
      // Avoid redacting years like 2022-2024
      if (digits.length >= 10 && digits.length <= 15) {
        recordSpan("Phone", match);
        return "[REDACTED_PHONE]";
      }
      return match;
    }
  );

  // 4. Address lines
  text = text.replace(
    /\b(Home[ \t]*Address|Residential[ \t]*Address|Permanent[ \t]*Address|Address|Location)[ \t]*[:\-][ \t]*([^\n]+)/gi,
    (_m, label: string, val: string) => {
      const trimmed = val.trim();
      if (trimmed && !/^not\s+provided$/i.test(trimmed)) {
        recordSpan("Address", `${label}: ${trimmed}`);
        return `${label}: [REDACTED_ADDRESS]`;
      }
      return `${label}: ${val}`;
    }
  );

  // 5. Photo mentions
  text = text.replace(
    /\b(Photo|Photograph|Headshot|Profile[ \t]*Picture)[ \t]*[:\-][ \t]*([^\n]+)/gi,
    (_m, label: string, val: string) => {
      recordSpan("Photo", `${label}: ${val.trim()}`);
      return `${label}: [REDACTED_PHOTO]`;
    }
  );
  text = text.replace(
    /\b(passport[\s-]size\s+photo(?:graph)?|photo(?:graph)?\s+attached|headshot\s+attached|see\s+attached\s+photo)\b/gi,
    (match: string) => {
      recordSpan("Photo", match);
      return "[REDACTED_PHOTO]";
    }
  );

  // 6. Age / Date of Birth
  text = text.replace(
    /\b(Date[ \t]*of[ \t]*Birth|D\.?O\.?B\.?|Birth[ \t]*Date|Born|Age)[ \t]*[:\-][ \t]*([^\n,;]+)/gi,
    (_m, label: string, val: string) => {
      const trimmed = val.trim();
      if (trimmed && !/^not\s+provided$/i.test(trimmed)) {
        recordSpan("Age / DOB", `${label}: ${trimmed}`);
        return `${label}: [REDACTED_AGE_DOB]`;
      }
      return `${label}: ${val}`;
    }
  );
  text = text.replace(
    /\b(\d{2}[ \t]+years[ \t]+old|aged[ \t]+\d{2})\b/gi,
    (match: string) => {
      recordSpan("Age / DOB", match);
      return "[REDACTED_AGE_DOB]";
    }
  );

  // 7. Gender / Sex
  text = text.replace(
    /\b(Gender|Sex)[ \t]*[:\-][ \t]*([^\n,;]+)/gi,
    (_m, label: string, val: string) => {
      const trimmed = val.trim();
      if (trimmed && !/^not\s+provided$/i.test(trimmed)) {
        recordSpan("Gender", `${label}: ${trimmed}`);
        return `${label}: [REDACTED_GENDER]`;
      }
      return `${label}: ${val}`;
    }
  );
  text = text.replace(
    /\b(Mr\.|Mrs\.|Ms\.|Miss)[ \t]+(?=[A-Z\[])/g,
    (match: string) => {
      recordSpan("Gender", match.trim());
      return "[REDACTED_TITLE] ";
    }
  );

  // 8. Marital Status
  text = text.replace(
    /\b(Marital[ \t]*Status|Civil[ \t]*Status)[ \t]*[:\-][ \t]*([^\n,;]+)/gi,
    (_m, label: string, val: string) => {
      const trimmed = val.trim();
      if (trimmed && !/^not\s+provided$/i.test(trimmed)) {
        recordSpan("Marital Status", `${label}: ${trimmed}`);
        return `${label}: [REDACTED_MARITAL_STATUS]`;
      }
      return `${label}: ${val}`;
    }
  );

  // 9. Religion / Caste / Community
  text = text.replace(
    /\b(Religion|Caste|Community|Faith)[ \t]*[:\-][ \t]*([^\n,;]+)/gi,
    (_m, label: string, val: string) => {
      const trimmed = val.trim();
      if (trimmed && !/^not\s+provided$/i.test(trimmed)) {
        recordSpan("Religion / Caste", `${label}: ${trimmed}`);
        return `${label}: [REDACTED_RELIGION_CASTE]`;
      }
      return `${label}: ${val}`;
    }
  );

  // 10. Nationality / Citizenship
  text = text.replace(
    /\b(Nationality|Citizenship)[ \t]*[:\-][ \t]*([^\n,;]+)/gi,
    (_m, label: string, val: string) => {
      const trimmed = val.trim();
      if (trimmed && !/^not\s+provided$/i.test(trimmed)) {
        recordSpan("Nationality", `${label}: ${trimmed}`);
        return `${label}: [REDACTED_NATIONALITY]`;
      }
      return `${label}: ${val}`;
    }
  );

  // 11. Disability / Medical status
  text = text.replace(
    /\b(Disability[ \t]*Status|Disability|Differently[ \t]*Abled|PWD[ \t]*Status|Medical[ \t]*Condition)[ \t]*[:\-][ \t]*([^\n,;]+)/gi,
    (_m, label: string, val: string) => {
      const trimmed = val.trim();
      if (trimmed && !/^not\s+provided$/i.test(trimmed)) {
        recordSpan("Disability", `${label}: ${trimmed}`);
        return `${label}: [REDACTED_DISABILITY]`;
      }
      return `${label}: ${val}`;
    }
  );
  text = text.replace(
    /\b(wheelchair\s+user|person\s+with\s+(?:a\s+)?disability|visual\s+impairment|hearing\s+impairment)\b/gi,
    (match: string) => {
      recordSpan("Disability", match);
      return "[REDACTED_DISABILITY]";
    }
  );

  const orderedCategories: SensitiveCategory[] = [
    "Name",
    "Email",
    "Phone",
    "Address",
    "Photo",
    "Age / DOB",
    "Gender",
    "Marital Status",
    "Religion / Caste",
    "Nationality",
    "Disability",
  ];

  const ignoredTypes = orderedCategories.filter((cat) => foundSet.has(cat));

  return {
    redactedText: text,
    ignoredTypes,
    detectedName,
    redactionCount: spans.length,
    spans,
  };
}
