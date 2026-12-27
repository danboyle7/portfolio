"use client";

import { useEffect, useReducer, useRef } from "react";

interface SnakeGameProps {
  onExit: () => void;
  onGameOver: (score: number) => void;
}

const WIDTH = 32;
const HEIGHT = 16;
const START = (HEIGHT / 2) * WIDTH + WIDTH / 2;
const TITLE = [
  " ###  #   #  ###  #  #  ####",
  "#     ##  # #   # # #   #   ",
  " ###  # # # ##### ##    ### ",
  "    # #  ## #   # # #   #   ",
  "####  #   # #   # #  #  ####",
].join("\n");

const STEER = [
  ["a", "ArrowLeft", -1],
  ["w", "ArrowUp", -WIDTH],
  ["s", "ArrowDown", WIDTH],
  ["d", "ArrowRight", 1],
] as const;

type Round = {
  phase: "ready" | "playing" | "paused" | "over" | "won";
  snake: number[];
  food: number;
  heading: number;
  next: number;
  best: number;
};

const initial: Round = {
  phase: "ready",
  snake: [START],
  food: START + 8,
  heading: 1,
  next: 1,
  best: 0,
};

type Action =
  | { type: "turn"; direction: number }
  | { type: "toggle" }
  | { type: "tick"; random: number };

function advance(round: Round, action: Action): Round {
  const { phase, snake, food, heading, next, best } = round;
  if (action.type === "toggle") {
    if (phase === "over" || phase === "won")
      return { ...initial, best, phase: "playing" };
    return { ...round, phase: phase === "playing" ? "paused" : "playing" };
  }
  if (action.type === "turn") {
    if (phase !== "playing" && phase !== "ready") return round;
    if (snake.length > 1 && action.direction === -heading) return round;
    return { ...round, phase: "playing", next: action.direction };
  }
  if (phase !== "playing") return round;

  const origin = snake[0]!;
  const head = origin + next;
  const wall =
    head < 0 ||
    head >= WIDTH * HEIGHT ||
    (next === -1 && origin % WIDTH === 0) ||
    (next === 1 && origin % WIDTH === WIDTH - 1);
  // The old tail vacates its cell on this tick unless the snake is growing.
  const body = head === food ? snake : snake.slice(0, -1);
  if (wall || body.includes(head)) return { ...round, phase: "over" };

  const moved = { ...round, heading: next, snake: [head, ...body] };
  if (head !== food) return moved;
  const occupied = new Set(moved.snake);
  const open = Array.from({ length: WIDTH * HEIGHT }, (_, i) => i).filter(
    (i) => !occupied.has(i),
  );
  return {
    ...moved,
    phase: open.length ? "playing" : "won",
    food: open[Math.floor(action.random * open.length)] ?? -1,
    best: Math.max(best, body.length * 10),
  };
}

function cell(index: number) {
  return {
    left: ((index % WIDTH) / WIDTH) * 100 + "%",
    top: (Math.floor(index / WIDTH) / HEIGHT) * 100 + "%",
    width: 100 / WIDTH + "%",
    height: 100 / HEIGHT + "%",
  };
}

export function SnakeGame({ onExit, onGameOver }: SnakeGameProps) {
  const container = useRef<HTMLDivElement>(null);
  const [round, dispatch] = useReducer(advance, initial);
  const { phase, snake, food, best } = round;
  const score = (snake.length - 1) * 10;
  const ended = phase === "over" || phase === "won";

  useEffect(() => {
    if (ended) onGameOver(score);
  }, [ended, score, onGameOver]);

  useEffect(() => {
    if (phase !== "playing") return;
    const timer = setInterval(() => {
      if (!document.hidden && !container.current?.closest("[inert]")) {
        dispatch({ type: "tick", random: Math.random() });
      }
    }, 100);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        container.current?.closest("[inert]")
      )
        return;
      const key = event.key.toLowerCase();
      const turn = STEER.find(
        ([letter, arrow]) => letter === key || arrow === event.key,
      );
      if (turn) {
        event.preventDefault();
        dispatch({ type: "turn", direction: turn[2] });
      } else if (key === "q" || key === "escape") {
        event.preventDefault();
        onExit();
      } else if (
        (key === "p" && !ended) ||
        (key === "r" && ended) ||
        (key === "enter" && !(event.target instanceof HTMLButtonElement))
      ) {
        event.preventDefault();
        if (!event.repeat) dispatch({ type: "toggle" });
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [ended, onExit]);

  return (
    <div
      ref={container}
      className="terminal-text flex h-full w-full flex-col justify-center bg-black px-[3%] py-3 text-green-400 select-none"
    >
      <header className="flex shrink-0 items-center justify-between whitespace-nowrap">
        <span className="text-green-300">SNAKE</span>
        <span>SCORE {String(score).padStart(5, "0")}</span>
        <span>BEST {String(best).padStart(5, "0")}</span>
      </header>

      {/* A fixed logical board survives zoom, camera motion and phone rotation. */}
      <div
        className="grid max-h-[58cqw] min-h-0 flex-1 place-items-center"
        style={{ containerType: "size" }}
      >
        <div
          className="relative border border-green-600 leading-none"
          style={{
            width: "min(99cqw,190cqh)",
            aspectRatio: WIDTH / HEIGHT,
            fontSize: "min(3.7cqw,7.15cqh)",
          }}
        >
          {food >= 0 && (
            <span
              className="absolute grid place-items-center text-green-300 motion-safe:animate-pulse"
              style={cell(food)}
            >
              **
            </span>
          )}
          {snake.map((part, i) => (
            <span
              key={part}
              className="absolute grid place-items-center text-green-400"
              style={cell(part)}
            >
              {i === 0 ? "@@" : "oo"}
            </span>
          ))}
          {phase !== "playing" && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center gap-[0.62em] bg-black text-center text-green-400"
              style={{ fontSize: "clamp(17px, 4.4cqw, 25px)" }}
            >
              {phase === "ready" ? (
                <>
                  <span
                    className="text-left whitespace-pre text-green-300"
                    style={{ lineHeight: 0.63, fontSize: "1.15em" }}
                    aria-hidden="true"
                  >
                    {TITLE}
                  </span>
                  <div>Eat ** and avoid the walls.</div>
                </>
              ) : (
                <div className="text-green-300">
                  {phase === "over"
                    ? "GAME OVER"
                    : phase === "won"
                      ? "BOARD CLEARED"
                      : "PAUSED"}
                </div>
              )}
              {ended && <div>Final score {score}</div>}
              <div>
                {ended
                  ? "Press R to restart"
                  : phase === "ready"
                    ? "Press Enter to start"
                    : "Press P to resume"}
              </div>
            </div>
          )}
        </div>
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-1 text-xs whitespace-nowrap">
        <span>Move with WASD or arrow keys</span>
        <span>P pause</span>
        <span>Q quit</span>
      </footer>
    </div>
  );
}
