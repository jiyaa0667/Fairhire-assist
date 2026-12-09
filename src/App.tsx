import React, { useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { ScrollProgressBar } from "./components/MotionPrimitives";
import { Navbar } from "./components/Navbar";
import { HeroSection } from "./components/HeroSection";
import { ProblemSection } from "./components/ProblemSection";
import { SolutionSection } from "./components/SolutionSection";
import { AiToolSection } from "./components/AiToolSection";
import { AboutSection } from "./components/AboutSection";
import { Footer } from "./components/Footer";

export default function App() {
  // Default to airy luminous pastel light mode, with twilight pastel dark mode toggle
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [isDark]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen flex flex-col bg-[#FBF9FF] text-slate-900 dark:bg-[#0B0F20] dark:text-slate-100 transition-colors duration-300 overflow-x-clip">
        {/* Global Ambient Pastel Color Mesh Backdrop for Glassmorphism Refraction */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden no-print"
        >
          <div className="animate-float-slow absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full bg-teal-200/55 dark:bg-teal-600/18 blur-[110px]" />
          <div className="animate-float-reverse absolute top-[18%] -right-28 w-[540px] h-[540px] rounded-full bg-violet-200/60 dark:bg-violet-600/18 blur-[120px]" />
          <div className="animate-float-slow absolute top-[52%] left-[12%] w-[460px] h-[460px] rounded-full bg-rose-200/45 dark:bg-rose-500/12 blur-[120px]" />
          <div className="animate-float-reverse absolute bottom-[-10%] right-[18%] w-[500px] h-[500px] rounded-full bg-amber-100/70 dark:bg-amber-500/12 blur-[115px]" />
        </div>

        <ScrollProgressBar />
        <Navbar isDark={isDark} onToggleTheme={() => setIsDark((d) => !d)} />
        <main className="relative z-10 flex-1">
          <HeroSection isDark={isDark} />
          <ProblemSection />
          <SolutionSection />
          <AiToolSection />
          <AboutSection />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
