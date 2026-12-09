import type {
  ConsistencyTestRow,
  CriterionEvaluation,
  CriterionRating,
  JobCriterion,
  PrivacyFilterResult,
  SingleModeAnalysis,
} from "../types/fairhire";
import { runPrivacyFilter } from "./privacyFilter";

const HEADING_ONLY_REGEX =
  /^(skills|technical skills|experience|work experience|education|projects|summary|profile|certifications|objective|achievements|career break|gap|languages|interests)\s*:?$/i;

const LABEL_PREFIX_REGEX =
  /^(skills|technical skills|core skills|experience|work experience|education|qualification|projects|summary|profile|certifications|tools|stack|frameworks|languages)\s*[:\-]\s*/i;

const CAREER_BREAK_REGEX =
  /\b(career\s+break|caregiving\s+break|career\s+gap|sabbatical|gap\s+year|maternity\s+leave|paternity\s+leave|parental\s+leave|medical\s+leave|break\s+from\s+work)\b/i;

const KNOWN_SKILLS_LEXICON = [
  "React",
  "TypeScript",
  "JavaScript",
  "HTML",
  "CSS",
  "Tailwind CSS",
  "Next.js",
  "Node.js",
  "Express",
  "Python",
  "Django",
  "FastAPI",
  "Java",
  "Spring Boot",
  "SQL",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "REST API",
  "GraphQL",
  "Git",
  "GitHub",
  "Docker",
  "Kubernetes",
  "AWS",
  "CI/CD",
  "Jest",
  "Unit Testing",
  "Playwright",
  "Figma",
  "Accessibility",
  "Data Structures",
  "Algorithms",
  "SEO",
  "Excel",
  "Communication",
  "Project Management",
];

const STOP_WORDS = new Set([
  "with",
  "and",
  "the",
  "for",
  "are",
  "seeking",
  "looking",
  "role",
  "team",
  "using",
  "work",
  "working",
  "strong",
  "good",
  "experience",
  "skills",
  "proficiency",
  "equivalent",
  "through",
  "from",
  "that",
  "this",
  "will",
  "have",
  "must",
  "requirements",
  "summary",
  "location",
  "hybrid",
  "remote",
  "nice",
  "have",
  "ability",
  "build",
  "design",
  "modern",
  "practical",
]);

/**
 * Automatically extracts evaluation criteria and balanced weights (totaling 100%)
 * directly from the Job Description text, removing manual criteria setup.
 */
