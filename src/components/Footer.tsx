import React from "react";
import { ArrowUp } from "lucide-react";

export function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative z-10 py-12 bg-white/65 dark:bg-[#090D1D]/75 backdrop-blur-xl border-t border-white/75 dark:border-white/10 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 font-display text-lg font-bold text-slate-900 dark:text-white">
            <svg
              aria-hidden="true"
              viewBox="0 0 28 28"
              className="w-6 h-6 shrink-0"
              fill="none"
            >
              <defs>
                <linearGradient id="fhFootGrad" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#14B8A6" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>
              <rect
                x="2"
                y="2"
                width="24"
                height="24"
                rx="8"
                fill="url(#fhFootGrad)"
              />
              <path
                d="M8 10h12M8 14h8M8 18h5"
                stroke="white"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <circle cx="20" cy="18" r="2.2" fill="#FDE68A" />
            </svg>
            <span>FairHire Assist</span>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Smart, fair resume screening in seconds.
          </p>
          <p className="text-xs font-semibold text-teal-800 dark:text-teal-300">
            Personal details are hidden automatically and nothing is stored.
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-5 text-sm text-slate-700 dark:text-slate-300"
        >
          <a href="#home" className="hover:text-teal-700 dark:hover:text-teal-300">
            Home
          </a>
          <a href="#problem" className="hover:text-teal-700 dark:hover:text-teal-300">
            Problem
          </a>
          <a href="#solution" className="hover:text-teal-700 dark:hover:text-teal-300">
            Solution
          </a>
          <a href="#ai-tool" className="hover:text-teal-700 dark:hover:text-teal-300">
            AI Tool
          </a>
          <a href="#about" className="hover:text-teal-700 dark:hover:text-teal-300">
            About Us
          </a>
        </nav>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <span className="text-xs text-slate-600 dark:text-slate-400">
            &copy; 2026 FairHire Assist
          </span>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold pastel-glass-soft text-slate-800 dark:text-slate-100 hover:scale-105 transition-transform whitespace-nowrap"
          >
            <ArrowUp className="w-3.5 h-3.5" />
            <span>Back to top</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
