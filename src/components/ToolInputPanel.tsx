import React, { useRef, useState } from "react";
import {
  AlertCircle,
  Database,
  FileText,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type { UploadedCandidateDoc } from "../types/fairhire";
import { parseCandidateFile, parseJobDescriptionFile } from "../lib/fileParser";
import { splitTextToCandidateDocs } from "../lib/profileSplitter";

interface ToolInputPanelProps {
  docs: UploadedCandidateDoc[];
  onAddDocs: (newDocs: UploadedCandidateDoc[]) => void;
  onUpdateDocText: (id: string, newText: string) => void;
  onRemoveDoc: (id: string) => void;
  jobDescription: string;
  onJobDescriptionChange: (jd: string) => void;
  onLoadSampleData: () => void;
  onClearAllData: () => void;
  onRunAnalysis: (pendingPasteDocs?: UploadedCandidateDoc[]) => void;
  isAnalyzing: boolean;
  validationError: string | null;
  aiAvailable: boolean;
}

export function ToolInputPanel({
  docs,
  onAddDocs,
  onUpdateDocText,
  onRemoveDoc,
  jobDescription,
  onJobDescriptionChange,
  onLoadSampleData,
  onClearAllData,
  onRunAnalysis,
  isAnalyzing,
  validationError,
  aiAvailable,
}: ToolInputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const jdInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteLabel, setPasteLabel] = useState("");
  const [pasteBody, setPasteBody] = useState("");
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const parsedLists = await Promise.all(files.map((f) => parseCandidateFile(f)));
    onAddDocs(parsedLists.flat());
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    await handleFiles(e.dataTransfer.files);
  };

  const buildPasteDocs = (): UploadedCandidateDoc[] => {
    const trimmed = pasteBody.trim();
    if (!trimmed) return [];
    const label = pasteLabel.trim() || `Pasted_Profile_${docs.length + 1}`;
    return splitTextToCandidateDocs(trimmed, label, "PASTE");
  };

  const handleAddPasted = () => {
    const splitDocs = buildPasteDocs();
    if (splitDocs.length === 0) return;
    onAddDocs(splitDocs);
    setPasteLabel("");
    setPasteBody("");
    setShowPasteBox(false);
  };

  const handleAnalyzeClick = () => {
    const pendingPasteDocs = buildPasteDocs();
    if (pendingPasteDocs.length > 0) {
      onAddDocs(pendingPasteDocs);
      setPasteLabel("");
      setPasteBody("");
      setShowPasteBox(false);
    }
    onRunAnalysis(pendingPasteDocs);
  };

  const handleJdUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await parseJobDescriptionFile(file);
      if (text) onJobDescriptionChange(text);
    } catch {
      // Ignore unreadable file silently
    }
    e.target.value = "";
  };

  return (
    <div className="space-y-6">
      {/* Quick Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl pastel-glass p-5 sm:p-6">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Start Screening in Two Easy Steps
          </h3>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-0.5">
            Add your job description and resumes below. Multiple profiles pasted or uploaded together are split automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onLoadSampleData}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-teal-300 dark:border-teal-500/40 bg-teal-50/85 dark:bg-teal-950/45 text-teal-900 dark:text-teal-200 hover:bg-teal-100/90 dark:hover:bg-teal-900/50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            <Database className="w-4 h-4" />
            <span>Load Sample Data (6 Resumes)</span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium pastel-glass-soft text-slate-700 dark:text-slate-200 hover:border-rose-300 hover:text-rose-700 dark:hover:text-rose-300 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear All</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white whitespace-nowrap"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-3 py-2 rounded-xl text-xs font-medium pastel-glass-soft text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Step 1: Job Description FIRST -> Step 2: Candidate Profiles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Step 1: Job Description */}
        <div className="lg:col-span-5 space-y-3 rounded-3xl pastel-glass p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="job-description-input"
              className="font-display text-base font-semibold text-slate-900 dark:text-white"
            >
              1. Job Description
            </label>
            <input
              ref={jdInputRef}
              type="file"
              accept=".txt,.pdf,.docx"
              onChange={handleJdUpload}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => jdInputRef.current?.click()}
              className="text-xs font-semibold text-indigo-700 dark:text-violet-300 hover:underline"
            >
              Upload JD File
            </button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Include the skills, experience, and qualifications you want. Our AI reads your requirements right from this box.
          </p>
          <textarea
            id="job-description-input"
            value={jobDescription}
            onChange={(e) => onJobDescriptionChange(e.target.value)}
            rows={13}
            placeholder="Paste your job description here (e.g. Role, required skills, experience, education)..."
            className="flex-1 w-full rounded-2xl border border-white/80 dark:border-white/10 bg-white/75 dark:bg-slate-950/55 px-3.5 py-3 text-sm text-slate-800 dark:text-slate-100 leading-relaxed focus-visible:outline-2 focus-visible:outline-teal-600"
          />
        </div>

        {/* Step 2: Candidate Resumes */}
        <div className="lg:col-span-7 space-y-4 rounded-3xl pastel-glass p-5 sm:p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              2. Candidate Resumes ({docs.length})
            </h4>
            <button
              type="button"
              onClick={() => setShowPasteBox((v) => !v)}
              className="text-xs font-semibold text-indigo-700 dark:text-violet-300 hover:underline"
            >
              {showPasteBox ? "Hide Paste Box" : "+ Paste Candidate Text"}
            </button>
          </div>

          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
              isDragging
                ? "border-violet-400 bg-violet-50/75 dark:bg-violet-950/35"
                : "border-violet-200/90 dark:border-white/15 bg-white/45 dark:bg-slate-900/35 hover:border-teal-400"
            }`}
          >
            <Upload className="w-6 h-6 mx-auto text-teal-700 dark:text-teal-400 mb-2" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
              Drag and drop candidate files here
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Upload multiple PDF, DOCX, TXT, or CSV files (or a single file with multiple profiles)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.csv"
              multiple
              aria-label="Upload candidate files"
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = "";
              }}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
            >
              Choose Files
            </button>
          </div>

          {/* Paste Box (supports single OR multiple profiles at once) */}
          {showPasteBox && (
            <div className="rounded-2xl border border-white/80 dark:border-white/10 bg-white/65 dark:bg-slate-950/55 p-4 space-y-3">
              <div>
                <label
                  htmlFor="paste-label"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Batch or File Label (optional)
                </label>
                <input
                  id="paste-label"
                  type="text"
                  value={pasteLabel}
                  onChange={(e) => setPasteLabel(e.target.value)}
                  placeholder="e.g. Candidates_Batch_1"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="paste-body"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Paste one or multiple candidate profiles (separate multiple profiles with ---, Candidate 1/2, or Name:)
                </label>
                <textarea
                  id="paste-body"
                  rows={5}
                  value={pasteBody}
                  onChange={(e) => setPasteBody(e.target.value)}
                  placeholder={`Candidate 1:\nName: Priya\nSkills: React, TypeScript, Node.js\nExperience: 2 years\n\n---\n\nCandidate 2:\nName: Rahul\nSkills: Excel, MS Word\nExperience: 1 year`}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <button
                type="button"
                onClick={handleAddPasted}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950"
              >
                Add Candidate(s)
              </button>
            </div>
          )}

          {/* Uploaded Document Cards */}
          {docs.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-3">
              No resumes added yet. Upload files, paste text, or click &ldquo;Load Sample Data&rdquo;.
            </p>
          ) : (
            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {docs.map((doc) => {
                const isEditing = editingDocId === doc.id;
                return (
                  <div
                    key={doc.id}
                    className="rounded-2xl border border-white/80 dark:border-white/10 bg-white/65 dark:bg-slate-950/40 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {doc.fileName}
                        </span>
                        <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
                          {doc.sourceType}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                            doc.parseStatus === "parsed"
                              ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                              : doc.parseStatus === "needs-review"
                              ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                              : "bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300"
                          }`}
                        >
                          {doc.parseStatus === "parsed"
                            ? "Ready"
                            : doc.parseStatus === "needs-review"
                            ? "Check text"
                            : "Error"}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            setEditingDocId(isEditing ? null : doc.id)
                          }
                          className="text-xs font-medium text-teal-700 dark:text-teal-300 hover:underline"
                        >
                          {isEditing ? "Done" : "Edit"}
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemoveDoc(doc.id)}
                          aria-label={`Remove ${doc.fileName}`}
                          className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <textarea
                        rows={5}
                        aria-label={`Edit extracted text for ${doc.fileName}`}
                        value={doc.rawText}
                        onChange={(e) => onUpdateDocText(doc.id, e.target.value)}
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-mono text-slate-800 dark:text-slate-200"
                      />
                    ) : (
                      <pre className="text-xs text-slate-600 dark:text-slate-300 font-mono whitespace-pre-wrap line-clamp-2 bg-white/70 dark:bg-slate-900/60 rounded-xl p-2.5 border border-slate-200/70 dark:border-slate-800">
                        {doc.rawText || "Empty file — click Edit to paste resume text"}
                      </pre>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Single Automated Analyze Action Bar */}
      <div className="rounded-3xl pastel-glass bg-gradient-to-r from-white/75 via-teal-50/55 to-violet-50/55 dark:from-slate-900/65 dark:via-teal-950/30 dark:to-violet-950/30 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            {aiAvailable
              ? "Live AI Mode Ready"
              : "Automated Screening Ready"}
          </div>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            AI evaluates every candidate profile, ranks best to worst, shows what is strong and missing, and tells you who to choose or skip.
          </p>
        </div>

        <button
          type="button"
          disabled={isAnalyzing}
          onClick={handleAnalyzeClick}
          className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl text-sm font-semibold bg-gradient-to-r from-teal-700 to-indigo-700 hover:from-teal-600 hover:to-indigo-600 dark:from-teal-400 dark:to-violet-400 text-white dark:text-slate-950 shadow-sm transition-all disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {isAnalyzing ? "AI is Comparing Candidates..." : "Analyze & Compare All Candidates"}
          </span>
        </button>
      </div>

      {validationError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 flex items-center gap-2.5 text-sm text-red-800 dark:text-red-200"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}
    </div>
  );
}
