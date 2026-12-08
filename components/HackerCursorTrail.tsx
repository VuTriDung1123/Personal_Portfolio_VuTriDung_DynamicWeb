"use client";

import { useEffect, useRef } from "react";

const BITS = ["0", "1", ">", "_", "#"];

export default function HackerCursorTrail() {
  const lastRenderTime = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (prefersReducedMotion || isCoarsePointer) return;

    const activeTimers = new Set<ReturnType<typeof setTimeout>>();
    const activeNodes = new Set<HTMLSpanElement>();

    const handleMouseMove = (e: MouseEvent) => {
      const now = Date.now();
      if (now - lastRenderTime.current < 55) return;
      lastRenderTime.current = now;

      const bit = document.createElement("span");
      bit.className = "cursor-trail-bit";
      bit.setAttribute("aria-hidden", "true");
      bit.textContent = BITS[Math.floor(Math.random() * BITS.length)];
      bit.style.left = `${e.clientX}px`;
      bit.style.top = `${e.clientY}px`;

      document.body.appendChild(bit);
      activeNodes.add(bit);

      const timer = setTimeout(() => {
        bit.remove();
        activeNodes.delete(bit);
        activeTimers.delete(timer);
      }, 650);
      activeTimers.add(timer);
    };

    document.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      activeTimers.forEach((t) => clearTimeout(t));
      activeTimers.clear();
      activeNodes.forEach((n) => n.remove());
      activeNodes.clear();
    };
  }, []);

  return null;
}
