"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { SCREENSHOT_ATTEMPT } from "./content-protection";
import styles from "./mini-ayush.module.css";

const greetings = { hello: "Hello! Welcome to my portfolio.", namaste: "Namaste! Aapka swagat hai." };
const positionKey = "miniAyushPosition";
const sectionGuides = {
  home: "Hi! I’m Ayush. I build computer vision and full-stack projects. Take a look around!",
  projects: "Here are my computer vision engagements, including LAKSHYA AI and DRISHTI AI.",
  photos: "Welcome to my photo gallery! Explore campus views, landscapes, and moments from DRISHTI AI.",
  contact: "Interested in working together? Send me a message or email me from this section.",
} as const;
type GuideSection = keyof typeof sectionGuides;
type Position = { x: number; y: number };
type Drag = { pointerId: number; startX: number; startY: number; offsetX: number; offsetY: number; width: number; height: number; moved: boolean };
const clamp = (value: number, max: number) => Math.min(Math.max(0, value), Math.max(0, max));
type Pose = keyof typeof greetings | "idle";
type Reaction = "hair" | "leftCheek" | "rightCheek" | "nose" | "forehead" | "eyes" | "hand" | "head" | "rapid" | "blink" | "stretch" | "yawn" | "tilt" | "disappointed";
const lines: Record<Reaction, string> = {
  hair: "Hey! Don't mess up my hairstyle! 😤",
  leftCheek: "Hehe... that tickles!",
  rightCheek: "Stop it, I'm blushing!",
  nose: "Boop!",
  forehead: "What's on your mind?",
  eyes: "Hey, I'm watching you! 👀",
  hand: "Hello, human!",
  head: "Yay! Head pats!",
  rapid: "Whoa! Slow down!",
  blink: "Still there, buddy?",
  stretch: "I'm just chilling here!",
  yawn: "Need a coffee? Me too! ☕",
  tilt: "Don't forget to explore my projects!",
  disappointed: "",
};
const hotspots: { zone: Reaction; style: CSSProperties }[] = [
  { zone: "head", style: { left: "31%", top: "7%", width: "52%", height: "23%" } },
  { zone: "hair", style: { left: "17%", top: "0%", width: "70%", height: "17%" } },
  { zone: "forehead", style: { left: "40%", top: "15%", width: "31%", height: "4%" } },
  { zone: "eyes", style: { left: "39%", top: "19%", width: "36%", height: "4%" } },
  { zone: "nose", style: { left: "55%", top: "23%", width: "10%", height: "3%" } },
  { zone: "leftCheek", style: { left: "36%", top: "23%", width: "18%", height: "6%" } },
  { zone: "rightCheek", style: { left: "66%", top: "23%", width: "16%", height: "6%" } },
  { zone: "hand", style: { left: "0%", top: "20%", width: "29%", height: "16%" } },
];

