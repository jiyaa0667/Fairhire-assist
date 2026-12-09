import React, { useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowRight, ShieldCheck } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { AnimatedCounter } from "./MotionPrimitives";

interface HeroSectionProps {
  isDark: boolean;
}

export function HeroSection({ isDark }: HeroSectionProps) {
  const shouldReduceMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const nodes = Array.from({ length: 18 }, (_, i) => ({
      baseX: ((i % 6) + 0.5) / 6,
      baseY: (Math.floor(i / 6) + 0.5) / 3,
      phase: i * 0.7,
      radius: i % 3 === 0 ? 3.4 : 2.3,
    }));

    const draw = (time: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const t = shouldReduceMotion ? 0 : time * 0.00075;
      const offsetX = shouldReduceMotion ? 0 : pointer.x * 14;
      const offsetY = shouldReduceMotion ? 0 : pointer.y * 14;

      const points = nodes.map((n, idx) => ({
        x:
          n.baseX * w +
          Math.sin(t + n.phase) * 12 +
          offsetX * ((idx % 3) * 0.4 + 0.4),
        y:
          n.baseY * h +
          Math.cos(t * 0.9 + n.phase) * 10 +
          offsetY * ((idx % 3) * 0.4 + 0.4),
        r: n.radius,
      }));

      ctx.lineWidth = 1.1;
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          const dx = points[i].x - points[j].x;
          const dy = points[i].y - points[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < 150) {
            const alpha = (1 - dist / 150) * (isDark ? 0.3 : 0.28);
            ctx.strokeStyle =
              (i + j) % 2 === 0
                ? `rgba(45, 212, 191, ${alpha.toFixed(3)})`
                : `rgba(167, 139, 250, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(points[i].x, points[i].y);
            ctx.lineTo(points[j].x, points[j].y);
            ctx.stroke();
          }
        }
      }

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (i % 3 === 0) {
          ctx.fillStyle = isDark
            ? "rgba(196, 181, 253, 0.8)"
            : "rgba(139, 92, 246, 0.48)";
        } else if (i % 5 === 0) {
          ctx.fillStyle = isDark
            ? "rgba(253, 186, 116, 0.8)"
            : "rgba(244, 114, 182, 0.45)";
        } else {
          ctx.fillStyle = isDark
            ? "rgba(94, 234, 212, 0.8)"
            : "rgba(20, 184, 166, 0.5)";
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!shouldReduceMotion) {
        animId = requestAnimationFrame(draw);
      }
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [isDark, pointer.x, pointer.y, shouldReduceMotion]);

  const handleSceneMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !sceneRef.current) return;
    const rect = sceneRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setPointer({ x: nx, y: ny });
  };

  const handleSceneLeave = () => {
    setPointer({ x: 0, y: 0 });
  };

  return (
    <section
      id="home"
      className="relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-24 border-b border-white/70 dark:border-white/10"
    >
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-teal-800 dark:text-teal-300">
                <span>Fully automated</span>
                <span aria-hidden="true" className="text-violet-400">
                  ·
                </span>
                <span>Bias-free</span>
                <span aria-hidden="true" className="text-violet-400">
                  ·
                </span>
                <span>Clear rankings</span>
              </div>

              <h1
                className="font-display font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.06]"
                style={{
                  fontSize: "clamp(2.4rem, 4.2vw, 3.85rem)",
                  textWrap: "balance",
                }}
              >
                FairHire Assist
              </h1>

              <p
                className="font-display text-xl sm:text-2xl font-semibold bg-gradient-to-r from-teal-700 via-indigo-700 to-violet-700 dark:from-teal-300 dark:via-violet-300 dark:to-rose-200 bg-clip-text text-transparent leading-snug"
                style={{ textWrap: "balance" }}
              >
                Smart, fair resume screening in seconds.
              </p>

              <p className="text-base sm:text-lg text-slate-700 dark:text-slate-300 max-w-xl leading-relaxed">
                Just paste your job description and upload resumes. Our AI reads
                the requirements, hides personal details for fairness, ranks the
                best fits, and helps you send interview invites right away.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#ai-tool"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-semibold bg-gradient-to-r from-teal-700 to-indigo-700 hover:from-teal-600 hover:to-indigo-600 dark:from-teal-400 dark:to-violet-400 text-white dark:text-slate-950 shadow-sm transition-all duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                <span>Try the AI Tool</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href="#solution"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold pastel-glass text-slate-800 dark:text-slate-100 hover:-translate-y-0.5 transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                <span>See how it works</span>
                <ArrowDownRight className="w-4 h-4" />
              </a>
            </div>

            <div className="rounded-2xl pastel-glass p-4 flex items-start gap-3 max-w-xl">
              <ShieldCheck className="w-5 h-5 text-teal-700 dark:text-teal-300 shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                Private by design: personal details are hidden in your browser
                before AI reads them, and nothing is stored on any server.
              </p>
            </div>
          </div>

          {/* Right Interactive Pastel Glass 3D / Canvas Scene */}
          <div
            ref={sceneRef}
            onPointerMove={handleSceneMove}
            onPointerLeave={handleSceneLeave}
            className="lg:col-span-6 relative min-h-[390px] sm:min-h-[440px] rounded-3xl pastel-glass bg-gradient-to-br from-teal-50/75 via-violet-50/70 to-rose-50/75 dark:from-[#111936]/75 dark:via-[#16193B]/70 dark:to-[#181B33]/75 overflow-hidden p-5 sm:p-7 flex flex-col justify-between"
          >
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="absolute inset-0 w-full h-full pointer-events-none"
            />

            <div className="relative z-10 flex items-center justify-between text-xs font-mono text-slate-600 dark:text-slate-300">
              <span>AUTOMATED SCREENING · LIVE</span>
              <span>FAIR &amp; FAST</span>
            </div>

            {/* 3D Layered Pastel Glass Floating Cards */}
            <div
              className="relative z-10 my-auto py-4 perspective-1000"
              style={{
                transform: shouldReduceMotion
                  ? "none"
                  : `rotateX(${(-pointer.y * 5).toFixed(2)}deg) rotateY(${(pointer.x * 6).toFixed(2)}deg)`,
                transition: "transform 180ms ease-out",
              }}
            >
              <div className="space-y-3.5 max-w-md mx-auto">
                {/* Floating Card 1: Best Fit */}
                <div
                  className="rounded-2xl border border-teal-200/90 dark:border-teal-400/25 bg-gradient-to-br from-white/85 via-teal-50/75 to-emerald-50/70 dark:from-slate-900/75 dark:via-teal-950/45 dark:to-slate-900/75 backdrop-blur-xl p-4 shadow-md"
                  style={{
                    transform: shouldReduceMotion
                      ? "none"
                      : `translate3d(${(pointer.x * 8).toFixed(1)}px, ${(pointer.y * 5).toFixed(1)}px, 24px)`,
                    transition: "transform 220ms ease-out",
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs font-semibold text-teal-800 dark:text-teal-300">
                      #1 Best Fit · CAND-01
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white tabular-nums">
                      95% Match
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    Strong fit: matches React, TypeScript, Node.js, and SQL
                    requirements with real project work.
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                    <span>Personal details hidden</span>
                    <span className="text-teal-800 dark:text-teal-300 font-semibold">
                      Ready to invite
                    </span>
                  </div>
                </div>

                {/* Floating Card 2: Fair Evaluation */}
                <div
                  className="rounded-2xl border border-violet-200/90 dark:border-violet-400/25 bg-gradient-to-br from-white/85 via-violet-50/75 to-indigo-50/70 dark:from-slate-900/75 dark:via-violet-950/45 dark:to-slate-900/75 backdrop-blur-xl p-4 shadow-sm sm:translate-x-5"
                  style={{
                    transform: shouldReduceMotion
                      ? "none"
                      : `translate3d(${(-pointer.x * 6).toFixed(1)}px, ${(pointer.y * 7).toFixed(1)}px, 10px)`,
                    transition: "transform 220ms ease-out",
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-mono text-xs font-semibold text-indigo-900 dark:text-violet-200">
                      CAND-02 · Career Break Noted
                    </span>
                    <span className="text-[11px] font-semibold text-violet-800 dark:text-violet-300">
                      Scored fairly
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    Ranked purely on job skills and experience — time off is
                    never counted against candidates.
                  </p>
                </div>

                {/* Floating Card 3: Missing Info Highlight */}
                <div
                  className="rounded-2xl border border-amber-200/90 dark:border-amber-400/25 bg-gradient-to-br from-white/85 via-amber-50/80 to-rose-50/70 dark:from-slate-900/75 dark:via-amber-950/35 dark:to-rose-950/35 backdrop-blur-xl p-3.5 shadow-sm sm:-translate-x-3"
                  style={{
                    transform: shouldReduceMotion
                      ? "none"
                      : `translate3d(${(pointer.x * 5).toFixed(1)}px, ${(-pointer.y * 4).toFixed(1)}px, 16px)`,
                    transition: "transform 220ms ease-out",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-amber-900 dark:text-amber-200">
                      CAND-03 · Missing Info
                    </span>
                    <span className="font-mono text-xs font-semibold text-amber-900 dark:text-amber-200 tabular-nums">
                      Score: 25%–75%
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-amber-100/80 mt-1">
                    Flags missing details clearly so you can ask a quick
                    follow-up question.
                  </p>
                </div>
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>Move mouse to tilt cards</span>
              <span className="font-semibold text-teal-800 dark:text-teal-300">
                1-Click Interview Invites
              </span>
            </div>
          </div>
        </div>

        {/* Full-Width 3-Stat Verification Strip Below Hero Split */}
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <div className="rounded-3xl pastel-glass bg-gradient-to-br from-teal-50/60 to-white/60 dark:from-teal-950/30 dark:to-slate-900/55 p-6">
            <div className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white">
              <AnimatedCounter target={11} />
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
              Personal details automatically hidden before scoring
            </p>
          </div>
          <div className="rounded-3xl pastel-glass bg-gradient-to-br from-violet-50/60 to-white/60 dark:from-violet-950/30 dark:to-slate-900/55 p-6">
            <div className="text-2xl sm:text-3xl font-display font-bold text-indigo-800 dark:text-violet-300">
              <AnimatedCounter target={100} suffix="%" />
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
              Automatic job criteria matching across all candidates
            </p>
          </div>
          <div className="rounded-3xl pastel-glass bg-gradient-to-br from-rose-50/60 to-white/60 dark:from-rose-950/25 dark:to-slate-900/55 p-6">
            <div className="text-2xl sm:text-3xl font-display font-bold text-amber-800 dark:text-amber-200">
              <AnimatedCounter target={0} />
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
              Files saved on servers — your hiring data stays private
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
