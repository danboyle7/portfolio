import {
  useImperativeHandle,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type Ref,
} from "react";
import { FolderPlus, ListChecks, PanelLeft, Pin } from "lucide-react";
import {
  getFilename,
  getFileContent,
  listDirectory,
  navigateToPath,
  postcard,
} from "@/lib/terminal/file-system";
import {
  createDirectory,
  removeFile,
  TERMINAL_CONFIG,
  writeFile,
} from "@/lib/terminal/storage";
import type { FileSystemNode } from "@/lib/terminal/types";
import { MacSymbol } from "./DesktopIcons";
import { PhoneGlyph } from "./PhoneGlyph";
import styles from "./MacNotes.module.css";

const root = "/home/guest/Notes";
const limit = TERMINAL_CONFIG.MAX_FILE_SIZE;
const pinKey = "mac.notes.pinned";

export interface MacNotesHandle {
  newNote: () => void;
  find: () => void;
  currentPath: () => string;
  exportText: () => void;
}

function readPins(): string[] {
  try {
    const pins: unknown = JSON.parse(localStorage.getItem(pinKey) ?? "null");
    if (Array.isArray(pins)) return pins.filter((p) => typeof p === "string");
  } catch {
    // Notes still work when storage is disabled.
  }
  return [postcard];
}

function readNote(fileSystem: FileSystemNode, path: string, now: Date) {
  const content = getFileContent(fileSystem, path);
  const text = typeof content === "string" ? content : "";
  const special = path === postcard;
  const split = text.indexOf("\n");
  const title = special ? "To my past self" : text.split("\n", 1)[0]!;
  const body = special ? text : split < 0 ? "" : text.slice(split + 1);
  const modified = navigateToPath(fileSystem, path)?.modified;
  const date = modified ? new Date(modified + " " + now.getFullYear()) : now;
  return {
    path,
    title,
    body,
    text,
    special,
    date: isNaN(date.getTime()) ? now : date,
  };
}

