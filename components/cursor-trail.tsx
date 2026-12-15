"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

type TrailPoint = {
  x: number;
  y: number;
};

const POINT_COUNT = 24;

export function CursorTrail() {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const isLightTheme = theme === "light";

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    const updateEligibility = () => {
      setMotionAllowed(!reducedMotion.matches && !coarsePointer.matches);
    };

    updateEligibility();
    reducedMotion.addEventListener("change", updateEligibility);
    coarsePointer.addEventListener("change", updateEligibility);

    return () => {
      reducedMotion.removeEventListener("change", updateEligibility);
      coarsePointer.removeEventListener("change", updateEligibility);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!isLightTheme || !motionAllowed || !canvas || !context) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    let animationFrame = 0;
    let lastPointerMove = 0;
    let target = { x: 0, y: 0 };
    let points: TrailPoint[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);
      points = [];
      lastPointerMove = 0;
    };

    const draw = (time: number) => {
      animationFrame = 0;
      context.clearRect(0, 0, width, height);
      if (points.length === 0) return;

      const age = time - lastPointerMove;
      const opacity = Math.max(0, 1 - Math.max(0, age - 180) / 1050);
      if (opacity <= 0) {
        points = [];
        return;
      }

      points[0].x += (target.x - points[0].x) * 0.42;
      points[0].y += (target.y - points[0].y) * 0.42;
      for (let index = 1; index < points.length; index += 1) {
        points[index].x += (points[index - 1].x - points[index].x) * 0.34;
        points[index].y += (points[index - 1].y - points[index].y) * 0.34;
      }

      context.beginPath();
      context.moveTo(points[0].x, points[0].y);
      for (let index = 1; index < points.length - 1; index += 1) {
        const next = points[index + 1];
        context.quadraticCurveTo(
          points[index].x,
          points[index].y,
          (points[index].x + next.x) / 2,
          (points[index].y + next.y) / 2,
        );
      }
      const tail = points[points.length - 1];
      context.lineTo(tail.x, tail.y);

      const gradient = context.createLinearGradient(
        points[0].x,
        points[0].y,
        tail.x,
        tail.y,
      );
      gradient.addColorStop(0, "rgba(55, 153, 255, 0.85)");
      gradient.addColorStop(0.45, "rgba(65, 190, 255, 0.48)");
      gradient.addColorStop(1, "rgba(94, 210, 255, 0.02)");

      context.globalAlpha = opacity;
      context.strokeStyle = gradient;
      context.lineWidth = 3;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.shadowColor = "rgba(52, 164, 255, 0.72)";
      context.shadowBlur = 12;
      context.stroke();
      context.beginPath();
      context.moveTo(points[0].x, points[0].y);
      for (let index = 1; index < points.length - 1; index += 1) {
        const next = points[index + 1];
        context.quadraticCurveTo(
          points[index].x,
          points[index].y,
          (points[index].x + next.x) / 2,
          (points[index].y + next.y) / 2,
        );
      }
      context.lineTo(tail.x, tail.y);
      context.strokeStyle = "rgba(226, 249, 255, 0.72)";
      context.lineWidth = 1;
      context.shadowBlur = 0;
      context.stroke();
      context.shadowBlur = 0;
      context.globalAlpha = 1;

      animationFrame = window.requestAnimationFrame(draw);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;

      target = { x: event.clientX, y: event.clientY };
      lastPointerMove = performance.now();
      if (points.length === 0) {
        points = Array.from({ length: POINT_COUNT }, () => ({ ...target }));
      }
      if (!animationFrame) animationFrame = window.requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      context.clearRect(0, 0, width, height);
    };
  }, [isLightTheme, motionAllowed]);

  if (!isLightTheme || !motionAllowed) return null;

  return (
    <canvas
      ref={canvasRef}
      className="cursor-trail"
      style={{ position: "fixed", inset: 0, zIndex: 20, pointerEvents: "none" }}
      aria-hidden="true"
    />
  );
}