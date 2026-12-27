"use client";

import React, {
  useState,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import type { VimState, VimEditorProps } from "@/lib/terminal/vim/types";
import {
  createInitialVimState,
  getContent,
  createUndoEntry,
} from "@/lib/terminal/vim/types";
import {
  enterInsertMode,
  enterInsertModeAppend,
  enterInsertModeAtEnd,
  enterInsertModeAtStart,
  openLineBelow,
  openLineAbove,
  exitToNormalMode,
  enterCommandMode,
  deleteChar,
  deleteLine,
  yankLine,
  pasteBelow,
  pasteAbove,
  undo,
  redo,
  startForwardSearch,
  startBackwardSearch,
  executeSearch,
  nextSearchMatch,
  prevSearchMatch,
  executeVimCommand,
  handleMotion,
} from "@/lib/terminal/vim/commands";

// Default line height - will be measured dynamically
const DEFAULT_LINE_HEIGHT = 24;

export function VimEditor({
  filePath,
  initialContent,
  isReadOnly,
  showSplash,
  onSave,
  onExit,
}: VimEditorProps) {
  // The introduction is an overlay, never part of the editable buffer.
  const [intro, setIntro] = useState(Boolean(showSplash && !filePath));
  const [state, setState] = useState<VimState>(() =>
    createInitialVimState(filePath, initialContent, isReadOnly),
  );
  const cursorRef = useRef<HTMLSpanElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const linesContainerRef = useRef<HTMLDivElement>(null);
  const measureLineRef = useRef<HTMLDivElement>(null);

  // Track container height for dynamic line calculation
  const [visibleLineCount, setVisibleLineCount] = useState(20); // Default fallback

  // Measure the logical terminal rather than its transformed size in the scene.
  useLayoutEffect(() => {
    const area = linesContainerRef.current;
    const probe = measureLineRef.current;
    if (!area || !probe) return;
    const measure = () => {
      const lineHeight =
        parseFloat(getComputedStyle(probe).lineHeight) || DEFAULT_LINE_HEIGHT;
      setVisibleLineCount(
        Math.max(1, Math.floor(area.clientHeight / lineHeight)),
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    observer.observe(probe);
    measure();
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const area = linesContainerRef.current;
    const cursor = cursorRef.current;
    if (!area || !cursor) return;
    // Scroll only the buffer. scrollIntoView would move the projected CRT.
    const x = cursor.offsetLeft;
    if (x < area.scrollLeft) area.scrollLeft = Math.max(0, x - 16);
    if (x + 18 > area.scrollLeft + area.clientWidth)
      area.scrollLeft = x + 18 - area.clientWidth;
  }, [
    state.cursorRow,
    state.cursorCol,
    state.showLineNumbers,
    visibleLineCount,
  ]);

  // Track pending 'g' key for gg command
  const [pendingG, setPendingG] = useState(false);
  // Track pending 'd' key for dd command
  const [pendingD, setPendingD] = useState(false);
  // Track pending 'y' key for yy command
  const [pendingY, setPendingY] = useState(false);
  // Track number buffer for repeat counts
  const [numberBuffer, setNumberBuffer] = useState("");

  const focusEditor = useCallback(() => {
    const input = inputRef.current;
    if (input && !input.closest("[inert]"))
      input.focus({ preventScroll: true });
  }, []);
  useEffect(focusEditor, [focusEditor]);

  // Apply a command result to state
  const applyResult = useCallback(
    (result: ReturnType<typeof enterInsertMode>) => {
      if (result.saveUndo) {
        setState((prev) => ({
          ...prev,
          undoStack: [...prev.undoStack, createUndoEntry(prev)],
          redoStack: [], // Clear redo stack on new change
        }));
      }

      if (result.state) {
        setState((prev) => ({ ...prev, ...result.state }));
      }

      if (result.statusMessage !== undefined) {
        setState((prev) => ({
          ...prev,
          statusMessage: result.statusMessage ?? "",
          statusType: result.statusType ?? "info",
        }));
      }

      if (result.save) {
        setState((prev) => {
          const content = getContent(prev);
          const targetPath = result.saveAs ?? prev.filePath;
          const saveResult = onSave(content, result.saveAs);

          if (saveResult === true) {
            return {
              ...prev,
              filePath: targetPath,
              isDirty: false,
              statusMessage: `"${targetPath}" written`,
              statusType: "info" as const,
            };
          } else {
            return {
              ...prev,
              statusMessage:
                typeof saveResult === "string"
                  ? saveResult
                  : "Error saving file",
              statusType: "error" as const,
            };
          }
        });
      }

      if (result.exit) {
        // Small delay to show save message if also saving
        if (result.save) {
          setTimeout(onExit, 100);
        } else {
          onExit();
        }
      }
    },
    [onSave, onExit],
  );

  // Get repeat count from number buffer
  const getCount = useCallback(() => {
    const count = numberBuffer ? parseInt(numberBuffer, 10) : 1;
    setNumberBuffer("");
    return count;
  }, [numberBuffer]);

  // Handle insert mode
  const handleInsertMode = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      const key = e.key;

      // Let browser handle normal text input
      if (key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        return; // Will be handled by onChange
      }

      e.preventDefault();

      if (key === "Backspace") {
        setState((prev) => {
          const line = prev.lines[prev.cursorRow] ?? "";
          if (prev.cursorCol > 0) {
            // Delete character before cursor
            const newLine =
              line.slice(0, prev.cursorCol - 1) + line.slice(prev.cursorCol);
            const newLines = [...prev.lines];
            newLines[prev.cursorRow] = newLine;
            return {
              ...prev,
              lines: newLines,
              cursorCol: prev.cursorCol - 1,
              isDirty: true,
            };
          } else if (prev.cursorRow > 0) {
            // Join with previous line
            const prevLine = prev.lines[prev.cursorRow - 1] ?? "";
            const newLines = [...prev.lines];
            newLines[prev.cursorRow - 1] = prevLine + line;
            newLines.splice(prev.cursorRow, 1);
            return {
              ...prev,
              lines: newLines,
              cursorRow: prev.cursorRow - 1,
              cursorCol: prevLine.length,
              isDirty: true,
            };
          }
          return prev;
        });
      } else if (key === "Enter") {
        setState((prev) => {
          const line = prev.lines[prev.cursorRow] ?? "";
          const before = line.slice(0, prev.cursorCol);
          const after = line.slice(prev.cursorCol);
          const newLines = [...prev.lines];
          newLines[prev.cursorRow] = before;
          newLines.splice(prev.cursorRow + 1, 0, after);
          return {
            ...prev,
            lines: newLines,
            cursorRow: prev.cursorRow + 1,
            cursorCol: 0,
            isDirty: true,
          };
        });
      } else if (key === "Delete") {
        setState((prev) => {
          const line = prev.lines[prev.cursorRow] ?? "";
          if (prev.cursorCol < line.length) {
            const newLine =
              line.slice(0, prev.cursorCol) + line.slice(prev.cursorCol + 1);
            const newLines = [...prev.lines];
            newLines[prev.cursorRow] = newLine;
            return { ...prev, lines: newLines, isDirty: true };
          } else if (prev.cursorRow < prev.lines.length - 1) {
            // Join with next line
            const nextLine = prev.lines[prev.cursorRow + 1] ?? "";
            const newLines = [...prev.lines];
            newLines[prev.cursorRow] = line + nextLine;
            newLines.splice(prev.cursorRow + 1, 1);
            return { ...prev, lines: newLines, isDirty: true };
          }
          return prev;
        });
      } else if (key === "ArrowLeft") {
        setState((prev) => ({
          ...prev,
          cursorCol: Math.max(0, prev.cursorCol - 1),
        }));
      } else if (key === "ArrowRight") {
        setState((prev) => {
          const lineLength = prev.lines[prev.cursorRow]?.length ?? 0;
          return {
            ...prev,
            cursorCol: Math.min(lineLength, prev.cursorCol + 1),
          };
        });
      } else if (key === "ArrowUp") {
        setState((prev) => {
          if (prev.cursorRow > 0) {
            const newRow = prev.cursorRow - 1;
            const lineLength = prev.lines[newRow]?.length ?? 0;
            return {
              ...prev,
              cursorRow: newRow,
              cursorCol: Math.min(prev.cursorCol, lineLength),
            };
          }
          return prev;
        });
      } else if (key === "ArrowDown") {
        setState((prev) => {
          if (prev.cursorRow < prev.lines.length - 1) {
            const newRow = prev.cursorRow + 1;
            const lineLength = prev.lines[newRow]?.length ?? 0;
            return {
              ...prev,
              cursorRow: newRow,
              cursorCol: Math.min(prev.cursorCol, lineLength),
            };
          }
          return prev;
        });
      }
    },
    [],
  );

  // Handle text input in insert mode
  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      e.target.value = "";
      if (e.currentTarget.closest("[inert]")) return;
      if (state.mode === "insert" && value) {
        setState((prev) => {
          const line = prev.lines[prev.cursorRow] ?? "";
          const newLine =
            line.slice(0, prev.cursorCol) + value + line.slice(prev.cursorCol);
          const newLines = [...prev.lines];
          newLines[prev.cursorRow] = newLine;
          return {
            ...prev,
            lines: newLines,
            cursorCol: prev.cursorCol + value.length,
            isDirty: true,
          };
        });
      }
    },
    [state.mode],
  );

  // Handle command mode (:)
  const handleCommandMode = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      const key = e.key;
      e.preventDefault();

      if (key === "Enter") {
        applyResult(executeVimCommand(state, state.commandBuffer));
      } else if (key === "Backspace") {
        if (state.commandBuffer.length > 0) {
          setState((prev) => ({
            ...prev,
            commandBuffer: prev.commandBuffer.slice(0, -1),
          }));
        } else {
          // Exit command mode
          setState((prev) => ({ ...prev, mode: "normal", commandBuffer: "" }));
        }
      } else if (key.length === 1) {
        setState((prev) => ({
          ...prev,
          commandBuffer: prev.commandBuffer + key,
        }));
      }
    },
    [state, applyResult],
  );

  // Handle search mode (/ or ?)
  const handleSearchMode = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      const key = e.key;
      e.preventDefault();

      if (key === "Enter") {
        applyResult(executeSearch(state, state.commandBuffer));
      } else if (key === "Backspace") {
        if (state.commandBuffer.length > 0) {
          setState((prev) => ({
            ...prev,
            commandBuffer: prev.commandBuffer.slice(0, -1),
          }));
        } else {
          setState((prev) => ({ ...prev, mode: "normal", commandBuffer: "" }));
        }
      } else if (key.length === 1) {
        setState((prev) => ({
          ...prev,
          commandBuffer: prev.commandBuffer + key,
        }));
      }
    },
    [state, applyResult],
  );

  // Handle normal mode
  const handleNormalMode = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      const key = e.key;
      e.preventDefault();

      // Handle number keys for repeat count
      if (/^[1-9]$/.test(key) || (numberBuffer && key === "0")) {
        setNumberBuffer((prev) => prev + key);
        return;
      }

      const count = getCount();

      // Handle pending operators
      if (pendingG) {
        setPendingG(false);
        if (key === "g") {
          // gg - go to first line
          applyResult(handleMotion(state, "gg", count));
        }
        return;
      }

      if (pendingD) {
        setPendingD(false);
        if (key === "d") {
          // dd - delete line
          applyResult(deleteLine(state, count));
        }
        return;
      }

      if (pendingY) {
        setPendingY(false);
        if (key === "y") {
          // yy - yank line
          applyResult(yankLine(state, count));
        }
        return;
      }

      // Regular commands
      switch (key) {
        // Mode switching
        case "i":
          applyResult(enterInsertMode(state));
          break;
        case "a":
          applyResult(enterInsertModeAppend(state));
          break;
        case "A":
          applyResult(enterInsertModeAtEnd(state));
          break;
        case "I":
          applyResult(enterInsertModeAtStart(state));
          break;
        case "o":
          applyResult(openLineBelow(state));
          break;
        case "O":
          applyResult(openLineAbove(state));
          break;
        case ":":
          applyResult(enterCommandMode());
          break;

        // Basic motions
        case "h":
        case "ArrowLeft":
          applyResult(handleMotion(state, "h", count));
          break;
        case "j":
        case "ArrowDown":
          applyResult(handleMotion(state, "j", count));
          break;
        case "k":
        case "ArrowUp":
          applyResult(handleMotion(state, "k", count));
          break;
        case "l":
        case "ArrowRight":
          applyResult(handleMotion(state, "l", count));
          break;

        // Word motions
        case "w":
          applyResult(handleMotion(state, "w", count));
          break;
        case "b":
          applyResult(handleMotion(state, "b", count));
          break;
        case "e":
          applyResult(handleMotion(state, "e", count));
          break;

        // Line motions
        case "0":
          applyResult(handleMotion(state, "0"));
          break;
        case "^":
          applyResult(handleMotion(state, "^"));
          break;
        case "$":
          applyResult(handleMotion(state, "$"));
          break;

        // Document motions
        case "g":
          setPendingG(true);
          break;
        case "G":
          applyResult(handleMotion(state, "G", count));
          break;

        // Editing
        case "x":
          applyResult(deleteChar(state, count));
          break;
        case "d":
          setPendingD(true);
          break;
        case "y":
          setPendingY(true);
          break;
        case "p":
          applyResult(pasteBelow(state));
          break;
        case "P":
          applyResult(pasteAbove(state));
          break;

        // Undo/Redo
        case "u":
          applyResult(undo(state));
          break;
        case "r":
          if (e.ctrlKey) {
            applyResult(redo(state));
          }
          break;

        // Search
        case "/":
          applyResult(startForwardSearch());
          break;
        case "?":
          applyResult(startBackwardSearch());
          break;
        case "n":
          applyResult(nextSearchMatch(state));
          break;
        case "N":
          applyResult(prevSearchMatch(state));
          break;
      }
    },
    [state, pendingG, pendingD, pendingY, numberBuffer, applyResult, getCount],
  );

  // Handle keyboard input - must be after mode handlers
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      const key = e.key;
      if (
        e.currentTarget.closest("[inert]") ||
        key === "F1" ||
        key === "F2" ||
        (e.ctrlKey && key.toLowerCase() === "h")
      )
        return;

      if (
        key !== "Shift" &&
        key !== "Alt" &&
        key !== "Control" &&
        key !== "Meta"
      )
        setIntro(false);

      // Always allow Escape
      if (key === "Escape") {
        e.preventDefault();
        setPendingG(false);
        setPendingD(false);
        setPendingY(false);
        setNumberBuffer("");
        applyResult(exitToNormalMode(state));
        return;
      }

      // Handle based on mode
      if (state.mode === "insert") {
        handleInsertMode(e);
      } else if (state.mode === "command") {
        handleCommandMode(e);
      } else if (state.mode === "search") {
        handleSearchMode(e);
      } else {
        handleNormalMode(e);
      }
    },
    [
      state,
      applyResult,
      handleInsertMode,
      handleCommandMode,
      handleSearchMode,
      handleNormalMode,
    ],
  );

  // Calculate scroll position to keep cursor visible
  // Status bar is now outside the lines container, so all visible lines are editable
  const editableLines = visibleLineCount;
  const scrollTop = Math.max(
    0,
    Math.min(
      state.cursorRow - Math.floor(editableLines / 2),
      state.lines.length - editableLines,
    ),
  );

  // Get visible lines (excluding status line)
  const visibleLines = state.lines.slice(scrollTop, scrollTop + editableLines);
  const lineNumberWidth = state.showLineNumbers
    ? Math.max(3, state.lines.length.toString().length)
    : 0;

  // Get mode display string
  const getModeDisplay = () => {
    switch (state.mode) {
      case "insert":
        return "-- INSERT --";
      case "command":
        return `:${state.commandBuffer}`;
      case "search":
        return `${state.searchDirection === "forward" ? "/" : "?"}${state.commandBuffer}`;
      default:
        return "";
    }
  };

  // Calculate cursor position percentage
  const cursorPercent =
    state.lines.length > 1
      ? Math.round((state.cursorRow / (state.lines.length - 1)) * 100)
      : 100;

  return (
    <div
      ref={editorRef}
      className="terminal-text flex h-full w-full flex-col bg-black px-[2%] py-2 text-green-400"
      onClick={focusEditor}
    >
      {/* Editor area - uses flex to push status line to bottom */}
      <div className="relative flex flex-1 flex-col overflow-hidden">
        {/* Hidden input for capturing keyboard events */}
        <input
          ref={inputRef}
          type="text"
          aria-label="Vim editor"
          className="terminal-input absolute h-px w-px opacity-0"
          onKeyDown={handleKeyDown}
          onChange={handleInput}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />

        {/* Lines - flex-1 to take remaining space, pushing status to bottom */}
        <div
          ref={linesContainerRef}
          className="relative min-h-0 flex-1 overflow-hidden px-1"
          style={{ lineHeight: 1.06 }}
        >
          {intro && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center select-none">
              <div
                className="leading-tight"
                style={{ fontSize: "clamp(15px, 3.15cqw, 22px)" }}
              >
                <div className="mb-[1em] text-center text-green-300">
                  VIM - Vi IMproved
                </div>
                <div className="text-center">version 9.0</div>
                <div className="text-center">by Bram Moolenaar et al.</div>
                <div className="my-[1em] text-center text-green-500">
                  Vim is open source and freely distributable
                </div>
                <div className="mx-auto w-fit whitespace-pre">
                  {[
                    "type  i                 to insert",
                    "type  :w <file><Enter>  to save",
                    "type  :q<Enter>         to exit",
                    "type  :help<Enter>      for help",
                  ].join("\n")}
                </div>
              </div>
            </div>
          )}
          {/* Hidden div to measure line height */}
          <div
            ref={measureLineRef}
            className="invisible absolute flex whitespace-pre"
            aria-hidden="true"
          >
            X
          </div>

          {visibleLines.map((line, idx) => {
            const actualRow = scrollTop + idx;
            const isCursorLine = actualRow === state.cursorRow;

            return (
              <div
                key={actualRow}
                className={`flex whitespace-pre ${isCursorLine ? "bg-green-900/20" : ""}`}
              >
                {/* Line number */}
                {state.showLineNumbers && (
                  <span
                    className="mr-2 shrink-0 text-right text-green-600 select-none"
                    style={{ width: `${lineNumberWidth}ch` }}
                  >
                    {actualRow + 1}
                  </span>
                )}

                {/* Line content with cursor */}
                <span className="flex-1">
                  {isCursorLine ? (
                    <>
                      {line.slice(0, state.cursorCol)}
                      <span
                        ref={cursorRef}
                        className={`${
                          state.mode === "insert"
                            ? "border-l-2 border-green-400"
                            : state.mode === "normal"
                              ? "bg-green-400 text-black"
                              : ""
                        }`}
                      >
                        {state.mode === "insert"
                          ? ""
                          : (line[state.cursorCol] ?? " ")}
                      </span>
                      {state.mode === "insert"
                        ? line.slice(state.cursorCol)
                        : line.slice(state.cursorCol + 1)}
                    </>
                  ) : (
                    line || " "
                  )}
                </span>
              </div>
            );
          })}

          {/* Empty line indicators (~) */}
          {visibleLines.length < editableLines &&
            Array.from({
              length: editableLines - visibleLines.length,
            }).map((_, idx) => (
              <div key={`empty-${idx}`} className="text-green-600">
                {state.showLineNumbers && (
                  <span
                    style={{ width: `${lineNumberWidth}ch` }}
                    className="mr-2 inline-block"
                  />
                )}
                <span>~</span>
              </div>
            ))}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 whitespace-pre">
          <span
            className={
              state.statusType === "error"
                ? "min-w-0 truncate bg-green-400 text-black"
                : "min-w-0 truncate"
            }
          >
            {getModeDisplay() || state.statusMessage}
            {(state.mode === "command" || state.mode === "search") && (
              <span className="bg-green-400"> </span>
            )}
          </span>
          <span className="ml-auto shrink-0 text-green-500">
            {state.cursorRow + 1},{state.cursorCol + 1}
            {"    "}
            {cursorPercent}%
          </span>
          <span className="shrink-0 text-green-500">
            {state.mode === "normal" ? ":q to quit" : "Esc for normal mode"}
          </span>
        </div>
      </div>
    </div>
  );
}
