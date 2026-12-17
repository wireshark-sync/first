"use client";

import { useEffect } from "react";

export const SCREENSHOT_ATTEMPT = "mini-ayush-screenshot-attempt";

function isScreenshotShortcut(event: KeyboardEvent) {
  const key = event.key.toLowerCase();
  const code = event.code.toLowerCase();
  const isMac = /Mac/i.test(navigator.platform);
  return key === "printscreen" || code === "printscreen" ||
    (event.metaKey && event.shiftKey && ["3", "4", "5", "6"].includes(key)) ||
    (!isMac && event.metaKey && event.shiftKey && key === "s");
}

export function ContentProtection() {
  useEffect(() => {
    let lastAttempt = 0;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isScreenshotShortcut(event)) return;
      event.preventDefault();
      if (event.repeat || Date.now() - lastAttempt < 3000) return;
      lastAttempt = Date.now();
      window.dispatchEvent(new Event(SCREENSHOT_ATTEMPT));
    };
    const onPhotoContextMenu = (event: MouseEvent) => {
      if (event.target instanceof HTMLImageElement) event.preventDefault();
    };
    const onPhotoDrag = (event: DragEvent) => {
      if (event.target instanceof HTMLImageElement) event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyDown, true);
    document.addEventListener("contextmenu", onPhotoContextMenu);
    document.addEventListener("dragstart", onPhotoDrag);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyDown, true);
      document.removeEventListener("contextmenu", onPhotoContextMenu);
      document.removeEventListener("dragstart", onPhotoDrag);
    };
  }, []);

  return null;
}
