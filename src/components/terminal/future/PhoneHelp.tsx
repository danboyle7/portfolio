import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DesktopIcon, PhoneIcon } from "./DesktopIcons";
import { useHelpDismissal } from "./MacHelp";
import type { PhoneControls } from "./phone";
import { AnalogClock, type PhoneApp } from "./PhoneHome";
import { PhoneGlyph } from "./PhoneGlyph";
import { PhoneKeyboard } from "./PhoneKeyboard";
import { PhonePreview } from "./PhonePreview";
import type { SettingsDestination } from "./PhoneSettings";
import styles from "./PhoneHelp.module.css";

type Destination = PhoneApp | SettingsDestination | "Home Screen" | "Desk View";
interface Guide {
  name: string;
  icon: ReactNode;
  open: Destination;
  tips: [title: string, body: string, setting?: SettingsDestination][];
}

const basics: Guide = {
  name: "Get to know your iPhone",
  icon: (
    <span className={styles.device}>
      <PhoneGlyph name="iphone" size="66%" />
    </span>
  ),
  open: "Home Screen",
  tips: [
    [
      "Go Home",
      "Swipe up from the bar at the bottom of an app, or tap the bar to return to the Home Screen.",
    ],
    [
      "Find an app",
      "Tap Search above the Dock on the Home Screen. Type part of an app or folder name, then tap a result.",
    ],
    [
      "Try the Dynamic Island",
      "Tap the black oval at the top of the Home Screen to open Timers. Start a timer and go Home to watch it count down.",
    ],
    [
      "Explore Daniel’s work",
      "Open Files and tap Projects. For the full portfolio, tap Safari in the Dock. Books opens the blog.",
    ],
  ],
};

