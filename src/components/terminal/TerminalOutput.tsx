"use client";

import styles from "./Phosphor.module.css";
import { formatPath } from "@/lib/terminal/utils";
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

export interface PromptProps {
  path: string;
  user: string;
  hostname: string;
  modern?: boolean;
}

export function Prompt({ path, user, hostname, modern }: PromptProps) {
  return modern ? (
    <>
      <span className="term-green">
        {user}@{hostname}
      </span>{" "}
      <span className="term-blue">{formatPath(path)}</span>
      <span className="term-magenta whitespace-pre"> % </span>
    </>
  ) : (
    <>
      <span className="font-bold text-green-400">
        {user}@{hostname}
      </span>
      <span className="text-green-600">:</span>
      <span className="font-bold text-green-300">{formatPath(path)}</span>
      <span className="whitespace-pre text-green-600">$ </span>
    </>
  );
}

export function CommandLine({
  command,
  ...prompt
}: PromptProps & { command: string }) {
  return (
    <div className="break-all">
      <Prompt {...prompt} />
      <span className="text-green-300">{command}</span>
    </div>
  );
}
