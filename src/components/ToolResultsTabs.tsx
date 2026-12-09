import React, { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  Mail,
  Printer,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type {
  CriterionRating,
  EvaluatedCandidate,
  HumanDecision,
  JobCriterion,
} from "../types/fairhire";

interface ToolResultsTabsProps {
  candidates: EvaluatedCandidate[];
  criteria: JobCriterion[];
  jobDescription: string;
  blindMode: boolean;
  onToggleBlindMode: () => void;
  revealedIds: Record<string, boolean>;
  onToggleRevealCandidate: (id: string) => void;
  onUpdateDecision: (id: string, decision: HumanDecision) => void;
  onLogMessageAction: (anonId: string, summary: string) => void;
}

type ResultTabId = "all-comparison" | "privacy-export";
type DecisionFilter = "all" | "choose" | "hold" | "skip";

type RecommendationTier = {
  tier: "choose" | "hold" | "skip";
  label: string;
  badgeClass: string;
  reason: string;
};

function getRecommendation(cand: EvaluatedCandidate, rank?: number): RecommendationTier {
  const a = cand.primaryAnalysis;
  if (a.needsInfo) {
    return {
      tier: "hold",
      label: "Missing Info · Ask or Skip",
      badgeClass:
        "bg-amber-100/90 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700",
      reason: `Does not provide ${a.missingFields.slice(0, 3).join(", ") || "key resume details"}.`,
    };
  }
  if (a.score >= 75) {
    return {
      tier: "choose",
      label: rank === 1 ? "Best Match · Choose First" : "Strong Fit · Choose",
      badgeClass:
        "bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-300/80 dark:border-emerald-700",
      reason:
        rank === 1
          ? "Top match for the role — meets key requirements with clear resume proof."
          : "Strong match across required job skills and experience.",
    };
  }
  if (a.score >= 55) {
    return {
      tier: "hold",
      label: "Moderate Fit · Backup",
      badgeClass:
        "bg-sky-100/90 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200 border border-sky-300/80 dark:border-sky-700",
      reason:
        a.gaps.length > 0
          ? `Has a partial base, but lacks ${a.gaps.slice(0, 2).join(", ")}.`
          : "Consider only as a backup candidate.",
    };
  }
  return {
    tier: "skip",
    label: "Worst Fit · Skip",
    badgeClass:
      "bg-rose-100/90 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 border border-rose-300/80 dark:border-rose-700",
    reason:
      a.gaps.length > 0
        ? `Does not have: ${a.gaps.slice(0, 3).join(", ")}.`
        : "Does not meet most requirements for this role.",
  };
}

function RatingChip({ rating }: { rating: CriterionRating }) {
  if (rating === "Met") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 whitespace-nowrap">
        <Check className="w-3 h-3" />
        <span>Matched</span>
      </span>
    );
  }
  if (rating === "Partial") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 whitespace-nowrap">
        <span>Partial</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 whitespace-nowrap">
      <span>Missing</span>
    </span>
  );
}

const STATUS_OPTIONS: HumanDecision[] = [
  "Pending",
  "Invite to interview",
  "Hold for more information",
  "Not progressing",
];

