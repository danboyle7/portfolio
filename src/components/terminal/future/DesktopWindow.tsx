import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Keyboard } from "lucide-react";
import { DesktopIcon, MacSymbol } from "./DesktopIcons";
import styles from "./FutureDesktop.module.css";

export const apps = [
  "Finder",
  "Mail",
  "Photos",
  "Notes",
  "Terminal",
  "System Settings",
] as const;
export type App = (typeof apps)[number];
export const appIcons = {
  Finder: "finder",
  Mail: "mail",
  Photos: "photos",
  Notes: "notes",
  Terminal: "terminal",
  "System Settings": "settings",
} as const;

interface WindowProps {
  app: App;
  title: string;
  layer: number;
  active: boolean;
  locked: boolean;
  minimized: boolean;
  zoomed: boolean;
  onFocus: () => void;
  onHide: (close: boolean) => void;
  onZoom: () => void;
  phone: boolean;
  onHome: () => void;
  onKeyboard?: () => void;
  children: ReactNode;
}

function TerminalTitle({ title }: { title: string }) {
  const label = useRef<HTMLSpanElement>(null);
  const [grid, setGrid] = useState("");
  useLayoutEffect(() => {
    const body = label
      .current!.closest("section")!
      .querySelector<HTMLElement>("[data-shell-window] main");
    if (!body) return;
    function measure() {
      if (!body?.clientWidth) return;
      const css = getComputedStyle(body);
      const cols = Math.floor(
        (body.clientWidth -
          parseFloat(css.paddingLeft) -
          parseFloat(css.paddingRight)) /
          (parseFloat(css.fontSize) * 0.602),
      );
      const rows = Math.floor(
        (body.clientHeight -
          parseFloat(css.paddingTop) -
          parseFloat(css.paddingBottom)) /
          parseFloat(css.lineHeight),
      );
      if (cols > 0 && rows > 0) setGrid(" — " + cols + "×" + rows);
    }
    const listener = new ResizeObserver(measure);
    listener.observe(body);
    listener.observe(label.current!);
    measure();
    return () => listener.disconnect();
  }, [title]);
  return (
    <span ref={label}>
      <DesktopIcon name="folder" />
      {title}
      {grid}
    </span>
  );
}

// Measure the actual Dock tile after its neighbors have shifted. The desktop
// uses a camera transform, so viewport coordinates need to be scaled back to CSS pixels.
function useDockMotion(app: App, minimized: boolean, phone: boolean) {
  const frame = useRef<HTMLElement>(null);
  const path = useRef<Keyframe[] | null>(null);
  useLayoutEffect(() => {
    const el = frame.current!;
    const workspace = el.parentElement!;
    if (phone || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      path.current = null;
      return;
    }
    if (minimized) {
      const tile = workspace.parentElement?.querySelector<HTMLElement>(
        `[data-mini="${app}"]`,
      );
      if (!tile) return;
      el.dataset.folding = "true";
      const box = el.getBoundingClientRect();
      const target = tile.getBoundingClientRect();
      const surface = workspace.getBoundingClientRect();
      const dx =
        ((target.left + target.width / 2 - box.left - box.width / 2) *
          workspace.clientWidth) /
        surface.width;
      const dy =
        ((target.top + target.height / 2 - box.top - box.height / 2) *
          workspace.clientHeight) /
        surface.height;
      path.current = [
        { transform: "translate(0,0) scale(1)", opacity: 1 },
        {
          transform: `translate(${dx * 0.45}px,${dy * 0.24}px) scale(.59,.83)`,
          opacity: 1,
          offset: 0.46,
        },
        { transform: `translate(${dx}px,${dy}px) scale(.07)`, opacity: 0.2 },
      ];
    }
    if (!path.current) return;
    const motion = el.animate(path.current, {
      duration: 305,
      direction: minimized ? "normal" : "reverse",
      easing: "cubic-bezier(.32,.05,.24,1)",
    });
    if (!minimized) path.current = null;
    motion.onfinish = () => {
      delete el.dataset.folding;
    };
    return () => {
      motion.cancel();
      delete el.dataset.folding;
    };
  }, [app, minimized, phone]);
  return frame;
}

