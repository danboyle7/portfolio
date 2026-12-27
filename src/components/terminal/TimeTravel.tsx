"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { Era } from "@/lib/terminal/types";
import type { DeskHandle } from "./ComputerBackground";
import dust from "./travel/dust.webp";
import styles from "./TimeTravel.module.css";

interface TravelProps {
  destination: Era;
  desk: RefObject<DeskHandle | null>;
  counting: boolean;
  onCross: (era: Era) => void;
  onFinish: () => void;
}

export function TimeTravel({
  destination,
  desk,
  counting,
  onCross,
  onFinish,
}: TravelProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const skip = useRef(false);
  const route = useRef<{
    paint: (seconds: number) => void;
    duration: number;
  } | null>(null);
  const forward = destination === "present";

  // Use the three beats in the terminal to fetch the artwork. The ordinary
  // portfolio and reduced-motion path never have to load these scenes.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let active = true;
    const texture = new Image();
    texture.src = dust.src;
    void import("./travel/flight")
      .then(({ flight, duration }) => {
        if (!active || !canvas.current) return;
        const paint = flight(canvas.current, texture);
        if (paint) route.current = { paint, duration };
      })
      .catch(() => {
        // A failed chunk load still takes the visitor to the other desk.
        skip.current = true;
      });
    return () => {
      active = false;
      route.current = null;
    };
  }, []);

  useEffect(() => {
    if (counting) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const layer = canvas.current!;
    const path = route.current;
    const duration = path?.duration ?? 0;
    let frame = 0;
    let surge: Animation | undefined;
    let crossed = false;
    let elapsed = 0;
    let last = performance.now();
    function tick(now: number) {
      const instant = reduced.matches || skip.current || !path;
      const arrived = desk.current?.modern === forward && desk.current.ready;
      elapsed += Math.max(0, Math.min(150, now - last)) / 1000;
      last = now;
      // Change desks inside the first fully opaque stretch of space. Hold
      // the final tear open if the new desk is still building behind it.
      if (!instant && !arrived) elapsed = Math.min(elapsed, duration - 1);
      // Start a compositor-driven push before the desk swap. This keeps us
      // moving through the dust while the main thread builds the new meshes.
      if (!instant && !surge && elapsed >= 0.78 && layer.animate) {
        surge = layer.animate(
          [
            { transform: "scale(1)" },
            { transform: "scale(1.19)", offset: 0.38 },
            { transform: "scale(1)" },
          ],
          { duration: 1450, easing: "ease-in-out" },
        );
      }
      if (!crossed && (instant || elapsed >= 1)) {
        crossed = true;
        onCross(destination);
      }
      if (instant || elapsed >= duration) {
        desk.current?.fly(0);
        if (arrived) {
          onFinish();
          return;
        }
        layer.style.background = "#05081e";
      } else {
        const approach = Math.min(1, elapsed, duration - elapsed);
        desk.current?.fly(approach * approach * (3 - 2 * approach));
        try {
          path.paint(forward ? elapsed : duration - elapsed);
        } catch (error) {
          // Low-memory devices can refuse an offscreen canvas mid-flight.
          console.warn("Skipping the remaining flight", error);
          skip.current = true;
        }
      }
      frame = requestAnimationFrame(tick);
    }
    function keydown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        skip.current = true;
      }
    }
    window.addEventListener("keydown", keydown);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      surge?.cancel();
      window.removeEventListener("keydown", keydown);
    };
  }, [counting, forward, desk, destination, onCross, onFinish]);

  return (
    <div hidden={counting} className={styles.travel}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={
          forward
            ? "A wormhole opens onto a prehistoric valley, a steam railway and a city beneath a ringed planet."
            : "The wormhole rewinds the city, the steam railway and the prehistoric valley."
        }
      />
      <button
        type="button"
        onClick={() => {
          skip.current = true;
        }}
      >
        Skip <kbd>Esc</kbd>
      </button>
    </div>
  );
}
