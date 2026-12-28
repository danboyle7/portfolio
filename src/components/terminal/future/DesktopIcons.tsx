import styles from "./DesktopIcons.module.css";

// Left-to-right order of the macOS artwork in each lossless sprite sheet.
const icons = [
  "finder",
  "safari",
  "notes",
  "terminal",
  "timeMachine",
  "folder",
  "developerFolder",
  "document",
  "drive",
  "settings",
  "mail",
  "photos",
  "trash",
  "fullTrash",
] as const;
const symbols = [
  "apple",
  "moon",
  "sun",
  "wifi",
  "battery",
  "house",
  "folder",
  "person",
  "hourglass",
  "back",
  "eye",
  "eyeSlash",
  "search",
] as const;

function position(sheet: readonly string[], name: string) {
  return `${(sheet.indexOf(name) / (sheet.length - 1)) * 100}% 0`;
}

export function DesktopIcon({ name }: { name: (typeof icons)[number] }) {
  return (
    <span
      aria-hidden
      className={styles.icon}
      style={{ backgroundPosition: position(icons, name) }}
    />
  );
}

export function MacSymbol({ name }: { name: (typeof symbols)[number] }) {
  return (
    <span
      aria-hidden
      className={styles.symbol}
      style={{ maskPosition: position(symbols, name) }}
    />
  );
}

// Additional system apps for the iPhone Home Screen.
const phoneApps = [
  "photos",
  "contacts",
  "shortcuts",
  "mail",
  "books",
  "desk",
  "settings",
  "files",
] as const;

export function PhoneIcon({ name }: { name: (typeof phoneApps)[number] }) {
  return (
    <span
      aria-hidden
      className={`${styles.icon} ${styles.phoneApp}`}
      style={{ backgroundPosition: position(phoneApps, name) }}
    />
  );
}
