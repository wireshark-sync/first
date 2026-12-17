"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { VisionCommandCenter } from "@/components/vision-command-center";
import { Button } from "@/components/ui/button";

type FineStar = { x: number; y: number; radius: number; phase: number; alpha: number };

export function Hero() {
  const { theme } = useTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const lightTheme = mounted && theme === "light";

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!lightTheme || !section || !canvas || !context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    let width = 0;
    let height = 0;
    let ratio = 1;
    let stars: FineStar[] = [];
    let frame = 0;
    let pointer: { x: number; y: number } | null = null;
    let parallax = { x: 0, y: 0 };
    let targetParallax = { x: 0, y: 0 };
    let visible = !document.hidden;

    const seeded = (seed: number) => {
      const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
      return value - Math.floor(value);
    };

    const draw = (time: number, still = false) => {
      if (!width || !height) return;
      context.clearRect(0, 0, width, height);
      const base = context.createLinearGradient(0, 0, width, height);
      base.addColorStop(0, "#edf5fa");
      base.addColorStop(0.48, "#f9fcff");
      base.addColorStop(1, "#edf5f5");
      context.fillStyle = base;
      context.fillRect(0, 0, width, height);
      if (!still) {
        parallax.x += (targetParallax.x - parallax.x) * 0.025;
        parallax.y += (targetParallax.y - parallax.y) * 0.025;
      }
      const drift = still ? 0 : time * 0.00013;
      const fields = [
        { x: width * (0.24 + Math.sin(drift) * 0.065), y: height * (0.22 + Math.cos(drift * 0.8) * 0.045), radius: Math.max(width, height) * 0.48, color: "rgba(142,190,218,.16)" },
        { x: width * (0.78 + Math.cos(drift * 0.72) * 0.05), y: height * (0.7 + Math.sin(drift) * 0.035), radius: Math.max(width, height) * 0.4, color: "rgba(145,207,204,.115)" },
      ];
      for (const field of fields) {
        const x = field.x + parallax.x * 13;
        const y = field.y + parallax.y * 10;
        const glow = context.createRadialGradient(x, y, 0, x, y, field.radius);
        glow.addColorStop(0, field.color);
        glow.addColorStop(1, "rgba(255,255,255,0)");
        context.fillStyle = glow;
        context.fillRect(0, 0, width, height);
      }
      if (pointer && !coarsePointer.matches && !reducedMotion.matches) {
        const glow = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, Math.min(width, height) * 0.42);
        glow.addColorStop(0, "rgba(117,184,213,.075)");
        glow.addColorStop(0.45, "rgba(139,202,217,.025)");
        glow.addColorStop(1, "rgba(255,255,255,0)");
        context.fillStyle = glow;
        context.fillRect(0, 0, width, height);
      }
      for (const star of stars) {
        context.globalAlpha = Math.max(0.035, star.alpha + (still ? 0 : Math.sin(time * 0.00018 + star.phase) * 0.025));
        context.fillStyle = "#55798a";
        context.beginPath();
        context.arc(star.x + parallax.x * 5, star.y + parallax.y * 4, star.radius, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      if (!still && visible && !reducedMotion.matches) frame = requestAnimationFrame((next) => draw(next));
    };

    const resize = () => {
      const bounds = section.getBoundingClientRect();
      width = bounds.width;
      height = section.offsetHeight;
      ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      stars = Array.from({ length: Math.min(112, Math.max(48, Math.round(width * height / 8500))) }, (_, index) => ({
        x: seeded(index + 1) * width,
        y: seeded(index + 151) * height,
        radius: 0.3 + seeded(index + 307) * 0.55,
        phase: seeded(index + 443) * Math.PI * 2,
        alpha: 0.07 + seeded(index + 557) * 0.11,
      }));
      draw(performance.now(), true);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (coarsePointer.matches || event.pointerType !== "mouse") return;
      const bounds = section.getBoundingClientRect();
      pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
      targetParallax = { x: (event.clientX / innerWidth - 0.5) * 2, y: (event.clientY / innerHeight - 0.5) * 2 };
    };
    const onPointerLeave = () => { pointer = null; targetParallax = { x: 0, y: 0 }; };
    const onVisibility = () => {
      visible = !document.hidden;
      if (!visible) { cancelAnimationFrame(frame); frame = 0; }
      else if (!reducedMotion.matches) frame = requestAnimationFrame((time) => draw(time));
    };
    const onMotion = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (reducedMotion.matches) draw(0, true);
      else if (visible) frame = requestAnimationFrame((time) => draw(time));
    };

    const observer = new ResizeObserver(resize);
    observer.observe(section);
    window.addEventListener("resize", resize, { passive: true });
    section.addEventListener("pointermove", onPointerMove, { passive: true });
    section.addEventListener("pointerleave", onPointerLeave, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    reducedMotion.addEventListener("change", onMotion);
    resize();
    if (!reducedMotion.matches && visible) frame = requestAnimationFrame((time) => draw(time));
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      section.removeEventListener("pointermove", onPointerMove);
      section.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onMotion);
      context.clearRect(0, 0, width, height);
    };
  }, [lightTheme]);

  return (
    <section id="home" ref={sectionRef} className={`relative isolate min-h-screen w-full overflow-hidden ${lightTheme ? "hero-light" : "hero-dark"}`}>
      {lightTheme && <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 h-full w-full" />}
      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-7xl items-center gap-8 px-4 pb-14 pt-28 sm:px-6 md:grid-cols-[minmax(0,0.85fr)_minmax(360px,1.15fr)] md:gap-8 lg:gap-10 lg:px-8">
        <div className="mx-auto w-full max-w-xl text-center md:mx-0 md:text-center lg:text-left">
          <div className="mb-7 flex flex-col items-center gap-5 lg:flex-row lg:justify-start">
            <div className="hero-avatar-glow rounded-full p-[2px]"><img src="/IMG_5812.jpg" alt="Ayush avatar" className="h-20 w-20 rounded-full border-2 border-background object-cover" /></div>
            <div>
              <h1 className="animate-fade-in-up mb-1 whitespace-nowrap text-balance text-4xl font-bold md:text-4xl lg:text-5xl" style={{ animationDelay: "0.1s" }}>Ayush Tiwari</h1>
              <p className="animate-fade-in-up text-sm text-muted-foreground md:text-base" style={{ animationDelay: "0.2s" }}>Computer Vision &amp; Full‑Stack</p>
            </div>
          </div>
          <p className="mx-auto mb-7 max-w-2xl animate-fade-in-up text-sm leading-relaxed text-muted-foreground md:text-base lg:mx-0" style={{ animationDelay: "0.3s" }}>I build intelligent systems that see, understand, and act — combining computer vision research with full-stack engineering to ship production-ready products.</p>
          <div className="mb-9 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
            <Link href="#projects"><Button size="lg" className={`hero-cta w-full transition-all duration-300 sm:w-auto ${lightTheme ? "hover:shadow-md" : "hover:-translate-y-1 hover:shadow-lg"}`}>Explore My Work</Button></Link>
            <Link href="#contact"><Button variant="outline" size="lg" className={`hero-cta w-full transition-all duration-300 sm:w-auto ${lightTheme ? "hover:shadow-sm" : "hover:-translate-y-1 hover:shadow-md"}`}>Get in Touch</Button></Link>
          </div>
          <div className="relative mx-auto max-w-xl rounded-lg border border-primary/20 bg-secondary/30 p-5 text-left backdrop-blur-md md:p-6 lg:mx-0">
            <div className="absolute -inset-px -z-10 rounded-lg bg-gradient-to-r from-primary/20 via-accent/10 to-primary/20 opacity-50 blur-xl" />
            <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <div><h3 className="mb-1 font-semibold text-primary">Available for</h3><p className="text-sm text-muted-foreground">Freelance projects, full-time roles, and collaborations</p></div>
              <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
                {lightTheme ? <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" /> : <span className="relative flex h-3 w-3" aria-hidden="true"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-primary" /></span>}
                <span className="font-medium text-primary">Open for work</span>
              </div>
            </div>
          </div>
        </div>
        <VisionCommandCenter darkTheme={!lightTheme} />
      </div>
      <a href="#expertise" className="hero-scroll-indicator" aria-label="Scroll to expertise"><span>Scroll to explore</span><ArrowDown size={15} /></a>
      <style jsx>{`
        .hero-light { background:
          radial-gradient(circle at 76% 22%, rgba(255, 211, 111, .28) 0 4%, rgba(255, 220, 148, .12) 12%, transparent 31%),
          radial-gradient(ellipse at 84% 76%, rgba(74, 177, 168, .13), transparent 35%),
          linear-gradient(140deg,#edf7fc 0%,#f5faff 48%,#f7fbf8 100%);
        }
        .hero-light::before { content:""; position:absolute; inset:0; pointer-events:none; opacity:.42; background-image: linear-gradient(rgba(63,136,173,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(63,136,173,.07) 1px, transparent 1px); background-size: 46px 46px; mask-image: linear-gradient(to bottom, transparent 4%, black 32%, transparent 90%); }
        .hero-light::after { content:""; position:absolute; width:72vw; height:28vw; right:-18vw; top:8%; border:1px solid rgba(57,149,180,.14); border-radius:50%; transform:rotate(-18deg); box-shadow: 0 0 0 32px rgba(57,149,180,.035), 0 0 0 64px rgba(57,149,180,.02); pointer-events:none; }
        .hero-dark { background: transparent; }
        @media(min-width:1280px){.hero-dark > div{font-size:1.2rem}}
        .hero-avatar-glow { background: linear-gradient(135deg,rgba(118,166,189,.52),rgba(170,192,202,.28)); box-shadow: 0 0 0 1px rgba(82,130,151,.12); }
        .hero-scroll-indicator { position:absolute;bottom:14px;left:50%;display:flex;align-items:center;gap:7px;transform:translateX(-50%);color:color-mix(in oklab,var(--foreground) 52%,transparent);font-size:11px;transition:color 180ms ease;animation:scroll-nudge 2s ease-in-out infinite; }
        .hero-light .hero-scroll-indicator { animation:none; }
        @keyframes scroll-nudge { 50% { translate:0 4px; } }
        @media(prefers-reduced-motion:reduce){.hero-scroll-indicator{animation:none;transition:none}.hero-light::after{display:none}}
        @media(max-width:767px){.hero-scroll-indicator{display:none}}
      `}</style>
    </section>
  );
}
