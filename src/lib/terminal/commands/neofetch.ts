import type { Command, CommandResult } from "@/lib/terminal/types";
import { createLine, escapeHtml } from "@/lib/terminal/utils";
import { VERSION } from "@/lib/version";

// One cell per glyph, including the screen, plunger and brightness wheel.
const monitor = [
  "  .----------------.",
  "  | .------------. |",
  "  | |            | |",
  "  | |  $ _       | |",
  "  | |            | |",
  "  | '------------' |",
  "  | []        o [] |",
  "  '----------------'",
  "     /__________\\",
  "  /===============/|",
  " /_______________//",
];

const laptop = [
  "  .----------------.",
  "  |       ▀▀       |",
  "  |                |",
  "  |  ~ % ▍         |",
  "  |                |",
  "  |                |",
  "  |________________|",
  " / ============== /|",
  "/______[___]_____//",
  "",
  "",
];

const phone = [
  "    .----------.",
  "    |   ▀▀▀    |",
  "    |          |",
  "    |  ~ % ▍   |",
  "    |          |",
  "    |          |",
  "    |          |",
  "    |          |",
  "    |   ━━━    |",
  "    '----------'",
  "",
];

export const neofetchCommand: Command = {
  name: "neofetch",
  description: "Display system information (neofetch style)",
  usage: "neofetch",
  aliases: ["sysinfo", "info"],
  execute: (_args, context): CommandResult => {
    const modern = context.era === "present";
    const info = [
      escapeHtml(context.user + "@" + context.hostname),
      "--------------------",
      ...(modern
        ? [
            context.mobile ? "OS       iOS" : "OS       macOS",
            "CPU      Apple silicon",
            context.mobile ? "Memory   8 GB" : "Memory   64 GB",
            "Shell    zsh",
            "TTY      ttys000",
            "Display  Retina",
            "Font     Menlo",
          ]
        : [
            "OS       Portfolio OS v" + VERSION,
            "CPU      486DX2 / 66 MHz",
            "Memory   4096 KB",
            "Shell    bash",
            "TTY      tty01",
            "Display  Green phosphor",
            "Font     VT323",
          ]),
      "",
      ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"]
        .map((level) => '<span class="term-bg-' + level + '">   </span>')
        .join(""),
    ];
    return {
      output: (modern ? (context.mobile ? phone : laptop) : monitor).map(
        (line, index) =>
          createLine(
            '<span class="term-white">' +
              line.padEnd(24) +
              "</span>" +
              info[index],
            "ascii",
            { isHtml: true },
          ),
      ),
    };
  },
};
