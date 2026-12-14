"use client";

import { useEffect } from "react";

/**
 * Efeitos que seguem o cursor:
 * - .spot / .panel: guarda a posição do mouse (--mx, --my) para a borda luminosa
 * - .tilt: inclina o card em 3D (--rx, --ry)
 * Um único listener para a página toda.
 */
export function usePointerFx() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover)").matches) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const target = e.target as HTMLElement | null;
        if (!target?.closest) return;
        const spot = target.closest<HTMLElement>(".spot, .panel");
        if (spot) {
          const r = spot.getBoundingClientRect();
          spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
          spot.style.setProperty("--my", `${e.clientY - r.top}px`);
        }
        const tilt = target.closest<HTMLElement>(".tilt");
        if (tilt) {
          const r = tilt.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          tilt.style.setProperty("--rx", `${(x * 8).toFixed(2)}deg`);
          tilt.style.setProperty("--ry", `${(-y * 8).toFixed(2)}deg`);
        }
      });
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);
}
