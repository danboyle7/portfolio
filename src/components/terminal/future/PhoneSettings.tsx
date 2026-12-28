import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Bluetooth } from "lucide-react";
import { VERSION } from "@/lib/version";
import { timeMachineCommand } from "@/lib/terminal/commands/easter-eggs/timemachine";
import { DesktopIcon, PhoneIcon } from "./DesktopIcons";
import { PhoneGlyph } from "./PhoneGlyph";
import { PhoneKeyboard } from "./PhoneKeyboard";
import { PhoneWallpaper } from "./PhoneWallpaper";
import { visiblePhotos } from "./phoneLibrary";
import { previewAlert } from "./phoneAudio";
import type { PhoneControls } from "./phone";
import styles from "./PhoneSettings.module.css";

interface SettingsProps {
  controls: PhoneControls;
  initialPage?: SettingsDestination;
  shortcuts: { name: string; path: string }[];
  onBrowse: (path: string) => void;
  onRun: (command: string) => void;
  onContact: () => void;
  onHelp: () => void;
}

type SymbolName = ComponentProps<typeof PhoneGlyph>["name"];
const networks = ["Byte Club", "Workshop"];
const pages = {
  "Apple Account": [
    "person.fill",
    "#007aff",
    "Daniel Boyle profile information contact",
  ],
  "Wi-Fi": ["wifi", "#007aff", `wifi network wireless ${networks.join(" ")}`],
  Bluetooth: ["bluetooth", "#007aff", "devices AirPods MacBook"],
  Cellular: ["antenna.radiowaves.left.and.right", "#34c759", "mobile data 5g"],
  General: ["settings", "", "system"],
  "Display & Brightness": ["textformat", "#007aff", "screen night shift"],
  Wallpaper: [
    "photo.on.rectangle.angled",
    "#28b3d1",
    "photos home screen lock screen 1992",
  ],
  "Sounds & Haptics": [
    "speaker.wave.3.fill",
    "#ff2d55",
    "sound volume ringer alerts mute desk alarms timers",
  ],
  Shortcuts: ["shortcuts", "", "files projects experience about me"],
  About: [
    "info.circle",
    "#8e8e93",
    "general system info report version iphone model serial memory capacity",
  ],
  "Date & Time": ["clock.fill", "#27272b", "general time zone 24-hour clock"],
  "Keyboard Feedback": [
    "keyboard.fill",
    "#8e8e93",
    "sounds clicks vibration haptic",
  ],
} as const;

type Detail = keyof typeof pages;
export type SettingsDestination =
  | "About"
  | "Wallpaper"
  | "Sounds & Haptics"
  | "Display & Brightness";
type Page = Detail | "Settings";
type IconName = SymbolName | "bluetooth" | "settings" | "shortcuts";

function Tile({ icon, color }: { icon: IconName; color: string }) {
  if (icon === "settings" || icon === "shortcuts")
    return (
      <span className={styles.appIcon}>
        <PhoneIcon name={icon} />
      </span>
    );
  return (
    <span className={styles.tile} style={{ backgroundColor: color }}>
      {icon === "bluetooth" ? (
        <Bluetooth size={23} />
      ) : (
        <PhoneGlyph name={icon} size={icon === "textformat" ? 23 : 21} />
      )}
    </span>
  );
}

function Group({
  title,
  children,
  note,
}: {
  title?: string;
  children: ReactNode;
  note?: string;
}) {
  return (
    <div className={styles.section}>
      {title && <h2>{title}</h2>}
      <div className={styles.group}>{children}</div>
      {note && <p>{note}</p>}
    </div>
  );
}

