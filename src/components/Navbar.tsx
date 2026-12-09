import React, { useEffect, useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import { motion } from "motion/react";

interface NavbarProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

const NAV_LINKS = [
  { id: "home", href: "#home", label: "Home" },
  { id: "problem", href: "#problem", label: "Problem" },
  { id: "solution", href: "#solution", label: "Solution" },
  { id: "ai-tool", href: "#ai-tool", label: "AI Tool" },
  { id: "about", href: "#about", label: "About Us" },
];

export function Navbar({ isDark, onToggleTheme }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState("home");

  useEffect(() => {
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-white/70 dark:border-white/10 bg-white/60 dark:bg-[#0D1329]/65 backdrop-blur-xl no-print">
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

        {/* Zone 2: Single-line navigation links with scroll-spy pastel indicator */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeId === link.id;
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setActiveId(link.id)}
                className={`relative px-3.5 py-1.5 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600 ${
                  isActive
                    ? "text-teal-800 dark:text-teal-200 font-semibold"
                    : "hover:text-teal-700 dark:hover:text-teal-300"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-teal-100/80 via-violet-100/70 to-rose-100/60 dark:from-teal-500/20 dark:via-violet-500/20 dark:to-rose-500/15 border border-white/80 dark:border-white/10 -z-10"
                  />
                )}
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? "Switch to light pastel mode" : "Switch to twilight dark mode"}
            title={isDark ? "Switch to light pastel mode" : "Switch to twilight dark mode"}
            className="p-2.5 rounded-xl pastel-glass-soft text-slate-700 dark:text-slate-200 hover:scale-105 active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-indigo-700" />}
          </button>

          <a
            href="#ai-tool"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-teal-700 to-indigo-700 hover:from-teal-600 hover:to-indigo-600 dark:from-teal-400 dark:to-violet-400 text-white dark:text-slate-950 shadow-sm transition-all active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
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
              onClick={() => {
                setActiveId(link.id);
                setMobileOpen(false);
              }}
              className={`block px-3 py-2.5 rounded-xl text-sm font-medium ${
                activeId === link.id
                  ? "bg-teal-50/90 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 font-semibold"
                  : "text-slate-700 dark:text-slate-200 hover:bg-teal-50/60 dark:hover:bg-slate-800/70"
              }`}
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
