"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import type { TerminalLine, TerminalState } from "@/lib/terminal/types";
import { createFileSystem } from "@/lib/terminal/file-system";
import { executeCommand } from "@/lib/terminal/commands";
import { createLine, generateId, resolvePath } from "@/lib/terminal/utils";
import { navigateToPath } from "@/lib/terminal/file-system";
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
import { ComputerBackground } from "./ComputerBackground";
import { ContactApp } from "./ContactApp";
import { SkillsSection } from "./SkillsSection";
import { EducationSection } from "./EducationSection";
import { HobbiesSection } from "./HobbiesSection";
import { SteamLocomotive } from "./SteamLocomotive";
import { VimEditor } from "./VimEditor";
import { VERSION } from "@/lib/version";
import type { InteractiveMode, VimModeData } from "@/lib/terminal/types";
import {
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
  const [showMenu, setShowMenu] = useState(false);
  const [state, setState] = useState<TerminalState>({
    lines: [],
    currentPath: HOME_PATH,
    commandHistory: [],
    historyIndex: -1,
    isBooting: true,
    currentEffect: null,
    inputEnabled: true,
  });
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [fileSystem] = useState(() => createFileSystem());
  const [glitchActive, setGlitchActive] = useState(false);
  const [matrixIntense, setMatrixIntense] = useState(false);
  const [interactiveMode, setInteractiveMode] =
    useState<InteractiveMode | null>(null);
  const [crtEnabled, setCrtEnabled] = useState(true);
  const [showWelcome, setShowWelcome] = useState(true);
  const [env, setEnv] = useState<Record<string, string>>({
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
  const terminalRef = useRef<HTMLDivElement>(null);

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
  }, []);

  const handleCommand = useCallback(
    async (command: string) => {
      const typed = command.trim();
      const shortcut =
        showWelcome && /^[1-5]$/.test(typed)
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
      if (trimmedCommand === "crt" || trimmedCommand === "effects") {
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
        hostname: HOSTNAME,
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
              hasBootedRef.current = false; // Reset boot state for reboot
              setIsBooting(true);
              setShowWelcome(true); // Show welcome message again after reboot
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
        setShowWelcome(false);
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
    [state.currentPath],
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
        hostname: HOSTNAME,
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
    [state.currentPath, state.commandHistory, fileSystem, env],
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
  }, [history.length, totalOutputLines, interactiveMode]);

  const terminalSurface = isBooting ? (
    <div className="relative h-full w-full overflow-hidden bg-black">
      {crtEnabled && <CRTEffect />}

      <BootSequence onComplete={handleBootComplete} />
    </div>
  ) : (
    <>
      {/* Main terminal container - flex column to allow scrollable content */}
      <div className="terminal-text relative flex h-full w-full flex-col bg-black font-mono">
        {/* CRT effects layer - absolute positioned, doesn't affect layout */}
        {crtEnabled && <CRTEffect />}
        {crtEnabled && <GlitchEffect active={glitchActive} />}
        {crtEnabled && matrixIntense && <MatrixRain opacity={0.45} speed={2} />}

        {!interactiveMode && <TerminalHeader currentPath={state.currentPath} />}

        <main
          ref={terminalRef}
          className="terminal-scrollbar min-h-0 flex-1 overflow-y-auto px-3 py-2 sm:px-5"
        >
          {!interactiveMode && (
            <>
              {showWelcome && <WelcomeMessage />}

              {/* Command history */}
              {history.map((entry) => (
                <div key={entry.id} className="mb-2">
                  <CommandLine
                    command={entry.command}
                    path={entry.path}
                    user={USER}
                    hostname={HOSTNAME}
                  />
                  {entry.output.length > 0 && (
                    <TerminalOutput lines={entry.output} />
                  )}
                </div>
              ))}

              <TerminalInput
                currentPath={state.currentPath}
                hostname={HOSTNAME}
                user={USER}
                onSubmit={handleCommand}
                commandHistory={state.commandHistory}
                fileSystem={fileSystem}
                disabled={!state.inputEnabled || showMenu}
              />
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

  return (
    <ComputerBackground
      onBack={onBackToSplash}
      onHelp={() => setShowMenu((open) => !open)}
      showHelp={showMenu}
      onCommand={handleCommand}
      busy={isBooting || !!interactiveMode || showMenu || !state.inputEnabled}
    >
      {terminalSurface}
    </ComputerBackground>
  );
}
