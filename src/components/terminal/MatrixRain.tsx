"use client";

import { useEffect, useRef } from "react";

interface MatrixRainProps {
  opacity?: number;
  speed?: number;
  density?: number;
}

const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789@#$%&*+-=[]{}|;:,.<>?";

export function MatrixRain({
  opacity = 0.05,
  speed = 1,
  density = 1,
}: MatrixRainProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !parent || !ctx) return;

    const glyphSize = 19;
    const spacing = 12 / density;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let drops: number[] = [];
    let timer: number | undefined;

    function draw() {
      if (!ctx || !canvas) return;
      ctx.fillStyle = "rgba(0, 0, 0, 0.13)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const [index, y] of drops.entries()) {
        ctx.fillStyle = Math.random() > 0.95 ? "#c1ffcd" : "#67ff88";
        ctx.fillText(
          GLYPHS[Math.floor(Math.random() * GLYPHS.length)]!,
          index * spacing,
          y,
        );
        drops[index] =
          y > canvas.height + glyphSize
            ? -Math.random() * canvas.height * 0.6
            : y + glyphSize * speed * 0.56;
      }
    }

    const restart = () => {
      clearInterval(timer);
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
      ctx.font = glyphSize + "px " + getComputedStyle(canvas).fontFamily;
      drops = Array.from(
        { length: Math.ceil(canvas.width / spacing) },
        () => (Math.random() - 0.4) * canvas.height,
      );
      for (let i = 0; i < 8; i++) draw();
      if (!reduced.matches && speed > 0) timer = window.setInterval(draw, 42);
    };
    const observer = new ResizeObserver(restart);
    observer.observe(parent);
    reduced.addEventListener("change", restart);
    return () => {
      clearInterval(timer);
      observer.disconnect();
      reduced.removeEventListener("change", restart);
    };
  }, [speed, density]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-20 mix-blend-screen"
      style={{ opacity }}
      aria-hidden="true"
    />
  );
}

export function MatrixBackground() {
  return <MatrixRain opacity={0.03} speed={0} />;
}
