import React, { useEffect, useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

interface InteractivePastelBackdropProps {
  isDark: boolean;
}

interface ClickHalo {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  color: string;
}

const HALO_COLORS_LIGHT = [
  "rgba(45, 212, 191, ",
  "rgba(167, 139, 250, ",
  "rgba(251, 113, 133, ",
  "rgba(251, 191, 36, ",
];

const HALO_COLORS_DARK = [
  "rgba(94, 234, 212, ",
  "rgba(196, 181, 253, ",
  "rgba(253, 164, 175, ",
  "rgba(253, 230, 138, ",
];

export function InteractivePastelBackdrop({ isDark }: InteractivePastelBackdropProps) {
  const shouldReduceMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll();
  const orbOneY = useTransform(scrollYProgress, [0, 1], [0, 130]);
  const orbTwoY = useTransform(scrollYProgress, [0, 1], [0, -160]);
  const orbThreeY = useTransform(scrollYProgress, [0, 1], [0, 110]);
  const orbFourX = useTransform(scrollYProgress, [0, 1], [0, -100]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const pointer = {
      x: width * 0.5,
      y: height * 0.35,
      targetX: width * 0.5,
      targetY: height * 0.35,
    };

    const halos: ClickHalo[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const handlePointerMove = (e: PointerEvent) => {
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;

      if (spotlightRef.current && !shouldReduceMotion) {
        spotlightRef.current.style.background = isDark
          ? `radial-gradient(640px circle at ${e.clientX}px ${e.clientY}px, rgba(94, 234, 212, 0.14), rgba(167, 139, 250, 0.1) 38%, rgba(251, 113, 133, 0.06) 58%, transparent 78%)`
          : `radial-gradient(680px circle at ${e.clientX}px ${e.clientY}px, rgba(94, 234, 212, 0.22), rgba(196, 181, 253, 0.18) 38%, rgba(254, 205, 211, 0.12) 58%, transparent 78%)`;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (shouldReduceMotion) return;
      const palette = isDark ? HALO_COLORS_DARK : HALO_COLORS_LIGHT;
      halos.push({
        x: e.clientX,
        y: e.clientY,
        radius: 24,
        alpha: isDark ? 0.22 : 0.28,
        color: palette[Math.floor(Math.random() * palette.length)],
      });
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });

    const drawRibbon = (
      yFactor: number,
      amp: number,
      freq: number,
      speed: number,
      t: number,
      pointerOffset: number,
      gradientColors: [string, string, string],
      thickness: number
    ) => {
      const baseY = height * yFactor + pointerOffset;
      ctx.beginPath();
      ctx.moveTo(-40, baseY);

      for (let x = -40; x <= width + 40; x += 28) {
        const wave1 = Math.sin(x * freq + t * speed) * amp;
        const wave2 = Math.cos(x * freq * 0.55 - t * speed * 0.7) * (amp * 0.45);
        const cursorPull =
          Math.exp(-Math.pow((x - pointer.x) / 360, 2)) *
          ((pointer.y - baseY) * 0.18);
        ctx.lineTo(x, baseY + wave1 + wave2 + cursorPull);
      }

      ctx.lineTo(width + 40, baseY + thickness);
      for (let x = width + 40; x >= -40; x -= 28) {
        const wave1 = Math.sin(x * freq + t * speed + 0.6) * amp;
        const wave2 = Math.cos(x * freq * 0.55 - t * speed * 0.7 + 0.4) * (amp * 0.45);
        const cursorPull =
          Math.exp(-Math.pow((x - pointer.x) / 360, 2)) *
          ((pointer.y - baseY) * 0.14);
        ctx.lineTo(x, baseY + thickness + wave1 + wave2 + cursorPull);
      }
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - amp, width, baseY + thickness + amp);
      grad.addColorStop(0, gradientColors[0]);
      grad.addColorStop(0.5, gradientColors[1]);
      grad.addColorStop(1, gradientColors[2]);
      ctx.fillStyle = grad;
      ctx.fill();
    };

    const render = (time: number) => {
      ctx.clearRect(0, 0, width, height);

      pointer.x += (pointer.targetX - pointer.x) * 0.06;
      pointer.y += (pointer.targetY - pointer.y) * 0.06;

      const t = shouldReduceMotion ? 0 : time * 0.00055;
      const pyNorm = (pointer.y / Math.max(1, height) - 0.5) * 28;

      // Flowing silky pastel ribbons (no dots)
      if (isDark) {
        drawRibbon(
          0.26,
          36,
          0.0032,
          0.9,
          t,
          pyNorm * 0.6,
          ["rgba(45, 212, 191, 0.06)", "rgba(139, 92, 246, 0.08)", "rgba(244, 114, 182, 0.05)"],
          140
        );
        drawRibbon(
          0.58,
          44,
          0.0026,
          -0.75,
          t,
          pyNorm * 0.9,
          ["rgba(167, 139, 250, 0.06)", "rgba(56, 189, 248, 0.07)", "rgba(45, 212, 191, 0.05)"],
          165
        );
        drawRibbon(
          0.84,
          30,
          0.0038,
          0.65,
          t,
          pyNorm * 0.4,
          ["rgba(251, 191, 36, 0.04)", "rgba(244, 114, 182, 0.06)", "rgba(139, 92, 246, 0.05)"],
          120
        );
      } else {
        drawRibbon(
          0.22,
          38,
          0.003,
          0.85,
          t,
          pyNorm * 0.6,
          ["rgba(153, 246, 228, 0.28)", "rgba(221, 214, 254, 0.3)", "rgba(254, 205, 211, 0.24)"],
          155
        );
        drawRibbon(
          0.55,
          46,
          0.0024,
          -0.7,
          t,
          pyNorm * 0.9,
          ["rgba(221, 214, 254, 0.26)", "rgba(186, 230, 253, 0.28)", "rgba(167, 243, 208, 0.24)"],
          185
        );
        drawRibbon(
          0.82,
          34,
          0.0036,
          0.6,
          t,
          pyNorm * 0.4,
          ["rgba(254, 243, 199, 0.34)", "rgba(254, 205, 211, 0.24)", "rgba(221, 214, 254, 0.26)"],
          140
        );
      }

      // Soft translucent luminous click halos
      for (let i = halos.length - 1; i >= 0; i--) {
        const h = halos[i];
        h.radius += 5.5;
        h.alpha *= 0.945;

        const haloGrad = ctx.createRadialGradient(h.x, h.y, h.radius * 0.55, h.x, h.y, h.radius);
        haloGrad.addColorStop(0, `${h.color}0)`);
        haloGrad.addColorStop(0.75, `${h.color}${h.alpha.toFixed(3)})`);
        haloGrad.addColorStop(1, `${h.color}0)`);

        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();

        if (h.alpha < 0.01) {
          halos.splice(i, 1);
        }
      }

      if (!shouldReduceMotion) {
        animId = requestAnimationFrame(render);
      }
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isDark, shouldReduceMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden no-print"
    >
      {/* Parallax Pastel Aurora Clouds */}
      <motion.div
        style={{ y: shouldReduceMotion ? 0 : orbOneY }}
        className="animate-float-slow absolute -top-36 -left-24 w-[600px] h-[600px] rounded-full bg-teal-200/55 dark:bg-teal-600/20 blur-[125px]"
      />
      <motion.div
        style={{ y: shouldReduceMotion ? 0 : orbTwoY }}
        className="animate-float-reverse absolute top-[12%] -right-28 w-[620px] h-[620px] rounded-full bg-violet-200/60 dark:bg-violet-600/20 blur-[130px]"
      />
      <motion.div
        style={{ y: shouldReduceMotion ? 0 : orbThreeY }}
        className="animate-float-slow absolute top-[48%] left-[8%] w-[520px] h-[520px] rounded-full bg-rose-200/50 dark:bg-rose-500/14 blur-[130px]"
      />
      <motion.div
        style={{ x: shouldReduceMotion ? 0 : orbFourX }}
        className="animate-float-reverse absolute bottom-[-12%] right-[14%] w-[560px] h-[560px] rounded-full bg-amber-100/75 dark:bg-amber-500/14 blur-[125px]"
      />

      {/* Interactive Silky Pastel Aurora Waves & Click Halos */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Cursor-Reactive Pastel Spotlight Aura */}
      <div
        ref={spotlightRef}
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background: isDark
            ? "radial-gradient(640px circle at 50% 30%, rgba(94, 234, 212, 0.11), rgba(167, 139, 250, 0.08) 38%, transparent 74%)"
            : "radial-gradient(680px circle at 50% 30%, rgba(94, 234, 212, 0.16), rgba(196, 181, 253, 0.14) 40%, transparent 76%)",
        }}
      />
    </div>
  );
}
