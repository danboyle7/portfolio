"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  CircleHelp,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  Power,
  Keyboard,
} from "lucide-react";
import { focusShell } from "./scene/input";
import type { Action, Settings, mountWorkstation } from "./scene/workstation";
import "@fontsource/vt323/latin-400.css";
import styles from "./ComputerBackground.module.css";
import { TerminalMenu } from "./TerminalMenu";

interface ComputerBackgroundProps {
  children: ReactNode;
  onBack?: () => void;
  onHelp?: () => void;
  onCommand?: (command: string) => void;
  busy?: boolean;
  showHelp?: boolean;
}

const defaults: Settings = {
  power: true,
  brightness: 1,
  focus: false,
  sound: false,
  lamp: true,
};

export function ComputerBackground({
  children,
  onBack,
  onHelp,
  onCommand,
  busy = false,
  showHelp = false,
}: ComputerBackgroundProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const mobileKeyboard = useRef<HTMLInputElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const station = useRef<ReturnType<typeof mountWorkstation>>(null);
  const [settings, setSettings] = useState(defaults);
  const [status, setStatus] = useState<"loading" | "ready" | "flat">("loading");
  const { focus, power, brightness, sound } = settings;

  const act = useCallback(
    (action: Action, value?: number) => {
      if (action === "brightness") {
        setSettings((prev) => ({ ...prev, brightness: value ?? 1 }));
      } else if (
        action === "focus" ||
        action === "power" ||
        action === "sound" ||
        action === "lamp"
      ) {
        if (action === "sound" && !sound) station.current?.click();
        if (action === "power" && showHelp) onHelp?.();
        setSettings((prev) => ({ ...prev, [action]: !prev[action] }));
      } else if (action === "help") {
        setSettings((prev) => ({
          ...prev,
          power: true,
          focus: prev.focus || window.innerWidth <= 740,
        }));
        onHelp?.();
      } else if (!busy && power) {
        onCommand?.(action === "blog" ? "blog -i" : action);
        setSettings((prev) => ({ ...prev, focus: true }));
      }
    },
    [onCommand, busy, power, onHelp, showHelp, sound],
  );

  // Scene listeners live as long as the desk, even across terminal reboots.
  const actionRef = useRef(act);
  useLayoutEffect(() => {
    actionRef.current = act;
  }, [act]);

  useEffect(() => {
    const element = canvas.current!;
    let active = true;
    const fallback = () => {
      station.current?.dispose();
      station.current = null;
      setSettings(defaults);
      setStatus("flat");
    };
    element.addEventListener("webglcontextlost", fallback);
    void import("./scene/workstation")
      .then(({ mountWorkstation }) => {
        if (!active) return;
        station.current = mountWorkstation(
          element,
          screen.current!,
          defaults,
          (action, value) => actionRef.current(action, value),
        );
        setStatus(station.current ? "ready" : "flat");
      })
      .catch((error: unknown) => {
        if (active) {
          console.warn(
            "3D desk unavailable, using the full-screen terminal.",
            error,
          );
          fallback();
        }
      });
    return () => {
      active = false;
      element.removeEventListener("webglcontextlost", fallback);
      station.current?.dispose();
      station.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    station.current?.update(settings);
  }, [settings, status]);

  // Restore the exact input or app that owned focus before a power cycle or
  // help dialog. The terminal process and any partially typed line stay alive.
  useLayoutEffect(() => {
    const surface = screen.current;
    if (!power || showHelp || status === "loading" || !surface) return;
    const target = lastFocus.current;
    if (target && surface.contains(target))
      target.focus({ preventScroll: true });
    else if (!busy) focusShell(surface);
  }, [power, showHelp, status, busy]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.altKey || showHelp)
        return;
      if (event.ctrlKey) {
        if (event.key.toLowerCase() === "h") {
          event.preventDefault();
          act("help");
        }
        return;
      }
      if (event.key === "Escape" && focus && !busy) {
        event.preventDefault();
        setSettings((prev) => ({ ...prev, focus: false }));
      } else if (event.key === "F1") {
        event.preventDefault();
        act("help");
      } else if (event.key === "F2" && status === "ready") {
        event.preventDefault();
        act("focus");
      } else if (!power && event.key === "Enter") {
        event.preventDefault();
        act("power");
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [focus, busy, power, status, act, showHelp]);

  // Touch devices can summon their keyboard from the outer toolbar. The
  // CRT receives the same keystrokes as a desktop app, never tap commands.
  function openKeyboard() {
    const surface = screen.current;
    if (!surface) return;
    if (status === "ready" && !focus) act("focus");
    const target = lastFocus.current;
    if (
      surface.contains(target) &&
      (target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement) &&
      !target.disabled
    ) {
      target.focus({ preventScroll: true });
    } else mobileKeyboard.current?.focus({ preventScroll: true });
  }
  function relayKey(key: string) {
    const target = lastFocus.current;
    const destination =
      target && screen.current?.contains(target) ? target : screen.current;
    destination?.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
  }
  const ready = status === "ready";
  const flat = status === "flat";
  return (
    <div className={styles.desk} data-status={status} data-focus={focus}>
      <canvas className={styles.canvas} ref={canvas} aria-hidden="true" />
      <div className={styles.lens} aria-hidden="true" />
      <div
        ref={screen}
        className={styles.screen}
        data-powered={power}
        onMouseDown={(event) => {
          // Keep the active keyboard target without turning text into controls.
          if (
            busy &&
            !(
              event.target instanceof HTMLInputElement ||
              event.target instanceof HTMLTextAreaElement
            )
          )
            event.preventDefault();
        }}
        onMouseUp={() => {
          if (
            power &&
            !busy &&
            screen.current &&
            !window.getSelection()?.toString()
          )
            focusShell(screen.current);
        }}
      >
        <div
          className={styles.tube}
          inert={!power || showHelp}
          onFocusCapture={(e) => {
            lastFocus.current = e.target;
          }}
          style={{
            filter:
              brightness === 1 ? undefined : "brightness(" + brightness + ")",
          }}
        >
          {status !== "loading" && children}
        </div>
        {showHelp && onHelp && (
          <TerminalMenu
            onClose={onHelp}
            onBackToSplash={onBack ?? onHelp}
            desk={ready ? settings : undefined}
            onAction={act}
          />
        )}
        <div className={styles.glass} aria-hidden="true" />
      </div>

      <nav
        onMouseDown={(e) => e.preventDefault()}
        className={styles.tools}
        aria-label="Workstation controls"
      >
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to portfolio menu"
          >
            <ArrowLeft /> Back
          </button>
        )}
        <div className={styles.actions}>
          {power && !showHelp && (
            <button
              type="button"
              className={styles.keyboard}
              onClick={openKeyboard}
              aria-label="Show keyboard"
            >
              <Keyboard />
            </button>
          )}
          {!power && !flat && (
            <button
              type="button"
              onClick={() => act("power")}
              aria-label="Turn on display"
            >
              <Power />
            </button>
          )}
          {ready && (
            <button
              type="button"
              aria-label="Keyboard sound"
              aria-pressed={sound}
              onClick={() => act("sound")}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
          )}
          <button
            type="button"
            aria-label="Help"
            aria-keyshortcuts="F1"
            onClick={() => act("help")}
          >
            <CircleHelp /> Help
          </button>
          {ready && (
            <button
              type="button"
              aria-keyshortcuts="F2"
              onClick={() => act("focus")}
            >
              {focus ? <Minimize /> : <Maximize />}
              {focus ? "Desk view" : "Focus"}
            </button>
          )}
        </div>
      </nav>
      <input
        ref={mobileKeyboard}
        className={styles.keyReceiver}
        aria-label="Terminal keyboard"
        tabIndex={-1}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        onChange={(event) => {
          const key = event.currentTarget.value;
          event.currentTarget.value = "";
          if (key.length === 1) relayKey(key);
        }}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" ||
            event.key === "Backspace" ||
            event.key.startsWith("Arrow")
          ) {
            event.preventDefault();
            event.stopPropagation();
            relayKey(event.key);
          }
        }}
      />
    </div>
  );
}
