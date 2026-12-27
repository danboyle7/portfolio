import {
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  Volume2,
  VolumeX,
  WifiOff,
} from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { MacSymbol } from "./DesktopIcons";
import styles from "./MacStatus.module.css";

interface MacStatusProps {
  menu?: string;
  onMenu: (menu?: string) => void;
  night: boolean;
  onNight: (night: boolean) => void;
  brightness: number;
  onBrightness: (value: number) => void;
  sound: boolean;
  onSound: (enabled: boolean) => void;
}

function Calendar({ now }: { now: Date }) {
  const [offset, setOffset] = useState(0);
  const month = now.getMonth() + offset;
  const start = new Date(now.getFullYear(), month, 1);
  const count = new Date(now.getFullYear(), month + 1, 0).getDate();
  return (
    <>
      <div className={styles.month}>
        <strong aria-live="polite">
          {start.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </strong>
        <button
          aria-label="Previous month"
          onClick={() => setOffset(offset - 1)}
        >
          <ChevronLeft size={15} />
        </button>
        <button onClick={() => setOffset(0)}>Today</button>
        <button aria-label="Next month" onClick={() => setOffset(offset + 1)}>
          <ChevronRight size={15} />
        </button>
      </div>
      <div className={styles.calendar}>
        {Array.from("SMTWTFS", (day, index) => (
          <b key={index}>{day}</b>
        ))}
        {Array.from({ length: count }, (_, index) => (
          <span
            key={index}
            style={
              index === 0 ? { gridColumnStart: start.getDay() + 1 } : undefined
            }
            aria-current={
              !offset && index + 1 === now.getDate() ? "date" : undefined
            }
          >
            {index + 1}
          </span>
        ))}
      </div>
    </>
  );
}

export function MacStatus({
  menu,
  onMenu,
  night,
  onNight,
  brightness,
  onBrightness,
  sound,
  onSound,
}: MacStatusProps) {
  const id = useId();
  const [wifi, setWifi] = useState(true);
  const [percentage, setPercentage] = useState(false);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setTimeout(
      () => setNow(new Date()),
      60000 - (Date.now() % 60000),
    );
    return () => window.clearTimeout(timer);
  }, [now]);

  function item(name: string, trigger: ReactNode, content: ReactNode) {
    const expanded = menu === name;
    const panelId = id + name.replaceAll(" ", "");
    return (
      <>
        <button
          className={styles.trigger}
          aria-label={name}
          aria-expanded={expanded}
          aria-controls={expanded ? panelId : undefined}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onMenu(expanded ? undefined : name)}
        >
          {trigger}
        </button>
        {expanded && (
          <div
            id={panelId}
            role="group"
            aria-label={name}
            className={styles.panel}
          >
            {content}
          </div>
        )}
      </>
    );
  }

  const network = wifi ? <MacSymbol name="wifi" /> : <WifiOff size={17} />;
  const level = Math.round(brightness * 100);
  return (
    <div className={styles.status}>
      {item(
        "Battery",
        <>
          {percentage && <small>100%</small>}
          <MacSymbol name="battery" />
        </>,
        <>
          <div className={styles.row}>
            <strong>Battery</strong>100%
          </div>
          <div className={styles.detail}>Fully charged · Power adapter</div>
          <button
            className={styles.toggle}
            role="switch"
            aria-checked={percentage}
            onClick={() => setPercentage(!percentage)}
          >
            Show Percentage
          </button>
        </>,
      )}
      {item(
        "Wi-Fi",
        network,
        <>
          <button
            className={styles.toggle}
            role="switch"
            aria-checked={wifi}
            onClick={() => setWifi(!wifi)}
          >
            <strong>Wi-Fi</strong>
          </button>
          {wifi ? (
            <div className={styles.network}>
              <span>{network}</span>Byte Club
              <LockKeyhole size={14} />
            </div>
          ) : (
            <div className={styles.detail}>Wi-Fi is off</div>
          )}
        </>,
      )}
      {item(
        "Control Center",
        <svg
          aria-hidden
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M4 1.5h10a3.25 3.25 0 0 1 0 6.5H4a3.25 3.25 0 0 1 0-6.5ZM4 3a1.75 1.75 0 1 0 0 3.5A1.75 1.75 0 0 0 4 3Z"
          />
          <rect
            x="1.5"
            y="10.75"
            width="15"
            height="5"
            rx="2.5"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
          />
          <circle cx="14" cy="13.25" r="1.6" />
        </svg>,
        <>
          <div className={styles.tiles}>
            <button
              role="switch"
              aria-label="Wi-Fi"
              aria-checked={wifi}
              onClick={() => setWifi(!wifi)}
            >
              <span>{network}</span>
              Wi-Fi<small>{wifi ? "Byte Club" : "Off"}</small>
            </button>
            <button
              role="switch"
              aria-label="Desk sound"
              aria-checked={sound}
              onClick={() => onSound(!sound)}
            >
              <span>
                {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
              </span>
              Sound<small>{sound ? "On" : "Off"}</small>
            </button>
          </div>
          <label className={styles.display}>
            <span className={styles.row}>
              <strong>Display</strong>
              {level}%
            </span>
            <span className={styles.slider}>
              <MacSymbol name="sun" />
              <input
                aria-label="Brightness"
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={brightness}
                aria-valuetext={level + "%"}
                onChange={(event) => onBrightness(event.target.valueAsNumber)}
              />
            </span>
          </label>
          <button
            className={styles.toggle}
            role="switch"
            aria-checked={night}
            onClick={() => onNight(!night)}
          >
            <MacSymbol name="moon" />
            Night Wallpaper
          </button>
        </>,
      )}
      {item(
        "Clock",
        <time title={now.toLocaleDateString("en-US", { dateStyle: "full" })}>
          <span>
            {now.toLocaleDateString("en-US", {
              weekday: percentage ? undefined : "short",
              month: "short",
              day: "numeric",
            })}
          </span>
          {now.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
          })}
        </time>,
        <Calendar now={now} />,
      )}
    </div>
  );
}
