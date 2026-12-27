"use client";

import { useEffect, useRef, useState } from "react";
import { NameBanner } from "./WelcomeMessage";
import styles from "./Phosphor.module.css";

const sections = [
  ["experience", "Employment history"],
  ["education", "Degrees & coursework"],
  ["projects", "Selected work"],
  ["skills", "Languages & tools"],
  ["hobbies", "Interests outside work"],
] as const;

interface PortfolioHubProps {
  onSelect: (section: (typeof sections)[number][0]) => void;
  onExit: () => void;
}

export function PortfolioHub({ onSelect, onExit }: PortfolioHubProps) {
  const panel = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      ref={panel}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        const key = event.key.toLowerCase();
        const section = sections[Number(key) - 1];
        if (section) onSelect(section[0]);
        else if (key === "escape" || key === "q") onExit();
        else if (key === "arrowup" || key === "w")
          setIndex((i) => (i + sections.length - 1) % sections.length);
        else if (key === "arrowdown" || key === "s")
          setIndex((i) => (i + 1) % sections.length);
        else if (key === "enter") onSelect(sections[index]![0]);
        else return;
        event.preventDefault();
      }}
      className={styles.hub}
    >
      <header className={styles.header}>
        <span className={styles.path}>PORTFOLIO / INDEX</span>
        <span>[Q] Exit</span>
      </header>
      <div className="terminal-scrollbar flex-1 overflow-y-auto px-3 py-2 sm:px-5">
        <NameBanner />
        <div className={styles.directory}>
          <h2>PORTFOLIO</h2>
          {sections.map(([id, description], i) => (
            <div key={id} aria-current={i === index}>
              <span>[{i + 1}]</span>
              <strong>{id}</strong>
              <span>{description}</span>
            </div>
          ))}
        </div>
        <div className={styles.guide}>
          <span>[1-5] Select [ENTER] Open [Q] Exit</span>
          <span>[↑↓] Move</span>
        </div>
      </div>
    </div>
  );
}
