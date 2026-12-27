"use client";

import { useEffect, useRef, useState } from "react";
import { DesktopIcon, MacSymbol, PhoneIcon } from "./DesktopIcons";
import styles from "./MacHelp.module.css";

function helpTopics(phone: boolean) {
  return [
    {
      topic: "Mac",
      name: phone ? "iPhone" : "Mac",
      title: phone ? "Get to know your iPhone" : "Get to know your Mac",
      icon: <MacSymbol name="apple" />,
      tips: phone
        ? [
            [
              "Explore the portfolio",
              "Open Files and tap Projects or About. Safari opens the full website in a new tab.",
            ],
            [
              "Switch apps",
              "Swipe up from the home bar to return to the Home Screen. Tap Search to find an app.",
            ],
            [
              "Customize your iPhone",
              "Open Photos to change the wallpaper, or tap the Dynamic Island to set a focus timer.",
            ],
          ]
        : [
            [
              "Explore the portfolio",
              "Open Projects or About me on the desktop. For the full website, click Safari in the Dock.",
            ],
            [
              "Arrange your windows",
              "Drag a title bar to move a window. Click the red button to close it, yellow to minimize it, or green to zoom.",
            ],
            [
              "Switch apps",
              "Click an app in the Dock to open it or bring its window back. A dot below the icon means the app is running.",
            ],
          ],
    },
    {
      topic: "Finder",
      name: phone ? "Files" : "Finder",
      title: "Find and open files",
      icon: phone ? <PhoneIcon name="files" /> : <DesktopIcon name="finder" />,
      tips: [
        [
          "Browse a folder",
          phone
            ? "Choose Browse, Projects, or About in the tab bar. Tap a folder or document to open it."
            : "Choose Home, Projects, or About in the sidebar. Click a folder to open it or a document to read it.",
        ],
        [
          "Search by name",
          "Type in the search field to narrow down the current folder. Select the eye button to include hidden files.",
        ],
        [
          "Go up a level",
          "Use the arrow in the toolbar to see the folder that contains the current item.",
        ],
      ],
    },
    {
      topic: "Notes",
      name: "Notes",
      title: "Write a postcard",
      icon: <DesktopIcon name="notes" />,
      tips: [
        [
          "Start writing",
          "Open Notes from the Dock, then type in the space below the title. Notes saves your changes as you type.",
        ],
        [
          phone ? "Read it in Files" : "Read it in Finder",
          phone
            ? "Open Files, tap Browse, then open postcard.txt to see your message."
            : "Choose Home in the Finder sidebar, then open postcard.txt to see your message.",
        ],
        [
          "Edit your message",
          "Return to Notes to pick up where you left off. To start over, select the text and delete it.",
        ],
      ],
    },
    {
      topic: "Terminal",
      name: "Terminal",
      title: "Use Terminal",
      icon: <DesktopIcon name="terminal" />,
      tips: [
        [
          "Explore from the prompt",
          "Type portfolio and press Return to browse projects and experience. Type help for a list of commands.",
        ],
        [
          "Complete a command",
          "Type the first few letters of a command or file path, then press Tab to complete it.",
        ],
        [
          "Recall a previous command",
          "Use the Up and Down Arrow keys to browse your history. Press Control-R to search it.",
        ],
      ],
    },
    {
      topic: "Desk",
      name: "Desk",
      title: "Explore your desk",
      icon: <PhoneIcon name="desk" />,
      tips: [
        [
          "Change your view",
          phone
            ? "Open Desk View on the Home Screen. Swipe up on the phone to return."
            : "Press F2 or click the laptop trackpad to switch between the screen and the whole desk.",
        ],
        [
          "Use the iPhone",
          phone
            ? "Tap the timer, flashlight or camera on the Lock Screen to use the shortcut."
            : "Click the clock for a closer look. Try the Focus timer or flashlight on the Lock Screen, or swipe up to unlock.",
        ],
        [
          "Set the mood",
          "Click the lamp to change its color or turn it off. Click the little monitor beside it to see Echo change expression.",
        ],
      ],
    },
  ] as const;
}

export type HelpTopic = ReturnType<typeof helpTopics>[number]["topic"];

export function MacHelp({
  topic,
  phone = false,
  onClose,
}: {
  topic: HelpTopic;
  phone?: boolean;
  onClose: () => void;
}) {
  const guides = helpTopics(phone);
  const title = phone ? "iPhone Help" : "Mac Help";
  const [selected, setSelected] = useState(topic);
  const [search, setSearch] = useState("");
  const close = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const page = useRef<HTMLElement>(null);
  const query = search.trim().toLowerCase();
  const matches = guides.filter(({ title, tips, name }) =>
    [name, title, ...tips.flat()].some((text) =>
      text.toLowerCase().includes(query),
    ),
  );
  const guide = query
    ? (matches.find((item) => item.name.toLowerCase().startsWith(query)) ??
      matches[0])
    : guides.find((item) => item.topic === selected);

  useEffect(() => {
    (phone ? close : field).current?.focus({ preventScroll: true });
  }, [phone]);

  useEffect(() => {
    function dismiss(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.isComposing) return;
      if (
        event.key === "Escape" ||
        event.key === "F1" ||
        (event.ctrlKey && event.key.toLowerCase() === "h")
      ) {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) onClose();
      }
    }
    window.addEventListener("keydown", dismiss, true);
    return () => window.removeEventListener("keydown", dismiss, true);
  }, [onClose]);

  function open(next: HelpTopic) {
    setSelected(next);
    setSearch("");
  }

  return (
    <div
      className={styles.overlay}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-label={title}
        data-mobile={phone}
        aria-modal="true"
        className={styles.viewer}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key !== "Tab") return;
          const [first, last] = event.shiftKey
            ? [page.current, close.current]
            : [close.current, page.current];
          if (event.target === last) {
            event.preventDefault();
            first?.focus({ preventScroll: true });
          }
        }}
      >
        <header className={styles.toolbar}>
          <button ref={close} aria-label="Close Help" onClick={onClose}>
            {phone ? (
              "Done"
            ) : (
              <svg aria-hidden viewBox="0 0 10 10">
                <path d="m2 2 6 6m0-6L2 8" />
              </svg>
            )}
          </button>
          <strong>{title}</strong>
          <label>
            <MacSymbol name="search" />
            <input
              ref={field}
              type="search"
              aria-label="Search Help"
              placeholder="Search Help"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && guide) open(guide.topic);
              }}
            />
          </label>
        </header>
        <nav className={styles.topics} aria-label="Help topics">
          <span>{query ? "Search Results" : "Topics"}</span>
          {matches.map(({ topic, icon, name }) => (
            <button
              key={topic}
              aria-current={topic === guide?.topic}
              aria-label={name}
              title={name}
              onClick={() => open(topic)}
            >
              {icon}
              <span>{name}</span>
            </button>
          ))}
        </nav>
        <article
          key={guide?.topic}
          className={styles.page}
          ref={page}
          tabIndex={0}
          aria-live="polite"
        >
          {guide ? (
            <>
              <h2>
                {guide.icon}
                {guide.title}
              </h2>
              {guide.tips.map(([title, text]) => (
                <section key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </section>
              ))}
            </>
          ) : (
            <>
              <h2>
                <MacSymbol name="search" />
                No results
              </h2>
              <p>
                Try a different search or clear the search field to see all
                topics.
              </p>
            </>
          )}
        </article>
      </section>
    </div>
  );
}
