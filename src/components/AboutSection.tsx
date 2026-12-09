import React from "react";
import { FileCheck2, Lock, Sparkles, Zap } from "lucide-react";
import { RevealBlock, TiltCard } from "./MotionPrimitives";

const PILLARS = [
  {
    title: "Fully Automated",
    desc: "Just add your job description and resumes. Our AI extracts the job criteria, scores every person, and ranks your top fits in seconds.",
    icon: Zap,
    tint: "from-violet-50/80 to-white/70 dark:from-violet-950/35 dark:to-slate-900/60",
    iconBg: "bg-violet-100/90 dark:bg-violet-900/50 text-violet-800 dark:text-violet-200",
  },
  {
    title: "Private & Safe",
    desc: "Personal details like name, age, gender, and contact info are hidden inside your browser before AI runs. Nothing is ever saved on any server.",
    icon: Lock,
    tint: "from-teal-50/80 to-white/70 dark:from-teal-950/35 dark:to-slate-900/60",
    iconBg: "bg-teal-100/90 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200",
  },
  {
    title: "Clear & Organized",
    desc: "Every candidate gets a simple summary, clear strengths and gaps, and exact resume quotes so you know why they ranked where they did.",
    icon: FileCheck2,
    tint: "from-sky-50/80 to-white/70 dark:from-sky-950/35 dark:to-slate-900/60",
    iconBg: "bg-sky-100/90 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200",
  },
  {
    title: "Ready for Action",
    desc: "Compare top candidates side by side, export clean PDF or spreadsheet reports, and draft interview invites with one click.",
    icon: Sparkles,
    tint: "from-rose-50/80 to-white/70 dark:from-rose-950/30 dark:to-slate-900/60",
    iconBg: "bg-rose-100/90 dark:bg-rose-900/50 text-rose-800 dark:text-rose-200",
  },
];

export function AboutSection() {
  return (
    <section
      id="about"
      className="py-16 sm:py-24 border-b border-white/70 dark:border-white/10 no-print"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <RevealBlock className="max-w-3xl space-y-3">
          <p className="text-sm font-semibold text-indigo-700 dark:text-violet-300">
            About FairHire Assist
          </p>
          <h2
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white"
            style={{ textWrap: "balance" }}
          >
            Built to make hiring faster, fairer, and easier to understand
          </h2>
          <p className="text-base sm:text-lg text-slate-700 dark:text-slate-300 leading-relaxed">
            FairHire Assist is an automated AI hiring assistant that takes the
            hard work out of reading piles of resumes. Give it any job
            description and candidate files, and it neatly organizes who fits
            best, hides personal details to stop bias, and helps you invite top
            candidates for interviews.
          </p>
        </RevealBlock>

        {/* Four Simple Pastel Glass Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PILLARS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <RevealBlock key={item.title} delay={idx * 0.05}>
                <TiltCard className="h-full">
                  <div
                    className={`h-full rounded-3xl pastel-glass bg-gradient-to-br ${item.tint} p-6 space-y-3`}
                  >
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center ${item.iconBg}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {item.desc}
                    </p>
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
