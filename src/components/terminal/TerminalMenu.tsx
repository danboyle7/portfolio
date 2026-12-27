"use client";

import { useEffect, useRef } from "react";
import type { Action, Settings } from "./scene/workstation";
import styles from "./Phosphor.module.css";

interface TerminalMenuProps {
  onClose: () => void;
  onBackToSplash: () => void;
  desk?: Settings;
  onAction?: (action: Action, value?: number) => void;
}

const commands = [
  ["portfolio", "Experience, projects, education, skills and hobbies"],
  ["contact", "Open the contact book"],
  ["blog -i", "Search posts"],
  ["help", "List shell commands"],
  ["ls / cd / cat", "Browse directories and read files"],
  ["Tab", "Complete a command or path"],
  ["Up / Down", "Browse command history"],
  ["Ctrl+R", "Search command history"],
  ["Ctrl+L / Ctrl+C", "Clear screen / Cancel line"],
  ["crt / reboot", "Toggle scanlines / Restart terminal"],
] as const;

export function TerminalMenu({
  onClose,
  onBackToSplash,
  desk,
  onAction,
}: TerminalMenuProps) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.altKey || event.metaKey) return;
      const key = event.key.toLowerCase();
      if (event.ctrlKey && key !== "h") return;
      if (key === "escape" || key === "f1" || key === "h" || key === "q")
        onClose();
      else if (key === "b") onBackToSplash();
      else if (desk && key === "f2") onAction?.("focus");
      else if (desk && (key === "+" || key === "=" || key === "-")) {
        const level = desk.brightness + (key === "-" ? -0.05 : 0.05);
        onAction?.("brightness", Math.max(0.5, Math.min(1.5, level)));
      } else return;
      event.preventDefault();
      event.stopPropagation();
    }
    window.addEventListener("keydown", handleKey, true);
    return () => window.removeEventListener("keydown", handleKey, true);
  }, [onClose, onBackToSplash, onAction, desk]);
  return (
    <div
      className={styles.menu}
      ref={panel}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Terminal help"
    >
      <header className={styles.header}>
        <span className={styles.path}>TERMINAL / HELP</span>
        <button type="button" onClick={onClose}>
          [ESC] Close
        </button>
      </header>
      <div className="terminal-scrollbar min-h-0 flex-1 overflow-y-auto">
        <dl>
          {commands.map(([name, description]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{description}</dd>
            </div>
          ))}
          {desk && (
            <>
              <div>
                <dt>F2</dt>
                <dd>Switch between desk and screen</dd>
              </div>
              <div>
                <dt>+ / -</dt>
                <dd>Brightness {Math.round(desk.brightness * 100)}%</dd>
              </div>
            </>
          )}
        </dl>
      </div>
      <footer>
        <button onClick={onBackToSplash}>[B] Main menu</button>
        <button onClick={onClose}>[F1] Close help</button>
      </footer>
    </div>
  );
}
