"use client";

import { useEffect, useRef, useState } from "react";
import { VERSION } from "@/lib/version";

interface BootSequenceProps {
  onComplete: () => void;
  skipable?: boolean;
}

// Absolute times from power-on. Slow disk probes punctuate bursts of kernel
// output, and the final login stays visible before the shell takes over.
const bootSteps = [
  [0, "AMIBIOS (C) 1991 American Megatrends, Inc."],
  [90, "BIOS Date: 08/12/92  Ver: 1.00"],
  [180, "CPU: Intel 486DX2-66"],
  [360, "Memory Test: 4096 KB OK"],
  [510, "Detecting IDE drives..."],
  [730, "IDE0: Conner CP30104 104MB"],
  [820, ""],
  [890, "LILO boot: linux"],
  [1030, "Loading Linux.............."],
  [1190, "Uncompressing Linux... Ok, booting the kernel."],
  [1270, "[    0.000000] Linux version 0.99pl14 (gcc 2.3.3)"],
  [1310, "[    0.000432] CPU: Intel 486DX2-66"],
  [1340, "[    0.001028] Checking 386/486 paging... OK"],
  [1380, "[    0.002314] Calibrating delay loop... 49.15 BogoMIPS"],
  [1430, "[    0.004876] Memory: 3584k/4096k available"],
  [1460, "[    0.006241] Buffer cache: 256k"],
  [1490, "[    0.007903] Console: mono MDA 80x25"],
  [1520, "[    0.010214] Serial driver version 3.94"],
  [1550, "[    0.011892] tty00 at 0x03f8 (irq = 4) is a 16550A"],
  [1580, "[    0.013477] tty01 at 0x02f8 (irq = 3) is a 16550A"],
  [1630, "[    0.015902] Floppy drive(s): fd0 is 1.44MB"],
  [1790, "[    0.175351] FDC 0 is a post-1991 82077"],
  [1830, "[    0.214921] IDE driver v0.9 initialized"],
  [1990, "[    0.375081] hda: Conner CP30104, 104MB, CHS=203/16/63"],
  [2030, "[    0.416241] Partition check:"],
  [2100, "[    0.487099]  hda: hda1 hda2"],
  [2140, "[    0.526491] VFS: Mounted root (ext2 filesystem) readonly."],
  [2200, "[    0.586407] Freeing unused kernel memory: 128k freed"],
  [2270, "INIT: version 1.3 booting"],
  [2340, "Checking root filesystem..."],
  [2510, "/dev/hda1: clean, 1842/23552 files, 23419/94208 blocks"],
  [2580, "Adding 8192k swap on /dev/hda2"],
  [2660, "INIT: Entering runlevel: 3"],
  [2720, "[  OK  ] Mounting local filesystems"],
  [2810, "[  OK  ] Setting hostname to portfolio"],
  [2920, "[  OK  ] Starting system logger"],
  [3000, "[  OK  ] Starting terminal services"],
  [3080, ""],
  [3140, `Portfolio OS v${VERSION}  Linux 0.99pl14  (tty1)`],
  [3310, "portfolio login: guest (automatic login)"],
] as const;

export function BootSequence({
  onComplete,
  skipable = true,
}: BootSequenceProps) {
  const [step, setStep] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const complete = useRef(false);

  useEffect(() => {
    function finish() {
      if (complete.current) return;
      complete.current = true;
      onComplete();
    }

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const frame = requestAnimationFrame(finish);
      return () => cancelAnimationFrame(frame);
    }

    const timers = bootSteps.map(([delay], index) =>
      window.setTimeout(() => setStep(index), delay),
    );
    timers.push(window.setTimeout(finish, 3850));

    function skip(event: KeyboardEvent) {
      if (
        !skipable ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        root.current?.closest("[inert]") ||
        (event.target instanceof Element &&
          event.target.closest("button, input, a"))
      )
        return;
      if (
        event.key === "Enter" ||
        event.key === "Escape" ||
        event.key === " "
      ) {
        event.preventDefault();
        finish();
      }
    }

    window.addEventListener("keydown", skip);
    return () => {
      timers.forEach(window.clearTimeout);
      window.removeEventListener("keydown", skip);
    };
  }, [onComplete, skipable]);

  return (
    <div
      ref={root}
      className="terminal-text absolute inset-0 flex flex-col gap-2 overflow-hidden bg-black px-[3%] py-3 font-mono text-green-400"
      style={{ fontSize: "clamp(15px, 3.1cqw, 22px)", lineHeight: 1.06 }}
    >
      {/* Top-align the first lines. Once full, let new lines push old ones
          off the top without scrolling the page or introducing a scrollbar. */}
      <div className="min-h-0 flex-1">
        <div
          className="flex max-h-full flex-col justify-end overflow-hidden whitespace-pre-wrap"
          style={{ maxHeight: "round(down, 100%, 1lh)" }}
        >
          {bootSteps.slice(0, step + 1).map(([delay, line], index) => {
            const prefix = line.startsWith("[") ? line.indexOf("]") + 1 : 0;
            return (
              <div key={delay} className="shrink-0">
                {prefix > 0 && (
                  <span
                    className={
                      line.slice(0, prefix).includes("OK")
                        ? "text-green-300"
                        : "text-green-600"
                    }
                  >
                    {line.slice(0, prefix)}
                  </span>
                )}
                {line.slice(prefix) || " "}
                {index === step && <span className="bg-green-400"> </span>}
              </div>
            );
          })}
        </div>
      </div>
      {skipable && (
        <div className="shrink-0 text-green-600">
          Press Enter to skip startup
        </div>
      )}
    </div>
  );
}
