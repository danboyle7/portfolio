import { useRef, useState, type ReactNode } from "react";
import { Keyboard } from "lucide-react";
import { MacSymbol } from "./DesktopIcons";
import styles from "./FutureDesktop.module.css";

export type App = "Terminal" | "Finder" | "Notes";

interface WindowProps {
  app: App;
  title: string;
  layer: number;
  active: boolean;
  locked: boolean;
  zoomed: boolean;
  onFocus: () => void;
  onHide: (close: boolean) => void;
  onZoom: () => void;
  phone: boolean;
  onHome: () => void;
  onKeyboard?: () => void;
  children: ReactNode;
}

interface Drag {
  startX: number;
  startY: number;
  left: number;
  top: number;
  width: number;
  height: number;
}

export function DesktopWindow({
  app,
  title,
  layer,
  active,
  locked,
  zoomed,
  onFocus,
  onHide,
  onZoom,
  phone,
  onHome,
  onKeyboard,
  children,
}: WindowProps) {
  const drag = useRef<Drag | null>(null);
  const [position, setPosition] = useState<{ left: string; top: string }>();
  return (
    <section
      className={styles.window}
      data-app={app}
      data-zoom={zoomed}
      data-active={active}
      aria-label={phone ? (app === "Finder" ? "Files" : app) : app + " window"}
      hidden={layer < 0}
      style={{ zIndex: layer, ...position }}
      onPointerDownCapture={(event) => {
        // Keep the browser's default pointer focus from undoing activation
        // when clicking an inactive (inert) app.
        if (!active) event.preventDefault();
        onFocus();
      }}
    >
      {phone && app !== "Finder" && (
        <header className={styles.appHeader}>
          <button onClick={onHome} aria-label="Back to Home Screen">
            <MacSymbol name="back" />
            Home
          </button>
          <strong>{app === "Terminal" ? "Terminal" : "Notes"}</strong>
          {app === "Notes" ? (
            <button onClick={onHome}>Done</button>
          ) : (
            <button
              aria-label="Show keyboard"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onKeyboard}
            >
              <Keyboard size={23} />
            </button>
          )}
        </header>
      )}
      <header
        className={styles.titlebar}
        onDoubleClick={(event) => {
          if (!(event.target as Element).closest("button")) onZoom();
        }}
        onPointerDown={(event) => {
          event.preventDefault();
          if (
            zoomed ||
            event.button ||
            (event.target as Element).closest("button")
          )
            return;
          const bar = event.currentTarget;
          const frame = bar.parentElement!;
          const workspace = frame.parentElement!;
          const { width, height } = workspace.getBoundingClientRect();
          drag.current = {
            startX: event.clientX,
            startY: event.clientY,
            left: frame.offsetLeft / workspace.clientWidth,
            top: frame.offsetTop / workspace.clientHeight,
            width,
            height,
          };
          bar.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const origin = drag.current;
          if (
            !origin ||
            !event.currentTarget.hasPointerCapture(event.pointerId)
          )
            return;
          // Convert projected pointer deltas to logical desktop percentages.
          const x =
            origin.left + (event.clientX - origin.startX) / origin.width;
          const y =
            origin.top + (event.clientY - origin.startY) / origin.height;
          setPosition({
            left: "clamp(0%, " + x * 100 + "%, 100% - var(--w))",
            top: "clamp(0%, " + y * 100 + "%, 100% - var(--h))",
          });
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
      >
        <div className={styles.lights}>
          <button
            aria-label={"Close " + app}
            disabled={locked}
            onClick={() => {
              setPosition(undefined);
              onHide(true);
            }}
          >
            <svg aria-hidden viewBox="0 0 10 10">
              <path d="m2 2 6 6m0-6L2 8" />
            </svg>
          </button>
          <button
            aria-label={"Minimize " + app}
            disabled={locked}
            onClick={() => onHide(false)}
          >
            <svg aria-hidden viewBox="0 0 10 10">
              <path d="M1 5h8" />
            </svg>
          </button>
          <button
            aria-label={(zoomed ? "Restore " : "Zoom ") + app}
            onClick={onZoom}
          >
            <svg aria-hidden viewBox="0 0 10 10">
              <path
                fill="currentColor"
                stroke="none"
                d={zoomed ? "M5 1v4H1zm0 8V5h4z" : "M1 1h6L1 7zm8 8H3l6-6z"}
              />
            </svg>
          </button>
        </div>
        <span>{title}</span>
      </header>
      <div className={styles.content} inert={!active}>
        {children}
      </div>
    </section>
  );
}
