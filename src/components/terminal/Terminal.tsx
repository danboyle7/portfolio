"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import type { Era, TerminalLine, TerminalState } from "@/lib/terminal/types";
import { createFileSystem, navigateToPath } from "@/lib/terminal/file-system";
import { executeCommand } from "@/lib/terminal/commands";
import { createLine, generateId, resolvePath } from "@/lib/terminal/utils";
import { initializeContent } from "@/lib/terminal/content-loader";
import { TerminalInput } from "./TerminalInput";
import { TerminalOutput, CommandLine } from "./TerminalOutput";
import { BootSequence } from "./BootSequence";
import { CRTEffect, GlitchEffect } from "./CRTEffect";
import { MatrixRain } from "./MatrixRain";
import { TerminalHeader } from "./TerminalHeader";
import { InteractiveBlog } from "./InteractiveBlog";
import { SnakeGame } from "./SnakeGame";
import { InteractiveEcho } from "./InteractiveEcho";
import { InteractivePortfolio } from "./InteractivePortfolio";
import { PortfolioHub } from "./PortfolioHub";
import { SHORTCUTS, WelcomeMessage } from "./WelcomeMessage";
import { ComputerBackground, type DeskHandle } from "./ComputerBackground";
import { phoneViewport, usePhoneLayout, type DeviceView } from "./future/phone";
import { FutureDesktop } from "./future/FutureDesktop";
import type { HelpTopic } from "./future/MacHelp";
import { TimeTravel } from "./TimeTravel";
import styles from "./ComputerBackground.module.css";
import { ContactApp } from "./ContactApp";
import { SkillsSection } from "./SkillsSection";
import { EducationSection } from "./EducationSection";
import { HobbiesSection } from "./HobbiesSection";
import { SteamLocomotive } from "./SteamLocomotive";
import { VimEditor } from "./VimEditor";
import { VERSION } from "@/lib/version";
import type { InteractiveMode, VimModeData } from "@/lib/terminal/types";
import {
  applyUserFilesToFileSystem,
  writeFile,
  clearCommandHistory,
  clearUserFiles,
  removeUserFilesFromFileSystem,
} from "@/lib/terminal/storage";

// Initialize content on module load
initializeContent();

const HOSTNAME = "portfolio";
const USER = "guest";
const HOME_PATH = "/home/guest";
const countdown = ["3...", "2...", "1..."];

interface Trip {
  destination: Era;
  command?: string;
  beat: number;
}

interface TerminalProps {
  onBackToSplash?: () => void;
}

interface HistoryEntry {
  id: string;
  command: string;
  path: string;
  output: TerminalLine[];
}

// Track if boot has completed this session (persists across mobile/desktop switches)
const hasBootedRef = { current: false };

