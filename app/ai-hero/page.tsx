"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

function ParticleCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const c2d = ctx;

    const cnv = canvas;

    let raf = 0;
    const particles: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
    const COUNT = 55;
    const MAX_DIST = 120;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const box = cnv.parentElement ?? cnv;
      const clientWidth = box.clientWidth;
      const clientHeight = box.clientHeight;
      cnv.width = clientWidth * dpr;
      cnv.height = clientHeight * dpr;
      cnv.style.width = `${clientWidth}px`;
      cnv.style.height = `${clientHeight}px`;
      c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: clientWidth, h: clientHeight };
    }

    let { w, h } = resize();

    function spawn() {
      particles.length = 0;
      for (let i = 0; i < COUNT; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r: Math.random() * 1.8 + 0.4,
        });
      }
    }

    spawn();

    const onResize = () => {
      ({ w, h } = resize());
      spawn();
    };
    window.addEventListener("resize", onResize);

    let t = 0;
    const tick = () => {
      t += 0.008;
      c2d.clearRect(0, 0, w, h);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        p.x = Math.max(0, Math.min(w, p.x));
        p.y = Math.max(0, Math.min(h, p.y));
      }

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d < MAX_DIST) {
            const alpha = (1 - d / MAX_DIST) * 0.35;
            c2d.strokeStyle = `rgba(125, 211, 252, ${alpha})`;
            c2d.lineWidth = 0.6;
            c2d.beginPath();
            c2d.moveTo(a.x, a.y);
            c2d.lineTo(b.x, b.y);
            c2d.stroke();
          }
        }
      }

      for (const p of particles) {
        const pulse = 0.65 + Math.sin(t * 2 + p.x * 0.01) * 0.35;
        c2d.fillStyle = `rgba(186, 230, 253, ${0.35 * pulse})`;
        c2d.beginPath();
        c2d.arc(p.x, p.y, p.r * pulse, 0, Math.PI * 2);
        c2d.fill();
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden />;
}

export default function AIHeroPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#030712] font-sans text-zinc-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-20%,rgba(56,189,248,0.25),transparent_55%),radial-gradient(ellipse_80%_50%_at_100%_50%,rgba(99,102,241,0.12),transparent_50%),radial-gradient(ellipse_60%_40%_at_0%_80%,rgba(236,72,153,0.08),transparent_45%)]" />

      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(148,163,184,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.5) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      <div className="pointer-events-none absolute inset-0">
        <ParticleCanvas />
      </div>

      <header className="relative z-10 border-b border-white/5 bg-black/20 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link
            href="/"
            className="text-sm font-medium text-sky-200/90 transition hover:text-white"
          >
            ← 返回首页
          </Link>
          <span className="text-xs uppercase tracking-[0.2em] text-slate-500">AI word</span>
          <span className="w-16" aria-hidden />
        </div>
      </header>

      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-57px)] max-w-6xl flex-col justify-center px-4 py-16 sm:py-24">
        <div className="max-w-3xl">
          <p
            className="mb-4 inline-block origin-left animate-[hero-in_0.9s_ease-out_both] text-sm font-medium uppercase tracking-[0.35em] text-sky-300/90"
            style={{ animationDelay: "0.05s" }}
          >
            Creative Intelligence
          </p>
          <h1
            className="animate-[hero-in_1s_ease-out_both] bg-gradient-to-br from-white via-sky-100 to-indigo-200 bg-clip-text text-4xl font-bold leading-tight tracking-tight text-transparent sm:text-5xl md:text-6xl"
            style={{ animationDelay: "0.12s" }}
          >
            让灵感
            <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text"> 与算力 </span>
            同频共振
          </h1>
          <p
            className="mt-6 max-w-xl animate-[hero-in_1s_ease-out_both] text-base leading-relaxed text-slate-400 sm:text-lg"
            style={{ animationDelay: "0.28s" }}
          >
            word将模型、数据与工作流织成一张可演化的网。从第一行提示到上线部署，用统一的体验，把复杂留在背后。
          </p>
          <div
            className="mt-10 flex flex-wrap items-center gap-4 animate-[hero-in_1s_ease-out_both]"
            style={{ animationDelay: "0.4s" }}
          >
            <a
              href="#"
              className="group relative inline-flex items-center justify-center overflow-hidden rounded-full bg-gradient-to-r from-sky-500 via-indigo-500 to-fuchsia-500 px-8 py-3.5 text-sm font-semibold text-white shadow-[0_0_40px_-8px_rgba(56,189,248,0.7)] transition duration-300 hover:scale-[1.03] hover:shadow-[0_0_56px_-4px_rgba(129,140,248,0.85)] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              onClick={(e) => e.preventDefault()}
            >
              <span className="absolute inset-0 translate-x-[-100%] bg-white/25 transition duration-500 group-hover:translate-x-[100%]" />
              <span className="relative">开始构建</span>
            </a>
            <button
              type="button"
              className="rounded-full border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-medium text-slate-200 backdrop-blur transition hover:border-sky-400/40 hover:bg-white/10"
            >
              观看演示
            </button>
          </div>
        </div>

        <div
          className="pointer-events-none mt-20 hidden max-w-6xl animate-[hero-in_1.1s_ease-out_both] sm:block"
          style={{ animationDelay: "0.55s" }}
        >
          <div className="h-px w-full bg-gradient-to-r from-transparent via-sky-500/40 to-transparent" />
          <p className="mt-6 text-center text-xs text-slate-600">
            微交互 · 响应式 · Canvas 粒子背景
          </p>
        </div>
      </main>
    </div>
  );
}
