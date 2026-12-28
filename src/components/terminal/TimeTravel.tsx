"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { Era } from "@/lib/terminal/types";
import type { DeskHandle } from "./ComputerBackground";
import type { Flight } from "./travel/flight";
import styles from "./TimeTravel.module.css";

const pullback = 1.94;

// Pin the first scan line to the display, even when the desk is panned.
// Collapse the live UI into it while the camera closes in on the glass.
function enterDisplay(display: HTMLElement, layer: HTMLCanvasElement) {
  const bounds = display.getBoundingClientRect();
  const x = bounds.left + (bounds.width - innerWidth) / 2;
  const y = bounds.top + (bounds.height - innerHeight) / 2;
  return [
    layer.animate(
      [
        { transform: `translate(${x}px,${y}px) scale(.65)` },
        { transform: "none" },
      ],
      { duration: 635, easing: "ease-in-out" },
    ),
    display.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(.92,.64)", offset: 0.54 },
        { transform: "scale(.22,.008)", filter: "brightness(2.6)" },
      ],
      { duration: 475, easing: "ease-in", fill: "forwards" },
    ),
  ];
}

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
  const route = useRef<Flight | null>(null);
  const forward = destination === "present";

  // Use the three beats in the terminal to fetch the artwork. The ordinary
  // portfolio and reduced-motion path never have to load these scenes.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const controller = new AbortController();
    const { signal } = controller;
    void import("./travel/flight")
      .then(({ flight }) => {
        if (!signal.aborted && canvas.current)
          return flight(canvas.current, forward, signal);
      })
      .then((path) => {
        if (!path) return;
        if (signal.aborted) path.dispose();
        else route.current = path;
      })
      .catch((error: unknown) => {
        if (!signal.aborted) {
          console.warn("Unable to prepare the wormhole", error);
          skip.current = true;
        }
      });
    return () => {
      controller.abort();
      route.current?.dispose();
      route.current = null;
    };
  }, [forward]);

  useEffect(() => {
    if (counting) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const layer = canvas.current!;
    const path = route.current;
    const duration = path?.duration ?? 0;
    const display = desk.current?.display;
    const entry =
      path && !reduced.matches && display && typeof layer.animate === "function"
        ? enterDisplay(display, layer)
        : [];
    let frame = 0;
    let crossed = false;
    let elapsed = 0;
    let last = performance.now();
    function tick(now: number) {
      const instant = reduced.matches || skip.current || !path;
      const arrived = desk.current?.modern === forward && desk.current.ready;
      // Keep the camera on the bend through a long frame or a tab suspension.
      elapsed += Math.max(0, Math.min(60, now - last)) / 1000;
      last = now;
      // Change desks inside the first fully opaque stretch of space. Hold
      // the glass intact until the new desk is ready behind it.
      if (!instant && !arrived)
        elapsed = Math.min(elapsed, duration - pullback);
      if (!crossed && (instant || elapsed >= 1)) {
        crossed = true;
        for (const animation of entry) animation.cancel();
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
        const approach = Math.min(1, elapsed, (duration - elapsed) / pullback);
        desk.current?.fly(approach * approach * (3 - 2 * approach));
        try {
          path.paint(elapsed);
        } catch (error) {
          // Losing the graphics context must not interrupt the desk swap.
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
      for (const animation of entry) animation.cancel();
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
            ? "Green circuitry melts into stardust along a winding wormhole. A flash splits the glass to reveal the present."
            : "The green tunnel fills with stardust as a watch winds backwards. The glass opens onto the old desk."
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
