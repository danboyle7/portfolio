import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { chronos, getParentPath } from "@/lib/terminal/file-system";
import { DesktopIcon } from "./DesktopIcons";
import { home, projects } from "./Finder";
import styles from "./MacDesktop.module.css";

export const desktopFiles = [
  { name: "Projects", icon: "developerFolder", path: projects },
  { name: "About me", icon: "document", path: home + "/about/README.md" },
  { name: "Chronos", icon: "drive", path: chronos },
] as const;

interface Point {
  x: number;
  y: number;
}
interface Props {
  visible?: boolean;
  active?: boolean;
  activate?: () => void;
  browse?: (path: string) => void;
  info?: (path: string) => void;
  wallpaper?: () => void;
  settings?: () => void;
  search?: () => void;
}

export function DesktopItems({
  visible = true,
  active,
  activate,
  browse,
  info,
  wallpaper,
  settings,
  search,
}: Props) {
  const [positions, move] = useState<Record<string, Point>>({});
  const [selection, select] = useState<string>();
  const [context, menu] = useState<Point>();
  const surface = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const drag = useRef<
    (Point & { left: number; top: number; moved: boolean }) | null
  >(null);
  const selected = active && visible ? selection : undefined;
  function point(e: { clientX: number; clientY: number }) {
    const el = surface.current!;
    const rect = el.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * el.clientWidth) / rect.width,
      y: ((e.clientY - rect.top) * el.clientHeight) / rect.height,
    };
  }
  useLayoutEffect(() => {
    const el = popup.current;
    if (!el || !context) return;
    el.style.left =
      Math.max(
        0,
        Math.min(context.x, surface.current!.clientWidth - el.offsetWidth - 5),
      ) + "px";
    el.style.top =
      Math.max(
        0,
        Math.min(
          context.y,
          surface.current!.clientHeight - el.offsetHeight - 5,
        ),
      ) + "px";
    el.querySelector("button")?.focus({ preventScroll: true });
  }, [context]);
  useEffect(() => {
    if (!context) return;
    const close = (e: PointerEvent) => {
      if (!popup.current?.contains(e.target as Node)) menu(undefined);
    };
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, [context]);
  return (
    <div
      className={styles.surface}
      ref={surface}
      inert={!browse}
      onPointerDown={(e) => {
        if (popup.current?.contains(e.target as Node)) return;
        activate?.();
        if (e.target === e.currentTarget) select(undefined);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        activate?.();
        select(
          (e.target as Element).closest<HTMLElement>("[data-path]")?.dataset
            .path,
        );
        menu(point(e));
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          menu(undefined);
          select(undefined);
        }
      }}
    >
      {visible &&
        desktopFiles.map(({ path, name, icon }, index) => {
          const pos = positions[path];
          return (
            <button
              className={styles.file}
              key={path}
              data-path={path}
              data-selected={selected === path}
              aria-label={name}
              style={
                pos
                  ? {
                      left: "clamp(0px, " + pos.x + "%, 100% - 90px)",
                      top: "clamp(0px, " + pos.y + "%, 100% - 86px)",
                    }
                  : { top: 12 + index * 96 + "px" }
              }
              onPointerDown={(e) => {
                select(path);
                if (e.button) return;
                drag.current = {
                  ...point(e),
                  left: e.currentTarget.offsetLeft,
                  top: e.currentTarget.offsetTop,
                  moved: false,
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const start = drag.current,
                  el = surface.current;
                if (
                  !start ||
                  !el ||
                  !e.currentTarget.hasPointerCapture(e.pointerId)
                )
                  return;
                const p = point(e);
                if (
                  !start.moved &&
                  Math.hypot(p.x - start.x, p.y - start.y) < 5
                )
                  return;
                start.moved = true;
                move((old) => ({
                  ...old,
                  [path]: {
                    x: ((start.left + p.x - start.x) * 100) / el.clientWidth,
                    y: ((start.top + p.y - start.y) * 100) / el.clientHeight,
                  },
                }));
              }}
              onPointerUp={(e) => {
                if (e.pointerType !== "mouse" && !drag.current?.moved)
                  browse?.(path);
              }}
              onDoubleClick={() => {
                if (!drag.current?.moved) browse?.(path);
              }}
              onClick={(e) => {
                if (e.detail === 0) browse?.(path);
              }}
              onKeyDown={(e) => {
                if (e.metaKey && e.key === "ArrowDown") {
                  e.preventDefault();
                  browse?.(path);
                }
              }}
            >
              <DesktopIcon name={icon} />
              <span>{name}</span>
            </button>
          );
        })}
      {context && active && (
        <div
          role="menu"
          aria-label="Desktop"
          ref={popup}
          className={styles.popup}
          onClick={() => menu(undefined)}
          onKeyDown={(event) => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            const items = Array.from(
              event.currentTarget.querySelectorAll("button"),
            );
            const i = items.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            items[
              (i + items.length + (event.key === "ArrowDown" ? 1 : -1)) %
                items.length
            ]?.focus();
          }}
        >
          {selected ? (
            <>
              <button role="menuitem" onClick={() => browse?.(selected)}>
                Open
              </button>
              <button
                role="menuitem"
                onClick={() => browse?.(getParentPath(selected))}
              >
                Show in Enclosing Folder
              </button>
              <hr />
              <button role="menuitem" onClick={() => info?.(selected)}>
                Get Info <kbd>⌘I</kbd>
              </button>
            </>
          ) : (
            <>
              <button role="menuitem" onClick={() => browse?.(home)}>
                New Finder Window <kbd>⌘N</kbd>
              </button>
              <button role="menuitem" onClick={search}>
                Spotlight Search
              </button>
              <hr />
              <button role="menuitem" onClick={() => move({})}>
                Clean Up
              </button>
              <button role="menuitem" onClick={wallpaper}>
                Change Wallpaper…
              </button>
              <button role="menuitem" onClick={settings}>
                Desktop &amp; Dock Settings…
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
