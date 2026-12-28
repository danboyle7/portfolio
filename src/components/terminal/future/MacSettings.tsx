import {
  ChevronLeft,
  ChevronRight,
  Check,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useLayoutEffect,
  type Ref,
} from "react";
import { VERSION } from "@/lib/version";
import { DesktopIcon, MacSymbol } from "./DesktopIcons";
import { Connections, DisplaySlider, Toggle } from "./MacControls";
import { MacContext, MacPreferences, type SettingsPage } from "./mac";
import { previewAlert } from "./phoneAudio";
import styles from "./MacPanel.module.css";

// Pane icons, left to right in the local AppKit sprite.
export const panes = [
  "Wi-Fi",
  "Bluetooth",
  "Battery",
  "General",
  "Date & Time",
  "Desktop & Dock",
  "Displays",
  "Menu Bar",
  "Wallpaper",
  "Sound",
] as const;
const keywords: Record<SettingsPage, string> = {
  "Apple Account": "daniel boyle profile",
  "Wi-Fi": "wifi network internet wireless byte club workshop",
  Bluetooth: "devices pair iphone airpods keyboard",
  Battery: "percentage charge power adapter",
  General: "system",
  About: "macbook macos tahoe memory model version chip",
  "Date & Time": "clock seconds 24-hour time zone calendar",
  "Desktop & Dock": "size hide magnification icons items",
  Displays: "screen monitor brightness",
  "Menu Bar": "control center icons battery percentage",
  Wallpaper: "background desktop day night lake",
  Sound: "volume audio speaker mute alert",
};

function PaneIcon({ page }: { page: SettingsPage }) {
  if (page === "Apple Account")
    return <span className={styles.avatar} aria-hidden />;
  if (page === "About") return <MacSymbol name="apple" />;
  return (
    <span
      aria-hidden
      className={styles.paneIcon}
      style={{
        backgroundPosition:
          (100 * panes.indexOf(page)) / (panes.length - 1) + "% 0",
      }}
    />
  );
}

export function MacBook({ night }: { night: boolean }) {
  const { lake } = useContext(MacPreferences)!;
  return (
    <div
      className={styles.laptop}
      data-wallpaper={lake ? "Lake" : night ? "Night" : "Day"}
      aria-hidden
    />
  );
}

export const hardware = {
  Chip: "Apple silicon",
  Memory: "64 GB",
  macOS: "Tahoe 26.2",
};

function Sound() {
  const { phoneState, sound, act } = useContext(MacContext)!;
  const { alertVolume } = useSyncExternalStore(
    phoneState.subscribe,
    phoneState.getSnapshot,
  );
  const preview = useRef<() => void>(undefined);
  useEffect(() => () => preview.current?.(), [sound, alertVolume]);
  return (
    <>
      <h3>Output</h3>
      <div className={styles.group}>
        <div className={styles.setting}>
          <Volume2 size={19} />
          MacBook Pro Speakers<small>Built-in</small>
        </div>
        <Toggle
          label="Desk sound"
          checked={sound}
          onChange={() => act("sound")}
        />
      </div>
      <h3>iPhone alerts</h3>
      <div className={styles.group}>
        <label className={styles.setting}>
          Alert volume
          <input
            type="range"
            min="0"
            max="1"
            step=".05"
            value={alertVolume}
            aria-valuetext={Math.round(alertVolume * 100) + "%"}
            onChange={(e) => phoneState.setAlertVolume(e.target.valueAsNumber)}
          />
        </label>
        <div className={styles.setting}>
          {sound && alertVolume ? <Volume2 size={17} /> : <VolumeX size={17} />}
          {sound ? Math.round(alertVolume * 100) + "%" : "Muted"}
          <button
            className={styles.push}
            disabled={!sound || !alertVolume}
            onClick={() => {
              preview.current?.();
              preview.current = previewAlert(alertVolume);
            }}
          >
            Play Alert
          </button>
        </div>
      </div>
    </>
  );
}