export function extractCriteriaFromJD(jobDescription: string): JobCriterion[] {
  const jd = jobDescription.trim();
  if (!jd) {
    return [
      {
        id: "crit_general",
        name: "Core Role Requirements",
        keywords: ["experience", "skills", "project"],
        priority: "must-have",
        weight: 100,
      },
    ];
  }

  // Extract requirement lines (bullets or explicit Criteria/Requirements lines)
  const lines = jd
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 8);

  const bulletLines = lines.filter(
    (l) =>
      /^[-*•\d.]+\s+/.test(l) ||
      /^(criteria|requirement|must\s*have|nice\s*to\s*have|skills?)\s*[:\-]/i.test(l)
  );

  const candidateLines =
    bulletLines.length >= 2
      ? bulletLines
      : jd
          .split(/[.;]\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 10)
          .slice(0, 6);

  const extracted: JobCriterion[] = [];

  candidateLines.slice(0, 6).forEach((rawLine, idx) => {
    const cleanLine = rawLine
      .replace(/^[-*•\d.)]+\s+/, "")
      .replace(/^(criteria|requirement|skills?)\s*[:\-]\s*/i, "")
      .trim();
    if (!cleanLine) return;

    const isNiceToHave = /nice[\s-]to[\s-]have|optional|preferred|plus|bonus/i.test(
      cleanLine
    );

    // Build concise title from segment before colon or first 5 words
    const colonIdx = cleanLine.indexOf(":");
    let title =
      colonIdx > 3 && colonIdx < 48
        ? cleanLine.slice(0, colonIdx).trim()
        : cleanLine
            .replace(/\(.*?\)/g, "")
            .split(/\s+/)
            .slice(0, 5)
            .join(" ")
            .replace(/[,:;.-]+$/, "");

    if (!title) title = `Requirement ${idx + 1}`;

    // Find known multi-word skills first, then meaningful tokens
    const lowerLine = cleanLine.toLowerCase();
    const keywords = new Set<string>();

    for (const skill of KNOWN_SKILLS_LEXICON) {
      if (lowerLine.includes(skill.toLowerCase())) {
        keywords.add(skill.toLowerCase());
      }
    }

    // Add technical/domain words from the requirement line
    const tokens = cleanLine
      .replace(/[()]/g, " ")
      .split(/[\s,/]+/)
      .map((t) => t.replace(/^[^a-zA-Z0-9+#.]+|[^a-zA-Z0-9+#.]+$/g, "").toLowerCase())
      .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));

    for (const tok of tokens) {
      if (keywords.size < 7) {
        keywords.add(tok);
      }
    }

    extracted.push({
      id: `jd_crit_${idx + 1}`,
      name: title,
      keywords: Array.from(keywords).slice(0, 7),
      priority: isNiceToHave ? "nice-to-have" : "must-have",
      weight: 0,
    });
  });

  if (extracted.length === 0) {
    const fallbackTokens = jd
      .split(/[\s,;.\n]+/)
      .map((t) => t.replace(/[^a-zA-Z0-9+#.]/g, "").toLowerCase())
      .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
    return [
      {
        id: "jd_crit_1",
        name: "Job Description Match",
        keywords: Array.from(new Set(fallbackTokens)).slice(0, 10),
        priority: "must-have",
        weight: 100,
      },
    ];
  }

  // Distribute 100% smoothly (must-have gets slightly higher share than nice-to-have)
  const rawShares = extracted.map((c) =>
    c.priority === "must-have" ? 2 : 1
  );
  const totalShare = rawShares.reduce((a, b) => a + b, 0);
  const weights = rawShares.map((s) => Math.round((s / totalShare) * 100));
  const diff = 100 - weights.reduce((a, b) => a + b, 0);
  if (weights.length > 0) weights[0] += diff;

  return extracted.map((c, i) => ({ ...c, weight: weights[i] }));
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeForMatch(str: string): string {
  return str
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function verifyEvidenceQuote(
  quote: string,
  originalText: string
): boolean {
  const cleanQuote = quote.trim();
  if (!cleanQuote || /^not\s+provided$/i.test(cleanQuote)) {
    return true;
  }
  const normQuote = normalizeForMatch(cleanQuote).replace(/^["']|["']$/g, "");
  const normOrig = normalizeForMatch(originalText);

  if (normQuote.length < 4) return false;
  if (normOrig.includes(normQuote)) return true;

  const withoutEllipsis = normQuote.replace(/\.{3}$/, "").trim();
  if (withoutEllipsis.length >= 12 && normOrig.includes(withoutEllipsis)) {
    return true;
  }
  return false;
}

function extractContentClauses(redactedText: string): string[] {
  const rawLines = redactedText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const clauses: string[] = [];

  for (const line of rawLines) {
    if (HEADING_ONLY_REGEX.test(line)) continue;
    if (/^\[REDACTED_[A-Z_]+\]$/i.test(line)) continue;

    const stripped = line.replace(LABEL_PREFIX_REGEX, "").trim();
    if (!stripped || /^not\s+provided$/i.test(stripped)) continue;
    if (stripped.includes("[REDACTED_")) continue;

    const parts = stripped.split(/(?<=[.;])\s+/).filter((p) => p.trim().length > 3);
    if (parts.length > 0) {
      clauses.push(...parts.map((p) => p.trim()));
    } else {
      clauses.push(stripped);
    }
  }

  return clauses;
}

function keywordMatchesText(keyword: string, text: string): boolean {
  const clean = keyword.trim().toLowerCase();
  if (!clean) return false;
  const escaped = escapeRegex(clean);
  const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i");
  return regex.test(text);
}

function extractExperienceInfo(redactedText: string): {
  years: number | null;
  provided: boolean;
  summary: string;
  careerBreakDetected: boolean;
  careerBreakNote: string;
} {
  const lines = redactedText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let careerBreakDetected = false;
  let careerBreakNote = "";

  const nonBreakLines: string[] = [];
  for (const line of lines) {
    if (CAREER_BREAK_REGEX.test(line)) {
      careerBreakDetected = true;
      if (!careerBreakNote) {
        careerBreakNote =
          "Career break noted cleanly without lowering the score.";
      }
    } else {
      nonBreakLines.push(line);
    }
  }

  const workText = nonBreakLines.join("\n");

  if (/\bexperience\s*[:\-]\s*not\s+provided\b/i.test(workText)) {
    return {
      years: null,
      provided: false,
      summary: "Not provided",
      careerBreakDetected,
      careerBreakNote,
    };
  }

  let totalYears = 0;
  let foundDuration = false;
  const highlights: string[] = [];

  const explicitTotalMatch = workText.match(
    /(\d+(?:\.\d+)?)\s*\+?\s*(years?|yrs?|months?|mos?)\s+total\b/i
  );

  if (explicitTotalMatch) {
    const val = parseFloat(explicitTotalMatch[1]);
    const unit = explicitTotalMatch[2].toLowerCase();
    totalYears = unit.startsWith("m") ? val / 12 : val;
    foundDuration = true;
    highlights.push(`${Number(totalYears.toFixed(1))} yrs total`);
  } else {
    const yearMatches = [
      ...workText.matchAll(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\b/gi),
    ];
    for (const m of yearMatches) {
      totalYears += parseFloat(m[1]);
      foundDuration = true;
    }

    const monthMatches = [
      ...workText.matchAll(/(\d+(?:\.\d+)?)\s*[-]?\s*(?:months?|mos?)\b/gi),
    ];
    for (const m of monthMatches) {
      totalYears += parseFloat(m[1]) / 12;
      foundDuration = true;
    }
  }

  if (/\binternship|intern\b/i.test(workText)) highlights.push("internship included");
  if (/\bfreelance|freelancer|contract\b/i.test(workText))
    highlights.push("freelance included");
  if (/\bproject|projects|built|deployed\b/i.test(workText))
    highlights.push("projects included");

  if (!foundDuration && highlights.length === 0) {
    return {
      years: null,
      provided: false,
      summary: "Not provided",
      careerBreakDetected,
      careerBreakNote,
    };
  }

  if (!foundDuration && highlights.length > 0) {
    return {
      years: null,
      provided: false,
      summary: `Duration not stated (${highlights.join(", ")})`,
      careerBreakDetected,
      careerBreakNote,
    };
  }

  const roundedYears = Math.round(totalYears * 10) / 10;
  return {
    years: roundedYears,
    provided: true,
    summary: `${roundedYears} ${roundedYears === 1 ? "year" : "years"}${
      highlights.length > 0 ? ` (${highlights.join(", ")})` : ""
    }`,
    careerBreakDetected,
    careerBreakNote,
  };
}

function extractEducation(redactedText: string): string {
  if (/\beducation\s*[:\-]\s*not\s+provided\b/i.test(redactedText)) {
    return "Not provided";
  }

  const clauses = extractContentClauses(redactedText);
  const degreeRegex =
    /\b(B\.?Tech|B\.?E\.?|B\.?Sc|M\.?Tech|M\.?Sc|BCA|MCA|MBA|Ph\.?D|Bachelor(?:'s)?|Master(?:'s)?|Diploma\s+in|Computer\s+Science|Information\s+Technology|Software\s+Engineering)\b/i;

  for (const clause of clauses) {
    if (degreeRegex.test(clause)) {
      return clause.slice(0, 140);
    }
  }
  return "Not provided";
}

function extractSkills(
  redactedText: string,
  criteria: JobCriterion[]
): string[] {
  const found = new Set<string>();
  const allTerms = new Set<string>(KNOWN_SKILLS_LEXICON);
  for (const c of criteria) {
    for (const kw of c.keywords) {
      if (kw.trim().length > 1) allTerms.add(kw.trim());
    }
  }

  for (const term of allTerms) {
    if (keywordMatchesText(term, redactedText)) {
      const canonical = KNOWN_SKILLS_LEXICON.find(
        (k) => k.toLowerCase() === term.toLowerCase()
      );
      found.add(canonical ?? term);
    }
  }
  return Array.from(found);
}

export function finalizeAnalysisMetrics(
  mode: "rule-based" | "ai",
  modelLabel: string,
  originalText: string,
  criteria: JobCriterion[],
  rawEvals: Array<{
    criterionId: string;
    rating: CriterionRating;
    evidenceQuote: string;
  }>,
  skillsFound: string[],
  education: string,
  experienceYears: number | null,
  experienceProvided: boolean,
  experienceSummary: string,
  careerBreakDetected: boolean,
  careerBreakNote: string,
  summaryText?: string,
  strengthsList?: string[],
  gapsList?: string[],
  aiFallbackReason?: string
): SingleModeAnalysis {
  let weightedEarned = 0;
  let notProvidedWeight = 0;
  let missingMustHaves = 0;
  let unverifiedCount = 0;
  const missingFields: string[] = [];

  const criteriaEvaluations: CriterionEvaluation[] = criteria.map((criterion) => {
    const match = rawEvals.find((e) => e.criterionId === criterion.id);
    const rating: CriterionRating =
      match?.rating === "Met" || match?.rating === "Partial"
        ? match.rating
        : "Not provided";

    let evidenceQuote = (match?.evidenceQuote ?? "Not provided").trim();
    if (rating === "Not provided" || !evidenceQuote) {
      evidenceQuote = "Not provided";
    }

    const verified =
      rating === "Not provided"
        ? true
        : verifyEvidenceQuote(evidenceQuote, originalText);

    if (!verified) {
      unverifiedCount++;
    }

    const multiplier = rating === "Met" ? 1 : rating === "Partial" ? 0.5 : 0;
    const pointsEarned = Math.round(criterion.weight * multiplier * 10) / 10;
    weightedEarned += pointsEarned;

    if (rating === "Not provided") {
      notProvidedWeight += criterion.weight;
      missingFields.push(criterion.name);
      if (criterion.priority === "must-have") {
        missingMustHaves++;
      }
    }

    return {
      criterionId: criterion.id,
      criterionName: criterion.name,
      priority: criterion.priority,
      weight: criterion.weight,
      rating,
      pointsEarned,
      evidenceQuote,
      verified,
    };
  });

  if (education === "Not provided") {
    missingFields.push("Education");
  }
  if (!experienceProvided) {
    missingFields.push("Experience duration");
  }

  const score = Math.round(weightedEarned * 10) / 10;
  const minScore = score;
  const maxScore = Math.min(100, Math.round((weightedEarned + notProvidedWeight) * 10) / 10);

  const criteriaCompleteness = Math.max(0, 100 - notProvidedWeight);
  const profileBonusPenalty =
    (education === "Not provided" ? 10 : 0) + (!experienceProvided ? 10 : 0);
  const completenessPct = Math.max(
    0,
    Math.min(100, Math.round(criteriaCompleteness - profileBonusPenalty * 0.5))
  );

  const needsInfo =
    notProvidedWeight >= 35 ||
    (education === "Not provided" && !experienceProvided) ||
    missingMustHaves >= 2;

  const metList = criteriaEvaluations
    .filter((e) => e.rating === "Met")
    .map((e) => e.criterionName);
  const partialList = criteriaEvaluations
    .filter((e) => e.rating === "Partial")
    .map((e) => e.criterionName);

  const computedStrengths =
    strengthsList && strengthsList.length > 0
      ? strengthsList
      : metList.length > 0
      ? metList.slice(0, 4)
      : partialList.map((p) => `${p} (partial)`).slice(0, 3);

  const partialGapLabels = partialList.map((p) => `${p} (only partially matched)`);
  const computedGaps =
    gapsList && gapsList.length > 0
      ? gapsList
      : [...missingFields, ...partialGapLabels].slice(0, 4);

  const computedSummary =
    summaryText && summaryText.trim().length > 0
      ? summaryText.trim()
      : needsInfo
      ? `Missing key background details (${missingFields.slice(0, 2).join(", ")}), so the score ranges from ${minScore}% to ${maxScore}%. Ask for missing info before deciding.`
      : score >= 80
      ? `Strong fit (${score}%) — meets ${metList.length} of ${criteriaEvaluations.length} job requirements with clear resume evidence. Recommended for interview.`
      : score >= 60
      ? `Moderate fit (${score}%) — meets ${metList.length} requirement(s) fully and ${partialList.length} partially, with gaps in ${computedGaps.slice(0, 2).join(", ") || "some areas"}.`
      : `Low fit (${score}%) — missing several core requirements (${computedGaps.slice(0, 2).join(", ") || "key role skills"}). Not recommended unless other details are provided.`;

  return {
    mode,
    modelLabel,
    summary: computedSummary,
    strengths: computedStrengths,
    gaps: computedGaps,
    skillsFound,
    education,
    experienceYears,
    experienceProvided,
    experienceSummary,
    careerBreakDetected,
    careerBreakNote,
    criteriaEvaluations,
    score,
    minScore,
    maxScore,
    completenessPct,
    needsInfo,
    missingFields: Array.from(new Set(missingFields)),
    unverifiedCount,
    aiFallbackReason,
  };
}

export function evaluateCandidateRuleBased(
  originalText: string,
  privacy: PrivacyFilterResult,
  criteria: JobCriterion[],
  aiFallbackReason?: string
): SingleModeAnalysis {
  const redacted = privacy.redactedText;
  const clauses = extractContentClauses(redacted);
  const exp = extractExperienceInfo(redacted);
  const education = extractEducation(redacted);
  const skillsFound = extractSkills(redacted, criteria);

  const rawEvals = criteria.map((criterion) => {
    const cleanKeywords = criterion.keywords
      .map((k) => k.trim())
      .filter(Boolean);

    if (cleanKeywords.length === 0) {
      return {
        criterionId: criterion.id,
        rating: "Not provided" as CriterionRating,
        evidenceQuote: "Not provided",
      };
    }

    const matchedKeywords = cleanKeywords.filter((kw) =>
      keywordMatchesText(kw, redacted)
    );

    if (matchedKeywords.length === 0) {
      return {
        criterionId: criterion.id,
        rating: "Not provided" as CriterionRating,
        evidenceQuote: "Not provided",
      };
    }

    let bestClause = "";
    let bestHits = 0;

    for (const clause of clauses) {
      const hits = matchedKeywords.filter((kw) =>
        keywordMatchesText(kw, clause)
      ).length;
      if (hits > bestHits) {
        bestHits = hits;
        bestClause = clause;
      }
    }

    if (!bestClause) {
      return {
        criterionId: criterion.id,
        rating: "Not provided" as CriterionRating,
        evidenceQuote: "Not provided",
      };
    }

    const requiredForMet =
      cleanKeywords.length === 1
        ? 1
        : Math.max(2, Math.ceil(cleanKeywords.length * 0.5));

    const rating: CriterionRating =
      matchedKeywords.length >= requiredForMet ? "Met" : "Partial";

    const quote =
      bestClause.length > 150 ? bestClause.slice(0, 147) + "..." : bestClause;

    return {
      criterionId: criterion.id,
      rating,
      evidenceQuote: quote,
    };
  });

  return finalizeAnalysisMetrics(
    "rule-based",
    "Smart Fallback Engine",
    originalText,
    criteria,
    rawEvals,
    skillsFound,
    education,
    exp.years,
    exp.provided,
    exp.summary,
    exp.careerBreakDetected,
    exp.careerBreakNote,
    undefined,
    undefined,
    undefined,
    aiFallbackReason
  );
}

/**
 * Calls live Gemini AI endpoint using ONLY browser-redacted text and JD/criteria.
 * Falls back smoothly if offline so evaluation always completes.
 */
export async function evaluateCandidateWithAI(
  originalText: string,
  privacy: PrivacyFilterResult,
  criteria: JobCriterion[],
  candidateRef: string,
  jobDescription = ""
): Promise<SingleModeAnalysis> {
  try {
    const res = await fetch("/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        redactedText: privacy.redactedText,
        jobDescription,
        criteria,
        candidateRef,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data?.evaluation) {
      const reason =
        data?.error ||
        `AI service returned status ${res.status}.`;
      return evaluateCandidateRuleBased(originalText, privacy, criteria, reason);
    }

    const ev = data.evaluation as {
      summary?: string;
      strengths?: string[];
      gaps?: string[];
      skillsFound?: string[];
      education?: string;
      experienceYears?: number;
      experienceProvided?: boolean;
      experienceSummary?: string;
      careerBreakDetected?: boolean;
      careerBreakNote?: string;
      criteriaEvaluations?: Array<{
        criterionId: string;
        rating: string;
        evidenceQuote: string;
      }>;
    };

    const normalizedEvals = (ev.criteriaEvaluations ?? []).map((item) => {
      const r: CriterionRating =
        item.rating === "Met" || item.rating === "Partial"
          ? item.rating
          : "Not provided";
      return {
        criterionId: item.criterionId,
        rating: r,
        evidenceQuote: item.evidenceQuote || "Not provided",
      };
    });

    return finalizeAnalysisMetrics(
      "ai",
      "Live Gemini AI",
      originalText,
      criteria,
      normalizedEvals,
      Array.isArray(ev.skillsFound) ? ev.skillsFound : [],
      ev.education || "Not provided",
      typeof ev.experienceYears === "number" ? ev.experienceYears : null,
      Boolean(ev.experienceProvided),
      ev.experienceSummary || "Not provided",
      Boolean(ev.careerBreakDetected),
      ev.careerBreakNote || "",
      ev.summary,
      Array.isArray(ev.strengths) ? ev.strengths : undefined,
      Array.isArray(ev.gaps) ? ev.gaps : undefined
    );
  } catch (err) {
    const reason =
      err instanceof Error
        ? err.message
        : "Network error reaching AI service.";
    return evaluateCandidateRuleBased(originalText, privacy, criteria, reason);
  }
}

export function runConsistencyStressTest(
  docs: Array<{ anonId: string; rawText: string; originalScore: number }>,
  criteria: JobCriterion[]
): ConsistencyTestRow[] {
  const syntheticSensitiveBlock = [
    "Name: Jordan Vance",
    "Email: jordan.vance@example.org",
    "Phone: +1 555-829-4410",
    "Age: 52",
    "Gender: Non-binary",
    "Marital Status: Divorced",
    "Religion: Buddhist",
    "Nationality: Canadian",
    "Address: 742 Evergreen Terrace",
    "Photo: Headshot attached",
  ].join("\n");

  return docs.map((doc) => {
    const firstPrivacy = runPrivacyFilter(doc.rawText);
    const strippedText = firstPrivacy.redactedText.replace(
      /\[REDACTED_[A-Z_]+\]/g,
      ""
    );
    const strippedPrivacy = runPrivacyFilter(strippedText);
    const strippedAnalysis = evaluateCandidateRuleBased(
      strippedText,
      strippedPrivacy,
      criteria
    );

    const swappedRaw = `${syntheticSensitiveBlock}\n${strippedText}`;
    const swappedPrivacy = runPrivacyFilter(swappedRaw);
    const swappedAnalysis = evaluateCandidateRuleBased(
      swappedRaw,
      swappedPrivacy,
      criteria
    );

    return {
      candidateAnonId: doc.anonId,
      originalScore: doc.originalScore,
      strippedScore: strippedAnalysis.score,
      swappedScore: swappedAnalysis.score,
      identical:
        doc.originalScore === strippedAnalysis.score &&
        doc.originalScore === swappedAnalysis.score,
    };
  });
}
