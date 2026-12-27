"use client";

import { useState, useEffect, type ReactNode } from "react";
import { formatPath } from "@/lib/terminal/utils";
import styles from "./Phosphor.module.css";
import { VERSION } from "@/lib/version";

export function TerminalHeader({ currentPath }: { currentPath: string }) {
  const [currentTime, setCurrentTime] = useState("");
  useEffect(() => {
    const updateTime = () =>
      setCurrentTime(new Date().toLocaleTimeString("en-GB"));
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className={styles.header}>
      <span>PORTFOLIO OS v{VERSION}</span>
      <span className={styles.path}>tty01 {formatPath(currentPath)}</span>
      <span className={styles.version}>[F1] Help</span>
      <time>{currentTime}</time>
    </header>
  );
}

interface AppHeaderProps {
  title: string;
  onExit: () => void;
  onBack?: () => void;
  children?: ReactNode;
}

export function AppHeader({ title, onBack, children }: AppHeaderProps) {
  return (
    <header className={styles.header}>
      <span className={styles.path}>{title}</span>
      {children}
      {onBack && <span>[B] Back</span>}
      <span>[Q] Exit</span>
    </header>
  );
}
