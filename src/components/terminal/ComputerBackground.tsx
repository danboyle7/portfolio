"use client";

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useImperativeHandle,
  type Ref,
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
  Smartphone,
} from "lucide-react";
import { PhoneContext, type DeviceView } from "./future/phone";
import { MacContext } from "./future/mac";
import { MacHelp, type HelpTopic } from "./future/MacHelp";
import { LaptopBackdrop } from "./future/FutureDesktop";
import { createPhoneState } from "./future/phoneState";
import { focusShell } from "./scene/input";
import type { Action, Settings, mountWorkstation } from "./scene/workstation";
import "@fontsource/vt323/latin-400.css";
import styles from "./ComputerBackground.module.css";
import { TerminalMenu } from "./TerminalMenu";

const ClockAlerts = lazy(() =>
  import("./future/PhoneClock").then((m) => ({ default: m.ClockAlerts })),
);

export interface DeskHandle {
  modern: boolean;
  ready: boolean;
  readonly display: HTMLDivElement | null;
  fly: (amount: number) => void;
}

interface ComputerBackgroundProps {
  ref?: Ref<DeskHandle>;
  modern?: boolean;
  compact: boolean;
  view: DeviceView;
  onView: (view?: DeviceView) => void;
  traveling?: boolean;
  preparing?: boolean;
  children?: ReactNode;
  onBack?: () => void;
  onHelp?: () => void;
  onCommand?: (command: string) => void;
  busy?: boolean;
  help?: HelpTopic;
}

const defaults: Settings = {
  power: true,
  brightness: 1,
  focus: false,
  sound: false,
  lamp: true,
};