function Detail({
  night,
  onNight,
  open,
}: {
  night: boolean;
  onNight: (night: boolean) => void;
  open: (page: SettingsPage) => void;
}) {
  const prefs = useContext(MacPreferences)!;
  const { page, change } = prefs;
  const { brightness, sound, act } = useContext(MacContext)!;
  function link(destination: SettingsPage) {
    return (
      <button className={styles.link} onClick={() => open(destination)}>
        <PaneIcon page={destination} />
        {destination}
        <ChevronRight size={15} />
      </button>
    );
  }
  const display = (
    <div className={styles.setting}>
      Brightness
      <DisplaySlider
        brightness={brightness}
        onBrightness={(level) => act("brightness", level)}
      />
    </div>
  );
  switch (page) {
    case "Apple Account":
      return (
        <>
          <div className={styles.profile}>
            <PaneIcon page={page} />
            <h2>Daniel Boyle</h2>
            <p>Apple Account</p>
          </div>
          <h3>Devices</h3>
          <div className={styles.group}>
            {link("About")}
            {link("Bluetooth")}
          </div>
        </>
      );
    case "Wi-Fi":
    case "Bluetooth":
      return (
        <div className={styles.group}>
          <Connections bluetooth={page === "Bluetooth"} />
        </div>
      );
    case "Battery":
      return (
        <>
          <div className={styles.charge}>
            <MacSymbol name="battery" />
            <h2>100%</h2>
            <p>Fully Charged</p>
          </div>
          <div className={styles.group}>
            <div className={styles.setting}>
              Power Source<small>Power Adapter</small>
            </div>
            <Toggle
              label="Show Battery in Menu Bar"
              checked={prefs.showBattery}
              onChange={(showBattery) => change({ showBattery })}
            />
            <Toggle
              label="Show Percentage"
              checked={prefs.percentage}
              onChange={(percentage) => change({ percentage })}
            />
          </div>
        </>
      );
    case "General":
      return (
        <div className={styles.group}>
          {link("About")}
          {link("Date & Time")}
          {link("Menu Bar")}
        </div>
      );
    case "About":
      return (
        <>
          <div className={styles.profile}>
            <MacBook night={night} />
            <h2>MacBook Pro</h2>
          </div>
          <div className={styles.group}>
            {Object.entries(hardware).map(([key, value]) => (
              <div className={styles.setting} key={key}>
                {key}
                <small>{value}</small>
              </div>
            ))}
            <div className={styles.setting}>
              Portfolio<small>Version {VERSION}</small>
            </div>
          </div>
        </>
      );
    case "Date & Time":
      return (
        <>
          <div className={styles.group}>
            <div className={styles.setting}>
              Time zone
              <small>
                {Intl.DateTimeFormat()
                  .resolvedOptions()
                  .timeZone.replaceAll("_", " ")}
              </small>
            </div>
            <Toggle
              label="24-hour time"
              checked={prefs.hour24}
              onChange={(hour24) => change({ hour24 })}
            />
            <Toggle
              label="Display the time with seconds"
              checked={prefs.showSeconds}
              onChange={(showSeconds) => change({ showSeconds })}
            />
            <Toggle
              label="Show date in menu bar"
              checked={prefs.showDate}
              onChange={(showDate) => change({ showDate })}
            />
          </div>
        </>
      );
    case "Desktop & Dock":
      return (
        <>
          <div className={styles.demo} data-preview={prefs.autoHideDock}>
            {(
              [
                "finder",
                "safari",
                "mail",
                "photos",
                "notes",
                "terminal",
              ] as const
            ).map((name) => (
              <span key={name} style={{ fontSize: prefs.dockSize * 0.64 }}>
                <DesktopIcon name={name} />
              </span>
            ))}
          </div>
          <h3>Dock</h3>
          <div className={styles.group}>
            <label className={styles.setting}>
              Size
              <input
                aria-label="Dock size"
                type="range"
                min={32}
                max={68}
                step={2}
                value={prefs.dockSize}
                onChange={(e) => change({ dockSize: e.target.valueAsNumber })}
              />
            </label>
            <Toggle
              label="Magnification"
              checked={prefs.magnify}
              onChange={(magnify) => change({ magnify })}
            />
            <Toggle
              label="Automatically hide and show the Dock"
              checked={prefs.autoHideDock}
              onChange={(autoHideDock) => change({ autoHideDock })}
            />
          </div>
          <h3>Desktop</h3>
          <div className={styles.group}>
            <Toggle
              label="Show items on Desktop"
              checked={prefs.showDesktop}
              onChange={(showDesktop) => change({ showDesktop })}
            />
          </div>
        </>
      );
    case "Displays":
      return (
        <>
          <div className={styles.profile}>
            <MacBook night={night} />
            <h2>Built-in Retina Display</h2>
          </div>
          <div className={styles.group}>
            {display}
            {link("Wallpaper")}
          </div>
        </>
      );
    case "Menu Bar":
      return (
        <>
          <h3>Menu Bar Controls</h3>
          <div className={styles.group}>
            <Toggle
              icon={<PaneIcon page="Wi-Fi" />}
              label="Wi-Fi"
              checked={prefs.showWifi}
              onChange={(showWifi) => change({ showWifi })}
            />
            <Toggle
              icon={<PaneIcon page="Bluetooth" />}
              label="Bluetooth"
              checked={prefs.showBluetooth}
              onChange={(showBluetooth) => change({ showBluetooth })}
            />
            <Toggle
              icon={<PaneIcon page="Battery" />}
              label="Battery"
              checked={prefs.showBattery}
              onChange={(showBattery) => change({ showBattery })}
            />
            <Toggle
              label="Show Percentage"
              checked={prefs.percentage}
              onChange={(percentage) => change({ percentage })}
            />
            {link("Date & Time")}
          </div>
        </>
      );
    case "Wallpaper": {
      const current = prefs.lake ? "Lake" : night ? "Night" : "Day";
      return (
        <>
          <div className={styles.hero}>
            <MacBook night={night} />
            <div>
              <h2>{current === "Lake" ? "Lake Tahoe" : "Tahoe"}</h2>
              <p>{current === "Lake" ? "Landscape" : current}</p>
            </div>
          </div>
          <h3>Wallpapers</h3>
          <div className={styles.wallpapers}>
            {(["Day", "Night", "Lake"] as const).map((name) => (
              <button
                key={name}
                aria-pressed={current === name}
                onClick={() => {
                  change({ lake: name === "Lake" });
                  onNight(name === "Night");
                }}
              >
                <span data-wallpaper={name}>
                  {current === name && (
                    <Check size={14} strokeWidth={3.5} aria-hidden />
                  )}
                </span>
                {name}
              </button>
            ))}
          </div>
          <h3>Desk</h3>
          <div className={styles.group}>
            {display}
            <Toggle
              label="Desk sound"
              checked={sound}
              onChange={() => act("sound")}
            />
          </div>
        </>
      );
    }
    case "Sound":
      return <Sound />;
  }
}