function Row({
  name,
  icon,
  value,
  onClick,
  checked,
  disabled,
  detail,
}: {
  name: string;
  icon?: ReactNode;
  value?: ReactNode;
  onClick?: () => void;
  checked?: boolean;
  disabled?: boolean;
  detail?: string;
}) {
  const content = (
    <>
      {icon}
      <span className={styles.label}>
        {name}
        {detail && <small>{detail}</small>}
      </span>
      {value && <span className={styles.value}>{value}</span>}
      {checked !== undefined ? (
        <span className={styles.toggle} />
      ) : (
        onClick && (
          <PhoneGlyph name="chevron.right" size={14} className={styles.arrow} />
        )
      )}
    </>
  );
  return onClick ? (
    <button
      className={styles.row}
      aria-label={name}
      role={checked === undefined ? undefined : "switch"}
      aria-checked={checked}
      onClick={onClick}
      disabled={disabled}
    >
      {content}
    </button>
  ) : (
    <div className={styles.row}>{content}</div>
  );
}

type RowProps = ComponentProps<typeof Row>;
function renderRow(props: RowProps) {
  return <Row key={props.name} {...props} />;
}

function Slider({
  name,
  value,
  change,
  left,
  right,
  min = 0,
  max = 1,
}: {
  name: string;
  value: number;
  change: (value: number) => void;
  left: SymbolName;
  right: SymbolName;
  min?: number;
  max?: number;
}) {
  const percent = Math.round((100 * (value - min)) / (max - min)) + "%";
  return (
    <label className={styles.slider}>
      <PhoneGlyph name={left} size={16} />
      <input
        type="range"
        aria-label={name}
        aria-valuetext={percent}
        min={min}
        max={max}
        step={0.01}
        value={value}
        style={{ "--progress": percent } as CSSProperties}
        onChange={(event) => change(event.target.valueAsNumber)}
      />
      <PhoneGlyph name={right} size={23} />
    </label>
  );
}

function Sounds({
  controls,
  keyboardLink,
}: {
  controls: PhoneControls;
  keyboardLink: ReactNode;
}) {
  const { state, sound, toggleSound } = controls;
  const { alertVolume } = state.getSnapshot();
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), [sound, alertVolume]);
  return (
    <>
      <Group note="Controls sound for the iPhone and the desk.">
        <Row name="Desk Sound" checked={sound} onClick={toggleSound} />
      </Group>
      <Group
        title="Alert Volume"
        note="Sets the volume for alarms and timers on this iPhone."
      >
        <Slider
          name="Alert volume"
          value={alertVolume}
          change={state.setAlertVolume}
          left="speaker.fill"
          right="speaker.wave.3.fill"
        />
        <button
          className={styles.action}
          disabled={!sound || !alertVolume}
          onClick={() => {
            stop.current?.();
            stop.current = previewAlert(alertVolume);
          }}
        >
          <PhoneGlyph name="play.fill" size={13} /> Play Sample
        </button>
      </Group>
      <Group>{keyboardLink}</Group>
    </>
  );
}

function Connectivity({
  page,
  controls,
}: {
  page: "Wi-Fi" | "Bluetooth" | "Cellular";
  controls: PhoneControls;
}) {
  const { preferences: p } = controls.state.getSnapshot();
  const set = controls.state.setPreferences;
  if (page === "Wi-Fi")
    return (
      <>
        <Group>
          <Row
            name="Wi-Fi"
            checked={p.wifi}
            onClick={() => set({ wifi: !p.wifi })}
          />
          {p.wifi && (
            <div className={styles.row}>
              <PhoneGlyph name="checkmark" size={17} className={styles.blue} />
              <span className={styles.label}>{p.network}</span>
              <PhoneGlyph name="lock.fill" size={13} />
              <PhoneGlyph name="wifi" size={18} />
            </div>
          )}
        </Group>
        {p.wifi && (
          <Group title="Known Networks">
            {networks
              .filter((name) => name !== p.network)
              .map((name) => (
                <button
                  className={styles.row}
                  key={name}
                  onClick={() => set({ network: name })}
                >
                  <span className={styles.label}>{name}</span>
                  <PhoneGlyph name="lock.fill" size={13} />
                  <PhoneGlyph name="wifi" size={18} />
                </button>
              ))}
          </Group>
        )}
      </>
    );
  if (page === "Bluetooth")
    return (
      <>
        <Group>
          <Row
            name="Bluetooth"
            checked={p.bluetooth}
            onClick={() => set({ bluetooth: !p.bluetooth })}
          />
        </Group>
        {p.bluetooth && (
          <Group title="My Devices">
            {["MacBook", "AirPods Pro"].map((name) => {
              const connected = p.connected.includes(name);
              return (
                <button
                  key={name}
                  className={styles.row}
                  aria-pressed={connected}
                  onClick={() =>
                    set({
                      connected: connected
                        ? p.connected.filter((item) => item !== name)
                        : [...p.connected, name],
                    })
                  }
                >
                  <span className={styles.label}>{name}</span>
                  <span className={styles.value}>
                    {connected ? "Connected" : "Not Connected"}
                  </span>
                </button>
              );
            })}
          </Group>
        )}
      </>
    );
  return (
    <>
      <Group
        note={
          p.airplane
            ? "Turn off Airplane Mode to use cellular data."
            : undefined
        }
      >
        <Row
          name="Cellular Data"
          checked={!p.airplane && p.cellular}
          disabled={p.airplane}
          onClick={() => set({ cellular: !p.cellular })}
        />
      </Group>
      <Group title="SIMs">
        <Row
          name="Primary"
          value={p.airplane ? "Off" : "Chronos"}
          icon={
            <Tile icon="antenna.radiowaves.left.and.right" color="#34c759" />
          }
        />
        <Row name="Voice & Data" value="5G Auto" />
      </Group>
    </>
  );
}

