import type { Command } from "@/lib/terminal/types";
import { createLine } from "@/lib/terminal/utils";

export const timetravelCommand: Command = {
  name: "timetravel",
  hidden: true,
  description: "Switch workstations",
  usage: "timetravel",
  execute(args) {
    if (args.length) {
      return {
        output: [createLine("Unexpected argument.", "error")],
      };
    }
    return { triggerEffect: "timetravel", output: [] };
  },
};
