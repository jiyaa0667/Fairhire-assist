import React, { useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { ScrollProgressBar } from "./components/MotionPrimitives";
import { InteractivePastelBackdrop } from "./components/InteractivePastelBackdrop";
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
        <InteractivePastelBackdrop isDark={isDark} />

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
