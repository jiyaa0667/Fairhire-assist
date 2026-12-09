import React from "react";
import { AlertTriangle, FileQuestion, Layers, Scale } from "lucide-react";
import { RevealBlock, TiltCard } from "./MotionPrimitives";

const PROBLEM_CARDS = [
  {
    index: "01",
    title: "Too many resumes to read",
    body: "Reading dozens of resumes takes hours, and it is easy to lose focus or judge later applicants differently than the first ones.",
    icon: Layers,
    tint: "from-teal-50/75 via-white/70 to-emerald-50/60 dark:from-teal-950/35 dark:via-slate-900/60 dark:to-slate-900/55",
    iconTint: "bg-teal-100/80 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200",
  },
  {
    index: "02",
    title: "Messy files and missing details",
    body: "Candidates send PDFs, Word files, and spreadsheets in completely different styles. Good people get skipped just because a resume is formatted poorly.",
    icon: FileQuestion,
    tint: "from-violet-50/75 via-white/70 to-indigo-50/60 dark:from-violet-950/35 dark:via-slate-900/60 dark:to-slate-900/55",
    iconTint: "bg-violet-100/80 dark:bg-violet-900/50 text-violet-800 dark:text-violet-200",
  },
  {
    index: "03",
    title: "Unfair bias and guesswork",
    body: "Personal details like age, gender, nationality, or a past career break can unfairly affect how a resume is judged.",
    icon: AlertTriangle,
    tint: "from-rose-50/75 via-white/70 to-amber-50/60 dark:from-rose-950/30 dark:via-slate-900/60 dark:to-slate-900/55",
    iconTint: "bg-rose-100/80 dark:bg-rose-900/50 text-rose-800 dark:text-rose-200",
  },
  {
    index: "04",
    title: "Hard to see why someone ranked first",
    body: "Many tools give a quick score without showing proof from the resume, making it hard to know who truly fits the job.",
    icon: Scale,
    tint: "from-sky-50/75 via-white/70 to-teal-50/60 dark:from-sky-950/30 dark:via-slate-900/60 dark:to-slate-900/55",
    iconTint: "bg-sky-100/80 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200",
  },
];

export function ProblemSection() {
  return (
    <section
      id="problem"
      className="py-16 sm:py-24 border-b border-white/70 dark:border-white/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <RevealBlock className="max-w-3xl space-y-4">
          <h2
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white"
            style={{ textWrap: "balance" }}
          >
            Why resume screening feels so hard
          </h2>
          <p className="text-lg sm:text-xl font-medium text-indigo-800 dark:text-violet-200">
            &ldquo;Hiring takes too long when every resume looks different and scores are unclear.&rdquo;
          </p>
        </RevealBlock>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          {PROBLEM_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <RevealBlock key={card.index} delay={idx * 0.06}>
                <TiltCard className="h-full">
                  <div
                    className={`h-full rounded-3xl pastel-glass bg-gradient-to-br ${card.tint} p-6 sm:p-7 flex flex-col justify-between gap-4`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <span className="font-mono text-sm font-semibold text-teal-800 dark:text-teal-300">
                        {card.index}
                      </span>
                      <div className={`p-2.5 rounded-2xl ${card.iconTint}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-white">
                        {card.title}
                      </h3>
                      <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                        {card.body}
                      </p>
                    </div>
                  </div>
                </TiltCard>
              </RevealBlock>
            );
          })}
        </div>
      </div>
    </section>
  );
}