function About({ onRun }: Pick<SettingsProps, "onRun">) {
  return (
    <>
      <Group>
        <Row name="Name" value="iPhone" />
        <Row name="iOS Version" value="26.2" />
        <Row name="Model Name" value="iPhone 16 Pro" />
        <Row name="Serial Number" value="CHRONOS147" />
      </Group>
      <Group>
        <Row name="Network" value="Chronos" />
        <Row name="Photos" value={String(visiblePhotos().length)} />
        <Row name="Capacity" value="256 GB" />
      </Group>
      <Group title="System">
        <Row name="Memory" value="8 GB" />
        <Row name="Shell" value="/bin/zsh" />
        <Row name="Portfolio Version" value={VERSION} />
        <Row
          name="System Report"
          icon={
            <span className={styles.appIcon}>
              <DesktopIcon name="terminal" />
            </span>
          }
          onClick={() => onRun("neofetch")}
        />
      </Group>
    </>
  );
}

const searchText = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]/g, "");
const pageNames = Object.keys(pages) as Detail[];

export function PhoneSettings({
  controls,
  initialPage,
  shortcuts,
  onBrowse,
  onRun,
  onContact,
  onHelp,
}: SettingsProps) {
  const { state, desk } = controls;
  const {
    preferences: p,
    flashlight,
    keyboardClicks,
    haptics,
  } = useSyncExternalStore(state.subscribe, state.getSnapshot);
  const set = state.setPreferences;
  const [stack, setStack] = useState<Page[]>(
    initialPage === "About"
      ? ["Settings", "General", "About"]
      : initialPage
        ? ["Settings", initialPage]
        : ["Settings"],
  );
  const page = stack.at(-1)!;
  const root = page === "Settings";
  const [query, search] = useState("");
  const [searching, setSearching] = useState(false);
  const [backwards, reverse] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const positions = useRef<number[]>([]);
  const swipe = useRef<number[] | null>(null);
  function push(child: Detail) {
    positions.current.push(scroller.current?.scrollTop ?? 0);
    reverse(false);
    setStack([...stack, child]);
  }
  function pop() {
    if (root) return;
    reverse(true);
    setStack(stack.slice(0, -1));
  }
  useLayoutEffect(() => {
    if (scroller.current)
      scroller.current.scrollTop = backwards
        ? (positions.current.pop() ?? 0)
        : 0;
  }, [backwards, page]);
  function link(name: Detail, value?: string) {
    const [icon, color] = pages[name];
    return (
      <Row
        key={name}
        name={name}
        icon={<Tile icon={icon} color={color} />}
        value={value}
        onClick={() => push(name)}
      />
    );
  }

  const airplane: RowProps = {
    name: "Airplane Mode",
    icon: <Tile icon="airplane" color="#ff9500" />,
    checked: p.airplane,
    onClick: state.toggleAirplane,
  };
  const utilities: RowProps[] = [];
  if (desk) {
    utilities.push({
      name: "Flashlight",
      icon: <Tile icon="flashlight.on.fill" color="#48484a" />,
      checked: flashlight,
      onClick: state.toggleFlashlight,
    });
    utilities.push({
      name: "Desk View",
      icon: (
        <span className={styles.appIcon}>
          <PhoneIcon name="desk" />
        </span>
      ),
      onClick: desk,
    });
  }
  utilities.push({
    name: "iPhone Help",
    icon: <Tile icon="questionmark.circle.fill" color="#007aff" />,
    onClick: onHelp,
  });
  if (controls.back)
    utilities.push({
      name: "Back to portfolio menu",
      icon: <Tile icon="arrow.uturn.left" color="#5856d6" />,
      onClick: controls.back,
    });
  const feedback = link(
    "Keyboard Feedback",
    keyboardClicks && haptics
      ? "Sound & Haptic"
      : keyboardClicks
        ? "Sound"
        : haptics
          ? "Haptic"
          : "Off",
  );

  function content() {
    switch (page) {
      case "Settings": {
        const terms = query.split(/\s+/).map(searchText).filter(Boolean);
        if (terms.length) {
          const includesTerms = (text: string) => {
            const normalized = searchText(text);
            return terms.every((term) => normalized.includes(term));
          };
          const matches = pageNames.filter((name) =>
            includesTerms(name + " " + pages[name][2]),
          );
          const others = [airplane, ...utilities].filter((row) =>
            includesTerms(row.name),
          );
          return matches.length || others.length ? (
            <Group>
              {matches.map((name) => link(name))}
              {others.map(renderRow)}
            </Group>
          ) : (
            <p className={styles.noResults}>No Results</p>
          );
        }
        return (
          <>
            <Group>
              <button
                className={styles.account}
                onClick={() => push("Apple Account")}
              >
                <span className={styles.avatar} />
                <span>
                  <strong>Daniel Boyle</strong>
                  <small>Apple Account & Contact Info</small>
                </span>
                <PhoneGlyph
                  name="chevron.right"
                  size={14}
                  className={styles.arrow}
                />
              </button>
            </Group>
            <Group>
              {renderRow(airplane)}
              {link("Wi-Fi", p.wifi ? p.network : "Off")}
              {link("Bluetooth", p.bluetooth ? "On" : "Off")}
              {link("Cellular")}
            </Group>
            <Group>
              {link("General")}
              {link("Display & Brightness")}
              {link("Wallpaper")}
              {link("Sounds & Haptics")}
            </Group>
            <Group>
              {link("Shortcuts")}
              {utilities.map(renderRow)}
            </Group>
          </>
        );
      }
      case "Apple Account":
        return (
          <>
            <div className={styles.identity}>
              <span className={styles.avatar} />
              Daniel Boyle
            </div>
            <Group>
              <Row
                name="Contact Information"
                icon={<Tile icon="person.fill" color="#8e8e93" />}
                onClick={onContact}
              />
              {shortcuts
                .filter((s) => s.name !== "Chronos")
                .map((s) => (
                  <Row
                    key={s.name}
                    name={s.name}
                    onClick={() => onBrowse(s.path)}
                  />
                ))}
            </Group>
            <Group>
              <Row
                name="This iPhone"
                detail="iPhone 16 Pro"
                icon={<Tile icon="iphone" color="#48484a" />}
                onClick={() => push("About")}
              />
            </Group>
          </>
        );
      case "Wi-Fi":
      case "Bluetooth":
      case "Cellular":
        return <Connectivity page={page} controls={controls} />;
      case "General":
        return (
          <>
            <Group>{link("About")}</Group>
            <Group>
              {link("Date & Time")}
              {feedback}
              {link("Shortcuts")}
            </Group>
            <Group>{utilities.map(renderRow)}</Group>
          </>
        );
      case "About":
        return <About onRun={onRun} />;
      case "Date & Time":
        return (
          <>
            <Group>
              <Row
                name="24-Hour Time"
                checked={p.hour24}
                onClick={() => set({ hour24: !p.hour24 })}
              />
            </Group>
            <Group>
              <Row
                name="Time Zone"
                value={Intl.DateTimeFormat()
                  .resolvedOptions()
                  .timeZone.replaceAll("_", " ")}
              />
              <Row name="Set Automatically" value="On" />
            </Group>
          </>
        );
      case "Sounds & Haptics":
        return <Sounds controls={controls} keyboardLink={feedback} />;
      case "Keyboard Feedback":
        return (
          <Group
            note={
              !controls.sound
                ? "Turn on Desk Sound in Sounds & Haptics to hear key clicks."
                : undefined
            }
          >
            <Row
              name="Sound"
              checked={keyboardClicks}
              onClick={state.toggleKeyboardClicks}
            />
            <Row
              name="Haptic"
              checked={haptics}
              onClick={state.toggleHaptics}
            />
          </Group>
        );
      case "Display & Brightness":
        return (
          <>
            <Group title="Brightness">
              <Slider
                name="Brightness"
                value={controls.brightness}
                min={0.5}
                max={1.5}
                change={controls.setBrightness}
                left="sun.min.fill"
                right="sun.max.fill"
              />
              <Row
                name="Night Shift"
                icon={<Tile icon="moon.fill" color="#5856d6" />}
                checked={p.nightShift}
                onClick={() => set({ nightShift: !p.nightShift })}
              />
            </Group>
            <Group>{link("Wallpaper")}</Group>
          </>
        );
      case "Wallpaper":
        return <PhoneWallpaper controls={controls} />;
      case "Shortcuts":
        return (
          <>
            <Group title="Files">
              {shortcuts.map((s) => (
                <Row
                  key={s.name}
                  name={s.name}
                  icon={<Tile icon="folder.fill" color="#007aff" />}
                  onClick={() => onBrowse(s.path)}
                />
              ))}
            </Group>
            <Group title="System">
              <Row
                name="System Info"
                icon={<Tile icon="settings" color="" />}
                onClick={() => push("About")}
              />
              <Row
                name="Time Machine"
                icon={
                  <span className={styles.appIcon}>
                    <DesktopIcon name="timeMachine" />
                  </span>
                }
                onClick={() => onRun(timeMachineCommand.name)}
              />
            </Group>
          </>
        );
    }
  }
  return (
    <section
      className={styles.settings}
      aria-label="Settings"
      onPointerDown={(event) => {
        swipe.current =
          !root &&
          event.clientX - event.currentTarget.getBoundingClientRect().left < 26
            ? [event.clientX, event.clientY]
            : null;
      }}
      onPointerUp={(event) => {
        const origin = swipe.current;
        swipe.current = null;
        if (
          origin &&
          event.clientX - origin[0]! > 65 &&
          Math.abs(event.clientY - origin[1]!) < 50
        )
          pop();
      }}
    >
      {!root && (
        <header className={styles.nav}>
          <button aria-label={"Back to " + stack.at(-2)} onClick={pop}>
            <PhoneGlyph name="chevron.left" size={20} />
          </button>
          <h1>{page}</h1>
        </header>
      )}
      <div
        className={styles.scroll}
        key={page}
        data-back={backwards}
        ref={scroller}
      >
        {root && (
          <>
            {!searching && <h1>Settings</h1>}
            <div className={styles.search}>
              <label>
                <PhoneGlyph name="magnifyingglass" size={19} />
                <input
                  type="search"
                  autoComplete="off"
                  placeholder="Search"
                  aria-label="Search Settings"
                  value={query}
                  onFocus={() => {
                    setSearching(true);
                    if (scroller.current) scroller.current.scrollTop = 0;
                  }}
                  onChange={(event) => search(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                  }}
                />
              </label>
              {searching && (
                <button
                  onClick={() => {
                    setSearching(false);
                    search("");
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </>
        )}
        {content()}
      </div>
      {root && <PhoneKeyboard />}
    </section>
  );
}
