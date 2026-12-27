"use client";

import styles from "./Phosphor.module.css";
import type { TerminalLine } from "@/lib/terminal/types";

interface TerminalOutputProps {
  lines: TerminalLine[];
}

export function TerminalOutput({ lines }: TerminalOutputProps) {
  return (
    <div className={styles.output}>
      {lines.map((line) => (
        <TerminalLineComponent key={line.id} line={line} />
      ))}
    </div>
  );
}

function TerminalLineComponent({ line }: { line: TerminalLine }) {
  // Old commands emit fixed-width ASCII frames as normal text or ANSI
  // spans. Keep the sides and dividers on the same grid on narrow screens.
  const frame = /^[+|].*[+|]$/.test(line.content);
  const className = [frame && styles.frame, line.className]
    .filter(Boolean)
    .join(" ");
  return line.isHtml ? (
    <div
      className={className}
      data-kind={line.type}
      dangerouslySetInnerHTML={{ __html: line.content }}
    />
  ) : (
    <div className={className} data-kind={line.type}>
      {line.content}
    </div>
  );
}

/**
 * Render a command with its prompt
 */
export function CommandLine({
  command,
  path,
  user,
  hostname,
}: {
  command: string;
  path: string;
  user: string;
  hostname: string;
}) {
  const displayPath = path.startsWith("/home/guest")
    ? path.replace("/home/guest", "~")
    : path;

  return (
    <div className="break-all">
      <span className="font-bold text-green-400">
        {user}@{hostname}
      </span>
      <span className="text-green-600">:</span>
      <span className="font-bold text-green-300">{displayPath}</span>
      <span className="text-green-600">$ </span>
      <span className="text-green-300">{command}</span>
    </div>
  );
}
