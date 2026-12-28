import {
  ChevronLeft,
  ChevronRight,
  Monitor,
  Volume2,
  VolumeX,
  WifiOff,
} from "lucide-react";
import { useContext, useEffect, useId, useState, type ReactNode } from "react";
import { DesktopIcon, MacSymbol } from "./DesktopIcons";
import {
  BluetoothIcon,
  Connections,
  DisplaySlider,
  Toggle,
} from "./MacControls";
import { MacPreferences, type SettingsPage } from "./mac";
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
  onSpotlight?: () => void;
  onSettings?: () => void;
}

function Calendar({ now }: { now: Date }) {
  const [offset, setOffset] = useState(0);
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const count = new Date(
    start.getFullYear(),
    start.getMonth() + 1,
    0,
  ).getDate();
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
        {Array.from("SMTWTFS", (day, i) => (
          <b key={i}>{day}</b>
        ))}
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            style={
              i === 0 ? { gridColumnStart: start.getDay() + 1 } : undefined
            }
            aria-current={
              !offset && i + 1 === now.getDate() ? "date" : undefined
            }
          >
            {i + 1}
          </span>
        ))}
      </div>
    </>
  );
}

function ControlCenter({
  night,
  onNight,
  brightness,
  onBrightness,
  sound,
  onSound,
  open,
}: MacStatusProps & { open: (page: SettingsPage) => void }) {
  const { wifi, network, bluetooth, paired, showDesktop, change } =
    useContext(MacPreferences)!;
  return (
    <div className={styles.center}>
      <div className={styles.wireless}>
        {(["Wi-Fi", "Bluetooth"] as const).map((name) => {
          const wireless = name === "Wi-Fi";
          const connected = wireless ? wifi : bluetooth;
          return (
            <div key={name}>
              <button
                className={styles.round}
                role="switch"
                aria-label={name}
                aria-checked={connected}
                onClick={() =>
                  change(wireless ? { wifi: !wifi } : { bluetooth: !bluetooth })
                }
              >
                {wireless ? <MacSymbol name="wifi" /> : <BluetoothIcon />}
              </button>
              <button className={styles.connection} onClick={() => open(name)}>
                {name}
                <small>
                  {connected
                    ? wireless
                      ? network
                      : (paired[0] ?? "On")
                    : "Off"}
                </small>
                <ChevronRight size={13} />
              </button>
            </div>
          );
        })}
      </div>
      <button
        className={styles.square}
        role="switch"
        aria-label="Night Wallpaper"
        aria-checked={night}
        onClick={() => {
          change({ lake: false });
          onNight(!night);
        }}
      >
        <MacSymbol name="moon" />
        <span>
          Night
          <br />
          Wallpaper
        </span>
      </button>
      <button
        className={styles.square}
        role="switch"
        aria-label="Show Desktop Items"
        aria-checked={showDesktop}
        onClick={() => change({ showDesktop: !showDesktop })}
      >
        <Monitor size={22} />
        <span>
          Desktop
          <br />
          Items
        </span>
      </button>
      <div className={styles.level}>
        <div>
          <strong>Display</strong>
          <small>{Math.round(brightness * 100)}%</small>
        </div>
        <DisplaySlider brightness={brightness} onBrightness={onBrightness} />
      </div>
      <div className={styles.audio}>
        <Toggle
          label="Desk sound"
          checked={sound}
          onChange={onSound}
          icon={sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
        />
      </div>
    </div>
  );
}

export function MacStatus(props: MacStatusProps) {
  const { menu, onMenu, onSpotlight, onSettings } = props;
  const prefs = useContext(MacPreferences)!;
  const { showDate, showSeconds, hour24, percentage, wifi, change } = prefs;
  const id = useId();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const step = showSeconds ? 1000 : 60000;
    const timer = window.setTimeout(
      () => setNow(new Date()),
      step - (Date.now() % step),
    );
    return () => clearTimeout(timer);
  }, [now, showSeconds]);

  function item(
    name: string,
    trigger: ReactNode,
    content: ReactNode,
    page: SettingsPage,
  ) {
    const expanded = menu === name;
    const panelId = id + name.replaceAll(" ", "");
    const cc = name === "Control Center";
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
            {onSettings && (
              <button
                className={styles.settings}
                onClick={() => {
                  change({ page });
                  onMenu(undefined);
                  onSettings();
                }}
              >
                {cc && <DesktopIcon name="settings" />}
                {cc ? "System" : page} Settings…
              </button>
            )}
          </div>
        )}
      </>
    );
  }
  const date = now.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  return (
    <div className={styles.status}>
      {(prefs.showBluetooth || menu === "Bluetooth") &&
        item(
          "Bluetooth",
          <BluetoothIcon />,
          <Connections bluetooth />,
          "Bluetooth",
        )}
      {prefs.showBattery &&
        item(
          "Battery",
          <>
            {percentage && <small>100%</small>}
            <MacSymbol name="battery" />
          </>,
          <>
            <div className={styles.battery}>
              <strong>Battery</strong>
              <span>100%</span>
            </div>
            <p className={styles.detail}>Power Source: Power Adapter</p>
            <p className={styles.detail}>Fully Charged</p>
            <Toggle
              label="Show Percentage"
              checked={percentage}
              onChange={(value) => change({ percentage: value })}
            />
          </>,
          "Battery",
        )}
      {(prefs.showWifi || menu === "Wi-Fi") &&
        item(
          "Wi-Fi",
          wifi ? <MacSymbol name="wifi" /> : <WifiOff size={17} />,
          <Connections />,
          "Wi-Fi",
        )}
      {onSpotlight && (
        <button
          className={styles.trigger}
          aria-label="Spotlight"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            onMenu(undefined);
            onSpotlight();
          }}
        >
          <MacSymbol name="search" />
        </button>
      )}
      {item(
        "Control Center",
        <svg
          aria-hidden
          width="19"
          height="19"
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
        <ControlCenter {...props} open={onMenu} />,
        "Menu Bar",
      )}
      {item(
        "Clock",
        <time title={now.toLocaleDateString("en-US", { dateStyle: "full" })}>
          {showDate && <span>{date}</span>}
          {now.toLocaleTimeString("en-US", {
            hour: hour24 ? "2-digit" : "numeric",
            minute: "2-digit",
            second: showSeconds ? "2-digit" : undefined,
            hourCycle: hour24 ? "h23" : "h12",
          })}
        </time>,
        <Calendar now={now} />,
        "Date & Time",
      )}
    </div>
  );
}