export function MiniAyush() {
  const [visible, show] = useState(false);
  const [pose, setPose] = useState<Pose>("idle");
  const [hover, setHover] = useState(false);
  const [run, replay] = useState(0);
  const [reaction, setReaction] = useState<Reaction | null>(null);
  const [warning, setWarning] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [mobile, setMobile] = useState<boolean | null>(null);
  const [mobileAnimationReady, setMobileAnimationReady] = useState(false);
  const [position, setPosition] = useState<Position | null>(null);
  const [guide, setGuide] = useState<GuideSection | null>(null);
  const [guidePlacement, setGuidePlacement] = useState<{ left: number; top: number; side: "above" | "below" } | null>(null);
  const dock = useRef<HTMLElement>(null);
  const guideBubble = useRef<HTMLDivElement>(null);
  const introduced = useRef(new Set<GuideSection>());
  const drag = useRef<Drag | null>(null);
  const lastPosition = useRef<Position | null>(null);
  const suppressClick = useRef(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reactionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warningTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastReaction = useRef(0);
  const lastPointer = useRef<{ x: number; y: number; time: number } | null>(null);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const viewport = window.matchMedia("(max-width: 700px), (pointer: coarse)");
    const update = () => setMobile(viewport.matches);
    update();
    viewport.addEventListener("change", update);
    return () => viewport.removeEventListener("change", update);
  }, []);

  useLayoutEffect(() => {
    if (!visible || !dock.current) return;
    const bounds = dock.current.getBoundingClientRect();
    const fit = ({ x, y }: Position): Position => ({
      x: clamp(x, window.innerWidth - bounds.width),
      y: clamp(y, window.innerHeight - bounds.height),
    });
    try {
      const saved = localStorage.getItem(positionKey);
      if (saved) {
        const candidate = JSON.parse(saved) as Position;
        if (Number.isFinite(candidate.x) && Number.isFinite(candidate.y)) {
          const next = fit(candidate);
          lastPosition.current = next;
          setPosition(next);
        }
      }
    } catch { /* Storage is optional. */ }
    const onResize = () => {
      if (!dock.current || !lastPosition.current) return;
      const { width, height } = dock.current.getBoundingClientRect();
      const next = {
        x: clamp(lastPosition.current.x, window.innerWidth - width),
        y: clamp(lastPosition.current.y, window.innerHeight - height),
      };
      lastPosition.current = next;
      setPosition(next);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let pending = 0;
    const observer = new IntersectionObserver((entries) => {
      const current = entries.filter(entry => entry.isIntersecting);
      if (!current.length) return;
      current.sort((a, b) => Math.abs(a.boundingClientRect.top - innerHeight * .4) - Math.abs(b.boundingClientRect.top - innerHeight * .4));
      const section = current[0].target as HTMLElement;
      window.clearTimeout(pending);
      setGuide(active => active === section.id ? active : null);
      if (introduced.current.has(section.id as GuideSection)) return;
      pending = window.setTimeout(() => {
        const bounds = section.getBoundingClientRect();
        if (bounds.top > innerHeight * .7 || bounds.bottom < innerHeight * .3 || introduced.current.has(section.id as GuideSection)) return;
        const id = section.id as GuideSection;
        introduced.current.add(id);
        setGuide(id);
      }, 300);
    }, { rootMargin: "-30% 0px -30% 0px" });
    for (const id of Object.keys(sectionGuides)) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => { observer.disconnect(); window.clearTimeout(pending); };
  }, [visible]);

  useEffect(() => {
    if (!guide) return;
    const timer = window.setTimeout(() => setGuide(null), 5200);
    return () => window.clearTimeout(timer);
  }, [guide]);

  useLayoutEffect(() => {
    if (!guide || !dock.current || !guideBubble.current) return;
    const place = () => {
      if (!dock.current || !guideBubble.current) return;
      const anchor = dock.current.getBoundingClientRect();
      const bubble = guideBubble.current.getBoundingClientRect();
      const side = anchor.top >= bubble.height + 16 ? "above" : "below";
      const x = Math.min(Math.max(8, anchor.right - bubble.width), Math.max(8, innerWidth - bubble.width - 8));
      const y = side === "above" ? anchor.top - bubble.height - 10 : Math.min(anchor.bottom + 10, innerHeight - bubble.height - 8);
      setGuidePlacement({ left: x - anchor.left, top: Math.max(8, y) - anchor.top, side });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [guide, position]);

  const react = useCallback((next: Reaction, cooldown = 4500) => {
    if (Date.now() - lastReaction.current < cooldown) return;
    lastReaction.current = Date.now();
    setReaction(next);
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    reactionTimer.current = setTimeout(() => setReaction(null), next === "blink" ? 1700 : 3000);
  }, []);

  useEffect(() => {
    const arrive = () => show(true);
    if (process.env.NODE_ENV !== "development") {
      try { if (localStorage.getItem("introSeen")) arrive(); } catch { /* Intro dispatches completion. */ }
    }
    window.addEventListener("mini-ayush-intro-complete", arrive);
    return () => window.removeEventListener("mini-ayush-intro-complete", arrive);
  }, []);

  useEffect(() => {
    if (!visible || !run) return;
    setPose("hello");
    const bow = setTimeout(() => setPose("namaste"), 2800);
    const rest = setTimeout(() => setPose("idle"), 5800);
    return () => { clearTimeout(bow); clearTimeout(rest); };
  }, [visible, run]);

  useEffect(() => {
    let introImage: HTMLImageElement | null = null;
    const onAttempt = () => {
      show(true);
      setWarning(true);
      setReaction("disappointed");
      introImage = document.querySelector<HTMLImageElement>('[aria-hidden="true"] img[src="/mini-ayush/hello.webp"]');
      if (introImage) introImage.style.visibility = "hidden";
      if (warningTimer.current) clearTimeout(warningTimer.current);
      warningTimer.current = setTimeout(() => {
        setWarning(false);
        setReaction(null);
        introImage?.style.removeProperty("visibility");
        introImage = null;
      }, 3000);
    };
    window.addEventListener(SCREENSHOT_ATTEMPT, onAttempt);
    return () => {
      window.removeEventListener(SCREENSHOT_ATTEMPT, onAttempt);
      if (warningTimer.current) clearTimeout(warningTimer.current);
      introImage?.style.removeProperty("visibility");
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    let idleTimer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        const choices: Reaction[] = ["blink", "stretch", "yawn", "tilt"];
        react(choices[Math.floor(Math.random() * choices.length)]);
        schedule();
      }, 45000 + Math.random() * 15000);
    };
    schedule();
    let lastMove = 0;
    const onMove = () => {
      if (Date.now() - lastMove < 2000) return;
      lastMove = Date.now();
      schedule();
    };
    for (const type of ["pointerdown", "keydown", "scroll", "touchstart"] as const) window.addEventListener(type, schedule, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      clearTimeout(idleTimer);
      for (const type of ["pointerdown", "keydown", "scroll", "touchstart"] as const) window.removeEventListener(type, schedule);
      window.removeEventListener("pointermove", onMove);
    };
  }, [visible, react]);

  useEffect(() => () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
  }, []);

  const enterHotspot = (zone: Reaction, pointerType: string) => {
    if (pointerType !== "mouse" || warning) return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => react(zone), 380);
  };
  const leaveHotspot = () => { if (hoverTimer.current) clearTimeout(hoverTimer.current); };
  const startDrag = (event: PointerEvent<HTMLButtonElement>) => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0) || !dock.current) return;
    const bounds = dock.current.getBoundingClientRect();
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - bounds.left,
      offsetY: event.clientY - bounds.top,
      width: bounds.width,
      height: bounds.height,
      moved: false,
    };
    suppressClick.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    if (!active.moved && Math.hypot(event.clientX - active.startX, event.clientY - active.startY) < 4) return;
    active.moved = true;
    suppressClick.current = true;
    const next = {
      x: clamp(event.clientX - active.offsetX, window.innerWidth - active.width),
      y: clamp(event.clientY - active.offsetY, window.innerHeight - active.height),
    };
    lastPosition.current = next;
    setPosition(next);
  };
  const finishDrag = (event: PointerEvent<HTMLButtonElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return;
    if (drag.current.moved && lastPosition.current) {
      try { localStorage.setItem(positionKey, JSON.stringify(lastPosition.current)); } catch { /* Storage is optional. */ }
    }
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  useEffect(() => {
    if (!visible) return;
    const onMove = (event: MouseEvent) => {
      if (warning || !dock.current) return;
      const bounds = dock.current.getBoundingClientRect();
      const centerX = bounds.left + bounds.width / 2;
      const centerY = bounds.top + bounds.height * .25;
      const distance = Math.hypot(event.clientX - centerX, event.clientY - centerY);
      const previous = lastPointer.current;
      const now = performance.now();
      if (distance < 180 && previous && now - previous.time < 100 && Math.hypot(event.clientX - previous.x, event.clientY - previous.y) > 45 && Math.random() < .12) react("rapid", 7000);
      lastPointer.current = { x: event.clientX, y: event.clientY, time: now };
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [visible, warning, react]);

  if (!visible) return null;
  const wave = pose === "hello" || (pose === "idle" && (hover || reaction === "hand"));
  const message = warning ? "" : reaction ? lines[reaction] : pose !== "idle" ? greetings[pose] : "";
  return <aside ref={dock} className={styles.dock} style={position ? { left: position.x, top: position.y, right: "auto", bottom: "auto" } : undefined} aria-label="Mini Ayush" data-wave={wave} data-animation={reducedMotion === false && (mobile === true ? mobileAnimationReady : mobile === false && videoPlaying && !videoFailed)} data-bow={pose === "namaste"} data-reaction={reaction ?? "idle"} data-warning={warning} data-guide={Boolean(guide)}>
    {warning && <div className={styles.warning} role="status" aria-live="polite"><strong>Sorry, screenshots are not allowed!</strong><span>Some memories are meant to be experienced, not captured.</span></div>}
    {guide && !warning && <div ref={guideBubble} className={styles.guideBubble} data-side={guidePlacement?.side} style={guidePlacement ? { left: guidePlacement.left, top: guidePlacement.top } : { visibility: "hidden" }} role="status" aria-live="polite" key={guide}>
      <p>{sectionGuides[guide]}</p>
      <button type="button" className={styles.guideClose} aria-label="Dismiss section introduction" onClick={() => setGuide(null)}>×</button>
    </div>}
    {message && !guide && <output className={styles.bubble} aria-live="polite" key={message}>{message}</output>}
    <button className={styles.character} aria-label="Replay Mini Ayush’s greeting" onPointerEnter={e => setHover(e.pointerType === "mouse")} onPointerLeave={() => { setHover(false); leaveHotspot(); }} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={finishDrag} onPointerCancel={finishDrag} onClick={() => { if (suppressClick.current) { suppressClick.current = false; return; } replay(n => n + 1); }}>
      <span className={styles.motion}>
        <span className={`${styles.pose} ${styles.nam}`} />
        <span className={`${styles.pose} ${styles.hello}`} />
        {reducedMotion === false && mobile === false && !videoFailed && (
          <video className={styles.waveVideo} src="/mini-ayush/mini-ayush-wave-matched.webm" autoPlay loop muted playsInline preload="auto" aria-hidden="true" onPlaying={() => setVideoPlaying(true)} onPause={() => setVideoPlaying(false)} onError={() => { setVideoPlaying(false); setVideoFailed(true); }} />
        )}
        {reducedMotion === false && mobile === true && (
          <img className={styles.waveMobile} src="/mini-ayush/mini-ayush-wave-mobile.png" alt="" aria-hidden="true" onLoad={() => setMobileAnimationReady(true)} onError={() => setMobileAnimationReady(false)} />
        )}
        <span className={styles.blush} />
        <span className={styles.hearts} aria-hidden="true">♥ ♥</span>
        {hotspots.map(({ zone, style }) => <span key={zone} className={styles.hotspot} style={style} onPointerEnter={event => enterHotspot(zone, event.pointerType)} onPointerLeave={leaveHotspot} onClick={event => { event.stopPropagation(); if (!suppressClick.current) react(zone); else suppressClick.current = false; }} />)}
      </span>
    </button>
  </aside>;
}
