"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { galleryPhotos } from "./gallery-data";

function photoUrl(filename: string) {
  return `/photos/${encodeURIComponent(filename)}`;
}

function photoAlt(filename: string) {
  return filename.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim() || "Gallery photo";
}

export function Gallery() {
  const [active, setActive] = useState<number | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const touchStart = useRef<number | null>(null);
  const count = galleryPhotos.length;
  const viewerOpen = active !== null;

  function open(index: number, trigger: HTMLElement) {
    returnFocus.current = trigger;
    setActive(index);
  }

  function move(step: number) {
    setActive(current => current === null ? null : (current + step + count) % count);
  }

  useLayoutEffect(() => {
    if (!viewerOpen) return;
    const scrollY = window.scrollY;
    const body = document.body;
    const root = document.documentElement;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
      rootOverflow: root.style.overflow,
    };
    root.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    closeButton.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
      if (event.key === "ArrowLeft") move(-1);
      if (event.key === "ArrowRight") move(1);
      if (event.key === "Tab") {
        const buttons = Array.from(viewer.current?.querySelectorAll("button") || []);
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      root.style.overflow = previous.rootOverflow;
      body.style.position = previous.position;
      body.style.top = previous.top;
      body.style.left = previous.left;
      body.style.right = previous.right;
      body.style.width = previous.width;
      body.style.overflow = previous.overflow;
      window.scrollTo(0, scrollY);
      returnFocus.current?.focus({ preventScroll: true });
    };
  }, [viewerOpen]);

  return (
    <section id="photos" className="scroll-mt-20 px-4 py-20 md:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col gap-5 border-b border-border/70 pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.16em] text-primary">A personal collection</p>
            <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Photos</h2>
          </div>
          {count > 0 && <p className="font-mono text-xs text-muted-foreground">{String(count).padStart(2, "0")} items</p>}
        </div>

        {count === 0 ? (
          <div className="grid min-h-56 place-items-center rounded-2xl border border-dashed border-border/80 bg-card/30 px-6 text-center">
            <p className="text-sm text-muted-foreground">Photos will appear here soon.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {galleryPhotos.map((photo, index) => (
              <button
                key={photo.filename}
                type="button"
                onClick={event => open(index, event.currentTarget)}
                aria-label={`Open ${photo.type === "video" ? "video" : "photo"} ${photo.caption || photoAlt(photo.filename)}`}
                className="group relative aspect-[4/5] overflow-hidden rounded-xl border border-border/60 bg-card text-left shadow-sm transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:aspect-[5/6]"
              >
                <img src={photoUrl(photo.poster || photo.filename)} alt={photo.alt || photoAlt(photo.filename)} loading="lazy" draggable={false} onDragStart={event => event.preventDefault()} onContextMenu={event => event.preventDefault()} className="h-full w-full select-none object-cover transition-transform duration-500 group-hover:scale-[1.035]" />
                {photo.type === "video" && <span className="absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-white/50 bg-black/45 text-white" aria-hidden="true"><Play size={17} fill="currentColor" /></span>}
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent px-4 pb-4 pt-12 text-sm font-medium text-white">
                  {photo.caption || photo.filename}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {active !== null && (
        <div
          ref={viewer}
          role="dialog"
          aria-modal="true"
          aria-label={`Gallery item ${active + 1} of ${count}`}
          className="fixed inset-0 z-[10000] flex flex-col bg-background/95 backdrop-blur-xl"
          onTouchStart={event => { touchStart.current = event.touches[0]?.clientX ?? null; }}
          onTouchEnd={event => {
            if (touchStart.current === null) return;
            const distance = event.changedTouches[0]?.clientX - touchStart.current;
            if (Math.abs(distance) > 45) move(distance > 0 ? -1 : 1);
            touchStart.current = null;
          }}
        >
          <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-8">
            <span className="font-mono text-xs text-muted-foreground">{active + 1} / {count}</span>
            <button ref={closeButton} type="button" onClick={() => setActive(null)} aria-label="Close photo viewer" className="rounded-full border border-border p-2 text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary"><X size={20} /></button>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center gap-2 px-3 sm:gap-6 sm:px-8">
            <button type="button" onClick={() => move(-1)} aria-label="Previous photo" className="shrink-0 rounded-full border border-border p-2 text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary sm:p-3"><ChevronLeft size={22} /></button>
            {galleryPhotos[active].type === "video" ? (
              <video key={galleryPhotos[active].filename} src={photoUrl(galleryPhotos[active].filename)} poster={galleryPhotos[active].poster ? photoUrl(galleryPhotos[active].poster) : undefined} controls playsInline preload="metadata" aria-label={galleryPhotos[active].alt || photoAlt(galleryPhotos[active].filename)} className="min-h-0 min-w-0 max-h-full max-w-full object-contain" />
            ) : (
              <img src={photoUrl(galleryPhotos[active].filename)} alt={galleryPhotos[active].alt || photoAlt(galleryPhotos[active].filename)} draggable={false} onDragStart={event => event.preventDefault()} onContextMenu={event => event.preventDefault()} className="min-h-0 min-w-0 max-h-full max-w-full select-none object-contain" />
            )}
            <button type="button" onClick={() => move(1)} aria-label="Next photo" className="shrink-0 rounded-full border border-border p-2 text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-primary sm:p-3"><ChevronRight size={22} /></button>
          </div>
          <p className="px-4 py-5 text-center text-sm text-foreground sm:px-8">{galleryPhotos[active].caption || galleryPhotos[active].filename}</p>
        </div>
      )}
    </section>
  );
}
