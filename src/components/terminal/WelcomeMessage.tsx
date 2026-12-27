"use client";

import styles from "./Phosphor.module.css";

// Keep the six lines on the same character grid, including the descender on y.
const BANNER = [
  "    ____              _      __   ____              __",
  "   / __ \\____ _____  (_)__  / /  / __ )____  __  __/ /__",
  "  / / / / __ `/ __ \\/ / _ \\/ /  / __  / __ \\/ / / / / _ \\",
  " / /_/ / /_/ / / / / /  __/ /  / /_/ / /_/ / /_/ / /  __/",
  "/_____/\\__,_/_/ /_/_/\\___/_/  /_____/\\____/\\__, /_/\\___/",
  "                                          /____/",
].join("\n");

export const SHORTCUTS = [
  ["portfolio", "Experience, education & skills"],
  ["projects", "Browse projects"],
  ["blog -i", "Read blog posts"],
  ["contact", "Get in touch"],
  ["help", "List shell commands"],
] as const;

export function NameBanner() {
  return (
    <div className={styles.banner}>
      <h1 aria-label="Daniel Boyle">
        <span aria-hidden="true">{BANNER}</span>
      </h1>
      <p>SOFTWARE DEVELOPER</p>
    </div>
  );
}

export function WelcomeMessage() {
  return (
    <section aria-label="Portfolio terminal welcome">
      <NameBanner />
      <div className={styles.directory}>
        <h2>MAIN MENU</h2>
        {SHORTCUTS.map(([command, description], index) => (
          <div key={command}>
            <span>[{index + 1}]</span>
            <strong>{command}</strong>
            <span>{description}</span>
          </div>
        ))}
      </div>
      <div className={styles.guide}>
        <span>Enter a number or type a command.</span>
        <span>[TAB] Complete</span>
      </div>
    </section>
  );
}