const guides: Guide[] = [
  {
    name: "Photos",
    icon: <PhoneIcon name="photos" />,
    open: "Photos",
    tips: [
      [
        "Look through the library",
        "Tap a picture, then swipe left or right to browse. Swipe up to see where and when it was taken.",
      ],
      [
        "Share a photo",
        "Tap Share, then Mail to attach the picture to a new message. To send several, tap Select in the library first.",
      ],
      [
        "Change your wallpaper",
        "Open a photo and tap Share, then Use as Wallpaper. You can preview both screens in Settings.",
        "Wallpaper",
      ],
      [
        "Recover a photo",
        "In Collections, scroll to Recently Deleted. Open a picture and tap Recover to put it back.",
      ],
    ],
  },
  {
    name: "Mail",
    icon: <PhoneIcon name="mail" />,
    open: "Mail",
    tips: [
      [
        "Write a message",
        "Tap the pencil in the inbox to compose. Type an address or tap + beside To to choose a contact. Tap the photo button to add pictures.",
      ],
      [
        "Save a draft",
        "Tap Cancel, then Save Draft. To keep writing, go to Mailboxes, open Drafts and tap your message.",
      ],
      [
        "Send an email to Daniel",
        "Address a message to Daniel alone and leave out attachments. Tap the up arrow, then Open in Mail App to finish sending there. Save to Sent only keeps a local copy.",
      ],
      [
        "Tidy the inbox",
        "Swipe left on a message to mark it read or unread, flag it, or move it to Trash.",
      ],
    ],
  },
  {
    name: "Clock",
    icon: <AnalogClock now={new Date(2000, 0, 1, 10, 9, 30)} />,
    open: "Clock",
    tips: [
      [
        "Set a timer",
        "Tap Timers, spin the wheels and tap Start. To run another timer alongside it, tap +.",
      ],
      [
        "Set an alarm",
        "In Alarms, tap +. Choose the time, pick repeat days and tap Save. Keep this page open for the alarm to go off.",
      ],
      [
        "Hear your alerts",
        "In Sounds & Haptics, turn on Desk Sound and raise Alert Volume. Tap Play Sample to check the level.",
        "Sounds & Haptics",
      ],
      [
        "Check another city",
        "Tap World Clock, tap + and search for a city. Tap its name to add it to your list.",
      ],
      [
        "Time a lap",
        "Start the stopwatch and tap Lap to record a split. Tap Stop, then Reset to clear the results.",
      ],
    ],
  },
  {
    name: "Files",
    icon: <PhoneIcon name="files" />,
    open: "Finder",
    tips: [
      [
        "Browse the portfolio",
        "Tap Browse for On My iPhone, or jump straight to Projects or About. Tap a folder to explore it, then tap a document to read it.",
      ],
      [
        "Search a folder",
        "Type part of a filename in Search. Tap the eye at the top to include hidden files in this folder.",
      ],
      [
        "Close a document",
        "Tap Files at the top left to return to the folder. Tap Done to go back to the Home Screen.",
      ],
    ],
  },
  {
    name: "Notes",
    icon: <DesktopIcon name="notes" />,
    open: "Notes",
    tips: [
      [
        "Write a postcard",
        "Tap below “To my past self” and type your message. Notes saves it as you write.",
      ],
      [
        "Read it in Files",
        "Tap Browse in Files and open postcard.txt. The same file is in your home folder in Terminal.",
      ],
      [
        "Edit your message",
        "Open Notes again to pick up where you left off. Select the text and delete it to start fresh.",
      ],
    ],
  },
  {
    name: "Settings",
    icon: <PhoneIcon name="settings" />,
    open: "Settings",
    tips: [
      [
        "Sound and keyboard feedback",
        "Turn off Desk Sound to mute the phone and desk. Tap Keyboard Feedback to adjust key clicks and haptics.",
        "Sounds & Haptics",
      ],
      [
        "Adjust the display",
        "Drag the brightness slider to adjust both screens. Turn on Night Shift to give the phone a warmer tint.",
        "Display & Brightness",
      ],
      [
        "Choose a wallpaper",
        "Pick Aurora, 1992, or a picture from Photos. Both previews update as soon as you choose.",
        "Wallpaper",
      ],
      [
        "Find system information",
        "Go to General, then About to see the model, software version and storage capacity.",
        "About",
      ],
      [
        "Use a 24-hour clock",
        "In General, tap Date & Time and turn on 24-Hour Time. The Lock Screen and Clock app follow your choice.",
      ],
    ],
  },
  {
    name: "Shortcuts",
    icon: <PhoneIcon name="shortcuts" />,
    open: "Shortcuts",
    tips: [
      [
        "Jump to a document",
        "Tap About me or Experience to read it in Files. Tap Projects to open the projects folder.",
      ],
      [
        "Check system info",
        "Tap System info to open About in Settings. Use the back arrow to explore other settings.",
      ],
    ],
  },
  {
    name: "Contacts",
    icon: <PhoneIcon name="contacts" />,
    open: "Contacts",
    tips: [
      [
        "Get in touch",
        "Tap Daniel’s email address to start a new message with the To field already filled in.",
      ],
      [
        "View a profile",
        "Tap GitHub or LinkedIn to open a profile in a new tab, or tap About Daniel to read his bio in Files.",
      ],
    ],
  },
  {
    name: "Terminal",
    icon: <DesktopIcon name="terminal" />,
    open: "Terminal",
    tips: [
      [
        "Explore the portfolio",
        "Type portfolio and press Return to browse projects and experience. Type help to see available commands.",
      ],
      [
        "Complete a command",
        "Enter the first few letters of a command or file path, then tap Tab in the row of extra keys.",
      ],
      [
        "Reuse a command",
        "Tap the up and down arrows to browse recent commands. Edit a line before pressing Return to run it again.",
      ],
    ],
  },
  {
    name: "Desk View",
    icon: <PhoneIcon name="desk" />,
    open: "Desk View",
    tips: [
      [
        "Return to the phone",
        "Tap the iPhone on the desk to pick it up. If the Lock Screen appears, swipe up from the bottom to unlock it.",
      ],
      [
        "Use the Lock Screen",
        "Tap the flashlight to light up the desk. Tap the play button on the Focus timer to start a 25-minute countdown.",
      ],
      [
        "Explore the desk",
        "Tap the lamp to change its color or switch it off. Tap the little monitor to see Echo change expression.",
      ],
    ],
  },
];

