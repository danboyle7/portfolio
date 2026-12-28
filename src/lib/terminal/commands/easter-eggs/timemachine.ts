import type { Command } from "@/lib/terminal/types";
import { createLine } from "@/lib/terminal/utils";

export const timeMachineCommand: Command = {
  name: "time machine",
  aliases: ["timemachine"],
  hidden: true,
  description: "Switch workstations",
  usage: "time machine",
  execute(args) {
    if (args.length) {
      return {
        output: [createLine("Unexpected argument.", "error")],
      };
    }
    return { triggerEffect: "timemachine", output: [] };
  },
};