export function MacNotes({
  fileSystem,
  active,
  ref,
}: {
  fileSystem: FileSystemNode;
  active: boolean;
  ref?: Ref<MacNotesHandle>;
}) {
  const [selected, setSelected] = useState(postcard);
  const [folder, setFolder] = useState(root);
  const [pins, setPins] = useState(readPins);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [toggle, setToggle] = useState(false);
  const [dialog, setDialog] = useState<"folder" | "delete">();
  const [error, setError] = useState<string>();
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [opened] = useState(() => new Date());
  const search = useRef<HTMLInputElement>(null);
  const title = useRef<HTMLInputElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const dialogInput = useRef<HTMLInputElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const match = useRef("");
  const paths = [
    root,
    ...(listDirectory(fileSystem, root) ?? [])
      .filter((file) => file.type === "directory")
      .map((file) => root + "/" + file.name),
  ];
  const groups = paths.map((path) => ({
    path,
    files: [
      ...(path === root ? [postcard] : []),
      ...(listDirectory(fileSystem, path) ?? [])
        .filter((file) => file.type === "file" && file.name.endsWith(".txt"))
        .map((file) => path + "/" + file.name),
    ],
  }));
  const current = groups.find((group) => group.path === folder) ?? groups[0]!;
  const term = query.trim().toLowerCase();
  const entries = term ? groups.flatMap((group) => group.files) : current.files;
  const notes = entries
    .map((path) => readNote(fileSystem, path, opened))
    .filter((note) =>
      (note.title + "\n" + note.body).toLowerCase().includes(term),
    )
    .reverse()
    .sort((a, b) => b.date.getTime() - a.date.getTime());
  const pinned = notes.filter((note) => pins.includes(note.path));
  const others = notes.filter((note) => !pins.includes(note.path));
  const note =
    notes.find((item) => item.path === selected) ?? pinned[0] ?? others[0];
  const isPinned = !!note && pins.includes(note.path);

  function focusNote() {
    const term = match.current;
    match.current = "";
    if (term) {
      for (const field of [title.current, editor.current]) {
        if (!field) continue;
        const start = field.value.toLowerCase().indexOf(term);
        if (start < 0) continue;
        field.focus({ preventScroll: true });
        field.setSelectionRange(start, start + term.length);
        return;
      }
    }
    (title.current && !title.current.value
      ? title.current
      : editor.current
    )?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    if (!active) return;
    if (dialog) (dialogInput.current ?? cancel.current)?.focus();
    else if (searching) search.current?.select();
    else focusNote();
  }, [active, dialog, searching, selected]);
  useLayoutEffect(() => {
    list.current
      ?.querySelector('[aria-current="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [note?.path, isPinned]);

  function open(path: string) {
    setError(undefined);
    setSelected(path);
    setFolder(path === postcard ? root : path.slice(0, path.lastIndexOf("/")));
    setQuery("");
    setSearching(false);
    if (path === selected && !searching) focusNote();
  }
  function ensureRoot() {
    return navigateToPath(fileSystem, root)
      ? true
      : createDirectory(fileSystem, root);
  }
  function newNote() {
    if (dialog) return;
    const created = ensureRoot();
    if (created !== true) return setError(created);
    let n = 1;
    let path: string;
    do {
      path = current.path + "/note-" + n++ + ".txt";
    } while (navigateToPath(fileSystem, path));
    const result = writeFile(fileSystem, path, "");
    if (result !== true) return setError(result);
    open(path);
  }
  function find() {
    if (dialog) return;
    setSearching(true);
    search.current?.select();
  }
  function exportText() {
    if (!note) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([note.text], { type: "text/plain" }),
    );
    link.download = getFilename(note.path);
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  useImperativeHandle(ref, () => ({
    newNote,
    find,
    currentPath: () => note?.path ?? current.path,
    exportText,
  }));

  function save(text: string) {
    if (!note) return;
    const result = writeFile(fileSystem, note.path, text);
    setError(result === true ? undefined : result);
    if (result === true && searching) open(note.path);
    refresh();
  }
  // The title and body are two controls backed by one plain-text file.
  function splitTitle(field: HTMLInputElement, insertion: string) {
    if (!note) return;
    const before = field.value.slice(0, field.selectionStart ?? 0);
    const after = field.value.slice(field.selectionEnd ?? 0);
    const next =
      before + insertion + after + (note.body ? "\n" + note.body : "");
    save(next);
    if (next.length > limit) return;
    const cursor = insertion.length - insertion.lastIndexOf("\n") - 1;
    const body = editor.current;
    body?.focus();
    if (cursor)
      requestAnimationFrame(() => body?.setSelectionRange(cursor, cursor));
    else body?.setSelectionRange(0, 0);
  }
  function togglePin() {
    if (!note) return;
    const next = isPinned
      ? pins.filter((p) => p !== note.path)
      : [...pins, note.path];
    setPins(next);
    try {
      localStorage.setItem(pinKey, JSON.stringify(next));
    } catch {
      // Retain pins in memory when storage is unavailable.
    }
  }
  function checklist() {
    const field = editor.current;
    if (!field) return;
    field.focus();
    const start =
      field.value.slice(0, field.selectionStart).lastIndexOf("\n") + 1;
    const marker = field.value.slice(start, start + 2);
    field.setSelectionRange(
      start,
      start + (["☐ ", "☑ "].includes(marker) ? 2 : 0),
    );
    document.execCommand(
      "insertText",
      false,
      marker === "☐ " ? "☑ " : marker === "☑ " ? "" : "☐ ",
    );
  }
  function confirm() {
    if (dialog === "folder") {
      const name = dialogInput.current!.value.trim();
      if (!name || [".", ".."].includes(name) || name.includes("/"))
        return setError("Choose a folder name without slashes.");
      const created = ensureRoot();
      if (created !== true) return setError(created);
      const path = root + "/" + name;
      const result = createDirectory(fileSystem, path);
      if (result !== true) return setError(result);
      setFolder(path);
      setToggle(false);
      setQuery("");
      setSearching(false);
    } else if (note && !note.special) {
      const result = removeFile(fileSystem, note.path);
      if (result !== true) return setError(result);
      if (isPinned) togglePin();
      setSelected("");
      refresh();
    }
    setDialog(undefined);
    setError(undefined);
  }

  const sidebar = (
    <button
      title="Toggle Folders"
      aria-label="Toggle Folders"
      onClick={() => setToggle(!toggle)}
    >
      <PanelLeft size={18} strokeWidth={1.75} />
    </button>
  );

  return (
    <div
      className={styles.notes}
      data-active={active}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing || event.defaultPrevented) return;
        if (
          (event.metaKey || event.ctrlKey) &&
          ["f", "n"].includes(event.key.toLowerCase())
        ) {
          event.preventDefault();
          if (!dialog) {
            if (event.key.toLowerCase() === "f") find();
            else newNote();
          }
        } else if (event.key === "Escape" && (dialog || searching)) {
          event.preventDefault();
          event.stopPropagation();
          setDialog(undefined);
          setError(undefined);
          setSearching(false);
          setQuery("");
        }
      }}
    >
      <div className={styles.panes} data-toggle={toggle} inert={!!dialog}>
        <aside className={styles.folders} aria-label="Folders">
          <header data-window-drag>{sidebar}</header>
          <h3>On My Mac</h3>
          <div>
            {groups.map(({ path, files }) => (
              <button
                key={path}
                aria-current={current.path === path && !term}
                onClick={() => {
                  setFolder(path);
                  setSearching(false);
                  setQuery("");
                  setToggle(false);
                  setError(undefined);
                }}
              >
                <MacSymbol name="folder" />
                <span>{getFilename(path)}</span>
                <small>{files.length}</small>
              </button>
            ))}
          </div>
          <button
            onClick={() => {
              setError(undefined);
              setDialog("folder");
            }}
          >
            <FolderPlus size={16} /> New Folder
          </button>
        </aside>
        <div className={styles.collection}>
          <header data-window-drag>
            {sidebar}
            <div>
              <strong>
                {term ? "Search Results" : getFilename(current.path)}
              </strong>
              <small>
                {notes.length} {notes.length === 1 ? "Note" : "Notes"}
              </small>
            </div>
            <button
              title="New Note (⌘N)"
              aria-label="New Note"
              onClick={newNote}
            >
              <PhoneGlyph name="square.and.pencil" size={20} />
            </button>
          </header>
          <div className={styles.list} ref={list} aria-label="Notes list">
            {[pinned, others].map(
              (items, index) =>
                !!items.length && (
                  <div key={index}>
                    <h3>
                      {index === 0 ? (
                        <>
                          <Pin size={12} fill="currentColor" /> Pinned
                        </>
                      ) : term ? (
                        "Notes"
                      ) : (
                        "Recent"
                      )}
                    </h3>
                    {items.map((item) => (
                      <button
                        key={item.path}
                        aria-current={note === item}
                        onClick={() => {
                          match.current = term;
                          open(item.path);
                        }}
                      >
                        <strong>{item.title.trim() || "New Note"}</strong>
                        <span>
                          <time>
                            {item.date.toLocaleTimeString("en-US", {
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </time>
                          {item.body.trim() ||
                            (item.special
                              ? "postcard.txt"
                              : "No additional text")}
                        </span>
                      </button>
                    ))}
                  </div>
                ),
            )}
            {!notes.length && <p>{term ? "No Results" : "No Notes"}</p>}
          </div>
        </div>
        <div className={styles.paper}>
          <header data-window-drag>
            <div className={styles.tools}>
              <button
                aria-label="Delete Note"
                title="Delete Note"
                disabled={!note || note.special}
                onClick={() => {
                  setError(undefined);
                  setDialog("delete");
                }}
              >
                <PhoneGlyph name="trash" size={18} />
              </button>
              <button
                title={isPinned ? "Unpin Note" : "Pin Note"}
                aria-label={isPinned ? "Unpin Note" : "Pin Note"}
                disabled={!note}
                aria-pressed={isPinned}
                onClick={togglePin}
              >
                <Pin size={16} fill={isPinned ? "currentColor" : "none"} />
              </button>
              <button
                title="Toggle Checklist"
                aria-label="Toggle Checklist"
                disabled={!note}
                onClick={checklist}
              >
                <ListChecks size={19} />
              </button>
            </div>
            <button
              title="Export as Plain Text"
              aria-label="Export as Plain Text"
              onClick={exportText}
              disabled={!note}
            >
              <PhoneGlyph name="arrow.down.to.line" size={18} />
            </button>
            {searching ? (
              <label className={styles.search}>
                <MacSymbol name="search" />
                <input
                  ref={search}
                  aria-label="Search Notes"
                  value={query}
                  placeholder="Search"
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      note &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      match.current = term;
                      open(note.path);
                    }
                  }}
                />
                <button
                  aria-label="Close Search"
                  onClick={() => {
                    setSearching(false);
                    setQuery("");
                  }}
                >
                  <PhoneGlyph name="xmark.circle.fill" size={15} />
                </button>
              </label>
            ) : (
              <button
                title="Search Notes (⌘F)"
                aria-label="Search Notes"
                onClick={find}
              >
                <MacSymbol name="search" />
              </button>
            )}
          </header>
          {note ? (
            <div key={note.path} className={styles.editor}>
              <time>
                {note.date.toLocaleString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </time>
              {note.special ? (
                <h2>To my past self</h2>
              ) : (
                <input
                  ref={title}
                  aria-label="Note title"
                  placeholder="Title"
                  value={note.title}
                  maxLength={limit - (note.body ? note.body.length + 1 : 0)}
                  onChange={(event) =>
                    save(
                      event.target.value + (note.body ? "\n" + note.body : ""),
                    )
                  }
                  onPaste={(event) => {
                    const paste = event.clipboardData
                      .getData("text/plain")
                      .replaceAll("\r\n", "\n");
                    if (!paste.includes("\n")) return;
                    event.preventDefault();
                    splitTitle(event.currentTarget, paste);
                  }}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      splitTitle(event.currentTarget, "\n");
                    }
                  }}
                />
              )}
              <textarea
                ref={editor}
                aria-label={note.special ? "Postcard to the past" : "Note body"}
                placeholder={
                  note.special
                    ? "Leave a message for yourself in the old terminal…"
                    : undefined
                }
                value={note.body}
                maxLength={
                  note.special
                    ? limit
                    : Math.max(0, limit - note.title.length - 1)
                }
                onChange={(event) =>
                  save(
                    (note.special ? "" : note.title + "\n") +
                      event.target.value,
                  )
                }
              />
            </div>
          ) : (
            <p>{term ? "No Results" : "No Note Selected"}</p>
          )}
        </div>
      </div>
      {dialog && (
        <div className={styles.overlay}>
          <form
            role="dialog"
            aria-modal="true"
            aria-label={dialog === "folder" ? "New Folder" : "Delete Note"}
            onSubmit={(event) => {
              event.preventDefault();
              confirm();
            }}
          >
            <strong>
              {dialog === "folder" ? "New Folder" : "Delete this note?"}
            </strong>
            {dialog === "folder" ? (
              <input
                aria-label="Folder name"
                ref={dialogInput}
                placeholder="Folder name"
                required
                maxLength={48}
              />
            ) : (
              <p>
                This will also remove {getFilename(note?.path ?? "")} from
                Finder.
              </p>
            )}
            <div>
              <button
                ref={cancel}
                type="button"
                onClick={() => {
                  setDialog(undefined);
                  setError(undefined);
                }}
              >
                Cancel
              </button>
              <button type="submit" data-delete={dialog === "delete"}>
                {dialog === "folder" ? "Create" : "Delete"}
              </button>
            </div>
          </form>
        </div>
      )}
      {error && <footer role="alert">{error}</footer>}
    </div>
  );
}
