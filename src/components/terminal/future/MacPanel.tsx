import { useContext } from "react";
import type { FileSystemNode } from "@/lib/terminal/types";
import { DesktopIcon, MacSymbol } from "./DesktopIcons";
import { FileIcon, fileKind } from "./Finder";
import { MacContext } from "./mac";
import status from "./MacStatus.module.css";
import styles from "./MacPanel.module.css";

const apps = {
  "About Finder": {
    icon: "finder",
    description:
      "Browse the guest home folder, explore projects, and preview documents.",
  },
  "About Notes": {
    icon: "notes",
    description:
      "Write a postcard. Notes saves it as postcard.txt in your home folder.",
  },
  "About Terminal": {
    icon: "terminal",
    description:
      "Use the zsh shell to explore the portfolio from the command line.",
  },
} as const;

export type Panel =
  | "About This Mac"
  | "System Settings"
  | "Inspector"
  | "Get Info"
  | keyof typeof apps;

interface PanelProps {
  panel: Panel;
  onClose: () => void;
  night: boolean;
  onNight: (night: boolean) => void;
  path: string;
  node: FileSystemNode | null;
  currentPath: string;
}

function Settings({ night, onNight }: Pick<PanelProps, "night" | "onNight">) {
  const { brightness, sound, act } = useContext(MacContext)!;
  return (
    <>
      <h3>Wallpaper</h3>
      <div className={styles.wallpapers}>
        {[false, true].map((dark) => (
          <button
            key={String(dark)}
            aria-pressed={night === dark}
            onClick={() => onNight(dark)}
          >
            <span data-night={dark} />
            {dark ? "Night" : "Day"}
          </button>
        ))}
      </div>
      <div className={styles.controls}>
        <label>
          <MacSymbol name="sun" />
          Brightness
          <input
            type="range"
            min={0.5}
            max={1.5}
            step={0.05}
            value={brightness}
            aria-valuetext={Math.round(brightness * 100) + "%"}
            onChange={(event) => act("brightness", event.target.valueAsNumber)}
          />
        </label>
        <button
          className={status.toggle}
          role="switch"
          aria-checked={sound}
          onClick={() => act("sound")}
        >
          Desk sound
        </button>
      </div>
    </>
  );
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
  onNight,
  currentPath,
  path,
  node,
}: PanelProps) {
  switch (panel) {
    case "System Settings":
      return <Settings night={night} onNight={onNight} />;
    case "About This Mac":
      return (
        <>
          <div className={styles.laptop} data-night={night} />
          <h2>MacBook</h2>
          <p>Retina display, {new Date().getFullYear()}</p>
          <Properties
            values={{ Chip: "Apple silicon", Memory: "64 GB", System: "macOS" }}
          />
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
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            onClose();
          }
        }}
      >
        <header>
          <button aria-label={"Close " + panel} onClick={onClose}>
            <svg aria-hidden viewBox="0 0 10 10">
              <path d="m2 2 6 6m0-6L2 8" />
            </svg>
          </button>
          {!about && panel}
        </header>
        <div className={styles.content} data-about={about}>
          <Content {...props} />
        </div>
      </section>
    </div>
  );
}