export function ToolResultsTabs({
  candidates,
  criteria,
  jobDescription,
  blindMode,
  onToggleBlindMode,
  revealedIds,
  onToggleRevealCandidate,
  onUpdateDecision,
  onLogMessageAction,
}: ToolResultsTabsProps) {
  const shouldReduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<ResultTabId>("all-comparison");
  const [decisionFilter, setDecisionFilter] = useState<DecisionFilter>("all");
  const [expandedEvidenceIds, setExpandedEvidenceIds] = useState<Record<string, boolean>>({});
  const [expandedRedactedIds, setExpandedRedactedIds] = useState<Record<string, boolean>>({});
  const [copiedState, setCopiedState] = useState<"report" | "csv" | null>(null);

  const [messageTargetId, setMessageTargetId] = useState<string | null>(null);
  const [messageTemplate, setMessageTemplate] = useState<"interview" | "missing-info" | "update">("interview");
  const [messageSubject, setMessageSubject] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [sentBadgeIds, setSentBadgeIds] = useState<Record<string, string>>({});
  const [msgCopied, setMsgCopied] = useState(false);

  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const roleTitle = useMemo(() => {
    const match = jobDescription.match(/Role\s*[:\-]\s*([^\n]+)/i);
    if (match?.[1]?.trim()) return match[1].trim();
    const firstLine = jobDescription.split("\n").find((l) => l.trim().length > 0);
    return firstLine ? firstLine.trim().slice(0, 70) : "Open Position";
  }, [jobDescription]);

  const getDisplayName = (c: EvaluatedCandidate) => {
    const isRevealed = !blindMode || Boolean(revealedIds[c.id]);
    return isRevealed ? `${c.revealedName} (${c.anonId})` : c.anonId;
  };

  const buildDraftMessage = (
    c: EvaluatedCandidate,
    tpl: "interview" | "missing-info" | "update"
  ) => {
    const greetingName =
      !blindMode || Boolean(revealedIds[c.id]) ? c.revealedName : c.anonId;
    if (tpl === "interview") {
      return {
        subject: `Interview Invitation — ${roleTitle}`,
        body: `Hello ${greetingName},\n\nThank you for applying for the ${roleTitle} role. Your skills and experience stood out as a strong match for our team, and we would love to invite you for an interview.\n\nPlease reply with two or three times that work best for you this week.\n\nBest regards,\nHiring Team`,
      };
    }
    if (tpl === "missing-info") {
      const missingList =
        c.primaryAnalysis.missingFields.length > 0
          ? c.primaryAnalysis.missingFields.join(", ")
          : "additional project or experience details";
      return {
        subject: `Quick Question on Your Application — ${roleTitle}`,
        body: `Hello ${greetingName},\n\nThank you for applying for the ${roleTitle} role. Before we finalize our shortlist, could you please share a few quick details about: ${missingList}?\n\nBest regards,\nHiring Team`,
      };
    }
    return {
      subject: `Update on Your Application — ${roleTitle}`,
      body: `Hello ${greetingName},\n\nThank you for applying for the ${roleTitle} role. After reviewing your profile against our current role requirements, we will not be moving forward at this time, but we appreciate your interest and wish you the best.\n\nBest regards,\nHiring Team`,
    };
  };

  const openMessageComposer = (
    c: EvaluatedCandidate,
    defaultTpl: "interview" | "missing-info" | "update",
    scrollToCard = false
  ) => {
    const draft = buildDraftMessage(c, defaultTpl);
    setActiveTab("all-comparison");
    setMessageTargetId(c.id);
    setMessageTemplate(defaultTpl);
    setMessageSubject(draft.subject);
    setMessageBody(draft.body);
    setMsgCopied(false);

    if (scrollToCard) {
      setTimeout(() => {
        cardRefs.current[c.id]?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 60);
    }
  };

  const orderedAll = useMemo(
    () => [...candidates].sort((a, b) => a.manualOrderIndex - b.manualOrderIndex),
    [candidates]
  );

  const rankPositions = useMemo(() => {
    const map: Record<string, number> = {};
    let currentRank = 1;
    orderedAll.forEach((cand, idx) => {
      if (
        idx > 0 &&
        cand.primaryAnalysis.score !== orderedAll[idx - 1].primaryAnalysis.score
      ) {
        currentRank = idx + 1;
      }
      map[cand.id] = currentRank;
    });
    return map;
  }, [orderedAll]);

  const topScore = orderedAll[0]?.primaryAnalysis.score ?? null;
  const tiedTopCandidates = useMemo(
    () =>
      topScore !== null
        ? orderedAll.filter((c) => c.primaryAnalysis.score === topScore)
        : orderedAll.slice(0, 1),
    [orderedAll, topScore]
  );
  const topCandidate = tiedTopCandidates[0] ?? orderedAll[0] ?? null;

  // Worst candidate is the lowest-scoring candidate when >= 2 candidates exist
  const worstCandidate =
    orderedAll.length >= 2 ? orderedAll[orderedAll.length - 1] : null;

  const groupedByAdvice = useMemo(() => {
    const choose: EvaluatedCandidate[] = [];
    const hold: EvaluatedCandidate[] = [];
    const skip: EvaluatedCandidate[] = [];

    for (const c of orderedAll) {
      const rec = getRecommendation(c, rankPositions[c.id]);
      if (rec.tier === "choose") choose.push(c);
      else if (rec.tier === "hold") hold.push(c);
      else skip.push(c);
    }
    return { choose, hold, skip };
  }, [orderedAll, rankPositions]);

  const filteredCandidates = useMemo(() => {
    if (decisionFilter === "all") return orderedAll;
    return orderedAll.filter(
      (c) => getRecommendation(c, rankPositions[c.id]).tier === decisionFilter
    );
  }, [orderedAll, decisionFilter, rankPositions]);

  const toggleEvidence = (id: string) =>
    setExpandedEvidenceIds((prev) => ({ ...prev, [id]: !prev[id] }));
  const toggleRedacted = (id: string) =>
    setExpandedRedactedIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const buildPlainReportText = () => {
    const lines: string[] = [
      `FAIRHIRE ASSIST — FULL CANDIDATE COMPARISON REPORT (${roleTitle})`,
      `Generated: ${new Date().toLocaleString()}`,
      "",
      "JOB REQUIREMENTS CHECKED:",
      ...criteria.map((c) => `- ${c.name} (${c.weight}%)`),
      "",
      "ALL UPLOADED CANDIDATES COMPARISON:",
      ...orderedAll.map((c, idx) => {
        const a = c.primaryAnalysis;
        const rec = getRecommendation(c, rankPositions[c.id]);
        const scoreLabel = a.needsInfo
          ? `${a.minScore}%-${a.maxScore}% (Missing info)`
          : `${a.score}% Match`;
        return [
          `#${rankPositions[c.id] ?? idx + 1} ${getDisplayName(c)} (${c.fileName}) — ${scoreLabel} | Advice: ${rec.label}`,
          `   Why: ${rec.reason}`,
          `   Strong Areas: ${a.strengths.join(", ") || "None highlighted"}`,
          `   What Is Missing: ${a.gaps.join(", ") || "Nothing missing"}`,
          `   Status: ${c.humanDecision}`,
        ].join("\n");
      }),
    ];
    return lines.join("\n");
  };

  const buildCsvText = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const header = [
      "Rank",
      "Candidate",
      "File",
      "MatchScore",
      "Recommendation",
      "Reason",
      "WhatIsStrong",
      "WhatIsMissing",
      "Education",
      "Experience",
      "Status",
      ...criteria.map((c) => `${c.name} (${c.weight}%)`),
    ]
      .map(esc)
      .join(",");

    const rows = orderedAll.map((c, idx) => {
      const a = c.primaryAnalysis;
      const rec = getRecommendation(c, rankPositions[c.id]);
      const scoreVal = a.needsInfo
        ? `${a.minScore}%-${a.maxScore}%`
        : `${a.score}%`;
      return [
        rankPositions[c.id] ?? idx + 1,
        getDisplayName(c),
        c.fileName,
        scoreVal,
        rec.label,
        rec.reason,
        a.strengths.join("; ") || "None",
        a.gaps.join("; ") || "Nothing missing",
        a.education,
        a.experienceSummary,
        c.humanDecision,
        ...criteria.map((crit) => {
          const ev = a.criteriaEvaluations.find(
            (e) => e.criterionId === crit.id
          );
          return ev ? `${ev.rating}: ${ev.evidenceQuote}` : "Not provided";
        }),
      ]
        .map(esc)
        .join(",");
    });

    return [header, ...rows].join("\n");
  };

  const handleCopy = async (kind: "report" | "csv") => {
    const content =
      kind === "report" ? buildPlainReportText() : buildCsvText();
    try {
      await navigator.clipboard.writeText(content);
      setCopiedState(kind);
      setTimeout(() => setCopiedState(null), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (candidates.length === 0) {
    return (
      <div className="rounded-3xl pastel-glass border-dashed p-10 text-center space-y-2">
        <p className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Your full candidate comparison &amp; hiring guide will appear here
        </p>
        <p className="text-sm text-slate-700 dark:text-slate-300 max-w-lg mx-auto">
          Add a job description and resumes above (or click &ldquo;Load Sample
          Data&rdquo;), then click &ldquo;Analyze &amp; Compare All Candidates&rdquo;.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top 2-Column Decision Spotlight: Best Fit vs Worst Fit / Who to Skip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Best Candidate for the Role */}
        {topCandidate && (
          <div
            className={`${
              worstCandidate ? "lg:col-span-6" : "lg:col-span-12"
            } rounded-3xl pastel-glass bg-gradient-to-br from-teal-50/85 via-white/85 to-emerald-50/80 dark:from-teal-950/45 dark:via-slate-900/75 dark:to-emerald-950/35 p-6 space-y-3.5 flex flex-col justify-between`}
          >
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-800 dark:text-teal-300">
                <Award className="w-4 h-4" />
                <span>
                  {tiedTopCandidates.length > 1
                    ? `Best for Role (${tiedTopCandidates.length} Tied at #1)`
                    : `Best Candidate for ${roleTitle}`}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-3">
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {tiedTopCandidates.length > 1
                    ? tiedTopCandidates.map((c) => getDisplayName(c)).join(" · ")
                    : getDisplayName(topCandidate)}
                </h3>
                <span className="font-mono text-base font-bold text-teal-700 dark:text-teal-300 tabular-nums">
                  {topCandidate.primaryAnalysis.needsInfo
                    ? `${topCandidate.primaryAnalysis.minScore}%–${topCandidate.primaryAnalysis.maxScore}% Match`
                    : `${topCandidate.primaryAnalysis.score}% Match`}
                </span>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {topCandidate.primaryAnalysis.summary}
              </p>

              {topCandidate.primaryAnalysis.strengths.length > 0 && (
                <div className="text-xs text-slate-700 dark:text-slate-300 pt-1">
                  <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                    Why best:{" "}
                  </span>
                  {topCandidate.primaryAnalysis.strengths.join(", ")}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 no-print">
              <button
                type="button"
                onClick={() => openMessageComposer(topCandidate, "interview", true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-teal-700 to-indigo-700 hover:from-teal-600 hover:to-indigo-600 dark:from-teal-400 dark:to-violet-400 text-white dark:text-slate-950 shadow-sm whitespace-nowrap"
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                <span>Choose &amp; Invite Top Match</span>
              </button>
            </div>
          </div>
        )}

        {/* Worst Candidate / Who to Skip & Why */}
        {worstCandidate && (
          <div className="lg:col-span-6 rounded-3xl pastel-glass bg-gradient-to-br from-rose-50/85 via-white/85 to-amber-50/80 dark:from-rose-950/35 dark:via-slate-900/75 dark:to-amber-950/30 p-6 space-y-3.5 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-rose-800 dark:text-rose-300">
                <ThumbsDown className="w-4 h-4" />
                <span>
                  Lowest Match (#{rankPositions[worstCandidate.id] ?? orderedAll.length}) · Why to Skip
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-3">
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {getDisplayName(worstCandidate)}
                </h3>
                <span className="font-mono text-base font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                  {worstCandidate.primaryAnalysis.needsInfo
                    ? `${worstCandidate.primaryAnalysis.minScore}%–${worstCandidate.primaryAnalysis.maxScore}%`
                    : `${worstCandidate.primaryAnalysis.score}% Match`}
                </span>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {worstCandidate.primaryAnalysis.summary}
              </p>

              <div className="text-xs text-rose-800 dark:text-rose-200 pt-1">
                <span className="font-semibold">What this candidate does not have: </span>
                {worstCandidate.primaryAnalysis.gaps.length > 0
                  ? worstCandidate.primaryAnalysis.gaps.join(", ")
                  : "Lacks core required experience and job skills."}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 no-print">
              <button
                type="button"
                onClick={() => onUpdateDecision(worstCandidate.id, "Not progressing")}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  worstCandidate.humanDecision === "Not progressing"
                    ? "bg-rose-700 text-white"
                    : "border border-rose-300 dark:border-rose-700 bg-rose-100/80 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200 hover:bg-rose-200/80"
                }`}
              >
                <ThumbsDown className="w-3.5 h-3.5" />
                <span>
                  {worstCandidate.humanDecision === "Not progressing"
                    ? "Skipped (Marked Not Progressing)"
                    : "Skip Candidate"}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  openMessageComposer(
                    worstCandidate,
                    worstCandidate.primaryAnalysis.needsInfo ? "missing-info" : "update",
                    true
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold pastel-glass-soft text-slate-800 dark:text-slate-200 whitespace-nowrap"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Send Update</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Auto-Extracted Job Criteria Strip */}
      {criteria.length > 0 && (
        <div className="rounded-3xl pastel-glass-soft p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Sparkles className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" />
              <span>Job Requirements Checked Across All {orderedAll.length} Candidates</span>
            </div>
            <span className="text-xs font-mono text-slate-600 dark:text-slate-400">
              {criteria.length} requirements · 100% total weight
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {criteria.map((c) => (
              <div
                key={c.id}
                className="px-3 py-1.5 rounded-xl bg-white/75 dark:bg-slate-900/60 border border-white/80 dark:border-white/10 text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2"
              >
                <span className="font-medium">{c.name}</span>
                <span className="font-mono font-semibold text-teal-700 dark:text-teal-300">
                  {c.weight}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clean Navigation Tabs & Blind Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/70 dark:border-white/10 pb-3 no-print">
        <div
          role="tablist"
          aria-label="Candidate results views"
          className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl pastel-glass-soft"
        >
          {(
            [
              { id: "all-comparison", label: `Full Comparison Table & Details (All ${orderedAll.length})` },
              { id: "privacy-export", label: "Privacy Check & Export Report" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? "bg-white dark:bg-slate-800 text-indigo-800 dark:text-teal-300 shadow-sm"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleBlindMode}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
            blindMode
              ? "border-teal-300 dark:border-teal-400/40 bg-teal-50/85 dark:bg-teal-950/45 text-teal-900 dark:text-teal-200"
              : "border-amber-300 dark:border-amber-400/40 bg-amber-50/85 dark:bg-amber-950/45 text-amber-900 dark:text-amber-200"
          }`}
        >
          {blindMode ? (
            <>
              <EyeOff className="w-3.5 h-3.5" />
              <span>Names Hidden (Click to Show Names)</span>
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span>Names Shown (Click to Hide)</span>
            </>
          )}
        </button>
      </div>

      {/* VIEW 1: FULL ALL-CANDIDATE COMPARISON, STRENGTHS, GAPS, SKIP/CHOOSE & CHART */}
      {activeTab === "all-comparison" && (
        <div className="space-y-8">
          {/* 1A. Full All-Candidates Comparison Table */}
          <div className="rounded-3xl pastel-glass p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Complete Comparison Table for All {orderedAll.length} Candidates
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Every candidate ranked from best to worst, with what they have, what they don&apos;t have, and quick Choose / Skip buttons.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 no-print">
                {(
                  [
                    { id: "all", label: `All (${orderedAll.length})` },
                    { id: "choose", label: `Choose (${groupedByAdvice.choose.length})` },
                    { id: "hold", label: `Hold (${groupedByAdvice.hold.length})` },
                    { id: "skip", label: `Skip (${groupedByAdvice.skip.length})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setDecisionFilter(f.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      decisionFilter === f.id
                        ? "bg-slate-900 dark:bg-teal-400 text-white dark:text-slate-950"
                        : "pastel-glass-soft text-slate-700 dark:text-slate-300 hover:bg-white/80"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3 pr-3 whitespace-nowrap">Rank</th>
                    <th className="py-3 px-3 min-w-[165px]">Candidate</th>
                    <th className="py-3 px-3 whitespace-nowrap">Match</th>
                    <th className="py-3 px-3 min-w-[190px]">Advice &amp; Reason</th>
                    <th className="py-3 px-3 min-w-[180px]">What Is Strong</th>
                    <th className="py-3 px-3 min-w-[190px]">What Is Missing</th>
                    {criteria.map((c) => (
                      <th key={c.id} className="py-3 px-2.5 min-w-[105px]">
                        {c.name}
                      </th>
                    ))}
                    <th className="py-3 pl-3 text-right whitespace-nowrap no-print">Choose / Skip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 align-top">
                  {filteredCandidates.map((cand) => {
                    const a = cand.primaryAnalysis;
                    const rank = rankPositions[cand.id] ?? 1;
                    const rec = getRecommendation(cand, rank);
                    const isSkipped = cand.humanDecision === "Not progressing";
                    const isChosen = cand.humanDecision === "Invite to interview";

                    return (
                      <tr
                        key={cand.id}
                        className={`transition-colors ${
                          isSkipped
                            ? "opacity-70 bg-rose-50/30 dark:bg-rose-950/15"
                            : "hover:bg-white/50 dark:hover:bg-slate-800/30"
                        }`}
                      >
                        <td className="py-3.5 pr-3 font-mono font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          #{rank}
                        </td>

                        <td className="py-3.5 px-3">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {getDisplayName(cand)}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-[170px]">
                            {cand.fileName}
                          </div>
                          {cand.humanDecision !== "Pending" && (
                            <span className="mt-1 inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {cand.humanDecision}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {a.needsInfo ? `${a.minScore}%–${a.maxScore}%` : `${a.score}%`}
                          </div>
                          <div className="w-16 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 mt-1 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                rec.tier === "choose"
                                  ? "bg-emerald-500"
                                  : rec.tier === "hold"
                                  ? "bg-amber-500"
                                  : "bg-rose-500"
                              }`}
                              style={{ width: `${Math.min(100, Math.max(4, a.score))}%` }}
                            />
                          </div>
                        </td>

                        <td className="py-3.5 px-3 space-y-1">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-lg text-[11px] font-semibold whitespace-nowrap ${rec.badgeClass}`}
                          >
                            {rec.label}
                          </span>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                            {rec.reason}
                          </p>
                        </td>

                        <td className="py-3.5 px-3 text-xs text-slate-700 dark:text-slate-200">
                          {a.strengths.length > 0 ? (
                            <ul className="space-y-0.5 list-disc pl-4">
                              {a.strengths.map((s, i) => (
                                <li key={i}>{s}</li>
                              ))}
                            </ul>
                          ) : (
                            <span className="text-slate-400">No full match found</span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 text-xs text-slate-700 dark:text-slate-200">
                          {a.gaps.length > 0 ? (
                            <ul className="space-y-0.5 list-disc pl-4 text-rose-700 dark:text-rose-300">
                              {a.gaps.map((g, i) => (
                                <li key={i}>{g}</li>
                              ))}
                            </ul>
                          ) : (
                            <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                              Nothing missing
                            </span>
                          )}
                        </td>

                        {criteria.map((crit) => {
                          const ev = a.criteriaEvaluations.find(
                            (e) => e.criterionId === crit.id
                          );
                          return (
                            <td key={crit.id} className="py-3.5 px-2.5">
                              <RatingChip rating={ev?.rating ?? "Not provided"} />
                            </td>
                          );
                        })}

                        <td className="py-3.5 pl-3 text-right whitespace-nowrap no-print">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openMessageComposer(cand, "interview", true)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                                isChosen
                                  ? "bg-emerald-700 text-white"
                                  : "bg-gradient-to-r from-teal-700 to-indigo-700 dark:from-teal-400 dark:to-violet-400 text-white dark:text-slate-950"
                              }`}
                            >
                              {isChosen ? "Invited" : "Choose"}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateDecision(
                                  cand.id,
                                  isSkipped ? "Pending" : "Not progressing"
                                )
                              }
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                                isSkipped
                                  ? "bg-rose-700 text-white"
                                  : "border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 hover:bg-rose-100/70 dark:hover:bg-rose-950/50"
                              }`}
                            >
                              {isSkipped ? "Skipped" : "Skip"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 1B. Visual Match Score Chart Across All Candidates */}
          <div className="rounded-3xl pastel-glass p-5 sm:p-6 space-y-4">
            <div>
              <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Match Score Comparison Chart (All {orderedAll.length} Candidates)
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Sorted from strongest match at the top to weakest match at the bottom.
              </p>
            </div>

            <div className="space-y-3">
              {orderedAll.map((cand, idx) => {
                const a = cand.primaryAnalysis;
                const rec = getRecommendation(cand, rankPositions[cand.id]);
                return (
                  <div key={cand.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                        #{rankPositions[cand.id] ?? idx + 1} · {getDisplayName(cand)} ·{" "}
                        <span className="font-normal text-slate-500 dark:text-slate-400">
                          {rec.label}
                        </span>
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200 shrink-0">
                        {a.needsInfo ? `${a.minScore}%–${a.maxScore}%` : `${a.score}%`}
                      </span>
                    </div>
                    <div className="relative h-3 rounded-full bg-slate-200/70 dark:bg-slate-800/80 overflow-hidden">
                      {a.needsInfo && (
                        <motion.div
                          initial={shouldReduceMotion ? false : { width: 0 }}
                          animate={{ width: `${a.maxScore}%` }}
                          transition={{ duration: 0.55, delay: idx * 0.05 }}
                          className="absolute inset-y-0 left-0 bg-amber-300/65 dark:bg-amber-500/35 rounded-full"
                        />
                      )}
                      <motion.div
                        initial={shouldReduceMotion ? false : { width: 0 }}
                        animate={{ width: `${a.score}%` }}
                        transition={{ duration: 0.6, delay: idx * 0.05 }}
                        className={`relative h-full rounded-full ${
                          rec.tier === "skip"
                            ? "bg-rose-400 dark:bg-rose-400"
                            : a.needsInfo
                            ? "bg-amber-500 dark:bg-amber-400"
                            : "bg-gradient-to-r from-teal-400 via-indigo-400 to-violet-400"
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 1C. Detailed Individual Breakdown & Message Composer */}
          <div className="space-y-4">
            <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Detailed Breakdown for All {filteredCandidates.length} Candidates
            </h4>

            {filteredCandidates.map((cand) => {
              const a = cand.primaryAnalysis;
              const rank = rankPositions[cand.id] ?? 1;
              const rec = getRecommendation(cand, rank);
              const isOpen = Boolean(expandedEvidenceIds[cand.id]);
              const isRevealed = !blindMode || Boolean(revealedIds[cand.id]);
              const isSkipped = cand.humanDecision === "Not progressing";

              return (
                <div
                  key={cand.id}
                  ref={(el) => {
                    cardRefs.current[cand.id] = el;
                  }}
                  className={`rounded-3xl pastel-glass p-5 sm:p-6 space-y-4 transition-opacity ${
                    isSkipped ? "opacity-80" : ""
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500/15 to-violet-500/15 border border-teal-500/25 flex items-center justify-center font-mono text-sm font-bold text-teal-800 dark:text-teal-300 shrink-0">
                        #{rank}
                      </div>

                      <div className="space-y-2.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-display text-lg font-bold text-slate-900 dark:text-white">
                            {getDisplayName(cand)}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold bg-teal-100/90 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 tabular-nums">
                            {a.needsInfo
                              ? `${a.minScore}%–${a.maxScore}%`
                              : `${a.score}% Match`}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold ${rec.badgeClass}`}
                          >
                            {rec.label}
                          </span>
                          {blindMode && (
                            <button
                              type="button"
                              onClick={() => onToggleRevealCandidate(cand.id)}
                              className="text-xs font-medium text-indigo-700 dark:text-violet-300 hover:underline"
                            >
                              {isRevealed ? "Hide name" : "Show name"}
                            </button>
                          )}
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                            {cand.fileName}
                          </span>
                        </div>

                        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                          {a.summary}
                        </p>

                        {/* Strong Points & Missing Points Side-by-Side */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                          <div className="rounded-2xl bg-white/75 dark:bg-slate-900/50 border border-emerald-200/70 dark:border-emerald-800/40 p-3 space-y-1">
                            <div className="font-semibold text-emerald-800 dark:text-emerald-300">
                              What Is Strong
                            </div>
                            {a.strengths.length > 0 ? (
                              <ul className="list-disc pl-4 space-y-0.5 text-slate-700 dark:text-slate-300">
                                {a.strengths.map((s, i) => (
                                  <li key={i}>{s}</li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-slate-500">No full matches highlighted</p>
                            )}
                          </div>

                          <div className="rounded-2xl bg-white/75 dark:bg-slate-900/50 border border-rose-200/70 dark:border-rose-800/40 p-3 space-y-1">
                            <div className="font-semibold text-rose-800 dark:text-rose-300">
                              What Is Missing / Doesn&apos;t Have
                            </div>
                            {a.gaps.length > 0 ? (
                              <ul className="list-disc pl-4 space-y-0.5 text-slate-700 dark:text-slate-300">
                                {a.gaps.map((g, i) => (
                                  <li key={i}>{g}</li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-emerald-700 dark:text-emerald-300">
                                Nothing missing — meets all requirements
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400 pt-0.5">
                          <span>Experience: {a.experienceSummary}</span>
                          <span aria-hidden="true">·</span>
                          <span>Education: {a.education}</span>
                          {a.careerBreakDetected && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 dark:text-amber-300 font-medium">
                                Career break noted (scored fairly)
                              </span>
                            </>
                          )}
                          {cand.privacy.ignoredTypes.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-teal-800 dark:text-teal-300 font-medium">
                                Hidden personal info: {cand.privacy.ignoredTypes.join(", ")}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right Action Controls */}
                    <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0 no-print">
                      <select
                        aria-label={`Status for ${cand.anonId}`}
                        value={cand.humanDecision}
                        onChange={(e) =>
                          onUpdateDecision(cand.id, e.target.value as HumanDecision)
                        }
                        className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
                      >
                        {STATUS_OPTIONS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            openMessageComposer(
                              cand,
                              a.needsInfo
                                ? "missing-info"
                                : rec.tier === "choose"
                                ? "interview"
                                : "update"
                            )
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-teal-700 to-indigo-700 dark:from-teal-400 dark:to-violet-400 text-white dark:text-slate-950 whitespace-nowrap"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Message / Invite</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDecision(
                              cand.id,
                              isSkipped ? "Pending" : "Not progressing"
                            )
                          }
                          className={`inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
                            isSkipped
                              ? "bg-rose-700 text-white"
                              : "border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 hover:bg-rose-100/60"
                          }`}
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                          <span>{isSkipped ? "Skipped" : "Skip"}</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleEvidence(cand.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold pastel-glass-soft text-slate-800 dark:text-slate-200 whitespace-nowrap"
                      >
                        <span>{isOpen ? "Hide Proof" : "See Proof & Scores"}</span>
                        {isOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {sentBadgeIds[cand.id] && (
                        <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          {sentBadgeIds[cand.id]}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Inline Message / Interview Invite Composer */}
                  {messageTargetId === cand.id && (
                    <div className="pt-4 border-t border-white/70 dark:border-white/10 rounded-2xl pastel-glass-soft p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 mr-1">
                            Message Type:
                          </span>
                          {(
                            [
                              { id: "interview", label: "Interview Invite" },
                              { id: "missing-info", label: "Ask for Missing Info" },
                              { id: "update", label: "Not Moving Forward" },
                            ] as const
                          ).map((tpl) => (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() => {
                                const draft = buildDraftMessage(cand, tpl.id);
                                setMessageTemplate(tpl.id);
                                setMessageSubject(draft.subject);
                                setMessageBody(draft.body);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                messageTemplate === tpl.id
                                  ? "bg-white dark:bg-slate-800 text-indigo-800 dark:text-teal-300 shadow-xs"
                                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                              }`}
                            >
                              {tpl.label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setMessageTargetId(null)}
                          aria-label="Close message box"
                          className="p-1 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <input
                        type="text"
                        aria-label="Email Subject"
                        value={messageSubject}
                        onChange={(e) => setMessageSubject(e.target.value)}
                        className="w-full rounded-xl border border-white/80 dark:border-white/10 bg-white/80 dark:bg-slate-950/60 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <textarea
                        rows={4}
                        aria-label="Message Body"
                        value={messageBody}
                        onChange={(e) => setMessageBody(e.target.value)}
                        className="w-full rounded-xl border border-white/80 dark:border-white/10 bg-white/80 dark:bg-slate-950/60 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 leading-relaxed"
                      />

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(
                                `Subject: ${messageSubject}\n\n${messageBody}`
                              );
                              setMsgCopied(true);
                              setTimeout(() => setMsgCopied(false), 2000);
                            } catch {
                              // Ignore
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold pastel-glass-soft text-slate-800 dark:text-slate-100"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{msgCopied ? "Copied!" : "Copy Text"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (messageTemplate === "interview") {
                              onUpdateDecision(cand.id, "Invite to interview");
                            } else if (messageTemplate === "missing-info") {
                              onUpdateDecision(cand.id, "Hold for more information");
                            } else {
                              onUpdateDecision(cand.id, "Not progressing");
                            }
                            onLogMessageAction(cand.anonId, messageSubject);
                            setSentBadgeIds((prev) => ({
                              ...prev,
                              [cand.id]:
                                messageTemplate === "interview"
                                  ? "Interview invite marked ready"
                                  : messageTemplate === "missing-info"
                                  ? "Follow-up message marked ready"
                                  : "Update message marked ready",
                            }));
                            setMessageTargetId(null);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-teal-700 to-indigo-700 dark:from-teal-400 dark:to-violet-400 text-white dark:text-slate-950"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Mark Ready &amp; Update Status</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Expandable Proof Table */}
                  {isOpen && (
                    <div className="pt-4 border-t border-slate-200/80 dark:border-white/10 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                            <th className="py-2 pr-3">Job Requirement</th>
                            <th className="py-2 px-3">Result</th>
                            <th className="py-2 px-3">Proof from Resume</th>
                            <th className="py-2 pl-3 text-right">Points</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60">
                          {a.criteriaEvaluations.map((ev) => (
                            <tr key={ev.criterionId}>
                              <td className="py-2.5 pr-3 font-medium text-slate-800 dark:text-slate-100">
                                {ev.criterionName} ({ev.weight}%)
                              </td>
                              <td className="py-2.5 px-3">
                                <RatingChip rating={ev.rating} />
                              </td>
                              <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 max-w-md">
                                {ev.rating === "Not provided"
                                  ? "Not mentioned in resume"
                                  : `"${ev.evidenceQuote}"`}
                              </td>
                              <td className="py-2.5 pl-3 text-right font-mono font-semibold tabular-nums">
                                {ev.pointsEarned} / {ev.weight}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: PRIVACY CHECK & EXPORT REPORT */}
      {activeTab === "privacy-export" && (
        <div className="space-y-6">
          <div className="rounded-3xl pastel-glass p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-teal-700 dark:text-teal-400" />
              <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Privacy Protection Check
              </h4>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Before evaluating resumes, FairHire Assist automatically hides personal details so they can never affect the score.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {orderedAll.map((cand) => {
                const hasSensitive = cand.privacy.ignoredTypes.length > 0;
                const showRedacted = Boolean(expandedRedactedIds[cand.id]);
                return (
                  <div
                    key={cand.id}
                    className="rounded-2xl border border-white/80 dark:border-white/10 bg-white/65 dark:bg-slate-950/40 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">
                        {getDisplayName(cand)} · {cand.fileName}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleRedacted(cand.id)}
                        className="text-xs font-medium text-teal-700 dark:text-teal-300 hover:underline shrink-0"
                      >
                        {showRedacted ? "Hide cleaned text" : "View cleaned text"}
                      </button>
                    </div>

                    {hasSensitive ? (
                      <p className="text-xs text-amber-800 dark:text-amber-300 font-medium">
                        Personal details hidden: {cand.privacy.ignoredTypes.join(", ")}
                      </p>
                    ) : (
                      <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
                        No personal details found in text.
                      </p>
                    )}

                    {showRedacted && (
                      <pre className="mt-2 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap max-h-48 overflow-y-auto">
                        {cand.privacy.redactedText}
                      </pre>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl pastel-glass p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 no-print">
              <div>
                <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Share or Save Your Comparison Report
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Copy a clean summary, export to spreadsheet (CSV), or print to PDF.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCopy("report")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold pastel-glass-soft text-slate-800 dark:text-slate-100"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedState === "report" ? "Copied!" : "Copy Summary"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy("csv")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold pastel-glass-soft text-slate-800 dark:text-slate-100"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedState === "csv" ? "CSV Copied!" : "Copy CSV"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-teal-700 to-indigo-700 dark:from-teal-400 dark:to-violet-400 text-white dark:text-slate-950"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Save PDF</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {orderedAll.map((c, idx) => {
                const a = c.primaryAnalysis;
                const rec = getRecommendation(c, rankPositions[c.id]);
                return (
                  <div
                    key={c.id}
                    className="print-break-avoid rounded-2xl border border-white/80 dark:border-white/10 bg-white/75 dark:bg-slate-900/70 p-4 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        #{rankPositions[c.id] ?? idx + 1} · {getDisplayName(c)} ({c.fileName}) — {rec.label}
                      </span>
                      <span className="font-mono font-semibold text-teal-700 dark:text-teal-300">
                        {a.needsInfo ? `${a.minScore}%–${a.maxScore}% (Incomplete Info)` : `${a.score}% Match`} · {c.humanDecision}
                      </span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300">{a.summary}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
