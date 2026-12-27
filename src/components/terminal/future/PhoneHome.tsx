import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getContentData } from "@/lib/terminal/file-system";
import type { ContactInfo } from "@/lib/terminal/types";
import type { App } from "./DesktopWindow";
import { DesktopIcon, MacSymbol, PhoneIcon } from "./DesktopIcons";
import { chronos, home, projects } from "./Finder";
import { focusDuration, secondsLeft } from "./phoneState";
import type { PhoneControls } from "./phone";
import styles from "./PhoneHome.module.css";

export type PhoneApp =
  | App
  | "Clock"
  | "Photos"
  | "Contacts"
  | "Shortcuts"
  | "Settings"
  | "Search"
  | "Calendar";

interface PhoneProps {
  controls: PhoneControls;
  active?: PhoneApp;
  onSelect: (app: PhoneApp) => void;
  onBrowse: (path: string) => void;
  onRun: (command: string) => void;
  onHelp: () => void;
  onHome: () => void;
}

const digits = (value: number) => String(value).padStart(2, "0");

function AnalogClock({ now }: { now: Date }) {
  const seconds = now.getSeconds();
  const minutes = now.getMinutes() + seconds / 60;
  return (
    <svg className={styles.clock} viewBox="0 0 160 160" aria-hidden>
      <circle cx="80" cy="80" r="76" fill="#fff" />
      {Array.from({ length: 60 }, (_, i) => (
        <path
          key={i}
          d={i % 5 ? "M80 7v4" : "M80 7v6"}
          transform={`rotate(${i * 6} 80 80)`}
          stroke={i % 5 ? "#afafb2" : "#37373b"}
          strokeWidth={i % 5 ? 1 : 1.6}
        />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <text
          key={i}
          x={80 + 55 * Math.sin((i * Math.PI) / 6)}
          y={80 - 55 * Math.cos((i * Math.PI) / 6)}
          dy="0.35em"
          textAnchor="middle"
          fill="#08080b"
          fontSize={19}
          fontWeight={510}
        >
          {i || 12}
        </text>
      ))}
      <g stroke="#050505" strokeLinecap="round">
        <path
          d="M80 80V45"
          strokeWidth={6}
          transform={`rotate(${(now.getHours() + minutes / 60) * 30} 80 80)`}
        />
        <path
          d="M80 80V22"
          strokeWidth={4.5}
          transform={`rotate(${minutes * 6} 80 80)`}
        />
      </g>
      <circle cx={80} cy={80} r={5} />
      <path
        d="M80 96V10"
        stroke="#ff9000"
        strokeWidth="1.8"
        transform={`rotate(${seconds * 6} 80 80)`}
      />
      <circle cx={80} cy={80} r={2.6} fill="#ff9000" />
    </svg>
  );
}

