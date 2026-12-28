import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import memory from "../scene/1992.webp";
import aurora from "../scene/aurora.webp";
import { DesktopIcon, MacSymbol, PhoneIcon } from "./DesktopIcons";
import type { PhoneControls } from "./phone";
import { PhoneGlyph } from "./PhoneGlyph";
import { AnalogClock } from "./PhoneHome";
import { phoneTime, timerText } from "./phoneState";
import home from "./PhoneHome.module.css";
import styles from "./PhonePreview.module.css";

function HomePreview({ now, desk }: { now: Date; desk: boolean }) {
  return (
    <div className={styles.home}>
      <div className={home.grid}>
        <div className={home.widget}>
          <AnalogClock now={now} />
          Clock
        </div>
        <div className={home.widget}>
          <span className={home.memory}>
            <span>On this day</span>
            <strong>1992</strong>
          </span>
          Photos
        </div>
        <div>
          <span aria-hidden className={home.calendar}>
            <small>
              {now.toLocaleDateString("en-US", { weekday: "short" })}
            </small>
            <b>{now.getDate()}</b>
          </span>
          Calendar
        </div>
        {(["contacts", "books", "shortcuts", "mail", "settings"] as const).map(
          (name) => (
            <div key={name}>
              <PhoneIcon name={name} />
              {name.charAt(0).toUpperCase() + name.slice(1)}
            </div>
          ),
        )}
        <div>
          {desk ? (
            <PhoneIcon name="desk" />
          ) : (
            <DesktopIcon name="developerFolder" />
          )}
          {desk ? "Desk View" : "Projects"}
        </div>
        <div>
          <DesktopIcon name="timeMachine" />
          Time Machine
        </div>
      </div>
      <div className={home.spotlight}>
        <MacSymbol name="search" />
        Search
      </div>
      <div className={home.dock}>
        <div>
          <PhoneIcon name="files" />
        </div>
        {(["safari", "notes", "terminal"] as const).map((name) => (
          <div key={name}>
            <DesktopIcon name={name} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PhonePreview({
  controls,
  lock = false,
}: {
  controls: PhoneControls;
  lock?: boolean;
}) {
  const { state } = controls;
  const { preferences, timer, until, flashlight, photo, wallpaper } =
    useSyncExternalStore(state.subscribe, state.getSnapshot);
  const frame = useRef<HTMLDivElement>(null);
  const image = photo ? memory.src : wallpaper || aurora.src;
  const now = new Date();
  const time = phoneTime(now, preferences.hour24);
  const countdown = timer && timerText(timer, now.getTime());

  // Scale the same 402-point layout used on the phone before 3D projection.
  useLayoutEffect(() => {
    const screen = frame.current!;
    const size = () =>
      screen.style.setProperty("--scale", String(screen.offsetWidth / 402));
    size();
    const observer = new ResizeObserver(size);
    observer.observe(screen);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles.frame} ref={frame} aria-hidden>
      <div
        className={styles.screen}
        data-lock={lock}
        data-photo={photo}
        data-custom={!!wallpaper}
        style={{ backgroundImage: `url("${image}")` }}
      >
        <div className={home.status}>
          <time>
            {lock ? (preferences.airplane ? "Airplane Mode" : "Chronos") : time}
          </time>
          <span
            className={home.island}
            data-long={!lock && timer && timer.duration >= 3600}
          >
            {!lock && countdown ? (
              <>
                <i />
                {countdown}
              </>
            ) : (
              <span />
            )}
          </span>
          <span className={home.signal}>
            {preferences.airplane ? (
              !lock && <PhoneGlyph name="airplane" size={16} />
            ) : (
              <i />
            )}
            {preferences.wifi ? (
              <i className={home.wifi} />
            ) : (
              !preferences.airplane && preferences.cellular && <b>5G</b>
            )}
            <i className={home.battery} />
          </span>
        </div>
        {lock ? (
          <div className={styles.lock}>
            <PhoneGlyph name="lock.fill" size={23} />
            {now.toLocaleDateString("en-US", {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}
            <b>{time}</b>
            <div className={styles.activity} data-timer={!!timer}>
              <PhoneGlyph name="timer" size={35} />
              <span>{timer?.label ?? "Focus"}</span>
              <time>{countdown ?? "25 min"}</time>
              <i data-running={!!until} />
            </div>
            <div className={styles.actions}>
              <i data-on={flashlight} />
              <i data-on={photo} />
            </div>
            Swipe up to unlock
          </div>
        ) : (
          <HomePreview now={now} desk={!!controls.desk} />
        )}
        <div className={home.handle} />
      </div>
    </div>
  );
}
