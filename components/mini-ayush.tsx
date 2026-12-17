"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { SCREENSHOT_ATTEMPT } from "./content-protection";
import styles from "./mini-ayush.module.css";

const greetings = { hello: "Hello! Welcome to my portfolio.", namaste: "Namaste! Aapka swagat hai." };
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
  const dock = useRef<HTMLElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reactionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const warningTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastReaction = useRef(0);
  const lastPointer = useRef<{ x: number; y: number; time: number } | null>(null);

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

  // Keep the existing docking behavior around links and text.
  useEffect(() => {
    const el = dock.current;
    if (!el) return;
    const selector = "main :is(button,a,input,textarea,select,label,h1,h2,h3,h4,p,aside,li,summary,form),body > a";
    let frame = 0;
    const place = () => {
      frame = 0;
      if (warning) return;
      const useStrip = () => {
        el.dataset.strip = "true";
        el.style.removeProperty("bottom");
        el.style.removeProperty("right");
        el.style.visibility = "visible";
      };
      if (innerWidth <= 700) { useStrip(); return; }
      delete el.dataset.strip;
      const bounds = el.getBoundingClientRect();
      const bubble = el.querySelector("output")?.getBoundingClientRect();
      const height = bounds.height + (bubble?.height ?? 0) + 6;
      const width = Math.max(bounds.width, bubble?.width ?? 0);
      const obstacles = Array.from(document.querySelectorAll(selector), node => node.getBoundingClientRect())
        .filter(r => r.width && r.bottom > 0 && r.top < innerHeight).sort((a,b) => b.bottom - a.bottom);
      for (const inset of [12, 28, 64, innerWidth / 2 - width / 2, innerWidth - width - 12]) {
        const right = innerWidth - inset;
        let y = innerHeight - 12;
        for (const r of obstacles) {
          if (r.left < right && r.right > right - width && r.top < y && r.bottom > y - height) y = r.top - 6;
        }
        if (y - height < 72) continue;
        el.style.right = inset + "px";
        el.style.bottom = (innerHeight - y) + "px";
        el.style.visibility = "visible";
        return;
      }
      useStrip();
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(place); };
    place();
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("resize", schedule);
    const observer = new ResizeObserver(schedule);
    const main = document.querySelector("main");
    if (main) observer.observe(main);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule, true); window.removeEventListener("resize", schedule); };
  }, [visible, pose, reaction, warning]);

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
  return <aside ref={dock} className={styles.dock} aria-label="Mini Ayush" data-wave={wave} data-bow={pose === "namaste"} data-reaction={reaction ?? "idle"} data-warning={warning}>
    {warning && <div className={styles.warning} role="status" aria-live="polite"><strong>Sorry, screenshots are not allowed!</strong><span>Some memories are meant to be experienced, not captured.</span></div>}
    {message && <output className={styles.bubble} aria-live="polite" key={message}>{message}</output>}
    <button className={styles.character} aria-label="Replay Mini Ayush’s greeting" onPointerEnter={e => setHover(e.pointerType === "mouse")} onPointerLeave={() => { setHover(false); leaveHotspot(); }} onClick={() => replay(n => n + 1)}>
      <span className={styles.motion}>
        <span className={`${styles.pose} ${styles.nam}`} />
        <span className={`${styles.pose} ${styles.hello}`} />
        <span className={styles.blush} />
        <span className={styles.hearts} aria-hidden="true">♥ ♥</span>
        {hotspots.map(({ zone, style }) => <span key={zone} className={styles.hotspot} style={style} onPointerEnter={event => enterHotspot(zone, event.pointerType)} onPointerLeave={leaveHotspot} onClick={event => { event.stopPropagation(); react(zone); }} />)}
      </span>
    </button>
  </aside>;
}