export function Terminal({ onBackToSplash }: TerminalProps) {
  const [isBooting, setIsBooting] = useState(() => !hasBootedRef.current);
  const [help, setHelp] = useState<HelpTopic>();
  const showMenu = !!help;
  const [era, setEra] = useState<Era>("past");
  const [trip, setTrip] = useState<Trip | null>(null);
  const departing = trip && trip.destination !== era;
  const modern = era === "present";
  const compact = usePhoneLayout();
  const [device, setDevice] = useState<DeviceView>();
  const view = modern ? (device ?? (compact ? "unlocked" : "desk")) : "desk";
  const mobile = view === "unlocked";
  const hostname = modern ? (mobile ? "iPhone" : "MacBook") : HOSTNAME;
  const desk = useRef<DeskHandle>(null);
  const [state, setState] = useState<TerminalState>({
    lines: [],
    currentPath: HOME_PATH,
    commandHistory: [],
    historyIndex: -1,
    isBooting: true,
    currentEffect: null,
    inputEnabled: true,
  });
  // Each machine has its own scrollback. The shell, files and command history
  // belong to the visitor and follow them through the jump.
  const [past, setPast] = useState<HistoryEntry[]>([]);
  const [present, setPresent] = useState<HistoryEntry[]>([]);
  const history = modern ? present : past;
  const setHistory = modern ? setPresent : setPast;
  const [fileSystem] = useState(() => {
    const files = createFileSystem();
    applyUserFilesToFileSystem(files);
    return files;
  });
  const [glitchActive, setGlitchActive] = useState(false);
  const [matrixIntense, setMatrixIntense] = useState(false);
  const [interactiveMode, setInteractiveMode] =
    useState<InteractiveMode | null>(null);
  const [crtEnabled, setCrtEnabled] = useState(true);
  const [welcome, setWelcome] = useState({ past: true, present: true });
  const showWelcome = welcome[era];
  const [shellEnv, setEnv] = useState<Record<string, string>>({
    USER,
    HOME: HOME_PATH,
    HOSTNAME,
    PATH: "/usr/bin:/bin",
    SHELL: "/bin/bash",
    TERM: "xterm-256color",
    PORTFOLIO_VERSION: VERSION,
    "0": "bash",
    "?": "0",
    $: "1337", // Fake PID
  });
  const env = React.useMemo(() => {
    if (
      modern &&
      (shellEnv.HOSTNAME === "iPhone" || shellEnv.HOSTNAME === "MacBook")
    )
      return { ...shellEnv, HOSTNAME: hostname };
    return shellEnv;
  }, [modern, shellEnv, hostname]);
  const terminalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!trip || trip.beat === countdown.length) return;
    const timer = window.setTimeout(() => {
      setTrip({ ...trip, beat: trip.beat + 1 });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [trip]);

  const crossTimeline = useCallback((next: Era) => {
    const shell = next === "present" ? "zsh" : "bash";
    setDevice(undefined);
    setEra(next);
    setEnv((prev) => ({
      ...prev,
      HOSTNAME:
        next === "present"
          ? phoneViewport()
            ? "iPhone"
            : "MacBook"
          : HOSTNAME,
      SHELL: "/bin/" + shell,
      "0": shell,
      "?": "0",
    }));
  }, []);
  const finishTravel = useCallback(() => setTrip(null), []);

  const handleBootComplete = useCallback(() => {
    hasBootedRef.current = true;
    setIsBooting(false);
    // Clear history on reboot
    setHistory([]);
    setState((prev) => ({
      ...prev,
      isBooting: false,
      lines: [],
      commandHistory: [],
    }));
  }, [setHistory]);

  const handleCommand = useCallback(
    async (command: string, fromDesktop = false) => {
      if (trip) return;
      const typed = command.trim();
      const shortcut =
        !modern && showWelcome && /^[1-5]$/.test(typed)
          ? SHORTCUTS[Number(typed) - 1]
          : undefined;
      const trimmedCommand = shortcut?.[0] ?? typed;

      // Handle Ctrl+C - show whatever was typed + ^C and create new prompt
      if (trimmedCommand.endsWith("^C")) {
        const entry: HistoryEntry = {
          id: generateId(),
          command: trimmedCommand, // Shows "sometext^C"
          path: state.currentPath,
          output: [],
        };
        setHistory((prev) => [...prev, entry]);
        return;
      }

      // Empty command - just show a new prompt line
      if (!trimmedCommand) {
        const entry: HistoryEntry = {
          id: generateId(),
          command: "",
          path: state.currentPath,
          output: [],
        };
        setHistory((prev) => [...prev, entry]);
        return;
      }

      // Handle CRT toggle command
      if (
        !modern &&
        (trimmedCommand === "crt" || trimmedCommand === "effects")
      ) {
        const newState = !crtEnabled;
        setCrtEnabled(newState);
        const entry: HistoryEntry = {
          id: generateId(),
          command: trimmedCommand,
          path: state.currentPath,
          output: [
            createLine("", "output"),
            createLine(
              `<span class="term-cyan">CRT effects ${newState ? '<span class="term-green">enabled</span>' : '<span class="term-red">disabled</span>'}</span>`,
              "output",
              { isHtml: true },
            ),
            createLine(
              '<span class="term-dim">Toggle with: crt | effects</span>',
              "output",
              { isHtml: true },
            ),
            createLine("", "output"),
          ],
        };
        setHistory((prev) => [...prev, entry]);
        setState((prev) => ({
          ...prev,
          commandHistory: [...prev.commandHistory, trimmedCommand],
        }));
        return;
      }

      // Map executable names to commands
      const execMap: Record<string, string> = {
        send_message: "message",
        timeline: "experience --timeline",
        fortune: "fortune",
        snake: "snake",
        cowsay: "cowsay",
      };

      // Handle ./command syntax for executables in current directory
      let actualCommand = trimmedCommand;
      if (trimmedCommand.startsWith("./")) {
        const parts = trimmedCommand.slice(2).split(" ");
        const execName = parts[0];
        const execArgs = parts.slice(1).join(" ");
        const execPath = resolvePath(state.currentPath, execName ?? "");
        const node = navigateToPath(fileSystem, execPath);

        if (node?.type === "executable") {
          const mappedCmd = execMap[execName ?? ""];
          if (mappedCmd) {
            actualCommand = execArgs ? `${mappedCmd} ${execArgs}` : mappedCmd;
          }
        }
      } else {
        // Check if command matches an executable in current directory
        const parts = trimmedCommand.split(" ");
        const cmdName = parts[0];
        const cmdArgs = parts.slice(1).join(" ");
        const execPath = resolvePath(state.currentPath, cmdName ?? "");
        const node = navigateToPath(fileSystem, execPath);

        if (node?.type === "executable") {
          const mappedCmd = execMap[cmdName ?? ""];
          if (mappedCmd) {
            actualCommand = cmdArgs ? `${mappedCmd} ${cmdArgs}` : mappedCmd;
          }
        }
      }

      // Add to command history (store original command for display)
      let newCommandHistory = [...state.commandHistory, trimmedCommand];

      // Check for variable assignment (VAR=value or export VAR=value)
      const exportMatch = /^export\s+(\w+)=(.*)$/.exec(actualCommand);
      const assignMatch = /^(\w+)=(.*)$/.exec(actualCommand);

      if (exportMatch ?? assignMatch) {
        const [, varName, varValue] = (exportMatch ?? assignMatch)!;
        setEnv((prev) => ({ ...prev, [varName!]: varValue ?? "" }));
        const entry: HistoryEntry = {
          id: generateId(),
          command: trimmedCommand,
          path: state.currentPath,
          output: [],
        };
        setHistory((prev) => [...prev, entry]);
        setState((prev) => ({
          ...prev,
          commandHistory: newCommandHistory,
        }));
        return;
      }

      // Check for unset command
      const unsetMatch = /^unset\s+(\w+)$/.exec(actualCommand);
      if (unsetMatch) {
        const [, varName] = unsetMatch;
        setEnv((prev) => {
          const newEnv = { ...prev };
          delete newEnv[varName!];
          return newEnv;
        });
        const entry: HistoryEntry = {
          id: generateId(),
          command: trimmedCommand,
          path: state.currentPath,
          output: [],
        };
        setHistory((prev) => [...prev, entry]);
        setState((prev) => ({
          ...prev,
          commandHistory: newCommandHistory,
        }));
        return;
      }

      // Execute command
      const context = {
        currentPath: state.currentPath,
        fileSystem,
        history: newCommandHistory,
        env,
        user: USER,
        hostname,
        era,
        mobile,
      };

      const result = await executeCommand(actualCommand, context);

      // Update $? based on command result (0 for success, 1 for error)
      const exitCode = result.output.some((line) => line.type === "error")
        ? "1"
        : "0";
      setEnv((prev) => ({ ...prev, "?": exitCode }));

      // Handle effects
      if (result.triggerEffect) {
        switch (result.triggerEffect) {
          case "timetravel":
            // Echo only a typed command, without adding the secret to recall
            // or printing it when the user launches Time Machine from the UI.
            setTrip({
              destination: modern ? "past" : "present",
              command: fromDesktop ? undefined : typed,
              beat: 0,
            });
            return;
          case "matrix":
            setMatrixIntense(true);
            setTimeout(() => setMatrixIntense(false), 5000);
            break;
          case "glitch":
          case "destroy":
            setGlitchActive(true);
            setTimeout(() => setGlitchActive(false), 2000);
            break;
          case "hacker":
            setGlitchActive(true);
            setTimeout(() => setGlitchActive(false), 500);
            break;
          case "reboot":
            setTimeout(() => {
              hasBootedRef.current = modern;
              setIsBooting(!modern);
              setWelcome((prev) => ({ ...prev, [era]: true })); // Show welcome message again after reboot
              setState((prev) => ({
                ...prev,
                lines: [],
                currentPath: HOME_PATH,
                commandHistory: [],
              }));
              setHistory([]);
            }, 1500);
            break;
          case "exit":
            // Go back to main menu instead of rebooting
            setTimeout(() => {
              onBackToSplash?.();
            }, 1500);
            break;
        }
      }

      // Handle animated output
      if (result.animatedOutput && result.animatedOutput.length > 0) {
        // Create initial entry with command shown
        const entryId = generateId();
        const entry: HistoryEntry = {
          id: entryId,
          command: trimmedCommand,
          path: state.currentPath,
          output: [],
        };
        setHistory((prev) => [...prev, entry]);

        // Disable input during animation
        setState((prev) => ({ ...prev, inputEnabled: false }));

        // Animate lines one at a time
        let totalDelay = 0;
        for (const animatedLine of result.animatedOutput) {
          totalDelay += animatedLine.delay;
          setTimeout(() => {
            setHistory((prev) => {
              const newHistory = [...prev];
              const entryIndex = newHistory.findIndex((e) => e.id === entryId);
              if (entryIndex !== -1) {
                newHistory[entryIndex] = {
                  ...newHistory[entryIndex]!,
                  output: [
                    ...newHistory[entryIndex]!.output,
                    animatedLine.line,
                  ],
                };
              }
              return newHistory;
            });
          }, totalDelay);
        }

        // Re-enable input after animation completes
        setTimeout(() => {
          setState((prev) => ({ ...prev, inputEnabled: true }));
        }, totalDelay + 100);
      } else {
        // Create history entry (show original command, not mapped)
        const entry: HistoryEntry = {
          id: generateId(),
          command: trimmedCommand,
          path: state.currentPath,
          output: result.output,
        };

        setHistory((prev) => [...prev, entry]);
      }

      // Handle clear screen - also clear history and hide welcome
      if (result.clearScreen) {
        setHistory([]);
        setWelcome((prev) => ({ ...prev, [era]: false }));
      }

      // Handle clear command history (history -c)
      if (result.clearHistory) {
        clearCommandHistory();
        newCommandHistory = [];
      }

      // Handle full terminal reset
      if (result.resetTerminal) {
        // Clear localStorage
        clearCommandHistory();
        removeUserFilesFromFileSystem(fileSystem);
        clearUserFiles();
        // Clear command history in state
        newCommandHistory = [];
      }

      // Handle entering interactive mode
      if (result.enterInteractiveMode) {
        setInteractiveMode(result.enterInteractiveMode);
      }

      // Handle opening URL in new tab
      if (result.openUrl) {
        window.open(result.openUrl, "_blank");
      }

      // Update state
      setState((prev) => {
        const newLines = result.clearScreen ? [] : prev.lines;
        const newPath = result.changeDirectory ?? prev.currentPath;

        return {
          ...prev,
          lines: newLines,
          currentPath: newPath,
          commandHistory: newCommandHistory,
        };
      });
    },
    [
      trip,
      setHistory,
      modern,
      hostname,
      mobile,
      era,
      state.currentPath,
      state.commandHistory,
      fileSystem,
      env,
      showWelcome,
      crtEnabled,
      onBackToSplash,
    ],
  );

  // Handle exiting interactive mode
  const handleExitInteractive = useCallback(() => {
    setInteractiveMode(null);
  }, []);

  // Handle snake game over
  const handleSnakeGameOver = useCallback(
    (score: number) => {
      const entry: HistoryEntry = {
        id: generateId(),
        command: "",
        path: state.currentPath,
        output: [
          createLine("", "output"),
          createLine(
            `<span class="term-yellow">Game Over! Final Score: ${score}</span>`,
            "output",
            { isHtml: true },
          ),
          createLine("", "output"),
        ],
      };
      setHistory((prev) => [...prev, entry]);
    },
    [state.currentPath, setHistory],
  );

  // Handle blog post selection
  const handleBlogSelect = useCallback(
    async (slug: string) => {
      setInteractiveMode(null);
      // Execute blog command with slug
      const context = {
        currentPath: state.currentPath,
        fileSystem,
        history: state.commandHistory,
        env,
        user: USER,
        hostname,
        era,
        mobile,
      };
      const result = await executeCommand(`blog ${slug}`, context);
      const entry: HistoryEntry = {
        id: generateId(),
        command: `blog ${slug}`,
        path: state.currentPath,
        output: result.output,
      };
      setHistory((prev) => [...prev, entry]);
    },
    [
      state.currentPath,
      state.commandHistory,
      fileSystem,
      env,
      hostname,
      mobile,
      era,
      setHistory,
    ],
  );

  // Calculate total output lines for scroll tracking
  const totalOutputLines = history.reduce(
    (sum, entry) => sum + entry.output.length,
    0,
  );

  // Scroll to bottom when history changes (new commands or animated output)
  useEffect(() => {
    // Use setTimeout to ensure DOM has fully updated after React render
    const timer = setTimeout(() => {
      if (!terminalRef.current) return;

      const container = terminalRef.current;

      // Check if container is scrollable at all
      const isScrollable = container.scrollHeight > container.clientHeight;
      if (!isScrollable) {
        return;
      }

      // The screen is projected and transformed by the 3D scene, so viewport
      // rectangles are not reliable for scrolling. The logical terminal
      // viewport is stable and should always reveal the newest prompt.
      container.scrollTop = container.scrollHeight;
    }, 16);

    return () => clearTimeout(timer);
  }, [history.length, totalOutputLines, interactiveMode, era, trip]);

  const terminalSurface = isBooting ? (
    <div className="relative h-full w-full overflow-hidden bg-black">
      {!modern && crtEnabled && <CRTEffect />}

      <BootSequence onComplete={handleBootComplete} />
    </div>
  ) : (
    <>
      {/* Main terminal container - flex column to allow scrollable content */}
      <div
        className={`terminal-text relative flex h-full w-full flex-col bg-black font-mono ${modern ? styles.modernShell : ""}`}
      >
        {/* CRT effects layer - absolute positioned, doesn't affect layout */}
        {!modern && crtEnabled && <CRTEffect />}
        {(modern || crtEnabled) && <GlitchEffect active={glitchActive} />}
        {(modern || crtEnabled) && matrixIntense && (
          <MatrixRain opacity={0.45} speed={2} />
        )}

        {!modern && !interactiveMode && (
          <TerminalHeader currentPath={state.currentPath} />
        )}

        <main
          ref={terminalRef}
          className="terminal-scrollbar min-h-0 flex-1 overflow-y-auto px-3 py-2 sm:px-5"
        >
          {!interactiveMode && (
            <>
              {!modern && showWelcome && <WelcomeMessage />}
              {modern && showWelcome && (
                <div className={styles.login}>
                  <p className="term-dim">Welcome, guest.</p>
                  <p>
                    Type <span className="term-cyan">portfolio</span> to explore
                    Daniel’s work.
                  </p>
                </div>
              )}

              {/* Command history */}
              {history.map((entry) => (
                <div key={entry.id} className="mb-2">
                  <CommandLine
                    command={entry.command}
                    path={entry.path}
                    user={USER}
                    hostname={hostname}
                    modern={modern}
                  />
                  {entry.output.length > 0 && (
                    <TerminalOutput lines={entry.output} />
                  )}
                </div>
              ))}

              {departing ? (
                <>
                  {trip.command && (
                    <CommandLine
                      command={trip.command}
                      path={state.currentPath}
                      user={USER}
                      hostname={hostname}
                      modern={modern}
                    />
                  )}
                  <div className="term-cyan">
                    {countdown.slice(0, trip.beat + 1).join(" ")}
                  </div>
                </>
              ) : (
                <TerminalInput
                  currentPath={state.currentPath}
                  hostname={hostname}
                  modern={modern}
                  user={USER}
                  onSubmit={handleCommand}
                  commandHistory={state.commandHistory}
                  fileSystem={fileSystem}
                  disabled={!state.inputEnabled || showMenu || !!trip}
                />
              )}
            </>
          )}
          {/* Interactive mode components */}
          {interactiveMode?.type === "blog" && (
            <div className="absolute inset-0 z-10 bg-black">
              <InteractiveBlog
                onExit={handleExitInteractive}
                onSelectPost={handleBlogSelect}
              />
            </div>
          )}

          {interactiveMode?.type === "snake" && (
            <div className="absolute inset-0 z-10 bg-black">
              <SnakeGame
                onExit={handleExitInteractive}
                onGameOver={handleSnakeGameOver}
              />
            </div>
          )}

          {interactiveMode?.type === "echo" && (
            <div className="absolute inset-0 z-10 bg-black">
              <InteractiveEcho onExit={handleExitInteractive} />
            </div>
          )}

          {interactiveMode?.type === "hub" && (
            <div className="absolute inset-0 z-10 bg-black">
              <PortfolioHub
                onSelect={(section) =>
                  setInteractiveMode({ type: "portfolio", section })
                }
                onExit={handleExitInteractive}
              />
            </div>
          )}

          {/* Section-specific portfolio views */}
          {interactiveMode?.type === "portfolio" &&
            interactiveMode.section === "experience" && (
              <div className="absolute inset-0 z-10 bg-black">
                <InteractivePortfolio
                  section="experience"
                  onExit={handleExitInteractive}
                  onBack={() => setInteractiveMode({ type: "hub" })}
                />
              </div>
            )}

          {interactiveMode?.type === "portfolio" &&
            interactiveMode.section === "skills" && (
              <div className="absolute inset-0 z-10 bg-black">
                <SkillsSection
                  onExit={handleExitInteractive}
                  onBack={() => setInteractiveMode({ type: "hub" })}
                />
              </div>
            )}

          {interactiveMode?.type === "portfolio" &&
            interactiveMode.section === "education" && (
              <div className="absolute inset-0 z-10 bg-black">
                <EducationSection
                  onExit={handleExitInteractive}
                  onBack={() => setInteractiveMode({ type: "hub" })}
                />
              </div>
            )}

          {interactiveMode?.type === "portfolio" &&
            interactiveMode.section === "projects" && (
              <div className="absolute inset-0 z-10 bg-black">
                <InteractivePortfolio
                  section="projects"
                  onExit={handleExitInteractive}
                  onBack={() => setInteractiveMode({ type: "hub" })}
                />
              </div>
            )}

          {interactiveMode?.type === "portfolio" &&
            interactiveMode.section === "hobbies" && (
              <div className="absolute inset-0 z-10 bg-black">
                <HobbiesSection
                  onExit={handleExitInteractive}
                  onBack={() => setInteractiveMode({ type: "hub" })}
                />
              </div>
            )}

          {interactiveMode?.type === "contact" && (
            <ContactApp onClose={handleExitInteractive} />
          )}

          {interactiveMode?.type === "vim" && (
            <div className="absolute inset-0 z-10 bg-black">
              <VimEditor
                filePath={(interactiveMode.data as VimModeData).filePath}
                initialContent={
                  (interactiveMode.data as VimModeData).initialContent
                }
                isReadOnly={(interactiveMode.data as VimModeData).isReadOnly}
                showSplash={(interactiveMode.data as VimModeData).showSplash}
                onSave={(content, newFilePath) => {
                  const vimData = interactiveMode.data as VimModeData;
                  // Use newFilePath if provided (for :w filename), otherwise use original path
                  let targetPath = newFilePath ?? vimData.filePath;

                  // If no path at all, need a filename
                  if (!targetPath) {
                    return "E32: No file name";
                  }

                  // Resolve relative paths
                  if (!targetPath.startsWith("/")) {
                    targetPath = `${state.currentPath}/${targetPath}`;
                  }

                  const result = writeFile(fileSystem, targetPath, content);
                  return result;
                }}
                onExit={handleExitInteractive}
              />
            </div>
          )}
        </main>

        {/* Steam Locomotive - absolute positioned to cover terminal, above CRT effects */}
        {interactiveMode?.type === "sl" && (
          <div
            className="absolute inset-0 z-[200]"
            style={{ backgroundColor: "#000" }}
          >
            <SteamLocomotive onComplete={handleExitInteractive} />
          </div>
        )}
      </div>
    </>
  );

  const busy =
    isBooting || !!interactiveMode || showMenu || !state.inputEnabled || !!trip;
  const toggleHelp = () => setHelp((topic) => (topic ? undefined : "Mac"));
  return (
    <>
      <ComputerBackground
        key={era}
        ref={desk}
        modern={modern}
        compact={modern && compact}
        view={view}
        onView={setDevice}
        traveling={!!trip}
        onBack={onBackToSplash}
        onHelp={toggleHelp}
        help={help}
        onCommand={handleCommand}
        busy={busy}
      >
        {modern ? (
          <FutureDesktop
            fileSystem={fileSystem}
            busy={!!departing || !!interactiveMode || !state.inputEnabled}
            editing={interactiveMode?.type === "vim"}
            onDismiss={() => {
              if (interactiveMode && interactiveMode.type !== "vim")
                handleExitInteractive();
            }}
            onCommand={(command) => handleCommand(command, true)}
            currentPath={state.currentPath}
            onHelp={setHelp}
          >
            {terminalSurface}
          </FutureDesktop>
        ) : (
          terminalSurface
        )}
      </ComputerBackground>
      {trip && trip.beat < countdown.length && (
        <span className="sr-only" role="status">
          {countdown[trip.beat]}
        </span>
      )}
      {trip && (
        <TimeTravel
          desk={desk}
          counting={trip.beat < countdown.length}
          destination={trip.destination}
          onCross={crossTimeline}
          onFinish={finishTravel}
        />
      )}
    </>
  );
}