interface Drag {
  edge: string;
  frameWidth: number;
  frameHeight: number;
  maxWidth: number;
  maxHeight: number;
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
  minimized,
  zoomed,
  onFocus,
  onHide,
  onZoom,
  phone,
  onHome,
  onKeyboard,
  children,
}: WindowProps) {
  const frame = useDockMotion(app, minimized, phone);
  const drag = useRef<Drag | null>(null);
  const [position, setPosition] = useState<CSSProperties>();
  const integrated = app !== "Terminal";
  const reset = () => setPosition(undefined);
  return (
    <section
      ref={frame}
      inert={layer < 0}
      className={styles.window}
      data-app={app}
      data-zoom={zoomed}
      data-active={active}
      aria-label={phone ? (app === "Finder" ? "Files" : app) : app + " window"}
      hidden={layer < 0 && !minimized}
      data-minimized={minimized}
      style={{ zIndex: layer, ...(!phone && !zoomed ? position : undefined) }}
      data-integrated={integrated}
      onDoubleClick={(e) => {
        if (
          phone ||
          (e.target as Element).closest("button,label,input,textarea,a,select")
        )
          return;
        if ((e.target as Element).closest("[data-window-drag]")) onZoom();
      }}
      onPointerDown={(event) => {
        if (phone || zoomed || event.button) return;
        const target = event.target as HTMLElement;
        const edge = target.dataset.resize ?? "";
        if (
          !edge &&
          (!target.closest("[data-window-drag]") ||
            target.closest(
              "button, label, input, textarea, a, select, [role=button]",
            ))
        )
          return;
        event.preventDefault();
        const frame = event.currentTarget;
        const workspace = frame.parentElement!;
        const { width, height } = workspace.getBoundingClientRect();
        drag.current = {
          edge,
          width,
          height,
          maxWidth: workspace.clientWidth,
          maxHeight: workspace.clientHeight,
          startX: event.clientX,
          startY: event.clientY,
          left: frame.offsetLeft,
          top: frame.offsetTop,
          frameWidth: frame.offsetWidth,
          frameHeight: frame.offsetHeight,
        };
        frame.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const d = drag.current;
        if (!d || !event.currentTarget.hasPointerCapture(event.pointerId))
          return;
        // The laptop is projected into the scene at a different scale in each view.
        const dx = ((event.clientX - d.startX) * d.maxWidth) / d.width;
        const dy = ((event.clientY - d.startY) * d.maxHeight) / d.height;
        const clamp = (v: number, lo: number, hi: number) =>
          Math.max(lo, Math.min(hi, v));
        const x = (v: number) => (100 * v) / d.maxWidth + "%";
        const y = (v: number) => (100 * v) / d.maxHeight + "%";
        let { left, top, frameWidth: w, frameHeight: h } = d;
        if (!d.edge) {
          left = clamp(left + dx, 0, d.maxWidth - w);
          top = clamp(top + dy, 0, d.maxHeight - h);
        } else {
          const minW = Math.min(integrated ? 490 : 350, w);
          const minH = Math.min(integrated ? 255 : 160, h);
          if (d.edge.includes("e")) w = clamp(w + dx, minW, d.maxWidth - left);
          if (d.edge.includes("s")) h = clamp(h + dy, minH, d.maxHeight - top);
          if (d.edge.includes("w")) {
            const shift = clamp(dx, -left, w - minW);
            left += shift;
            w -= shift;
          }
          if (d.edge.includes("n")) {
            const shift = clamp(dy, -top, h - minH);
            top += shift;
            h -= shift;
          }
        }
        setPosition({ left: x(left), top: y(top), width: x(w), height: y(h) });
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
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
      {!phone && (
        <>
          <header data-window-drag="" className={styles.titlebar}>
            <div className={styles.lights}>
              <button
                aria-label={"Close " + app}
                disabled={locked}
                onClick={() => {
                  reset();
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
            {!integrated && <TerminalTitle title={title} />}
          </header>
          {!zoomed &&
            ["n", "e", "s", "w", "ne", "nw", "se", "sw"].map((edge) => (
              <div
                key={edge}
                aria-hidden
                className={styles.edge}
                data-resize={edge}
                style={{ cursor: edge + "-resize" }}
              />
            ))}
        </>
      )}
      <div className={styles.content} inert={!active}>
        {children}
      </div>
    </section>
  );
}
