import { useContext, useRef } from "react";
import type { FileSystemNode } from "@/lib/terminal/types";
import { DesktopIcon } from "./DesktopIcons";
import { FileIcon, fileKind } from "./Finder";
import { MacPreferences } from "./mac";
import { MacBook, hardware } from "./MacSettings";
import styles from "./MacPanel.module.css";

const apps = {
  "About Finder": {
    icon: "finder",
    description:
      "Browse the guest home folder, explore projects, and preview documents.",
  },
  "About Photos": {
    icon: "photos",
    description: "Explore the photo library and albums shared with the iPhone.",
  },
  "About Mail": {
    icon: "mail",
    description: "Browse conversations, manage drafts and compose a message.",
  },
  "About Notes": {
    icon: "notes",
    description:
      "Write notes, organize them in folders, and pin favorites. Leave a postcard for your past self.",
  },
  "About System Settings": {
    icon: "settings",
    description:
      "Personalize this Mac, adjust your display and sound, and manage devices.",
  },
  "About Terminal": {
    icon: "terminal",
    description:
      "Use the zsh shell to explore the portfolio from the command line.",
  },
} as const;

export type Panel =
  | "About This Mac"
  | "Trash"
  | "Inspector"
  | "Get Info"
  | keyof typeof apps;

interface PanelProps {
  panel: Panel;
  onClose: () => void;
  onSettings?: () => void;
  trash?: {
    mail: number;
    photos: number;
    open: (app: "Mail" | "Photos") => void;
  };
  night: boolean;
  path: string;
  node: FileSystemNode | null;
  currentPath: string;
}

function Properties({ values }: { values: Record<string, string> }) {
  return (
    <dl className={styles.properties}>
      {Object.entries(values).map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Content({
  panel,
  night,
  onSettings,
  currentPath,
  path,
  node,
  trash,
}: PanelProps) {
  const { change } = useContext(MacPreferences)!;
  switch (panel) {
    case "Trash": {
      const count = trash ? trash.mail + trash.photos : 0;
      return (
        <div className={styles.trash}>
          <DesktopIcon name={count ? "fullTrash" : "trash"} />
          <p>
            {count
              ? `${count} ${count === 1 ? "item" : "items"}`
              : "Trash is empty"}
          </p>
          {trash && (
            <div className={styles.group}>
              <button
                className={styles.setting}
                onClick={() => trash.open("Mail")}
              >
                <DesktopIcon name="mail" />
                Mail ▸ Trash
                <small>{trash.mail}</small>
              </button>
              <button
                className={styles.setting}
                onClick={() => trash.open("Photos")}
              >
                <DesktopIcon name="photos" />
                Photos ▸ Recently Deleted
                <small>{trash.photos}</small>
              </button>
            </div>
          )}
        </div>
      );
    }
    case "About This Mac":
      return (
        <>
          <MacBook night={night} />
          <h2>MacBook Pro</h2>
          <p>14-inch, Retina display</p>
          <Properties values={hardware} />
          {onSettings && (
            <button
              className={styles.push}
              onClick={() => {
                change({ page: "About" });
                onSettings();
              }}
            >
              More Info…
            </button>
          )}
        </>
      );
    case "Inspector":
      return (
        <>
          <h3>
            <DesktopIcon name="terminal" />
            guest — zsh
          </h3>
          <Properties
            values={{
              Shell: "/bin/zsh",
              TTY: "ttys000",
              Directory: currentPath,
            }}
          />
        </>
      );
    case "Get Info":
      if (!node) return <p>This item is no longer here.</p>;
      return (
        <>
          <h3>
            <FileIcon file={node} />
            {node.name}
          </h3>
          <Properties
            values={{
              Kind: fileKind(node),
              Size: node.size,
              Where: path,
              Modified: node.modified,
              Owner: node.owner,
              Permissions: node.permissions,
            }}
          />
        </>
      );
    default:
      return (
        <>
          <DesktopIcon name={apps[panel].icon} />
          <h2>{panel.slice("About ".length)}</h2>
          <p>{apps[panel].description}</p>
        </>
      );
  }
}

export function MacPanel(props: PanelProps) {
  const { panel, onClose } = props;
  const about = panel.startsWith("About ");
  const drag = useRef<{ x: number; y: number; w: number; h: number } | null>(
    null,
  );
  const lights = (
    <div className={styles.lights}>
      <button aria-label={"Close " + panel} onClick={onClose}>
        <svg aria-hidden viewBox="0 0 10 10">
          <path d="m2 2 6 6m0-6L2 8" />
        </svg>
      </button>
    </div>
  );
  return (
    <div
      className={styles.overlay}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={styles.panel}
        role="dialog"
        aria-label={panel}
        aria-modal="true"
        tabIndex={-1}
        onPointerDown={(event) => {
          const target = event.target as Element;
          if (
            event.button ||
            !target.closest("[data-titlebar]") ||
            target.closest("button")
          )
            return;
          event.preventDefault();
          const frame = event.currentTarget;
          const bounds = frame.parentElement!.getBoundingClientRect();
          const rect = frame.getBoundingClientRect();
          // Convert the camera's projected coordinates back to desktop units.
          drag.current = {
            x:
              event.clientX -
              (rect.x + rect.width / 2 - bounds.x - bounds.width / 2),
            y:
              event.clientY -
              (rect.y + rect.height / 2 - bounds.y - bounds.height / 2),
            w: bounds.width,
            h: bounds.height,
          };
          frame.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const origin = drag.current;
          if (
            !origin ||
            !event.currentTarget.hasPointerCapture(event.pointerId)
          )
            return;
          const style = event.currentTarget.style;
          style.setProperty(
            "--x",
            (100 * (event.clientX - origin.x)) / origin.w + "cqw",
          );
          style.setProperty(
            "--y",
            (100 * (event.clientY - origin.y)) / origin.h + "cqh",
          );
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onKeyDown={(event) => {
          if (
            event.key === "Escape" ||
            (event.metaKey && event.key.toLowerCase() === "w")
          ) {
            event.preventDefault();
            event.stopPropagation();
            onClose();
          }
        }}
      >
        <header data-titlebar className={styles.title}>
          {lights}
          {!about && panel}
        </header>
        <div className={styles.content} data-about={about}>
          <Content {...props} />
        </div>
      </section>
    </div>
  );
}
