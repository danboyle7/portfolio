"use client";

import { useState, useEffect, useRef } from "react";

interface SteamLocomotiveProps {
  onComplete: () => void;
}

// Static train body - smoke and wheels animated separately
const TRAIN_BODY = [
  "        ====        ________                ___________                            ",
  "    _D _|  |_______/        \\__I_I_____===__|_________|___________________________  ",
  "     |(_)---  |   H\\________/ |   |        =|___ ___|      _________________       |",
  "     /     |  |   H  |  |     |   |         ||_| |_||     _|                \\_____A|",
  "    |      |  |   H  |__--------------------| [___] |   =|                        | ",
  "    | ________|___H__/__|_____/[][]~\\_______|       |   -|                        | ",
  "    |/ |   |-----------I_____I [][] []  D   |=======|____|________________________|_",
];

// Smoke frames (2 frames, animate slower)
const SMOKE_FRAMES = [
  [
    "                         (  ) (@@) ( )  (@)  ()    @@    O     @     O     @      O",
    "                    (@@@)",
    "                (    )",
    "             (@@@@)",
    "           (   )",
  ],
  [
    "                         (@@) (  ) (@)  ( )  @@    ()    @     O     @     O      @",
    "                    (   )",
    "                (@@@)",
    "             (    )",
    "           (@@@@)",
  ],
];

// Wheel/connecting rod frames based on original sl.h D51 patterns
// When rod is at TOP/BOTTOM, wheel spokes show ||
// When rod is at CENTER (left/right), wheel bases show \__/
// Back cart wheels stay completely static
const WHEEL_FRAMES = [
  // Frame 1 (D51WHL1) - rod at BOTTOM
  [
    "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__|__________________________|_",
    " |/-=|___|=    ||    ||    ||    |_____/~\\___/          |_D__D__D_|  |_D__D__D_|  ",
    "  \\_/      \\O=====O=====O=====O_/      \\_/               \\_/   \\_/    \\_/   \\_/   ",
  ],
  // Frame 2 (D51WHL2) - rod at CENTER (moving up)
  [
    "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__|__________________________|_",
    " |/-=|___|=O=====O=====O=====O   |_____/~\\___/          |_D__D__D_|  |_D__D__D_|  ",
    "  \\_/      \\__/  \\__/  \\__/  \\__/      \\_/               \\_/   \\_/    \\_/   \\_/   ",
  ],
  // Frame 3 (D51WHL3) - rod at TOP
  [
    "__/ =| o |=-O=====O=====O=====O \\ ____Y___________|__|__________________________|_",
    " |/-=|___|=    ||    ||    ||    |_____/~\\___/          |_D__D__D_|  |_D__D__D_|  ",
    "  \\_/      \\__/  \\__/  \\__/  \\__/      \\_/               \\_/   \\_/    \\_/   \\_/   ",
  ],
  // Frame 4 (D51WHL5) - rod at CENTER (moving down)
  [
    "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__|__________________________|_",
    " |/-=|___|=   O=====O=====O=====O|_____/~\\___/          |_D__D__D_|  |_D__D__D_|  ",
    "  \\_/      \\__/  \\__/  \\__/  \\__/      \\_/               \\_/   \\_/    \\_/   \\_/   ",
  ],
];

export function SteamLocomotive({ onComplete }: SteamLocomotiveProps) {
  const train = useRef<HTMLSpanElement>(null);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const node = train.current;
    if (!node) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wheels = reduced
      ? undefined
      : window.setInterval(() => {
          setFrame((f) => (f + 1) % WHEEL_FRAMES.length);
        }, 128);

    // The travel distance includes the rendered consist, even on a narrow CRT.
    const travel = reduced
      ? undefined
      : node.animate(
          [
            { transform: "translateX(100cqw)" },
            { transform: "translateX(-100%)" },
          ],
          { duration: 4500, fill: "forwards" },
        );
    const timer = window.setTimeout(onComplete, reduced ? 1300 : 4500);
    function skip(event: KeyboardEvent) {
      if (event.defaultPrevented || train.current?.closest("[inert]")) return;
      if (event.key === "Escape" || event.key.toLowerCase() === "q") {
        event.preventDefault();
        onComplete();
      }
    }
    window.addEventListener("keydown", skip);
    return () => {
      travel?.cancel();
      clearInterval(wheels);
      clearTimeout(timer);
      window.removeEventListener("keydown", skip);
    };
  }, [onComplete]);

  const smoke = SMOKE_FRAMES[Math.floor(frame / 2)]!;
  const wheels = WHEEL_FRAMES[frame]!;
  return (
    <div className="terminal-text relative flex h-full w-full items-center overflow-hidden bg-black text-left text-green-300">
      <span
        ref={train}
        aria-hidden="true"
        className="block shrink-0 whitespace-pre"
        style={{ fontSize: "clamp(11px, 2.8cqw, 21px)", lineHeight: 1 }}
      >
        <span className="text-green-600">
          {smoke.join("\n")}
          {"\n"}
        </span>
        {[...TRAIN_BODY, ...wheels].join("\n")}
      </span>
      <span className="absolute right-4 bottom-3 text-green-500">
        Press Esc to skip
      </span>
    </div>
  );
}
