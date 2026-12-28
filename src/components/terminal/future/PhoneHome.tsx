import {
  lazy,
  Suspense,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { timeMachineCommand } from "@/lib/terminal/commands/easter-eggs/timemachine";
import { chronos, getContentData } from "@/lib/terminal/file-system";
import type { ContactInfo } from "@/lib/terminal/types";
import type { App } from "./DesktopWindow";
import { DesktopIcon, MacSymbol, PhoneIcon } from "./DesktopIcons";
import { home, projects } from "./Finder";
import { phoneTime, timerText } from "./phoneState";
import { PhoneGlyph } from "./PhoneGlyph";
import type { PhoneControls } from "./phone";
import type { SettingsDestination } from "./PhoneSettings";
import type { MailRequest } from "./phoneMailData";
import styles from "./PhoneHome.module.css";

const PhoneHelp = lazy(() =>
  import("./PhoneHelp").then((m) => ({ default: m.PhoneHelp })),
);
const PhoneSettings = lazy(() =>
  import("./PhoneSettings").then((m) => ({ default: m.PhoneSettings })),
);
const PhoneClock = lazy(() =>
  import("./PhoneClock").then((m) => ({ default: m.PhoneClock })),
);
const PhoneMail = lazy(() =>
  import("./PhoneMail").then((m) => ({ default: m.PhoneMail })),
);
const PhonePhotos = lazy(() =>
  import("./PhonePhotos").then((m) => ({ default: m.PhonePhotos })),
);

export type PhoneApp =
  | Exclude<App, "System Settings">
  | "Clock"
  | "Contacts"
  | "Shortcuts"
  | "Settings"
  | "Search"
  | "Calendar";

interface PhoneProps {
  controls: PhoneControls;
  canSwitch: boolean;
  active?: PhoneApp;
  onSelect: (app: PhoneApp) => void;
  onBrowse: (path: string) => void;
  onRun: (command: string) => void;
  onHelp: () => void;
  onHome: () => void;
}

export function AnalogClock({ now }: { now: Date }) {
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
  canSwitch,
  active,
  onSelect,
  onBrowse,
  onHome,
  onRun,
  onHelp,
}: PhoneProps) {
  const { state, desk } = controls;
  const { until, timer, photo, wallpaper, preferences } = useSyncExternalStore(
    state.subscribe,
    state.getSnapshot,
  );
  const [mailRequest, setMailRequest] = useState<MailRequest>();
  const [settings, setSettings] = useState<{
    page?: SettingsDestination;
    key: number;
  }>({ key: 0 });
  function openSettings(page?: SettingsDestination) {
    setSettings((previous) => ({ page, key: previous.key + 1 }));
    onSelect("Settings");
  }
  const [showTimer, setShowTimer] = useState(false);
  function openClock(timers = false) {
    setShowTimer(timers || !!timer);
    onSelect("Clock");
  }
  function openMail(request?: MailRequest) {
    setMailRequest(request);
    onSelect("Mail");
  }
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
      open: () => openMail(),
    },
    {
      name: "Settings",
      icon: <PhoneIcon name="settings" />,
      open: () => openSettings(),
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
      open: () => onRun(timeMachineCommand.name),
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
  const dark = !active || active === "Terminal" || active === "Clock";
  return (
    <>
      <div
        inert={!!controls.closeHelp}
        className={styles.phone}
        data-dark={dark}
        data-app={active}
        data-memory={photo}
        data-warm={preferences.nightShift}
        style={
          !active && wallpaper
            ? {
                background: `linear-gradient(#0002, #0005), url("${wallpaper}") center/cover`,
              }
            : undefined
        }
      >
        <div className={styles.status}>
          <time>{phoneTime(date, preferences.hour24)}</time>
          <button
            className={styles.island}
            onClick={() => openClock(true)}
            disabled={!!active}
            aria-hidden={!!active}
            aria-label="Timers"
            data-long={timer && timer.duration >= 3600}
          >
            {timer ? (
              <>
                <i />
                {timerText(timer, time)}
              </>
            ) : (
              <span />
            )}
          </button>
          <span className={styles.signal} aria-hidden>
            {preferences.airplane ? (
              <PhoneGlyph name="airplane" size={16} />
            ) : (
              <i />
            )}
            {preferences.wifi ? (
              <i className={styles.wifi} />
            ) : (
              !preferences.airplane && preferences.cellular && <b>5G</b>
            )}
            <i className={styles.battery} />
          </span>
        </div>
        {!active && (
          <div className={styles.home} aria-label="Home Screen" role="group">
            <div className={styles.grid}>
              <button className={styles.widget} onClick={() => openClock()}>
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
        {active === "Clock" ||
        active === "Mail" ||
        active === "Photos" ||
        active === "Settings" ? (
          <Suspense fallback={<div />}>
            {active === "Settings" && (
              <PhoneSettings
                controls={controls}
                initialPage={settings.page}
                key={settings.key}
                shortcuts={shortcuts}
                onBrowse={onBrowse}
                onRun={onRun}
                onHelp={onHelp}
                onContact={() => onSelect("Contacts")}
              />
            )}
            {active === "Clock" && (
              <PhoneClock
                controls={controls}
                initialTab={showTimer ? "timers" : undefined}
              />
            )}
            {active === "Mail" && (
              <PhoneMail contactEmail={contact?.email} request={mailRequest} />
            )}
            {active === "Photos" && (
              <PhonePhotos
                controls={controls}
                onMail={(photos) => openMail({ photos })}
              />
            )}
          </Suspense>
        ) : (
          active &&
          !shared && (
            <section className={styles.app} aria-label={active}>
              <header>
                <button onClick={onHome}>
                  <MacSymbol name="back" />
                  Home
                </button>
                <strong>{active}</strong>
              </header>
              <div className={styles.body}>
                {active === "Calendar" && <Calendar now={date} />}
                {active === "Search" && (
                  <Search
                    apps={[
                      ...apps,
                      ...dock,
                      {
                        name: "Clock",
                        icon: <AnalogClock now={date} />,
                        open: () => openClock(),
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
                      <button onClick={() => openSettings("About")}>
                        <MacSymbol name="apple" />
                        System info
                      </button>
                      <button onClick={() => onRun(timeMachineCommand.name)}>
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
                        <button onClick={() => openMail({ to: contact.email })}>
                          {contact.email}
                        </button>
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
                      <button
                        onClick={() => onBrowse(home + "/about/README.md")}
                      >
                        About Daniel
                      </button>
                    </div>
                  </>
                )}
              </div>
            </section>
          )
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
      {controls.closeHelp && (
        <Suspense fallback={null}>
          <PhoneHelp
            controls={controls}
            canSwitch={canSwitch}
            onClose={controls.closeHelp}
            onOpen={(target) => {
              if (target === "Desk View") {
                desk?.();
                return;
              }
              controls.closeHelp?.();
              if (target === active) return;
              if (target === "Home Screen") onHome();
              else if (target === "Settings") openSettings();
              else if (
                target === "Sounds & Haptics" ||
                target === "Wallpaper" ||
                target === "Display & Brightness" ||
                target === "About"
              )
                openSettings(target);
              else if (target === "Clock") openClock();
              else if (target === "Mail") openMail();
              else onSelect(target);
            }}
          />
        </Suspense>
      )}
    </>
  );
}
