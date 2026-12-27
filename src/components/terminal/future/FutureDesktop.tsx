"use client";

import {
  useContext,
  type CSSProperties,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  getFileContent,
  getParentPath,
  navigateToPath,
} from "@/lib/terminal/file-system";
import { TERMINAL_CONFIG, writeFile } from "@/lib/terminal/storage";
import type { FileSystemNode } from "@/lib/terminal/types";
import { focusShell, virtualKeyboard } from "../scene/input";
import { Finder, home, chronos, projects } from "./Finder";
import { DesktopWindow, type App } from "./DesktopWindow";
import { DesktopIcon } from "./DesktopIcons";
import { MacMenuBar } from "./MacMenuBar";
import { MacPanel, type Panel } from "./MacPanel";
import { MacContext, menuShortcut, type AppMenu, type MenuItem } from "./mac";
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

const apps = ["Finder", "Notes", "Terminal"] as const;
const titles = { Finder: "Finder", Notes: "Notes", Terminal: "guest — zsh" };
const postcard = home + "/postcard.txt";

const terminalKeys = [
  ["Escape", "esc"],
  ["Tab", "tab"],
  ["c", "⌃C"],
  ["ArrowLeft", "←"],
  ["ArrowUp", "↑"],
  ["ArrowDown", "↓"],
  ["ArrowRight", "→"],
] as const;

function Notes({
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

function DesktopItems({ browse }: { browse?: (path: string) => void }) {
  return (
    <div className={styles.shortcuts} inert={!browse}>
      <button onClick={() => browse?.(projects)}>
        <DesktopIcon name="developerFolder" />
        Projects
      </button>
      <button onClick={() => browse?.(home + "/about/README.md")}>
        <DesktopIcon name="document" />
        About me
      </button>
      <button onClick={() => browse?.(chronos)}>
        <DesktopIcon name="drive" />
        Chronos
      </button>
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
    if (panel && !phone) {
      desktop.current
        ?.querySelector<HTMLElement>('[role="dialog"]')
        ?.focus({ preventScroll: true });
    } else if (active === "Terminal") focusTerminal();
    // An app icon or closing dialog can disappear with keyboard focus.
    // Keep Escape and Tab inside the current device.
    else if (document.activeElement === document.body)
      desktop.current?.focus({ preventScroll: true });
  }, [active, busy, panel, windows, phone, fullScreen]);

  function open(app: App) {
    if (busy && app !== "Terminal" && !(phone && editing)) return;
    if (phone) {
      setPhoneApp(app);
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
    requestAnimationFrame(() => finderSearch.current?.select());
  }
  const fileItems: MenuItem[] = term
    ? [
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
      ]
    : finder
      ? [
          {
            label: "New Finder Window",
            shortcut: "⌘N",
            run: () => browse(home),
          },
          {
            label: "Get Info",
            shortcut: "⌘I",
            run: () => setPanel("Get Info"),
            disabled: !active,
          },
          { label: "Find…", shortcut: "⌘F", run: find, divider: true },
        ]
      : [
          {
            label: "Show in Finder",
            run: () => browse(postcard),
            disabled: !navigateToPath(fileSystem, postcard),
          },
          {
            label: "Export as Plain Text…",
            run: () => {
              const text = getFileContent(fileSystem, postcard);
              const link = document.createElement("a");
              link.href = URL.createObjectURL(
                new Blob([typeof text === "string" ? text : ""], {
                  type: "text/plain",
                }),
              );
              link.download = "postcard.txt";
              link.click();
              window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
            },
          },
        ];
  const viewItems: MenuItem[] = finder
    ? [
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
      ]
    : [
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
  // Preserve native text selection and the browser's undo stack while choosing
  // commands from the menu bar. Only a deliberate Paste reads the clipboard.
  function edit(action: string) {
    const window = desktop.current?.querySelector<HTMLElement>(
      'section[data-active="true"]',
    );
    if (!window) return;
    const field = window.querySelector<HTMLInputElement | HTMLTextAreaElement>(
      "textarea, input",
    );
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
      disabled: !hasWindow || finder,
    },
    {
      label: "Redo",
      shortcut: "⇧⌘Z",
      run: () => edit("redo"),
      disabled: !hasWindow || finder,
    },
    {
      label: "Cut",
      shortcut: "⌘X",
      divider: true,
      run: () => edit("cut"),
      disabled: !hasWindow || finder,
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
      disabled: !hasWindow || finder,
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
          run: () => setPanel("System Settings"),
        },
        {
          label: "Time Machine…",
          run: () => run("timetravel"),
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
            label: titles[app],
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
    <div
      className={styles.desktop}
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
              "--note-size": noteSize + "px",
            } as CSSProperties)
          : undefined
      }
      onKeyDownCapture={(event) => {
        if (panel && !phone) return;
        if (
          !phone &&
          !busy &&
          event.metaKey &&
          !(event.target as Element).closest("nav")
        ) {
          menuShortcut(event.nativeEvent, menus);
          return;
        }
        if (phone && active && event.key === "Escape" && !busy) {
          event.preventDefault();
          event.stopPropagation();
          goHome();
        } else if (!phone && event.key === "Escape" && fullScreen && !busy) {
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
      <div inert={!phone && !!panel}>
        {phone && (
          <PhoneHome
            controls={phone}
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
          <MacMenuBar menus={menus} night={night} onNight={setNight} />
        )}

        <div
          className={styles.workspace}
          onPointerDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !busy &&
              !phone &&
              !fullScreen
            )
              setDesktopFront(true);
          }}
        >
          {!phone && <DesktopItems browse={busy ? undefined : browse} />}
          {apps.map((app) => (
            <DesktopWindow
              key={app}
              app={app}
              title={titles[app]}
              layer={phone ? (active === app ? 0 : -1) : visible.indexOf(app)}
              phone={!!phone}
              onHome={goHome}
              onKeyboard={phone?.keyboard}
              active={active === app}
              locked={busy}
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
                />
              ) : (
                <Notes
                  fileSystem={fileSystem}
                  active={active === "Notes" && (!panel || !!phone)}
                />
              )}
            </DesktopWindow>
          ))}
        </div>

        <span id="safari-description" hidden>
          Open the portfolio in a new tab
        </span>
        <div className={styles.dock} role="group" aria-label="Dock">
          <button
            aria-label="Finder"
            disabled={busy}
            data-running={
              visible.includes("Finder") || minimized.includes("Finder")
            }
            onClick={() => open("Finder")}
          >
            <DesktopIcon name="finder" />
          </button>
          <a
            href="/portfolio"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Safari"
            aria-describedby="safari-description"
          >
            <DesktopIcon name="safari" />
          </a>
          <button
            aria-label="Notes"
            disabled={busy}
            data-running={
              visible.includes("Notes") || minimized.includes("Notes")
            }
            onClick={() => open("Notes")}
          >
            <DesktopIcon name="notes" />
          </button>
          <button
            aria-label="Terminal"
            onMouseDown={(event) => event.preventDefault()}
            data-running={
              visible.includes("Terminal") || minimized.includes("Terminal")
            }
            onClick={() => open("Terminal")}
          >
            <DesktopIcon name="terminal" />
          </button>
          <hr />
          <button
            aria-label="Time Machine"
            disabled={busy}
            onClick={() => run("timetravel")}
          >
            <DesktopIcon name="timeMachine" />
          </button>
        </div>
      </div>
      {panel && !phone && (
        <MacPanel
          panel={panel}
          node={node}
          path={path}
          currentPath={currentPath}
          night={night}
          onNight={setNight}
          onClose={() => setPanel(undefined)}
        />
      )}
    </div>
  );
}