function Calendar({ now }: { now: Date }) {
  const [offset, setOffset] = useState(0);
  const first = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return (
    <div className={styles.month}>
      <div>
        <button
          aria-label="Previous month"
          onClick={() => setOffset(offset - 1)}
        >
          ‹
        </button>
        <strong>
          {first.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </strong>
        <button aria-label="Next month" onClick={() => setOffset(offset + 1)}>
          ›
        </button>
      </div>
      <div>
        {Array.from("SMTWTFS", (day, i) => (
          <small key={i}>{day}</small>
        ))}
        {Array.from({ length: days }, (_, i) => (
          <span
            key={i}
            style={
              i === 0 ? { gridColumnStart: first.getDay() + 1 } : undefined
            }
            aria-current={
              !offset && i + 1 === now.getDate() ? "date" : undefined
            }
          >
            {i + 1}
          </span>
        ))}
      </div>
      <button onClick={() => setOffset(0)}>Today</button>
    </div>
  );
}

interface Shortcut {
  name: string;
  icon: ReactNode;
  open?: () => void;
  href?: string;
}

function Launch({ item, label = true }: { item: Shortcut; label?: boolean }) {
  const content = (
    <>
      {item.icon}
      {label && <span>{item.name}</span>}
    </>
  );
  return item.href ? (
    <a
      href={item.href}
      aria-label={item.name}
      target="_blank"
      rel="noopener noreferrer"
    >
      {content}
    </a>
  ) : (
    <button aria-label={item.name} onClick={item.open}>
      {content}
    </button>
  );
}

function Search({ apps }: { apps: Shortcut[] }) {
  const [query, setQuery] = useState("");
  const matches = apps.filter(({ name }) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div className={styles.search}>
      <label>
        <MacSymbol name="search" />
        <input
          type="search"
          autoFocus
          placeholder="Search apps"
          aria-label="Search apps"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {matches.map((item) => (
        <Launch item={item} key={item.name} />
      ))}
      {!matches.length && <p>No results</p>}
    </div>
  );
}

export function PhoneHome({
  controls,
  active,
  onSelect,
  onBrowse,
  onHome,
  onRun,
  onHelp,
}: PhoneProps) {
  const { state, desk } = controls;
  const { until, photo, flashlight } = useSyncExternalStore(
    state.subscribe,
    state.getSnapshot,
  );
  const [time, setTime] = useState(Date.now);
  useEffect(() => {
    // Only the clock face and live countdown need second-by-second updates.
    const step = until || !active || active === "Search" ? 1000 : 60000;
    const timer = window.setTimeout(
      () => setTime(Date.now()),
      step - (Date.now() % step),
    );
    return () => clearTimeout(timer);
  }, [time, active, until]);
  const date = new Date(time);
  const remaining = until ? secondsLeft(until, time) : focusDuration;
  const countdown =
    digits(Math.floor(remaining / 60)) + ":" + digits(remaining % 60);
  const contact = getContentData("contact") as ContactInfo | undefined;
  const shortcuts = [
    { name: "Projects", path: projects },
    { name: "About me", path: home + "/about/README.md" },
    { name: "Experience", path: home + "/experience/EXPERIENCE.md" },
    { name: "Chronos", path: chronos },
  ];
  const apps: Shortcut[] = [
    {
      name: "Calendar",
      icon: (
        <span aria-hidden className={styles.calendar}>
          <small>
            {date.toLocaleDateString("en-US", { weekday: "short" })}
          </small>
          <b>{date.getDate()}</b>
        </span>
      ),
      open: () => onSelect("Calendar"),
    },
    {
      name: "Contacts",
      icon: <PhoneIcon name="contacts" />,
      open: () => onSelect("Contacts"),
    },
    { name: "Books", icon: <PhoneIcon name="books" />, href: "/blog/" },
    {
      name: "Shortcuts",
      icon: <PhoneIcon name="shortcuts" />,
      open: () => onSelect("Shortcuts"),
    },
    {
      name: "Mail",
      icon: <PhoneIcon name="mail" />,
      href: contact?.email ? "mailto:" + contact.email : undefined,
      open: () => onSelect("Contacts"),
    },
    {
      name: "Settings",
      icon: <PhoneIcon name="settings" />,
      open: () => onSelect("Settings"),
    },
    desk
      ? { name: "Desk View", icon: <PhoneIcon name="desk" />, open: desk }
      : {
          name: "Projects",
          icon: <DesktopIcon name="developerFolder" />,
          open: () => onBrowse(projects),
        },
    {
      name: "Time Machine",
      icon: <DesktopIcon name="timeMachine" />,
      open: () => onRun("timetravel"),
    },
  ];
  const dock: Shortcut[] = [
    {
      name: "Files",
      icon: <PhoneIcon name="files" />,
      open: () => onSelect("Finder"),
    },
    {
      name: "Safari",
      icon: <DesktopIcon name="safari" />,
      href: "/portfolio/",
    },
    {
      name: "Notes",
      icon: <DesktopIcon name="notes" />,
      open: () => onSelect("Notes"),
    },
    {
      name: "Terminal",
      icon: <DesktopIcon name="terminal" />,
      open: () => onSelect("Terminal"),
    },
  ];

  const shared =
    active === "Terminal" || active === "Finder" || active === "Notes";
  const dark =
    !active ||
    active === "Terminal" ||
    active === "Clock" ||
    active === "Photos";
  return (
    <div
      className={styles.phone}
      data-dark={dark}
      data-app={active}
      data-memory={photo}
    >
      <div className={styles.status}>
        <time>
          {date.getHours() % 12 || 12}:{digits(date.getMinutes())}
        </time>
        <button
          className={styles.island}
          onClick={() => onSelect("Clock")}
          disabled={!!active}
          aria-label="Focus timer"
        >
          {until ? (
            <>
              <i />
              {countdown}
            </>
          ) : (
            <span />
          )}
        </button>
        <span className={styles.signal} aria-hidden>
          <i />
          <i />
          <i />
        </span>
      </div>
      {!active && (
        <div className={styles.home} aria-label="Home Screen" role="group">
          <div className={styles.grid}>
            <button className={styles.widget} onClick={() => onSelect("Clock")}>
              <AnalogClock now={date} />
              <span>Clock</span>
            </button>
            <button
              className={styles.widget}
              onClick={() => onSelect("Photos")}
            >
              <span className={styles.memory} aria-hidden>
                <span>On this day</span>
                <strong>1992</strong>
              </span>
              <span>Photos</span>
            </button>
            {apps.map((item) => (
              <Launch item={item} key={item.name} />
            ))}
          </div>
          <button
            className={styles.spotlight}
            onClick={() => onSelect("Search")}
          >
            <MacSymbol name="search" />
            Search
          </button>
          <div className={styles.dock} role="group" aria-label="Dock">
            {dock.map((item) => (
              <Launch key={item.name} item={item} label={false} />
            ))}
          </div>
        </div>
      )}
      {active && !shared && (
        <section className={styles.app} aria-label={active}>
          <header>
            <button onClick={onHome}>
              <MacSymbol name="back" />
              Home
            </button>
            {active !== "Settings" && <strong>{active}</strong>}
          </header>
          <div className={styles.body}>
            {active === "Clock" && (
              <div className={styles.timer}>
                <h1>Focus</h1>
                <div
                  style={{
                    background: `conic-gradient(#ff9f0a ${(remaining / focusDuration) * 100}%, #303035 0)`,
                  }}
                >
                  <span>{countdown}</span>
                </div>
                <button data-running={!!until} onClick={state.toggleTimer}>
                  {until ? (remaining ? "Cancel" : "Done") : "Start"}
                </button>
              </div>
            )}
            {active === "Calendar" && <Calendar now={date} />}
            {active === "Photos" && (
              <div className={styles.photos}>
                <div role="img" aria-label="The 1992 workstation" />
                <strong>1992</strong>
                <button onClick={state.togglePhoto}>
                  {photo ? "Restore original wallpaper" : "Use as wallpaper"}
                </button>
              </div>
            )}
            {active === "Search" && (
              <Search
                apps={[
                  ...apps,
                  ...dock,
                  {
                    name: "Clock",
                    icon: <AnalogClock now={date} />,
                    open: () => onSelect("Clock"),
                  },
                  {
                    name: "Photos",
                    icon: <PhoneIcon name="photos" />,
                    open: () => onSelect("Photos"),
                  },
                  ...shortcuts
                    .filter((item) => !!desk || item.path !== projects)
                    .map(({ name, path }) => ({
                      name,
                      icon: <DesktopIcon name="folder" />,
                      open: () => onBrowse(path),
                    })),
                ]}
              />
            )}
            {active === "Shortcuts" && (
              <>
                <h1>All Shortcuts</h1>
                <div className={styles.shortcuts}>
                  {shortcuts.map(({ name, path }) => (
                    <button key={name} onClick={() => onBrowse(path)}>
                      <MacSymbol name="folder" />
                      {name}
                    </button>
                  ))}
                  <button onClick={() => onRun("neofetch")}>
                    <MacSymbol name="apple" />
                    System info
                  </button>
                  <button onClick={() => onRun("timetravel")}>
                    <MacSymbol name="hourglass" />
                    Time Machine
                  </button>
                </div>
              </>
            )}
            {active === "Contacts" && (
              <>
                <div className={styles.profile} aria-hidden />
                <h1>Daniel Boyle</h1>
                <div className={styles.group}>
                  {contact?.email && (
                    <a href={"mailto:" + contact.email}>{contact.email}</a>
                  )}
                  {contact?.github && (
                    <a
                      href={"https://" + contact.github}
                      target="_blank"
                      rel="noreferrer"
                    >
                      GitHub
                    </a>
                  )}
                  {contact?.linkedin && (
                    <a
                      href={"https://" + contact.linkedin}
                      target="_blank"
                      rel="noreferrer"
                    >
                      LinkedIn
                    </a>
                  )}
                  <button onClick={() => onBrowse(home + "/about/README.md")}>
                    About Daniel
                  </button>
                </div>
              </>
            )}
            {active === "Settings" && (
              <>
                <h1>Settings</h1>
                <div className={styles.group}>
                  <button
                    onClick={state.togglePhoto}
                    role="switch"
                    aria-checked={photo}
                  >
                    1992 wallpaper
                  </button>
                  {desk && (
                    <>
                      <button
                        onClick={state.toggleFlashlight}
                        role="switch"
                        aria-checked={flashlight}
                      >
                        Flashlight
                      </button>
                      <button
                        onClick={controls.toggleSound}
                        role="switch"
                        aria-checked={controls.sound}
                      >
                        Desk sound
                      </button>
                    </>
                  )}
                </div>
                <div className={styles.group}>
                  {desk && <button onClick={desk}>Desk View</button>}
                  <button onClick={onHelp}>Help</button>
                  {controls.back && (
                    <button onClick={controls.back}>
                      Back to portfolio menu
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </section>
      )}
      <button
        aria-label="Home Screen"
        className={styles.handle}
        onClick={onHome}
        disabled={!active}
        onPointerDown={(event) =>
          event.currentTarget.setPointerCapture(event.pointerId)
        }
        onPointerUp={(event) => {
          if (
            event.clientY <
            event.currentTarget.getBoundingClientRect().top - 10
          )
            onHome();
        }}
      />
    </div>
  );
}
