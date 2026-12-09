import React, { useState } from "react";
import {
  CheckCircle2,
  ChevronRight,
  EyeOff,
  FileSearch,
  Mail,
  Quote,
  Sparkles,
} from "lucide-react";
import { RevealBlock, TiltCard } from "./MotionPrimitives";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Add the job description",
    detail:
      "Paste or upload your job post. The AI automatically spots the skills and experience you are looking for.",
  },
  {
    step: "02",
    title: "Upload candidate resumes",
    detail:
      "Drop PDF, Word, text, or CSV files all at once. No manual reformatting needed.",
  },
  {
    step: "03",
    title: "Hide personal details",
    detail:
      "Your browser removes names, ages, photos, and other personal info before the AI checks anything.",
  },
  {
    step: "04",
    title: "AI ranks the best fits",
    detail:
      "Our live AI scores every candidate fairly, writes a short plain-English summary, and highlights strengths and gaps.",
  },
  {
    step: "05",
    title: "Send interview invites",
    detail:
      "See the top matches ranked from #1 down and generate ready-to-send interview messages in one click.",
  },
];

const BENEFITS = [
  {
    icon: Sparkles,
    title: "No manual criteria setup",
    desc: "Just write your normal job description — the AI pulls out every key requirement automatically.",
  },
  {
    icon: EyeOff,
    title: "Personal details hidden automatically",
    desc: "Names, emails, phone numbers, age, gender, and religion are removed locally so screening stays fair.",
  },
  {
    icon: FileSearch,
    title: "Never guesses missing details",
    desc: "If a resume skips something, the tool clearly marks it as missing instead of making assumptions.",
  },
  {
    icon: Quote,
    title: "Every score shows real proof",
    desc: "See exact quotes from each candidate's resume showing why they matched your job.",
  },
  {
    icon: Mail,
    title: "Instant interview invites",
    desc: "Draft and copy personalized interview invites or follow-up messages straight from your ranked list.",
  },
];

export function SolutionSection() {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <section
      id="solution"
      className="py-16 sm:py-24 border-b border-white/70 dark:border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <RevealBlock className="max-w-3xl space-y-3">
          <h2
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white"
            style={{ textWrap: "balance" }}
          >
            How FairHire Assist works
          </h2>
          <p className="text-base sm:text-lg text-slate-700 dark:text-slate-300">
            You only give the job description and resumes — our AI automates
            everything else in five simple steps.
          </p>
        </RevealBlock>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: 5-Step Automated Workflow */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              {WORKFLOW_STEPS.map((item, idx) => {
                const active = idx === activeStep;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`group text-left rounded-2xl p-3.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                      active
                        ? "pastel-glass ring-2 ring-teal-500/45 dark:ring-teal-400/45 bg-gradient-to-br from-teal-50/85 to-violet-50/75 dark:from-teal-950/50 dark:to-violet-950/45"
                        : "pastel-glass-soft hover:bg-white/75 dark:hover:bg-slate-900/65"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono text-xs font-semibold ${
                          active
                            ? "text-teal-800 dark:text-teal-300"
                            : "text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {item.step}
                      </span>
                      {idx < WORKFLOW_STEPS.length - 1 && (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                      )}
                    </div>
                    <div className="mt-2 font-display text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                      {item.title}
                    </div>
                  </button>
                );
              })}
            </div>

            <RevealBlock>
              <TiltCard maxTilt={4}>
                <div className="rounded-3xl pastel-glass bg-gradient-to-br from-white/80 via-teal-50/55 to-violet-50/55 dark:from-slate-900/70 dark:via-teal-950/35 dark:to-violet-950/35 p-6 sm:p-8">
                  <div className="flex items-center justify-between gap-4 mb-3">
                    <span className="font-mono text-xs font-semibold text-teal-800 dark:text-teal-300">
                      Step {WORKFLOW_STEPS[activeStep].step} of 05
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveStep((prev) =>
                            prev === 0 ? WORKFLOW_STEPS.length - 1 : prev - 1
                          )
                        }
                        className="px-3 py-1.5 text-xs font-medium rounded-xl pastel-glass-soft text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-slate-800"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveStep((prev) => (prev + 1) % WORKFLOW_STEPS.length)
                        }
                        className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-teal-700 to-indigo-700 dark:from-teal-400 dark:to-violet-400 text-white dark:text-slate-950"
                      >
                        Next step
                      </button>
                    </div>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    {WORKFLOW_STEPS[activeStep].title}
                  </h3>
                  <p className="mt-2 text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                    {WORKFLOW_STEPS[activeStep].detail}
                  </p>
                </div>
              </TiltCard>
            </RevealBlock>
          </div>

          {/* Right: Automated Benefits List */}
          <RevealBlock delay={0.08} className="lg:col-span-5">
            <div className="rounded-3xl pastel-glass bg-gradient-to-br from-white/80 via-violet-50/45 to-rose-50/40 dark:from-slate-900/70 dark:via-violet-950/30 dark:to-slate-900/70 p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Why teams use FairHire Assist
                </h3>
                <CheckCircle2 className="w-5 h-5 text-teal-700 dark:text-teal-300" />
              </div>

              <ul className="divide-y divide-slate-200/70 dark:divide-white/10">
                {BENEFITS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.title} className="py-3.5 first:pt-0 last:pb-0 flex gap-3.5">
                      <Icon className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0 mt-1" />
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">
                          {item.title}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </RevealBlock>
        </div>
      </div>
    </section>
  );
}
