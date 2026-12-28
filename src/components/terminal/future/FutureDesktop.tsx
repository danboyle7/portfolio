"use client";

import {
  useContext,
  type CSSProperties,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { timeMachineCommand } from "@/lib/terminal/commands/easter-eggs/timemachine";
import {
  chronos,
  getFileContent,
  getFilename,
  getParentPath,
  navigateToPath,
  postcard,
} from "@/lib/terminal/file-system";
import { TERMINAL_CONFIG, writeFile } from "@/lib/terminal/storage";
import type { FileSystemNode } from "@/lib/terminal/types";
import { focusShell, virtualKeyboard } from "../scene/input";
import { Finder, home, projects } from "./Finder";
import { apps, DesktopWindow, type App } from "./DesktopWindow";
import { DesktopItems } from "./MacDesktop";
import { MacDock } from "./MacDock";
import { MacSettings, panes } from "./MacSettings";
import { MacNotes, type MacNotesHandle } from "./MacNotes";
import { MacMail, macMessages, type MacMailHandle } from "./MacMail";
import { MacPhotos, type MacPhotosHandle } from "./MacPhotos";
import { readAlbums, subscribeAlbums } from "./phoneLibrary";
import { subscribeMail } from "./phoneMailData";
import { Spotlight } from "./Spotlight";
import { MacMenuBar } from "./MacMenuBar";
import { MacPanel, type Panel } from "./MacPanel";
import {
  MacContext,
  MacPreferences,
  useMacPreferences,
  menuShortcut,
  type AppMenu,
  type MenuItem,
} from "./mac";
import type { HelpTopic } from "./MacHelp";
import { PhoneContext } from "./phone";
import { PhoneHome, type PhoneApp } from "./PhoneHome";
import styles from "./FutureDesktop.module.css";

interface FutureDesktopProps {
  children: ReactNode;
  busy: boolean;
  editing: boolean;
  onCommand: (command: string) => void;
  fileSystem: FileSystemNode;
  currentPath: string;
  onHelp: (topic: HelpTopic) => void;
  onDismiss: () => void;
}

const terminalKeys = [
  ["Escape", "esc"],
  ["Tab", "tab"],
  ["c", "⌃C"],
  ["ArrowLeft", "←"],
  ["ArrowUp", "↑"],
  ["ArrowDown", "↓"],
  ["ArrowRight", "→"],
] as const;

function PhoneNotes({
  fileSystem,
  active,
}: {
  fileSystem: FileSystemNode;
  active: boolean;
}) {
  const editor = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    if (active) editor.current?.focus({ preventScroll: true });
  }, [active]);
  const [, refresh] = useState(0);
  const [error, setError] = useState<string>();
  const text = getFileContent(fileSystem, postcard);
  return (
    <div className={styles.notes}>
      <h2>To my past self</h2>
      <textarea
        ref={editor}
        aria-label="Postcard to the past"
        placeholder="Leave a message for yourself in the old terminal…"
        value={typeof text === "string" ? text : ""}
        maxLength={TERMINAL_CONFIG.MAX_FILE_SIZE}
        onChange={(event) => {
          const result = writeFile(fileSystem, postcard, event.target.value);
          setError(result === true ? undefined : result);
          refresh((revision) => revision + 1);
        }}
      />
      {error && <footer role="alert">{error}</footer>}
    </div>
  );
}

// The laptop remains visible at the edge of the close-up. Only the active
// device owns the live windows, editor and shell.
export function LaptopBackdrop() {
  return (
    <div className={styles.desktop} inert>
      <div className={styles.workspace}>
        <DesktopItems />
      </div>
    </div>
  );
}

