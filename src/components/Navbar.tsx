import React, { useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";

interface NavbarProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

const NAV_LINKS = [
  { href: "#home", label: "Home" },
  { href: "#problem", label: "Problem" },
  { href: "#solution", label: "Solution" },
  { href: "#ai-tool", label: "AI Tool" },
  { href: "#about", label: "About Us" },
];

export function Navbar({ isDark, onToggleTheme }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/70 dark:border-white/10 bg-white/65 dark:bg-[#0D1329]/70 backdrop-blur-xl no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#home"
          className="flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600 rounded-md"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 28 28"
            className="w-7 h-7 shrink-0"
            fill="none"
          >
            <defs>
              <linearGradient id="fhLogoGrad" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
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
              fill="url(#fhLogoGrad)"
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
        </a>

        {/* Zone 2: Single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-teal-700 dark:hover:text-teal-300 transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-violet-400/70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600 rounded-xs"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Theme Toggle + Primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? "Switch to light pastel mode" : "Switch to twilight dark mode"}
            title={isDark ? "Switch to light pastel mode" : "Switch to twilight dark mode"}
            className="p-2.5 rounded-xl pastel-glass-soft text-slate-700 dark:text-slate-200 hover:scale-105 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-indigo-700" />}
          </button>

          <a
            href="#ai-tool"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-teal-700 to-indigo-700 hover:from-teal-600 hover:to-indigo-600 dark:from-teal-400 dark:to-violet-400 text-white dark:text-slate-950 shadow-sm transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            Try the AI Tool
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="md:hidden p-2.5 rounded-xl pastel-glass-soft text-slate-700 dark:text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/60 dark:border-white/10 bg-white/85 dark:bg-[#0E152B]/90 backdrop-blur-xl px-4 py-4 space-y-2">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-teal-50/80 dark:hover:bg-slate-800/70"
            >
              {link.label}
            </a>
          ))}
          <a
            href="#ai-tool"
            onClick={() => setMobileOpen(false)}
            className="block text-center mt-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-teal-700 to-indigo-700 dark:from-teal-400 dark:to-violet-400 text-white dark:text-slate-950"
          >
            Try the AI Tool
          </a>
        </div>
      )}
    </header>
  );
}
