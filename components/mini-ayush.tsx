"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import styles from "./mini-ayush.module.css";

const greetings = { hello: "Hello! Welcome to my portfolio.", namaste: "Namaste! Aapka swagat hai." };
type Pose = keyof typeof greetings | "idle";
const key = "mini-ayush-session";

export function MiniAyush() {
  const [visible, show] = useState(false);
  const [pose, setPose] = useState<Pose>("idle");
  const [hover, setHover] = useState(false);
  const [run, replay] = useState(0);
  const dock = useRef<HTMLElement>(null);

  useEffect(() => {
    let history = "";
    try { history = sessionStorage.getItem(key) || ""; } catch {}
    if (history === "dismissed") return;
    const timer = window.setTimeout(() => {
      show(true);
      if (!history) {
        try { sessionStorage.setItem(key, "seen"); } catch {}
        replay(1);
      }
    }, 1150);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!visible || !run) return;
    setPose("hello");
    const bow = setTimeout(() => setPose("namaste"), 2800);
    const rest = setTimeout(() => setPose("idle"), 5800);
    return () => { clearTimeout(bow); clearTimeout(rest); };
  }, [visible, run]);

  // Move within the right edge when a link, control or text block scrolls underneath.
  useEffect(() => {
    const el = dock.current;
    if (!el) return;
    const selector = "main :is(button,a,input,textarea,select,label,h1,h2,h3,h4,p,aside,li,summary,form),body > a";
    let frame = 0;
    const place = () => {
      frame = 0;
      const useStrip = () => {
        el.dataset.strip = "true";
        el.style.removeProperty("bottom");
        el.style.removeProperty("right");
        el.style.visibility = "visible";
      };
      if (innerWidth <= 700) {
        useStrip();
        return;
      }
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
    window.addEventListener("scroll", schedule, {passive:true, capture:true});
    window.addEventListener("resize", schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(document.querySelector("main")!);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule, true); window.removeEventListener("resize", schedule); };
  }, [visible, pose]);

  if (!visible) return null;
  const wave = pose === "hello" || (pose === "idle" && hover);
  return <aside ref={dock} className={styles.dock} aria-label="Mini Ayush" data-wave={wave} data-bow={pose === "namaste"}>
    {pose !== "idle" && <output className={styles.bubble}>{greetings[pose]}</output>}
    <button className={styles.character} aria-label="Replay Mini Ayush’s greeting" onPointerEnter={e => setHover(e.pointerType === "mouse")} onPointerLeave={() => setHover(false)} onClick={() => replay(n => n + 1)}>
      <span className={styles.motion}>
        <span className={styles.nam}><i className={styles.blink}/></span>
        <span className={styles.hello}><i className={styles.body}/><i className={styles.arm}/><i className={styles.blink}/></span>
      </span>
    </button>
    <div className={styles.controls}>
      <button aria-label="Dismiss Mini Ayush" title="Dismiss Mini Ayush" onClick={() => { try { sessionStorage.setItem(key, "dismissed"); } catch {} show(false); }}><X/></button>
    </div>
  </aside>;
}
