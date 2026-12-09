import React, { useEffect, useState } from "react";
import type {
  AuditLogEntry,
  EvaluatedCandidate,
  HumanDecision,
  JobCriterion,
  UploadedCandidateDoc,
} from "../types/fairhire";
import {
  buildSampleCandidateDocs,
  SAMPLE_JOB_DESCRIPTION,
} from "../data/sampleData";
import { runPrivacyFilter } from "../lib/privacyFilter";
import {
  evaluateCandidateWithAI,
  extractCriteriaFromJD,
} from "../lib/ruleEngine";
import { splitTextToCandidateDocs } from "../lib/profileSplitter";
import { ToolInputPanel } from "./ToolInputPanel";
import { ToolResultsTabs } from "./ToolResultsTabs";
import { RevealBlock } from "./MotionPrimitives";

function formatTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function AiToolSection() {
  const [docs, setDocs] = useState<UploadedCandidateDoc[]>([]);
  const [jobDescription, setJobDescription] = useState("");
  const [extractedCriteria, setExtractedCriteria] = useState<JobCriterion[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [aiAvailable, setAiAvailable] = useState(false);

  const [candidates, setCandidates] = useState<EvaluatedCandidate[]>([]);
  const [blindMode, setBlindMode] = useState(true);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data && typeof data.aiAvailable === "boolean") {
          setAiAvailable(data.aiAvailable);
        }
      })
      .catch(() => {
        // Offline or server unavailable; automatic fallback handles evaluation
      });
    return () => {
      active = false;
    };
  }, []);

  const appendAudit = (action: string, details: string) => {
    setAuditLog((prev) => [
      {
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: formatTime(),
        action,
        details,
      },
      ...prev,
    ]);
  };

  const handleLoadSampleData = () => {
    const sampleDocs = buildSampleCandidateDocs();
    setDocs(sampleDocs);
    setJobDescription(SAMPLE_JOB_DESCRIPTION);
    setValidationError(null);
    appendAudit("Sample Data Loaded", "Loaded sample job description and 6 resumes.");
  };

  const handleClearAllData = () => {
    setDocs([]);
    setJobDescription("");
    setExtractedCriteria([]);
    setCandidates([]);
    setBlindMode(true);
    setRevealedIds({});
    setAuditLog([]);
    setValidationError(null);
  };

  const handleAddDocs = (newDocs: UploadedCandidateDoc[]) => {
    setDocs((prev) => [...prev, ...newDocs]);
  };

  const handleUpdateDocText = (id: string, newText: string) => {
    setDocs((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              rawText: newText,
              parseStatus: newText.trim() ? "parsed" : "needs-review",
              parseMessage: "Text updated.",
            }
          : d
      )
    );
  };

  const handleRemoveDoc = (id: string) => {
    setDocs((prev) => prev.filter((d) => d.id !== id));
  };

  const handleRunAnalysis = async (pendingPasteDocs: UploadedCandidateDoc[] = []) => {
    if (!jobDescription.trim()) {
      setValidationError(
        "Please enter or upload a Job Description first so the AI knows what to look for."
      );
      return;
    }

    const combinedDocs = [...docs, ...pendingPasteDocs];
    if (combinedDocs.length === 0) {
      setValidationError(
        "Please upload or paste at least one candidate resume (or click Load Sample Data)."
      );
      return;
    }

    // Expand any non-CSV doc that contains multiple profiles inside one file/edit
    const normalizedDocs: UploadedCandidateDoc[] = combinedDocs.flatMap((d) => {
      if (d.sourceType === "CSV" || d.sampleRevealName || !d.rawText.trim()) {
        return [d];
      }
      const split = splitTextToCandidateDocs(d.rawText, d.fileName, d.sourceType);
      return split.length > 1 ? split : [d];
    });

    if (normalizedDocs.length !== combinedDocs.length) {
      setDocs(normalizedDocs);
    }

    setValidationError(null);
    setIsAnalyzing(true);

    try {
      // Automatically extract job criteria & balanced weights from the Job Description
      const autoCriteria = extractCriteriaFromJD(jobDescription);
      setExtractedCriteria(autoCriteria);

      const evaluatedList: EvaluatedCandidate[] = await Promise.all(
        normalizedDocs.map(async (doc, idx) => {
          const anonId = `CAND-${String(idx + 1).padStart(2, "0")}`;
          // Browser-side privacy redaction BEFORE calling AI
          const privacy = runPrivacyFilter(doc.rawText);

          const revealedName =
            privacy.detectedName ||
            doc.sampleRevealName ||
            doc.fileName.replace(/\.[^/.]+$/, "");

          const aiResult = await evaluateCandidateWithAI(
            doc.rawText,
            privacy,
            autoCriteria,
            anonId,
            jobDescription
          );

          return {
            id: doc.id,
            anonId,
            fileName: doc.fileName,
            sourceType: doc.sourceType,
            rawText: doc.rawText,
            privacy,
            revealedName,
            primaryAnalysis: aiResult,
            humanDecision: "Pending" as HumanDecision,
            humanReason: "",
            manualOrderIndex: idx,
          };
        })
      );

      // Rank all uploaded candidates cleanly from Best Fit (#1) down to Lowest Fit (#N)
      const sorted = [...evaluatedList].sort((a, b) => {
        if (b.primaryAnalysis.score !== a.primaryAnalysis.score) {
          return b.primaryAnalysis.score - a.primaryAnalysis.score;
        }
        return b.primaryAnalysis.completenessPct - a.primaryAnalysis.completenessPct;
      });

      const indexed = sorted.map((c, i) => ({
        ...c,
        manualOrderIndex: i,
      }));

      setCandidates(indexed);
      setBlindMode(true);
      setRevealedIds({});
      appendAudit(
        "AI Ranking Complete",
        `Analyzed ${indexed.length} candidate(s) against ${autoCriteria.length} requirements from your Job Description.`
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleToggleBlindMode = () => {
    setBlindMode((prev) => !prev);
  };

  const handleToggleRevealCandidate = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleUpdateDecision = (id: string, decision: HumanDecision) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === id ? { ...c, humanDecision: decision } : c))
    );
  };

  return (
    <section
      id="ai-tool"
      className="py-16 sm:py-24 border-b border-white/70 dark:border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <RevealBlock className="max-w-3xl space-y-3 no-print">
          <h2
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white"
            style={{ textWrap: "balance" }}
          >
            FairHire Assist AI Tool
          </h2>
          <p className="text-base sm:text-lg text-slate-700 dark:text-slate-300">
            Add your job description and candidate resumes. Our AI checks every
            applicant fairly, ranks the best matches, and drafts interview invites
            for you.
          </p>
        </RevealBlock>

        <div className="no-print">
          <ToolInputPanel
            docs={docs}
            onAddDocs={handleAddDocs}
            onUpdateDocText={handleUpdateDocText}
            onRemoveDoc={handleRemoveDoc}
            jobDescription={jobDescription}
            onJobDescriptionChange={setJobDescription}
            onLoadSampleData={handleLoadSampleData}
            onClearAllData={handleClearAllData}
            onRunAnalysis={handleRunAnalysis}
            isAnalyzing={isAnalyzing}
            validationError={validationError}
            aiAvailable={aiAvailable}
          />
        </div>

        <ToolResultsTabs
          candidates={candidates}
          criteria={extractedCriteria}
          jobDescription={jobDescription}
          blindMode={blindMode}
          onToggleBlindMode={handleToggleBlindMode}
          revealedIds={revealedIds}
          onToggleRevealCandidate={handleToggleRevealCandidate}
          onUpdateDecision={handleUpdateDecision}
          onLogMessageAction={(anonId, summary) =>
            appendAudit("Message Prepared", `${anonId}: ${summary}`)
          }
        />
      </div>
    </section>
  );
}
