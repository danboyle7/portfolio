"use client";

import { useEffect, useRef, useState } from "react";
import { DesktopIcon, MacSymbol, PhoneIcon } from "./DesktopIcons";
import styles from "./MacHelp.module.css";

function helpTopics() {
  return [
    {
      topic: "Mac",
      name: "Mac",
      title: "Get to know your Mac",
      icon: <MacSymbol name="apple" />,
      tips: [
        [
          "Explore the portfolio",
          "Double-click Projects or About me on the desktop. For the full website, click Safari in the Dock.",
        ],
        [
          "Search with Spotlight",
          "Click the magnifying glass in the menu bar. Type an app or file name, select a result with the arrow keys and press Return.",
        ],
        [
          "Arrange your windows",
          "Drag the toolbar to move a window or an edge to resize it. Click the red button to close it, yellow to minimize it, or green to zoom.",
        ],
        [
          "Switch apps",
          "Click an app in the Dock to open it or bring its window back. A dot below the icon means the app is running.",
        ],
      ],
    },
    {
      topic: "Finder",
      name: "Finder",
      title: "Find and open files",
      icon: <DesktopIcon name="finder" />,
      tips: [
        [
          "Browse a folder",
          "Choose Home, Projects, or About in the sidebar. Click once to select an item, then press Space for Quick Look. Double-click to open it.",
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
          "Open Notes from the Dock and choose To my past self. Notes saves your changes as you type.",
        ],
        [
          "Read it in Finder",
          "Choose Home in the Finder sidebar, then open postcard.txt to see your message.",
        ],
        [
          "Organize other notes",
          "Click New Note or choose File > New Note. Pin a favorite, or create a folder for related notes. Finder shows these files in Home > Notes.",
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
      topic: "Mail",
      name: "Mail",
      title: "Read and write mail",
      icon: <DesktopIcon name="mail" />,
      tips: [
        [
          "Browse mailboxes",
          "Choose a mailbox, then click a message to read it. Search by sender, subject or message text.",
        ],
        [
          "Write a message",
          "Click Compose, enter an address and type your message. Save a draft to keep writing on your iPhone.",
        ],
        [
          "Save a copy",
          "Save to Sent keeps a copy in this browser. It doesn’t deliver email.",
        ],
      ],
    },
    {
      topic: "Photos",
      name: "Photos",
      title: "Explore your library",
      icon: <DesktopIcon name="photos" />,
      tips: [
        [
          "View a photo",
          "Double-click a photo to see it at full size. Use the arrow keys to browse, then press Escape to return to the grid.",
        ],
        [
          "Keep favorites",
          "Click the heart to add or remove a favorite. Your iPhone shows the same collection.",
        ],
        [
          "Search your library",
          "Enter a location, caption or date in the search field.",
        ],
      ],
    },
    {
      topic: "System Settings",
      name: "System Settings",
      title: "Personalize your Mac",
      icon: <DesktopIcon name="settings" />,
      tips: [
        [
          "Find a setting",
          "Type in Search or choose a category from the View menu. Use the arrows to revisit previous settings.",
        ],
        [
          "Choose a wallpaper",
          "Open Wallpaper and choose Day, Night, or Lake. The preview shows the wallpaper on your Mac.",
        ],
        [
          "Customize the Dock",
          "Choose Desktop & Dock to adjust icon size, magnification, and automatic hiding. Move the pointer to the bottom edge to reveal a hidden Dock.",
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
          "Press F2 or click the laptop trackpad to switch between the screen and the whole desk.",
        ],
        [
          "Use the iPhone",
          "Click the clock for a closer look. Try the Focus timer or flashlight on the Lock Screen, or swipe up to unlock.",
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

export function useHelpDismissal(onClose: () => void) {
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
}

export function MacHelp({
  topic,
  onClose,
}: {
  topic: HelpTopic;
  onClose: () => void;
}) {
  const guides = helpTopics();
  const title = "Mac Help";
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
    field.current?.focus({ preventScroll: true });
  }, []);

  useHelpDismissal(onClose);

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
            <svg aria-hidden viewBox="0 0 10 10">
              <path d="m2 2 6 6m0-6L2 8" />
            </svg>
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
