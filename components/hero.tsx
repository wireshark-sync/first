"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { Activity, ArrowDown, CarFront, Eye, EyeOff, Package, Pause, Play, ScanLine, UserRound } from "lucide-react";
import { VisionCommandCenter } from "@/components/vision-command-center";
import { Button } from "@/components/ui/button";

type SceneObject = {
  id: "vehicle" | "person" | "parcel";
  label: string;
  confidence: string;
  description: string;
  position: string;
  icon: typeof CarFront;
};

const SCENE_OBJECTS: SceneObject[] = [
  { id: "vehicle", label: "Vehicle", confidence: "98.4%", description: "A vehicle detected in the foreground region.", position: "left-[12%] top-[39%] w-[31%] h-[41%]", icon: CarFront },
  { id: "person", label: "Person", confidence: "96.2%", description: "A person detected near the center of the scene.", position: "left-[54%] top-[22%] w-[18%] h-[57%]", icon: UserRound },
  { id: "parcel", label: "Package", confidence: "93.7%", description: "A package detected near the right edge of the scene.", position: "right-[7%] top-[50%] w-[17%] h-[29%]", icon: Package },
];

type FineStar = { x: number; y: number; radius: number; phase: number; alpha: number };

export function Hero() {
  const { theme } = useTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showBoxes, setShowBoxes] = useState(true);
  const [scanning, setScanning] = useState(true);
  const [mode, setMode] = useState<"detection" | "tracking">("detection");
  const [selectedObject, setSelectedObject] = useState<SceneObject | null>(null);
  const lightTheme = theme === "light";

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
      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-7xl items-center gap-8 px-4 pb-14 pt-28 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(320px,0.88fr)] md:gap-8 lg:gap-14 lg:px-8">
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
        .hero-light { background: linear-gradient(140deg,#f8fbff 0%,#f5faff 48%,#fbfdff 100%); }
        .hero-dark { background: transparent; }
        .hero-avatar-glow { background: linear-gradient(135deg,rgba(118,166,189,.52),rgba(170,192,202,.28)); box-shadow: 0 0 0 1px rgba(82,130,151,.12); }
        .hero-scroll-indicator { position:absolute;bottom:14px;left:50%;display:flex;align-items:center;gap:7px;transform:translateX(-50%);color:color-mix(in oklab,var(--foreground) 52%,transparent);font-size:11px;transition:color 180ms ease;animation:scroll-nudge 2s ease-in-out infinite; }
        .hero-light .hero-scroll-indicator { animation:none; }
        @keyframes scroll-nudge { 50% { translate:0 4px; } }
        @media(prefers-reduced-motion:reduce){.hero-scroll-indicator{animation:none;transition:none}}
        @media(max-width:767px){.hero-scroll-indicator{display:none}}
      `}</style>
    </section>
  );
}

function DarkVisionPlayground({ mode, setMode, showBoxes, setShowBoxes, scanning, setScanning, selectedObject, setSelectedObject }: {
  mode: "detection" | "tracking";
  setMode: (mode: "detection" | "tracking") => void;
  showBoxes: boolean;
  setShowBoxes: (show: boolean) => void;
  scanning: boolean;
  setScanning: (show: boolean) => void;
  selectedObject: SceneObject | null;
  setSelectedObject: (item: SceneObject | null) => void;
}) {
  return (
    <aside className="mx-auto w-full max-w-xl md:mx-0" aria-label="Computer vision simulation">
      <div className="mb-3 flex items-center justify-between gap-3"><div><p className="mb-1 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary"><Activity size={13} /> Interactive simulation</p><h2 className="text-lg font-semibold sm:text-xl">Explore Computer Vision</h2></div><span className="rounded-full border border-border/70 bg-background/70 px-2.5 py-1 text-[10px] text-muted-foreground">Demo</span></div>
      <div className="hero-playground rounded-lg border border-border/70 bg-background/75 p-3 shadow-xl shadow-sky-950/5 backdrop-blur-xl sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="inline-flex rounded-md border border-border/70 bg-secondary/40 p-0.5" role="group" aria-label="Simulation mode"><button type="button" className={`hero-mode-button ${mode === "detection" ? "is-active" : ""}`} aria-pressed={mode === "detection"} onClick={() => setMode("detection")}>Detection</button><button type="button" className={`hero-mode-button ${mode === "tracking" ? "is-active" : ""}`} aria-pressed={mode === "tracking"} onClick={() => setMode("tracking")}>Tracking</button></div><div className="flex gap-1.5"><button type="button" className={`hero-tool-button ${showBoxes ? "is-active" : ""}`} aria-pressed={showBoxes} onClick={() => setShowBoxes(!showBoxes)} title={showBoxes ? "Hide detection boxes" : "Show detection boxes"}>{showBoxes ? <Eye size={14} /> : <EyeOff size={14} />}<span className="hidden sm:inline">Boxes</span></button><button type="button" className={`hero-tool-button ${scanning ? "is-active" : ""}`} aria-pressed={scanning} onClick={() => setScanning(!scanning)} title={scanning ? "Pause scan" : "Start scan"}>{scanning ? <Pause size={13} /> : <Play size={13} />}<span className="hidden sm:inline">Scan</span></button></div></div>
        <div className="hero-scene relative aspect-[1.58/1] overflow-hidden rounded-md border border-sky-200/50 dark:border-slate-700/80">
          <div className="hero-scene-sky absolute inset-0" /><div className="hero-scene-grid absolute inset-0" /><div className="hero-scene-horizon absolute inset-x-0 bottom-0 h-[34%]" /><div className="hero-scene-road absolute inset-x-0 bottom-0 h-[24%]" /><div className="hero-scene-road-mark absolute bottom-[10%] left-[46%] h-[2px] w-[12%] rounded-full" /><div className="hero-scene-building building-one absolute bottom-[24%] left-[4%] h-[43%] w-[17%] rounded-t-sm" /><div className="hero-scene-building building-two absolute bottom-[24%] right-[4%] h-[50%] w-[20%] rounded-t-sm" /><div className="hero-scene-sun absolute right-[22%] top-[12%] h-10 w-10 rounded-full" />
          {SCENE_OBJECTS.map((item,index)=>{const Icon=item.icon;return <button key={item.id} type="button" className={`hero-object absolute ${item.position} ${selectedObject?.id===item.id?"is-selected":""}`} onClick={()=>setSelectedObject(selectedObject?.id===item.id?null:item)} aria-label={`Inspect ${item.label}`} aria-pressed={selectedObject?.id===item.id}><span className="hero-object-art"><Icon strokeWidth={1.5}/></span>{showBoxes&&<span className={`hero-detection-box ${mode==="tracking"?"tracking-box":""}`} style={{animationDelay:`${index*.35}s`}}><span className="hero-detection-label">{mode==="tracking"?`ID 0${index+1}`:`${item.label} ${item.confidence}`}</span></span>}</button>;})}
          {scanning&&<div className="hero-scan-line" aria-hidden="true"/>}<div className="absolute left-2 top-2 flex items-center gap-1.5 rounded bg-slate-950/55 px-2 py-1 text-[9px] font-medium tracking-wide text-cyan-100 backdrop-blur-sm"><ScanLine size={11}/> LIVE SCENE</div>
          {selectedObject&&<div className="absolute bottom-2 left-2 right-2 z-20 flex items-start justify-between gap-3 rounded-md border border-white/40 bg-white/90 p-2.5 text-left shadow-lg backdrop-blur-md dark:border-slate-600/70 dark:bg-slate-950/90"><div><p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{selectedObject.label} · {selectedObject.confidence}</p><p className="mt-0.5 text-[10px] leading-relaxed text-slate-600 dark:text-slate-300">{selectedObject.description}</p></div><button type="button" onClick={()=>setSelectedObject(null)} className="rounded px-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800" aria-label="Close object details">×</button></div>}
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 text-[10px] text-muted-foreground"><span>{showBoxes?"3 objects detected":"Detection boxes hidden"} · {mode==="tracking"?"Tracking IDs":"Object Detection"}</span><span className="whitespace-nowrap">Illustrative frontend demo</span></div>
      </div>
      <style jsx>{`
        .hero-playground{box-shadow:0 18px 48px rgba(35,91,133,.08)}.hero-mode-button,.hero-tool-button{display:inline-flex;align-items:center;justify-content:center;gap:5px;border-radius:4px;padding:6px 9px;color:var(--muted-foreground);font-size:10px;transition:background-color 160ms,color 160ms,transform 160ms}.hero-tool-button{border:1px solid color-mix(in oklab,var(--border) 80%,transparent)}.hero-mode-button:hover,.hero-tool-button:hover{transform:translateY(-1px);color:var(--foreground)}.hero-mode-button.is-active,.hero-tool-button.is-active{background:var(--primary);color:var(--primary-foreground)}
        .hero-scene{isolation:isolate;background:#101e2b}.hero-scene-sky{z-index:-5;background:linear-gradient(160deg,#102437,#172d37 55%,#1d3340)}.hero-scene-grid{z-index:-3;opacity:.16;background-image:linear-gradient(rgba(40,109,145,.28) 1px,transparent 1px),linear-gradient(90deg,rgba(40,109,145,.28) 1px,transparent 1px);background-size:28px 28px;mask-image:linear-gradient(to bottom,black,transparent 85%)}.hero-scene-horizon{z-index:-2;background:linear-gradient(180deg,rgba(49,91,103,.5),rgba(22,52,63,.7));clip-path:polygon(0 42%,15% 28%,31% 50%,47% 30%,64% 45%,83% 24%,100% 40%,100% 100%,0 100%)}.hero-scene-road{z-index:-1;background:linear-gradient(180deg,#223d4b,#142a35);clip-path:polygon(39% 0,61% 0,100% 100%,0 100%);opacity:.86}.hero-scene-road-mark{z-index:0;background:rgba(224,246,250,.72)}.hero-scene-building{z-index:-1;border:1px solid rgba(115,167,182,.24);background:repeating-linear-gradient(90deg,transparent 0 10px,rgba(115,167,182,.24) 10px 12px),repeating-linear-gradient(0deg,transparent 0 13px,rgba(115,167,182,.18) 13px 15px),linear-gradient(135deg,#294858,#3b6570)}.building-two{background-color:#355866}.hero-scene-sun{z-index:-4;background:radial-gradient(circle,rgba(255,255,255,.62) 0%,rgba(117,204,238,.28) 52%,transparent 72%);box-shadow:0 0 30px rgba(117,204,238,.24)}
        .hero-object{z-index:1;display:grid;place-items:center;color:rgba(151,215,223,.78);transition:transform 180ms,color 180ms}.hero-object:hover,.hero-object.is-selected{transform:translateY(-3px) scale(1.03);color:#79e1e2}.hero-object-art{display:grid;width:72%;height:68%;place-items:center;filter:drop-shadow(0 5px 5px rgba(20,66,86,.18))}.hero-object-art :global(svg){width:100%;height:100%}.hero-detection-box{position:absolute;inset:0;border:1.5px solid #228bd0;border-radius:3px;animation:detection-breathe 2.8s ease-in-out infinite alternate}.tracking-box{border-style:dashed;border-color:#10a8a2}.hero-detection-label{position:absolute;left:-1px;top:-17px;max-width:145px;white-space:nowrap;border-radius:2px 2px 2px 0;background:#197bb4;padding:2px 5px;color:white;font-size:8px;line-height:1.35;box-shadow:0 2px 8px rgba(18,73,109,.14)}.tracking-box .hero-detection-label{background:#148d87}.hero-scan-line{position:absolute;z-index:5;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,rgba(44,211,228,.9),transparent);box-shadow:0 0 11px rgba(44,211,228,.6);animation:scene-scan 4.8s linear infinite;pointer-events:none}@keyframes scene-scan{to{transform:translateY(260px)}}@keyframes detection-breathe{from{opacity:.74}to{opacity:1}}@media(prefers-reduced-motion:reduce){.hero-mode-button,.hero-tool-button,.hero-object,.hero-detection-box,.hero-scan-line{animation:none;transition:none}}
      `}</style>
    </aside>
  );
}