export function FutureDesktop({
  children,
  busy,
  editing,
  onCommand,
  fileSystem,
  onHelp,
  currentPath,
  onDismiss,
}: FutureDesktopProps) {
  const phone = useContext(PhoneContext);
  const isPhone = !!phone;
  const preferences = useMacPreferences();
  const [spotlight, showSpotlight] = useState(false);
  const [inspectedPath, inspect] = useState(home);
  const notes = useRef<MacNotesHandle>(null);
  const photos = useRef<MacPhotosHandle>(null);
  const mail = useRef<MacMailHandle>(null);
  const messages = useSyncExternalStore(subscribeMail, macMessages);
  const unread = messages.filter(
    (m) => m.box === "Inbox" && !m.trashed && m.unread,
  ).length;
  const mailTrash = messages.filter((m) => m.trashed).length;
  const photoTrash = useSyncExternalStore(
    subscribeAlbums,
    () => readAlbums().deleted.length,
  );

  const [phoneApp, setPhoneApp] = useState<PhoneApp>();
  const desktop = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const lastTarget = useRef<HTMLElement | null>(null);
  const [windows, setWindows] = useState<App[]>(["Terminal"]);
  const [minimized, setMinimized] = useState<App[]>([]);
  const [zoomed, setZoomed] = useState<App[]>([]);
  const [location, setLocation] = useState({ paths: [home], index: 0 });
  const path = location.paths[location.index]!;
  const desk = useContext(MacContext);
  const [desktopFront, setDesktopFront] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [panel, setPanel] = useState<Panel>();
  const [list, setList] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [showHidden, setShowHidden] = useState(false);
  const settingsSearch = useRef<HTMLInputElement>(null);
  const afterOpen = useRef<(() => void) | null>(null);
  const finderSearch = useRef<HTMLInputElement>(null);
  const [terminalSize, setTerminalSize] = useState(16);
  const [noteSize, setNoteSize] = useState(16);
  const [night, setNight] = useState(false);

  // A command started at the physical desk may need the shell while another
  // window is frontmost. Never leave an interactive prompt behind that window.
  const visible: App[] = busy
    ? [...windows.filter((app) => app !== "Terminal"), "Terminal"]
    : windows;
  const selected = busy && !editing ? "Terminal" : phoneApp;
  const front = desktopFront && !busy ? undefined : visible.at(-1);
  const active = phone ? selected : front;
  const foreground = front ?? "Finder";
  const title = (app: App) =>
    app === "Terminal" ? (getFilename(currentPath) || "/") + " — -zsh" : app;
  function showInfo(path: string) {
    inspect(path);
    setPanel("Get Info");
  }
  function showSettings() {
    setPanel(undefined);
    open("System Settings");
  }
  function search() {
    if (!busy) showSpotlight(true);
  }
  function showTrash(app: "Mail" | "Photos") {
    setPanel(undefined);
    open(app);
    afterOpen.current = () => (app === "Mail" ? mail : photos).current?.trash();
  }

  function focusTerminal() {
    if (!shell.current || focusShell(shell.current)) return;
    if (lastTarget.current && shell.current.contains(lastTarget.current))
      lastTarget.current.focus({ preventScroll: true });
  }

  function terminalKey(key: string) {
    focusTerminal();
    if (!shell.current) return;
    const press = virtualKeyboard(shell.current);
    if (key === "c") {
      press("ControlLeft");
      press("KeyC");
    } else press(key);
  }

  useLayoutEffect(() => {
    if (spotlight && !isPhone) return;
    if (panel && !isPhone) {
      desktop.current
        ?.querySelector<HTMLElement>(':scope > :not([inert]) [role="dialog"]')
        ?.focus({ preventScroll: true });
    } else if (active === "Terminal") focusTerminal();
    else if (
      !isPhone &&
      active === "Finder" &&
      !document.activeElement?.closest('[data-app="Finder"]')
    ) {
      desktop.current
        ?.querySelector<HTMLElement>("[data-finder-contents]")
        ?.focus({ preventScroll: true });
    }
    // An app icon or closing dialog can disappear with keyboard focus.
    // Keep Escape and Tab inside the current device.
    else if (document.activeElement === document.body)
      desktop.current?.focus({ preventScroll: true });
  }, [active, busy, panel, spotlight, windows, isPhone, fullScreen]);

  // An action from the desktop can target an app that has yet to mount.
  useLayoutEffect(() => {
    afterOpen.current?.();
    afterOpen.current = null;
  }, [windows]);

  function open(app: App) {
    if (busy && app !== "Terminal" && !(phone && editing)) return;
    if (phone) {
      if (app !== "System Settings") setPhoneApp(app);
      return;
    }
    setDesktopFront(false);
    if (app !== front) setFullScreen(false);
    setWindows((prev) => [...prev.filter((name) => name !== app), app]);
    setMinimized((prev) => prev.filter((name) => name !== app));
  }

  function goHome() {
    if (busy) onDismiss();
    setPhoneApp(undefined);
  }

  function navigate(destination: string) {
    if (destination === path) return;
    const paths = [...location.paths.slice(0, location.index + 1), destination];
    setLocation({ paths, index: paths.length - 1 });
  }

  function step(delta: number) {
    setLocation({ ...location, index: location.index + delta });
    open("Finder");
  }

  function browse(destination: string) {
    navigate(destination);
    open("Finder");
  }

  function hide(app: App, close = false) {
    setFullScreen(false);
    setWindows((prev) => prev.filter((name) => name !== app));
    if (close) {
      setZoomed((prev) => prev.filter((name) => name !== app));
      if (app === "Finder") setLocation({ paths: [home], index: 0 });
    } else setMinimized((prev) => [...prev, app]);
  }

  function zoom(app: App) {
    setZoomed((prev) =>
      prev.includes(app) ? prev.filter((name) => name !== app) : [...prev, app],
    );
  }

  function run(command: string) {
    // Preserve a suspended Vim buffer instead of dispatching a shell command into it.
    if (busy) {
      if (editing) open("Terminal");
      return;
    }
    open("Terminal");
    onCommand(command);
  }

  const finder = foreground === "Finder";
  const term = foreground === "Terminal";
  const node = navigateToPath(fileSystem, path);
  const parent = path === chronos ? home : getParentPath(path);
  const isPhotos = foreground === "Photos";
  const size = term ? terminalSize : noteSize;
  const setSize = term ? setTerminalSize : setNoteSize;
  const hasWindow = !!active && !busy;
  function restoreAll() {
    setMinimized([]);
    setWindows([...minimized, ...windows]);
    setDesktopFront(false);
  }
  function find() {
    browse(node?.type === "directory" ? path : parent);
    afterOpen.current = () => finderSearch.current?.select();
  }
  const fileItems: MenuItem[] = {
    Terminal: [
      {
        label: "Show Inspector",
        shortcut: "⌘I",
        run: () => setPanel("Inspector"),
      },
      {
        label: "Open Working Directory in Finder",
        run: () => browse(currentPath),
        disabled: busy,
      },
    ],
    Finder: [
      {
        label: "New Finder Window",
        shortcut: "⌘N",
        run: () => browse(home),
      },
      {
        label: "Get Info",
        shortcut: "⌘I",
        run: () =>
          showInfo(
            (active
              ? desktop.current?.querySelector<HTMLElement>(
                  "[data-finder-selection]",
                )?.dataset.finderSelection
              : desktop.current?.querySelector<HTMLElement>(
                  "[data-selected=true][data-path]",
                )?.dataset.path) ?? path,
          ),
      },
      { label: "Find…", shortcut: "⌘F", run: find, divider: true },
    ],
    Mail: [
      {
        label: "New Message",
        shortcut: "⌘N",
        run: () => mail.current?.compose(),
      },
      { label: "Find…", shortcut: "⌘F", run: () => mail.current?.find() },
    ],
    Photos: [
      {
        label: "Find…",
        shortcut: "⌘F",
        run: () => photos.current?.find(),
      },
    ],
    Notes: [
      {
        label: "New Note",
        shortcut: "⌘N",
        run: () => notes.current?.newNote(),
      },
      {
        label: "Find…",
        shortcut: "⌘F",
        run: () => notes.current?.find(),
      },
      {
        label: "Show in Finder",
        divider: true,
        run: () => browse(notes.current?.currentPath() ?? postcard),
      },
      {
        label: "Export as Plain Text…",
        run: () => notes.current?.exportText(),
      },
    ],
    "System Settings": [
      {
        label: "Find…",
        shortcut: "⌘F",
        run: () => settingsSearch.current?.select(),
      },
    ],
  }[foreground];
  const textSizeItems: MenuItem[] = [
    {
      label: "Bigger",
      shortcut: "⌘+",
      run: () => setSize(size + 1),
      disabled: size >= 24,
    },
    {
      label: "Smaller",
      shortcut: "⌘−",
      run: () => setSize(size - 1),
      disabled: size <= 12,
    },
    {
      label: "Actual Size",
      shortcut: "⌘0",
      run: () => setSize(16),
      disabled: size === 16,
    },
  ];
  const viewItems: MenuItem[] = {
    Finder: [
      {
        label: "as Icons",
        shortcut: "⌘1",
        checked: !list,
        run: () => {
          setList(false);
          open("Finder");
        },
      },
      {
        label: "as List",
        shortcut: "⌘2",
        checked: list,
        run: () => {
          setList(true);
          open("Finder");
        },
      },
      {
        label: sidebar ? "Hide Sidebar" : "Show Sidebar",
        shortcut: "⌃⌘S",
        divider: true,
        run: () => {
          setSidebar(!sidebar);
          open("Finder");
        },
      },
      {
        label: showHidden ? "Hide Hidden Files" : "Show Hidden Files",
        shortcut: "⇧⌘.",
        run: () => {
          setShowHidden(!showHidden);
          open("Finder");
        },
      },
    ],
    Photos: [
      {
        label: "Library",
        shortcut: "⌘1",
        run: () => photos.current?.library(),
      },
      {
        label: "Favorites",
        shortcut: "⌘2",
        run: () => photos.current?.favorites(),
      },
      { label: "Recently Deleted", run: () => photos.current?.trash() },
    ],
    Mail: [{ label: "Show Trash", run: () => mail.current?.trash() }],
    "System Settings": panes.map((page) => ({
      label: page,
      checked: preferences.page === page,
      run: () => preferences.change({ page }),
    })),
    Notes: textSizeItems,
    Terminal: textSizeItems,
  }[foreground];
  // Preserve native text selection and the browser's undo stack while choosing
  // commands from the menu bar. Only a deliberate Paste reads the clipboard.
  function edit(action: string) {
    const window = desktop.current?.querySelector<HTMLElement>(
      'section[data-active="true"]',
    );
    if (!window) return;
    const field =
      window.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        "input:focus, textarea:focus",
      ) ??
      window.querySelector("textarea") ??
      window.querySelector("input");
    if (action === "selectAll" && (!field || (finder && !field.value))) {
      const range = document.createRange();
      range.selectNodeContents(window.querySelector("article") ?? window);
      const selection = document.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      return;
    }
    if (action !== "copy" || !document.getSelection()?.toString())
      field?.focus({ preventScroll: true });
    if (action === "selectAll") field?.select();
    else if (action === "paste" && field) {
      void navigator.clipboard
        ?.readText()
        .then((text) => {
          if (field === document.activeElement)
            document.execCommand("insertText", false, text);
        })
        .catch(() => field.focus());
    } else document.execCommand(action);
  }
  const editItems: MenuItem[] = [
    {
      label: "Undo",
      shortcut: "⌘Z",
      run: () => edit("undo"),
      disabled: !hasWindow || finder || isPhotos,
    },
    {
      label: "Redo",
      shortcut: "⇧⌘Z",
      run: () => edit("redo"),
      disabled: !hasWindow || finder || isPhotos,
    },
    {
      label: "Cut",
      shortcut: "⌘X",
      divider: true,
      run: () => edit("cut"),
      disabled: !hasWindow || finder || isPhotos,
    },
    {
      label: "Copy",
      shortcut: "⌘C",
      run: () => edit("copy"),
      disabled: !hasWindow,
    },
    {
      label: "Paste",
      shortcut: "⌘V",
      run: () => edit("paste"),
      disabled: !hasWindow || finder || isPhotos,
    },
    {
      label: "Select All",
      shortcut: "⌘A",
      run: () => edit("selectAll"),
      disabled: !hasWindow,
    },
  ];

  const menus: AppMenu[] = [
    {
      name: "Apple",
      items: [
        { label: "About This Mac", run: () => setPanel("About This Mac") },
        {
          label: "System Settings…",
          divider: true,
          run: showSettings,
          disabled: busy,
        },
        {
          label: "Time Machine…",
          run: () => run(timeMachineCommand.name),
          disabled: busy,
        },
        {
          label: "Sleep",
          divider: true,
          run: () => desk?.act("power"),
          disabled: !desk?.ready || busy,
        },
      ],
    },
    {
      name: foreground,
      items: [
        {
          label: "About " + foreground,
          run: () => setPanel(`About ${foreground}`),
        },
        {
          label: "Hide " + foreground,
          shortcut: "⌘H",
          divider: true,
          run: () => hide(foreground),
          disabled: !hasWindow,
        },
        {
          label: "Hide Others",
          shortcut: "⌥⌘H",
          disabled: busy || windows.every((app) => app === foreground),
          run: () => {
            setMinimized([
              ...minimized,
              ...windows.filter((app) => app !== foreground),
            ]);
            setWindows(windows.filter((app) => app === foreground));
          },
        },
        {
          label: "Show All",
          disabled: busy || !minimized.length,
          run: restoreAll,
        },
        ...(finder
          ? []
          : [
              {
                label: "Quit " + foreground,
                shortcut: "⌘Q",
                divider: true,
                run: () => hide(foreground, true),
                disabled: busy,
              },
            ]),
      ],
    },
    {
      name: term ? "Shell" : "File",
      items: [
        ...fileItems,
        {
          label: "Close Window",
          shortcut: "⌘W",
          divider: true,
          run: () => hide(foreground, true),
          disabled: !hasWindow,
        },
      ],
    },
    {
      name: "Edit",
      items: [
        ...editItems,
        ...(term
          ? [
              {
                label: "Clear Screen",
                shortcut: "⌘K",
                divider: true,
                run: () => run("clear"),
                disabled: busy,
              },
            ]
          : []),
      ],
    },
    {
      name: "View",
      items: [
        ...viewItems,
        {
          label: fullScreen ? "Exit Full Screen" : "Enter Full Screen",
          shortcut: "⌃⌘F",
          divider: true,
          disabled: !hasWindow,
          run: () => setFullScreen(!fullScreen),
        },
      ],
    },
    ...(finder
      ? [
          {
            name: "Go",
            items: [
              {
                label: "Back",
                shortcut: "⌘[",
                disabled: location.index === 0,
                run: () => step(-1),
              },
              {
                label: "Forward",
                shortcut: "⌘]",
                disabled: location.index === location.paths.length - 1,
                run: () => step(1),
              },
              {
                label: "Enclosing Folder",
                shortcut: "⌘↑",
                disabled: path === home || path === "/",
                run: () => browse(parent),
              },
              {
                label: "Home",
                shortcut: "⇧⌘H",
                divider: true,
                run: () => browse(home),
              },
              { label: "Projects", run: () => browse(projects) },
              {
                label: "Experience",
                run: () => browse(home + "/experience/EXPERIENCE.md"),
              },
              {
                label: "About Me",
                run: () => browse(home + "/about/README.md"),
              },
              { label: "Chronos", run: () => browse(chronos) },
            ],
          },
        ]
      : []),
    {
      name: "Window",
      items: [
        {
          label: "Minimize",
          shortcut: "⌘M",
          disabled: !hasWindow || fullScreen,
          run: () => hide(foreground),
        },
        {
          label: "Zoom",
          disabled: !hasWindow || fullScreen,
          run: () => zoom(foreground),
        },
        {
          label: "Bring All to Front",
          divider: true,
          disabled: busy || !minimized.length,
          run: restoreAll,
        },
        {
          label: "Show Desktop",
          disabled: busy || !windows.length,
          run: () => {
            setMinimized([...minimized, ...windows]);
            setWindows([]);
            setFullScreen(false);
          },
        },
        ...apps
          .filter((app) => visible.includes(app) || minimized.includes(app))
          .map((app, i) => ({
            label: title(app),
            checked: active === app,
            divider: i === 0,
            disabled: busy && app !== "Terminal",
            run: () => open(app),
          })),
      ],
    },
    {
      name: "Help",
      items: [
        { label: foreground + " Help", run: () => onHelp(foreground) },
        { label: "Mac Help", shortcut: "F1", run: () => onHelp("Mac") },
        {
          label: "Explore Your Desk",
          divider: true,
          run: () => onHelp("Desk"),
        },
      ],
    },
  ];

  return (
    <MacPreferences.Provider value={preferences}>
      <div
        className={styles.desktop}
        data-lake={preferences.lake}
        data-show-desktop={preferences.showDesktop}
        data-auto-hide={preferences.autoHideDock}
        ref={desktop}
        tabIndex={-1}
        data-night={night}
        data-ios={!!phone}
        data-active-app={phone ? active : undefined}
        data-full={fullScreen && !phone}
        style={
          !phone
            ? ({
                "--shell-size": terminalSize + "px",
                "--dock-size": preferences.dockSize + "px",
                "--note-size": noteSize + "px",
              } as CSSProperties)
            : undefined
        }
        onKeyDownCapture={(event) => {
          if (phone?.closeHelp || (panel && !phone)) return;
          if (!phone && !busy && event.metaKey && event.code === "Space") {
            event.preventDefault();
            event.stopPropagation();
            showSpotlight(!spotlight);
            return;
          }
          if (!phone && spotlight) return;
          if (
            !phone &&
            !busy &&
            event.metaKey &&
            !(event.target as Element).closest('nav[aria-label="Menu bar"]')
          ) {
            menuShortcut(event.nativeEvent, menus);
            return;
          }
          if (phone && active && event.key === "Escape" && !busy) {
            event.preventDefault();
            event.stopPropagation();
            goHome();
          } else if (
            !phone &&
            event.key === "Escape" &&
            fullScreen &&
            !busy &&
            !(event.target as Element).closest(
              '[role="dialog"], [role="alertdialog"], [data-viewing-photo=true], input[type="search"]',
            )
          ) {
            event.preventDefault();
            event.stopPropagation();
            setFullScreen(false);
          } else if (
            event.key === "Escape" &&
            busy &&
            !shell.current?.contains(event.target as Node)
          ) {
            event.preventDefault();
            event.stopPropagation();
            focusTerminal();
          }
        }}
      >
        <div inert={!phone && (!!panel || spotlight)}>
          {phone && (
            <PhoneHome
              controls={phone}
              canSwitch={!busy || editing}
              active={selected}
              onSelect={(app) => {
                if (app === "Finder" || app === "Notes" || app === "Terminal")
                  open(app);
                else setPhoneApp(app);
              }}
              onHome={goHome}
              onBrowse={browse}
              onRun={run}
              onHelp={() => onHelp("Mac")}
            />
          )}
          {!phone && (
            <MacMenuBar
              menus={menus}
              night={night}
              onNight={setNight}
              onSettings={showSettings}
              onSpotlight={search}
            />
          )}

          <div className={styles.workspace} inert={!!phone?.closeHelp}>
            <DesktopItems
              active={!phone && (desktopFront || !active)}
              visible={!phone && preferences.showDesktop}
              activate={() => {
                setDesktopFront(true);
                desktop.current?.focus({ preventScroll: true });
              }}
              browse={busy || phone ? undefined : browse}
              info={showInfo}
              search={search}
              wallpaper={() => {
                preferences.change({ page: "Wallpaper" });
                showSettings();
              }}
              settings={() => {
                preferences.change({ page: "Desktop & Dock" });
                showSettings();
              }}
            />
            {apps.map((app) => {
              const running = visible.includes(app) || minimized.includes(app);
              if (app !== "Terminal" && !running && !phone) return null;
              if (
                phone &&
                (app === "Mail" ||
                  app === "Photos" ||
                  app === "System Settings")
              )
                return null;
              const focused =
                active === app && (isPhone || (!panel && !spotlight));
              return (
                <DesktopWindow
                  key={app}
                  app={app}
                  title={title(app)}
                  layer={
                    phone ? (active === app ? 0 : -1) : visible.indexOf(app)
                  }
                  phone={!!phone}
                  onHome={goHome}
                  onKeyboard={phone?.keyboard}
                  active={active === app}
                  locked={busy}
                  minimized={
                    !phone && minimized.includes(app) && !visible.includes(app)
                  }
                  onFocus={() => {
                    if (active !== app) open(app);
                  }}
                  onHide={(close) => hide(app, close)}
                  zoomed={zoomed.includes(app)}
                  onZoom={() => (fullScreen ? setFullScreen(false) : zoom(app))}
                >
                  {app === "Terminal" ? (
                    <div
                      ref={shell}
                      data-shell-window
                      className={styles.shell}
                      onFocusCapture={(event) => {
                        lastTarget.current = event.target;
                      }}
                      onMouseUp={() => {
                        if (!window.getSelection()?.toString()) focusTerminal();
                      }}
                    >
                      <div className={styles.viewport}>{children}</div>
                      {phone && (
                        <div
                          className={styles.keys}
                          role="toolbar"
                          aria-label="Terminal keys"
                        >
                          {terminalKeys.map(([key, label]) => (
                            <button
                              key={key}
                              type="button"
                              aria-label={key === "c" ? "Control C" : key}
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => terminalKey(key)}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : app === "Finder" ? (
                    <Finder
                      key={path}
                      mobile={!!phone}
                      onHome={goHome}
                      fileSystem={fileSystem}
                      path={path}
                      onNavigate={navigate}
                      list={list}
                      sidebar={sidebar}
                      hiddenFiles={phone ? undefined : showHidden}
                      onHiddenFiles={phone ? undefined : setShowHidden}
                      searchRef={finderSearch}
                      onBack={location.index > 0 ? () => step(-1) : undefined}
                      onForward={
                        location.index < location.paths.length - 1
                          ? () => step(1)
                          : undefined
                      }
                      onList={setList}
                      onInfo={showInfo}
                    />
                  ) : app === "Mail" ? (
                    <MacMail ref={mail} active={focused} />
                  ) : app === "Photos" ? (
                    <MacPhotos ref={photos} active={focused} />
                  ) : app === "System Settings" ? (
                    <MacSettings
                      active={focused}
                      night={night}
                      onNight={setNight}
                      searchRef={settingsSearch}
                      onClose={() => hide(app, true)}
                    />
                  ) : phone ? (
                    <PhoneNotes fileSystem={fileSystem} active={focused} />
                  ) : (
                    <MacNotes
                      ref={notes}
                      fileSystem={fileSystem}
                      active={focused}
                    />
                  )}
                </DesktopWindow>
              );
            })}
          </div>

          <span id="safari-description" hidden>
            Open the portfolio in a new tab
          </span>
          {!phone && !fullScreen && (
            <MacDock
              open={open}
              running={visible}
              minimized={minimized}
              busy={busy}
              onTravel={() => run(timeMachineCommand.name)}
              onTrash={() => setPanel("Trash")}
              unread={unread}
              trashed={mailTrash + photoTrash}
            />
          )}
        </div>
        {spotlight && !phone && (
          <Spotlight
            open={open}
            browse={browse}
            fileSystem={fileSystem}
            close={() => showSpotlight(false)}
          />
        )}
        {panel && !phone && (
          <MacPanel
            panel={panel}
            node={navigateToPath(fileSystem, inspectedPath)}
            path={inspectedPath}
            trash={{ mail: mailTrash, photos: photoTrash, open: showTrash }}
            onSettings={showSettings}
            currentPath={currentPath}
            night={night}
            onClose={() => setPanel(undefined)}
          />
        )}
      </div>
    </MacPreferences.Provider>
  );
}
