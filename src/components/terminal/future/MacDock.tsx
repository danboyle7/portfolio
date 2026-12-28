import { useContext, useRef, type CSSProperties, type ReactNode } from "react";
import { DesktopIcon } from "./DesktopIcons";
import { appIcons, type App } from "./DesktopWindow";
import { MacPreferences } from "./mac";
import styles from "./MacDock.module.css";

interface Props {
  open: (app: App) => void;
  running: App[];
  minimized: App[];
  onTravel: () => void;
  onTrash: () => void;
  busy: boolean;
  unread: number;
  trashed: number;
}

export function MacDock({
  open,
  running,
  minimized,
  onTravel,
  onTrash,
  busy,
  unread,
  trashed,
}: Props) {
  const prefs = useContext(MacPreferences)!;
  const dock = useRef<HTMLDivElement>(null);

  // Keep hit targets stationary while the glass and icons expand around the pointer.
  function magnify(pointer?: number) {
    const bar = dock.current!;
    const bounds = bar.getBoundingClientRect();
    const x =
      pointer === undefined
        ? undefined
        : ((pointer - bounds.left) * bar.offsetWidth) / bounds.width;
    let spread = 0;
    for (const tile of bar.querySelectorAll<HTMLElement>("[data-tile]")) {
      const d =
        x === undefined
          ? 0
          : (tile.offsetLeft + tile.offsetWidth / 2 - x) / tile.offsetWidth;
      const scale = x === undefined ? 0 : Math.exp(-d * d * 0.85);
      const shift = x === undefined ? 0 : Math.tanh(d * 0.85) * 0.39;
      tile.style.setProperty("--scale", String(1 + 0.38 * scale));
      tile.style.setProperty("--shift", shift + "em");
      spread = Math.max(spread, Math.abs(shift) * tile.offsetWidth);
    }
    bar.style.setProperty("--spread", spread + "px");
  }

  function item(
    label: string,
    child: ReactNode,
    action: () => void,
    active = false,
    disabled = false,
  ) {
    return (
      <button
        key={label}
        aria-label={label}
        data-tile=""
        data-running={active}
        onMouseDown={(e) => e.preventDefault()}
        onClick={action}
        disabled={disabled}
      >
        <span className={styles.image}>
          {child}
          <span aria-hidden className={styles.tip}>
            {label}
          </span>
        </span>
      </button>
    );
  }
  function app(name: App) {
    return item(
      name,
      <>
        <DesktopIcon name={appIcons[name]} />
        {name === "Mail" && unread > 0 && <b aria-hidden>{unread}</b>}
      </>,
      () => open(name),
      running.includes(name) || minimized.includes(name) || name === "Finder",
      busy && name !== "Terminal",
    );
  }
  return (
    <div className={styles.shelf} data-hide={prefs.autoHideDock}>
      <div
        ref={dock}
        role="group"
        className={styles.dock}
        aria-label="Dock"
        style={{ "--count": 9 + minimized.length } as CSSProperties}
        onPointerMove={(e) => {
          if (prefs.magnify && e.pointerType === "mouse") magnify(e.clientX);
        }}
        onPointerLeave={() => magnify()}
      >
        {app("Finder")}
        <a
          href="/portfolio/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Safari"
          aria-describedby="safari-description"
          data-tile=""
        >
          <span className={styles.image}>
            <DesktopIcon name="safari" />
            <span className={styles.tip} aria-hidden>
              Safari
            </span>
          </span>
        </a>
        {app("Mail")}
        {app("Photos")}
        {app("Notes")}
        {app("System Settings")}
        {app("Terminal")}
        {item(
          "Time Machine",
          <DesktopIcon name="timeMachine" />,
          onTravel,
          false,
          busy,
        )}
        <hr />
        {minimized.map((name) =>
          item(
            "Restore " + name,
            <span className={styles.mini} data-mini={name}>
              <DesktopIcon name={appIcons[name]} />
            </span>,
            () => open(name),
            false,
            busy,
          ),
        )}
        {item(
          "Trash",
          <DesktopIcon name={trashed ? "fullTrash" : "trash"} />,
          onTrash,
          false,
          busy,
        )}
      </div>
    </div>
  );
}