type Result = { guide: Guide; tip?: Guide["tips"][number] };
function resultsFor(query: string, desk: boolean): Result[] {
  const words = query.toLowerCase().trim().split(/\s+/);
  const match = (text: string) =>
    words.every((word) => text.toLowerCase().includes(word));
  const apps: Result[] = [],
    titles: Result[] = [],
    details: Result[] = [];
  for (const guide of [basics, ...guides]) {
    if (guide.open === "Desk View" && !desk) continue;
    if (match(guide.name)) {
      apps.push({ guide });
      continue;
    }
    const title = guide.tips.find(([heading]) =>
      match(guide.name + " " + heading),
    );
    if (title) titles.push({ guide, tip: title });
    else {
      const tip = guide.tips.find(([heading, body]) =>
        match([guide.name, heading, body].join(" ")),
      );
      if (tip) details.push({ guide, tip });
    }
  }
  return [...apps, ...titles, ...details];
}

export function PhoneHelp({
  controls,
  canSwitch,
  onOpen,
  onClose,
}: {
  controls: PhoneControls;
  canSwitch: boolean;
  onOpen: (target: Destination) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [selection, select] = useState<Result>();
  const [returning, setReturning] = useState(false);
  const sheet = useRef<HTMLElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const scrollTop = useRef(0);
  const gesture = useRef<{ x: number; y: number; down: boolean } | null>(null);
  const results = resultsFor(query, !!controls.desk);
  const guide = returning ? undefined : selection?.guide;
  useHelpDismissal(onClose);

  useLayoutEffect(() => {
    const list = scroll.current!;
    if (!guide && returning) {
      list.scrollTop = scrollTop.current;
      list
        .querySelector<HTMLButtonElement>('[data-selected="true"]')
        ?.focus({ preventScroll: true });
    } else {
      const match = list.querySelector<HTMLElement>('[data-match="true"]');
      list.scrollTop = match
        ? match.offsetTop - (title.current?.offsetHeight ?? 0)
        : 0;
      sheet.current?.focus({ preventScroll: true });
    }
  }, [guide, returning]);

  function open(item: Result) {
    scrollTop.current = scroll.current?.scrollTop ?? 0;
    setReturning(false);
    select(item);
  }
  function back() {
    setReturning(true);
  }

  return (
    <div
      className={styles.shade}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={sheet}
        tabIndex={-1}
        className={styles.sheet}
        data-searching={searching && !guide}
        role="dialog"
        aria-modal="true"
        aria-label="iPhone Help"
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key !== "Tab") return;
          const buttons = e.currentTarget.querySelectorAll<HTMLElement>(
            "button:enabled, input",
          );
          const first = buttons[0],
            last = buttons[buttons.length - 1];
          if (
            e.shiftKey &&
            (e.target === first || e.target === e.currentTarget)
          ) {
            e.preventDefault();
            last?.focus();
          } else if (!e.shiftKey && e.target === last) {
            e.preventDefault();
            first?.focus();
          }
        }}
        onPointerDown={(e) => {
          const target = e.target as Element;
          if (target.closest("button, input")) return;
          const down = !!target.closest("header");
          if (
            !down &&
            (!guide ||
              e.clientX - e.currentTarget.getBoundingClientRect().left > 28)
          )
            return;
          gesture.current = { x: e.clientX, y: e.clientY, down };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (gesture.current?.down)
            e.currentTarget.style.setProperty(
              "--pull",
              Math.max(0, e.clientY - gesture.current.y) + "px",
            );
        }}
        onPointerCancel={(e) => {
          gesture.current = null;
          e.currentTarget.style.removeProperty("--pull");
        }}
        onPointerUp={(e) => {
          const from = gesture.current;
          gesture.current = null;
          e.currentTarget.style.removeProperty("--pull");
          if (!from) return;
          if (from.down && e.clientY - from.y > 65) onClose();
          else if (
            !from.down &&
            e.clientX - from.x > 60 &&
            Math.abs(e.clientY - from.y) < 48
          )
            back();
        }}
      >
        <header className={styles.bar}>
          {guide && (
            <button aria-label="Back to iPhone Help" onClick={back}>
              <PhoneGlyph name="chevron.left" size={20} />
            </button>
          )}
          <h1>iPhone Help</h1>
          <button
            className={styles.done}
            aria-label="Close Help"
            onClick={onClose}
          >
            Done
          </button>
        </header>
        {!guide && (
          <div className={styles.search}>
            <label>
              <PhoneGlyph name="magnifyingglass" size={19} />
              <input
                type="search"
                placeholder="Search Help"
                aria-label="Search Help"
                autoComplete="off"
                value={query}
                onFocus={() => {
                  setSearching(true);
                  if (scroll.current) scroll.current.scrollTop = 0;
                }}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (scroll.current) scroll.current.scrollTop = 0;
                }}
                onKeyDown={(e) => {
                  if (
                    query.trim() &&
                    e.key === "Enter" &&
                    !e.nativeEvent.isComposing &&
                    results[0]
                  )
                    open(results[0]);
                }}
              />
            </label>
            {searching && (
              <button
                onClick={() => {
                  setQuery("");
                  setSearching(false);
                  if (scroll.current) scroll.current.scrollTop = 0;
                }}
              >
                Cancel
              </button>
            )}
          </div>
        )}
        <div
          className={styles.scroll}
          key={guide?.name ?? "index"}
          data-back={returning}
          ref={scroll}
        >
          {guide ? (
            <article>
              <div className={styles.title} ref={title}>
                <h2>
                  <span className={styles.icon}>{guide.icon}</span>
                  {guide.name}
                </h2>
                {canSwitch && guide !== basics && (
                  <button
                    aria-label={"Open " + guide.name}
                    onClick={() => onOpen(guide.open)}
                  >
                    Open
                  </button>
                )}
              </div>
              {guide.tips.map(([title, body, setting]) => (
                <div
                  className={styles.tip}
                  key={title}
                  data-match={title === selection?.tip?.[0]}
                >
                  <h3>{title}</h3>
                  <p>{body}</p>
                  {canSwitch && setting && (
                    <button onClick={() => onOpen(setting)}>
                      Open {setting}{" "}
                      <PhoneGlyph name="chevron.right" size={13} />
                    </button>
                  )}
                </div>
              ))}
              {canSwitch && guide === basics && (
                <button
                  className={styles.home}
                  onClick={() => onOpen("Home Screen")}
                >
                  Go to Home Screen
                </button>
              )}
            </article>
          ) : (
            <>
              {!searching && (
                <button
                  className={styles.cover}
                  aria-label={basics.name}
                  data-selected={selection?.guide === basics}
                  onClick={() => open({ guide: basics })}
                >
                  <strong>{basics.name}</strong>
                  <span>
                    See tips <PhoneGlyph name="chevron.right" size={12} />
                  </span>
                  <div className={styles.preview}>
                    <PhonePreview controls={controls} />
                  </div>
                </button>
              )}
              <h2 className={styles.heading}>
                {query.trim() ? "Search Results" : "Apps & Features"}
              </h2>
              <nav
                aria-label="Help topics"
                className={styles.topics}
                onMouseDown={(event) => {
                  // Keep the keyboard from moving a scrolled result before the tap lands.
                  if (searching) event.preventDefault();
                }}
              >
                {results.map(
                  (item) =>
                    (searching || item.guide !== basics) && (
                      <button
                        key={item.guide.name}
                        data-selected={selection?.guide === item.guide}
                        onClick={() => open(item)}
                      >
                        <span className={styles.icon}>{item.guide.icon}</span>
                        <span>
                          {item.tip?.[0] ?? item.guide.name}
                          {item.tip && <small>{item.guide.name}</small>}
                        </span>
                        <PhoneGlyph
                          name="chevron.right"
                          size={15}
                          className={styles.arrow}
                        />
                      </button>
                    ),
                )}
              </nav>
              {!results.length && (
                <div className={styles.empty} role="status">
                  <PhoneGlyph name="magnifyingglass" size={36} />
                  <h3>No Results</h3>
                  <p>Try an app name or a word like “alarm” or “wallpaper”.</p>
                </div>
              )}
            </>
          )}
        </div>
        {!guide && <PhoneKeyboard />}
        <button
          className={styles.handle}
          aria-label="Dismiss iPhone Help"
          onClick={onClose}
          onPointerDown={(event) =>
            event.currentTarget.setPointerCapture(event.pointerId)
          }
          onPointerUp={(event) => {
            if (
              event.clientY <
              event.currentTarget.getBoundingClientRect().top - 12
            )
              onClose();
          }}
        />
      </section>
    </div>
  );
}
