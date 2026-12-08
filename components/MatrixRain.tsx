"use client";

import { useEffect, useRef } from "react";

export default function MatrixRain() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const chars = "01ABCDEF<>/{}[]+=*&^%$#@".split("");
    const fontSize = 16;
    let drops: number[] = [];

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const columnCount = Math.max(1, Math.ceil(canvas.width / fontSize));
      if (columnCount > drops.length) {
        const extra = Array.from(
          { length: columnCount - drops.length },
          () => Math.floor(Math.random() * (canvas.height / fontSize))
        );
        drops = [...drops, ...extra];
      } else if (columnCount < drops.length) {
        drops = drops.slice(0, columnCount);
      }
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const interval = setInterval(() => {
      ctx.fillStyle = "rgba(5, 5, 5, 0.05)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#0f0";
      ctx.font = `${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const y = drops[i];
        const text = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(text, i * fontSize, y * fontSize);
        if (y * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }
    }, 33);

    return () => {
      clearInterval(interval);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, []);

  return <canvas ref={canvasRef} id="code-bg" />;
}
