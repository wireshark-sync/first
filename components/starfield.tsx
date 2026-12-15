"use client";

import { useEffect, useRef } from "react";

type Star = {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  phase: number;
  speed: number;
  color: string;
};

type ShootingStar = {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  length: number;
  life: number;
  maxLife: number;
  color: string;
};

const STAR_COLORS = ["#eaf4ff", "#c5e5ff", "#9de9f2"];
const MAX_SHOOTING_STARS = 4;

export function Starfield() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    const staticCanvas = document.createElement("canvas");
    const staticContext = staticCanvas.getContext("2d");
    if (!staticContext) return;

    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let stars: Star[] = [];
    let shootingStars: ShootingStar[] = [];
    let animationFrame = 0;
    let lastFrameTime = 0;
    let lastCursorShot = 0;
    let lastCursorPosition = { x: 0, y: 0 };
    let nextAmbientShot = 0;
    let isVisible = !document.hidden;

    const random = (min: number, max: number) => min + Math.random() * (max - min);

    const renderStaticStars = () => {
      staticCanvas.width = Math.round(width * pixelRatio);
      staticCanvas.height = Math.round(height * pixelRatio);
      staticContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      staticContext.clearRect(0, 0, width, height);

      const count = Math.min(520, Math.max(170, Math.round((width * height) / 3000)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: random(0.35, 1.35),
        alpha: random(0.3, 0.82),
        phase: random(0, Math.PI * 2),
        speed: random(0.35, 1.1),
        color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
      }));

      for (const star of stars) {
        staticContext.beginPath();
        staticContext.fillStyle = star.color;
        staticContext.globalAlpha = star.alpha;
        staticContext.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        staticContext.fill();
      }
      staticContext.globalAlpha = 1;
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      renderStaticStars();
      if (reducedMotion.matches) draw(0);
    };

    const launchShootingStar = (x: number, y: number) => {
      if (shootingStars.length >= MAX_SHOOTING_STARS) shootingStars.shift();
      const angle = random(Math.PI * 0.13, Math.PI * 0.37);
      const speed = random(320, 560);
      const lifetime = random(0.65, 1.1);
      shootingStars.push({
        x,
        y,
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed,
        length: random(70, 145),
        life: lifetime,
        maxLife: lifetime,
        color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
      });
    };

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      context.drawImage(staticCanvas, 0, 0, width, height);

      if (!reducedMotion.matches) {
        for (const star of stars) {
          const twinkle = 0.72 + Math.sin(time * 0.001 * star.speed + star.phase) * 0.2;
          if (twinkle > 0.88) {
            context.beginPath();
            context.fillStyle = star.color;
            context.globalAlpha = (twinkle - 0.68) * 0.45;
            context.arc(star.x, star.y, star.radius * 1.6, 0, Math.PI * 2);
            context.fill();
          }
        }
      }

      context.globalAlpha = 1;
      for (let index = shootingStars.length - 1; index >= 0; index -= 1) {
        const meteor = shootingStars[index];
        const delta = Math.min((time - lastFrameTime) / 1000, 0.04);
        meteor.x += meteor.velocityX * delta;
        meteor.y += meteor.velocityY * delta;
        meteor.life -= delta;

        const progress = 1 - meteor.life / meteor.maxLife;
        const fade = Math.sin(Math.PI * progress);
        const angle = Math.atan2(meteor.velocityY, meteor.velocityX);
        const tailX = meteor.x - Math.cos(angle) * meteor.length;
        const tailY = meteor.y - Math.sin(angle) * meteor.length;
        const trail = context.createLinearGradient(meteor.x, meteor.y, tailX, tailY);
        trail.addColorStop(0, meteor.color);
        trail.addColorStop(1, "rgba(157, 233, 242, 0)");

        context.beginPath();
        context.moveTo(meteor.x, meteor.y);
        context.lineTo(tailX, tailY);
        context.strokeStyle = trail;
        context.lineWidth = random(1.1, 1.8);
        context.globalAlpha = fade * 0.9;
        context.shadowBlur = 10;
        context.shadowColor = meteor.color;
        context.stroke();
        context.shadowBlur = 0;
        context.globalAlpha = 1;

        if (meteor.life <= 0 || meteor.x > width + meteor.length || meteor.y > height + meteor.length) {
          shootingStars.splice(index, 1);
        }
      }
      context.globalAlpha = 1;
    };

    const animate = (time: number) => {
      if (!isVisible) return;

      if (time >= nextAmbientShot) {
        launchShootingStar(random(width * 0.45, width), random(0, height * 0.4));
        nextAmbientShot = time + random(coarsePointer.matches ? 9000 : 18000, coarsePointer.matches ? 17000 : 32000);
      }

      draw(time);
      lastFrameTime = time;
      animationFrame = window.requestAnimationFrame(animate);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (reducedMotion.matches || event.pointerType !== "mouse") return;
      const now = performance.now();
      const movedEnough = Math.hypot(event.clientX - lastCursorPosition.x, event.clientY - lastCursorPosition.y) > 48;
      if (now - lastCursorShot < 950 || !movedEnough) return;

      launchShootingStar(event.clientX + random(-10, 10), event.clientY + random(-8, 8));
      lastCursorPosition = { x: event.clientX, y: event.clientY };
      lastCursorShot = now;
    };

    const onVisibilityChange = () => {
      isVisible = !document.hidden;
      if (isVisible && !reducedMotion.matches) {
        lastFrameTime = performance.now();
        animationFrame = window.requestAnimationFrame(animate);
      } else {
        window.cancelAnimationFrame(animationFrame);
      }
    };

    const onMotionPreferenceChange = () => {
      window.cancelAnimationFrame(animationFrame);
      shootingStars = [];
      if (reducedMotion.matches) draw(0);
      else if (isVisible) animationFrame = window.requestAnimationFrame(animate);
    };

    resize();
    nextAmbientShot = performance.now() + random(10000, 18000);
    if (!reducedMotion.matches) animationFrame = window.requestAnimationFrame(animate);
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    reducedMotion.addEventListener("change", onMotionPreferenceChange);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener("change", onMotionPreferenceChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="starfield" aria-hidden="true" />;
}