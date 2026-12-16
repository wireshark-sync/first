"use client";

import { useEffect, useState } from "react";
import styles from "./intro.module.css";

type IntroStage = "enter" | "exit" | "done";

export function Intro() {
  const [stage, setStage] = useState<IntroStage>("enter");
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "development") return;
    try {
      if (localStorage.getItem("introSeen")) setStage("done");
    } catch {
      // The intro still works when storage is unavailable.
    }
  }, []);

  useEffect(() => {
    setPlaying(true);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reducedMotion ? 400 : 2000;
    const exitDuration = reducedMotion ? 150 : 700;
    const start = performance.now();
    let frame = 0;
    let exitTimer = 0;

    const tick = (now: number) => {
      const next = Math.min(100, Math.floor(((now - start) / duration) * 100));
      setProgress(next);

      if (next < 100) {
        frame = requestAnimationFrame(tick);
        return;
      }

      setStage("exit");
      exitTimer = window.setTimeout(() => {
          if (process.env.NODE_ENV !== "development") {
            try { localStorage.setItem("introSeen", "1"); } catch { /* Storage is optional. */ }
          }
          setStage("done");
          window.dispatchEvent(new Event("mini-ayush-intro-complete"));
      }, exitDuration);
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(exitTimer);
    };
  }, []);

  if (stage === "done") return null;

  return (
    <div
      aria-hidden="true"
      className={`${styles.screen} ${playing ? styles.playing : ""} ${stage === "exit" ? styles.exiting : ""}`}
    >
      <div className={styles.content}>
        <div className={`${styles.entrance} ${styles.ready}`}>
          <div className={`${styles.gesture} ${playing ? styles.playing : ""}`}>
            <img src="/mini-ayush/hello.webp" alt="" width="211" height="510" className={styles.character} />
          </div>
        </div>
        <div className={styles.loading}>
          <span className={styles.percent}>{progress}%</span>
          <div className={styles.track}>
            <div className={styles.fill} style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