export function ComputerBackground({
  ref,
  modern = false,
  compact,
  view,
  onView,
  traveling = false,
  preparing = false,
  children,
  onBack,
  onHelp,
  onCommand,
  busy = false,
  help,
}: ComputerBackgroundProps) {
  const showHelp = !!help;
  const canvas = useRef<HTMLCanvasElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const display = useRef<HTMLDivElement>(null);
  const laptopBackdrop = useRef<HTMLDivElement>(null);
  const mobileKeyboard = useRef<HTMLInputElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const station = useRef<ReturnType<typeof mountWorkstation>>(null);
  const [settings, setSettings] = useState(defaults);
  const [status, setStatus] = useState<"loading" | "ready" | "flat">("loading");
  const { focus, power, brightness, sound } = settings;
  const [phoneState] = useState(createPhoneState);
  const phone = view === "unlocked";
  const locked = view === "locked";
  const handset = view === "desk" || (compact && phone) ? undefined : view;

  // On iOS the keyboard shrinks the visual viewport independently of the
  // page. Keep both the shell prompt and the Home indicator above it.
  useLayoutEffect(() => {
    const view = window.visualViewport;
    const element = screen.current;
    if (!compact || !phone || !view || !element) return;
    const resize = () => {
      element.style.setProperty("--phone-height", view.height + "px");
      element.style.setProperty("--phone-top", view.offsetTop + "px");
      const output = element.querySelector("[data-shell-window] main");
      if (output?.contains(document.activeElement))
        output.scrollTop = output.scrollHeight;
    };
    resize();
    view.addEventListener("resize", resize);
    view.addEventListener("scroll", resize);
    return () => {
      view.removeEventListener("resize", resize);
      view.removeEventListener("scroll", resize);
    };
  }, [compact, phone]);

  useImperativeHandle(
    ref,
    () => ({
      modern,
      ready: status !== "loading",
      get display() {
        return display.current;
      },
      fly: (amount) => station.current?.fly(amount),
    }),
    [modern, status],
  );

  const act = useCallback(
    (action: Action, value?: number) => {
      if (action === "phone" || action === "unlock") {
        if (showHelp) onHelp?.();
        if (compact) onView();
        else onView(action === "unlock" || locked ? "unlocked" : "locked");
        setSettings((prev) => ({ ...prev, focus: false, power: true }));
      } else if (action === "focus" && (compact || handset)) {
        if (showHelp) onHelp?.();
        onView(compact && (phone || locked) ? "desk" : undefined);
        setSettings((prev) => ({ ...prev, focus: false, power: true }));
      } else if (action === "brightness") {
        setSettings((prev) => ({ ...prev, brightness: value ?? 1 }));
      } else if (
        action === "focus" ||
        action === "power" ||
        action === "sound" ||
        action === "lamp"
      ) {
        if (action === "power" && showHelp) onHelp?.();
        setSettings((prev) => ({ ...prev, [action]: !prev[action] }));
      } else if (action === "help") {
        if (compact || locked) onView();
        setSettings((prev) => ({
          ...prev,
          power: true,
          focus: !compact && (prev.focus || window.innerWidth <= 740),
        }));
        onHelp?.();
      } else if (!busy && power) {
        onCommand?.(action === "blog" ? "blog -i" : action);
        setSettings((prev) => ({ ...prev, focus: true }));
      }
    },
    [
      onCommand,
      busy,
      power,
      onHelp,
      showHelp,
      compact,
      handset,
      locked,
      phone,
      onView,
    ],
  );

  // Scene listeners live as long as the desk, even across terminal reboots.
  const actionRef = useRef(act);
  useLayoutEffect(() => {
    actionRef.current = act;
  }, [act]);

  const resetView = useEffectEvent(() => {
    if (!preparing) onView();
  });

  useEffect(() => {
    const element = canvas.current!;
    let active = true;
    const fallback = () => {
      station.current?.dispose();
      station.current = null;
      setSettings(defaults);
      resetView();
      setStatus("flat");
    };
    element.addEventListener("webglcontextlost", fallback);
    void Promise.all([
      import("./scene/workstation"),
      modern ? import("./scene/futureDesk") : undefined,
    ])
      .then(([{ mountWorkstation }, future]) => {
        if (!active) return;
        station.current = mountWorkstation(
          element,
          screen.current!,
          defaults,
          (action, value) => actionRef.current(action, value),
          future?.buildFutureDesk(phoneState),
          laptopBackdrop.current ?? undefined,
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
  }, [modern, phoneState]);

  useLayoutEffect(() => {
    station.current?.update({ ...settings, handset });
    // Park on the glass so the hidden desk sleeps after its first render.
    if (preparing) station.current?.fly(1);
  }, [settings, status, handset, compact, preparing]);

  // Restore the exact input or app that owned focus before a power cycle or
  // help dialog. The terminal process and any partially typed line stay alive.
  useLayoutEffect(() => {
    const surface = screen.current;
    if (
      !power ||
      locked ||
      traveling ||
      showHelp ||
      status === "loading" ||
      !surface
    )
      return;
    const target = lastFocus.current;
    if (target && surface.contains(target))
      target.focus({ preventScroll: true });
    else if (!busy && !modern) focusShell(surface);
  }, [power, showHelp, status, busy, modern, traveling, locked]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (
        traveling ||
        event.defaultPrevented ||
        event.metaKey ||
        event.altKey ||
        showHelp
      )
        return;
      if (event.ctrlKey) {
        if (event.key.toLowerCase() === "h") {
          event.preventDefault();
          act("help");
        }
        return;
      }
      if (
        locked &&
        !(event.target instanceof HTMLButtonElement) &&
        (event.key === "Enter" || event.key === "ArrowUp" || event.key === " ")
      ) {
        event.preventDefault();
        act("unlock");
      } else if (event.key === "Escape" && handset && !busy) {
        event.preventDefault();
        act("focus");
      } else if (event.key === "Escape" && focus && !busy) {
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
  }, [focus, busy, power, status, act, showHelp, traveling, locked, handset]);

  // Touch devices can summon their keyboard from the outer toolbar. The
  // CRT receives the same keystrokes as a desktop app, never tap commands.
  function openKeyboard() {
    const surface = screen.current;
    if (!surface) return;
    if (status === "ready" && !focus && !phone) act("focus");
    if (phone && focusShell(surface)) return;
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
  // Above normal brightness lift the shadows while preserving white.
  // Multiplying all channels would erase pale controls in macOS.
  const contrast = 1 - 0.5 * (brightness - 1);
  const filter =
    brightness === 1
      ? undefined
      : modern && brightness > 1
        ? `contrast(${contrast}) brightness(${2 / (1 + contrast)})`
        : `brightness(${brightness})`;
  const ready = status === "ready";
  const flat = status === "flat";
  return (
    <div
      className={`${styles.desk} ${modern ? styles.modern : ""}`}
      data-status={status}
      data-focus={focus && !compact}
      data-phone={phone}
      data-handset={handset}
      data-fullscreen={compact && phone}
      data-preparing={preparing}
      inert={traveling}
    >
      <canvas className={styles.canvas} ref={canvas} aria-hidden="true" />
      {!modern && <div className={styles.lens} aria-hidden="true" />}
      {modern && (
        <div ref={laptopBackdrop} className={styles.backdrop} aria-hidden>
          {handset === "unlocked" && <LaptopBackdrop />}
        </div>
      )}
      <div
        ref={screen}
        className={styles.screen}
        data-powered={power}
        inert={locked}
        onClickCapture={(event) => {
          if (compact && !phone && ready) {
            event.preventDefault();
            event.stopPropagation();
            act("focus");
          }
        }}
        onMouseDown={(event) => {
          // Keep the active keyboard target without turning text into controls.
          if (
            !modern &&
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
            !modern &&
            !busy &&
            screen.current &&
            !window.getSelection()?.toString()
          )
            focusShell(screen.current);
        }}
      >
        <div
          ref={display}
          className={styles.tube}
          inert={!power || (showHelp && !phone)}
          onFocusCapture={(e) => {
            if (!showHelp) lastFocus.current = e.target;
          }}
          style={{ filter }}
        >
          <PhoneContext.Provider
            value={
              phone
                ? {
                    state: phoneState,
                    brightness,
                    setBrightness: (level) => act("brightness", level),
                    sound,
                    toggleSound: () => act("sound"),
                    keyboard: openKeyboard,
                    closeHelp: showHelp ? onHelp : undefined,
                    desk: ready ? () => act("focus") : undefined,
                    back: onBack,
                  }
                : undefined
            }
          >
            <MacContext.Provider
              value={
                modern && !phone
                  ? { ready, brightness, sound, act, phoneState }
                  : null
              }
            >
              {status !== "loading" && children}
            </MacContext.Provider>
          </PhoneContext.Provider>
        </div>
        {help && onHelp && modern && !phone && (
          <MacHelp topic={help} onClose={onHelp} />
        )}
        {showHelp && onHelp && !modern && (
          <TerminalMenu
            onClose={onHelp}
            onBackToSplash={onBack ?? onHelp}
            desk={ready ? settings : undefined}
            onAction={act}
          />
        )}
        {!modern && <div className={styles.glass} aria-hidden="true" />}
      </div>

      {modern && !preparing && (
        <Suspense fallback={null}>
          <ClockAlerts controls={{ state: phoneState, sound }} />
        </Suspense>
      )}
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
          {power && !showHelp && !handset && (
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
              aria-label="Desk sound"
              aria-pressed={sound}
              onClick={() => act("sound")}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
          )}
          <button
            type="button"
            aria-label={modern && !phone ? "Mac Help" : "Help"}
            aria-keyshortcuts="F1"
            onClick={() => act("help")}
          >
            <CircleHelp /> Help
          </button>
          {ready && modern && !compact && !phone && (
            <button
              type="button"
              onClick={() => act("phone")}
              aria-label={locked ? "Unlock iPhone" : "Pick up iPhone"}
              title={locked ? "Unlock iPhone" : "Pick up iPhone"}
            >
              <Smartphone />
              {locked && "Unlock"}
            </button>
          )}
          {ready && (
            <button
              type="button"
              aria-keyshortcuts="F2"
              onClick={() => act("focus")}
            >
              {focus || handset ? <Minimize /> : <Maximize />}
              {handset
                ? "Desk view"
                : compact
                  ? "iPhone"
                  : focus
                    ? "Desk view"
                    : "Focus"}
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