export function MacSettings({
  night,
  onNight,
  active,
  onClose,
  searchRef,
}: {
  night: boolean;
  onNight: (night: boolean) => void;
  active: boolean;
  onClose: () => void;
  searchRef: Ref<HTMLInputElement>;
}) {
  const { page, change } = useContext(MacPreferences)!;
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<SettingsPage[]>([page]);
  const [index, setIndex] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (active) root.current?.focus({ preventScroll: true });
  }, [active]);
  // Control Center and the View menu can navigate an already-open window.
  if (history[index] !== page) {
    setQuery("");
    setHistory([...history.slice(0, index + 1), page]);
    setIndex(index + 1);
  }
  const needle = query.trim().toLowerCase();
  const results = (Object.keys(keywords) as SettingsPage[]).filter((name) =>
    needle
      ? (name + " " + keywords[name]).toLowerCase().includes(needle)
      : name !== "About" && name !== "Date & Time",
  );
  function open(next: SettingsPage) {
    setQuery("");
    if (next === page) return;
    setHistory([...history.slice(0, index + 1), next]);
    setIndex(index + 1);
    change({ page: next });
  }
  function go(step: number) {
    setQuery("");
    setIndex(index + step);
    change({ page: history[index + step]! });
  }
  return (
    <div
      className={styles.settings}
      ref={root}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.defaultPrevented) {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <aside className={styles.sidebar}>
        <header data-window-drag />
        <label className={styles.search}>
          <MacSymbol name="search" />
          <input
            type="search"
            ref={searchRef}
            aria-label="Search Settings"
            placeholder="Search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results[0]) open(results[0]);
              if (e.key === "Escape" && query) {
                e.preventDefault();
                e.stopPropagation();
                setQuery("");
              }
            }}
          />
        </label>
        <nav aria-label="Settings categories">
          {results.map((name) => (
            <button
              key={name}
              onClick={() => open(name)}
              title={name}
              aria-label={name}
              aria-current={
                name === page ||
                (!needle &&
                  name === "General" &&
                  (page === "About" || page === "Date & Time"))
                  ? "page"
                  : undefined
              }
            >
              <PaneIcon page={name} />
              {name === "Apple Account" ? (
                <span>
                  Daniel Boyle<small>Apple Account</small>
                </span>
              ) : (
                <span>{name}</span>
              )}
            </button>
          ))}
          {!results.length && <p>No Results</p>}
        </nav>
      </aside>
      <div className={styles.detail}>
        <header data-window-drag>
          <div>
            <button aria-label="Back" disabled={!index} onClick={() => go(-1)}>
              <ChevronLeft size={19} />
            </button>
            <button
              aria-label="Forward"
              disabled={index + 1 >= history.length}
              onClick={() => go(1)}
            >
              <ChevronRight size={19} />
            </button>
          </div>
          <h1>{page}</h1>
        </header>
        <div key={page} className={styles.page}>
          <Detail night={night} onNight={onNight} open={open} />
        </div>
      </div>
    </div>
  );
}
