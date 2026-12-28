import {
  lazy,
  Suspense,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from "react";
import {
  BriefcaseBusiness,
  GraduationCap,
  Guitar,
  List,
  Mail,
  Newspaper,
  UserRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { contentDataToMarkdown } from "@/lib/terminal/content-to-markdown";
import {
  chronos,
  getFilename,
  getParentPath,
  navigateToPath,
} from "@/lib/terminal/file-system";
import type { FileSystemNode } from "@/lib/terminal/types";
import { DesktopIcon, MacSymbol } from "./DesktopIcons";
import { PhoneGlyph } from "./PhoneGlyph";
import styles from "./Finder.module.css";

const Markdown = lazy(() => import("react-markdown"));

export const home = "/home/guest";
export const projects = home + "/projects";

const favorites = [
  { name: "Home", path: home, icon: "house" },
  { name: "Projects", path: projects, icon: "folder" },
  { name: "About", path: home + "/about", icon: "person" },
  { name: "Chronos", path: chronos, icon: "hourglass" },
] as const;

interface FinderProps {
  fileSystem: FileSystemNode;
  path: string;
  onNavigate: (path: string) => void;
  onBack?: () => void;
  onForward?: () => void;
  onList?: (list: boolean) => void;
  onInfo?: (path: string) => void;
  mobile?: boolean;
  onHome?: () => void;
  list?: boolean;
  sidebar?: boolean;
  hiddenFiles?: boolean;
  onHiddenFiles?: (shown: boolean) => void;
  searchRef?: Ref<HTMLInputElement>;
}

function Preview({ node }: { node: FileSystemNode }) {
  if (node.restricted) return <p>Permission denied.</p>;
  const content = node.content;
  if (!content) return <p>This file is empty.</p>;
  if (typeof content === "string" && content.startsWith("[Binary file"))
    return <p>No preview available for this file.</p>;
  const source =
    typeof content === "string" ? content : contentDataToMarkdown(content);
  return node.name.endsWith(".md") ? (
    <Suspense fallback={<pre>{source}</pre>}>
      <Markdown skipHtml disallowedElements={["img"]}>
        {source ?? "No preview available."}
      </Markdown>
    </Suspense>
  ) : (
    <pre>{source}</pre>
  );
}

function fileDetails(file: FileSystemNode | null, showHidden: boolean) {
  if (!file) return;
  if (file.type !== "directory") return file.modified;
  const count = Object.keys(file.children ?? {}).filter(
    (name) => showHidden || !name.startsWith("."),
  ).length;
  return count === 1 ? "1 item" : count + " items";
}

export function FileIcon({ file }: { file: FileSystemNode }) {
  if (file.type !== "directory" && file.type !== "symlink")
    return <DesktopIcon name="document" />;
  return (
    <DesktopIcon
      name={file.name === "projects" ? "developerFolder" : "folder"}
    />
  );
}

export function fileKind(file: FileSystemNode) {
  if (file.type === "directory") return "Folder";
  if (file.type === "symlink") return "Alias";
  if (file.type === "executable") return "Unix executable";
  switch (file.name.split(".").pop()?.toLowerCase()) {
    case "md":
      return "Markdown";
    case "png":
      return "PNG image";
    case "ts":
      return "TypeScript";
    case "py":
      return "Python script";
    case "rs":
      return "Rust source";
    case "yaml":
      return "YAML document";
    case "log":
      return "Log file";
    case "txt":
      return "Plain text";
    default:
      return "Document";
  }
}

const emblems: Record<string, LucideIcon> = {
  about: UserRound,
  blog: Newspaper,
  contact: Mail,
  education: GraduationCap,
  experience: BriefcaseBusiness,
  hobbies: Guitar,
  skills: Wrench,
};

function ItemIcon({ file }: { file: FileSystemNode }) {
  const Emblem =
    file.type === "directory" && Object.hasOwn(emblems, file.name)
      ? emblems[file.name]
      : undefined;
  return (
    <span className={styles.art} aria-hidden>
      <FileIcon file={file} />
      {Emblem && <Emblem size="0.4em" strokeWidth={2.6} />}
    </span>
  );
}

function PathBar({
  path,
  onNavigate,
}: Pick<FinderProps, "path" | "onNavigate">) {
  const parts = path.split("/").filter(Boolean);
  const paths = [
    "/",
    ...parts.map((_, i) => "/" + parts.slice(0, i + 1).join("/")),
  ];
  return (
    <div className={styles.path} role="group" aria-label="Path">
      {paths.map((destination) => (
        <button
          key={destination}
          title={destination}
          aria-label={"Go to " + destination}
          onClick={() => onNavigate(destination)}
        >
          {destination === "/" ? (
            <DesktopIcon name="drive" />
          ) : (
            <>
              <PhoneGlyph name="chevron.right" size={10} />
              {destination === home ? (
                <MacSymbol name="house" />
              ) : (
                <DesktopIcon name="folder" />
              )}
            </>
          )}
          <span>{getFilename(destination) || "Macintosh HD"}</span>
        </button>
      ))}
    </div>
  );
}

// The shell stores modification dates as "Mon DD HH:mm" without a year.
function dateKey(file: FileSystemNode) {
  const [month, day, time] = file.modified.trim().split(/\s+/);
  return (
    "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(month ?? "") +
    " " +
    day +
    " " +
    time
  );
}

const columns = [
  { label: "Name", value: (file: FileSystemNode) => file.name },
  { label: "Date Modified", value: dateKey },
  { label: "Kind", value: fileKind },
];

export function Finder({
  fileSystem,
  path,
  onNavigate,
  onBack,
  onForward,
  onList,
  onInfo,
  mobile = false,
  onHome,
  list = false,
  sidebar = true,
  hiddenFiles,
  onHiddenFiles,
  searchRef,
}: FinderProps) {
  const [localHidden, setLocalHidden] = useState(false);
  const showHidden = hiddenFiles ?? localHidden;
  const [search, setSearch] = useState("");
  const [selection, setSelection] = useState<string>();
  const [quickLook, setQuickLook] = useState(false);
  const [{ column, reverse }, setSort] = useState({
    column: columns[0]!,
    reverse: false,
  });
  const contents = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const id = useId();
  const node = navigateToPath(fileSystem, path);
  const directory = node?.type === "directory" && !node.restricted;
  const query = search.trim().toLowerCase();
  const files = Object.values(directory ? (node.children ?? {}) : {}).filter(
    (file) =>
      (showHidden || !file.name.startsWith(".")) &&
      file.name.toLowerCase().includes(query),
  );
  if (!mobile)
    files.sort((a, b) => {
      const diff = column
        .value(a)
        .localeCompare(column.value(b), "en", { numeric: true });
      return (reverse ? -diff : diff) || a.name.localeCompare(b.name);
    });

  const root = path === home;
  const parent = path === chronos ? home : getParentPath(path);
  const title = root
    ? "Home"
    : path === chronos
      ? "Chronos"
      : getFilename(path) || "Macintosh HD";
  const childPath = (name: string) => (path === "/" ? "/" : path + "/") + name;
  const index = files.findIndex((file) => file.name === selection);
  const selected = files[index];
  const selectedPath = selected && childPath(selected.name);
  const preview =
    quickLook && selectedPath && navigateToPath(fileSystem, selectedPath);

  const isPreviewing = !!preview;
  useLayoutEffect(() => {
    if (!mobile)
      (dialog.current ?? contents.current)?.focus({ preventScroll: true });
  }, [mobile, path, isPreviewing]);

  function navigate(destination: string) {
    setSearch("");
    setSelection(undefined);
    setQuickLook(false);
    onNavigate(destination);
  }

  function selectAt(next: number) {
    const item = files[next];
    if (!item) return;
    setSelection(item.name);
    if (!preview) setQuickLook(false);
    const element = contents.current?.children[next];
    element?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function handleKeys(event: KeyboardEvent) {
    if (!directory || event.defaultPrevented || event.altKey || event.ctrlKey)
      return;
    const { key } = event;
    if (event.metaKey && key !== "ArrowDown") return;
    if (key !== "Escape" && (event.target as Element).closest("button,a"))
      return;
    if (key === "Escape") {
      if (preview) setQuickLook(false);
      else if (selected) setSelection(undefined);
      else return;
    } else if ((key === "Enter" || event.metaKey) && selectedPath) {
      navigate(selectedPath);
    } else if (key === " " && selected) {
      if (!event.repeat) setQuickLook(!quickLook);
    } else if (key === "Home" || key === "End") {
      selectAt(key === "Home" ? 0 : files.length - 1);
    } else if (key.startsWith("Arrow")) {
      // Read the rendered first row so resizing the window or toggling the
      // sidebar changes the vertical step without a parallel layout model.
      const items = contents.current?.children;
      let step = 1;
      if (!list && items && (key === "ArrowDown" || key === "ArrowUp")) {
        while (
          items[step] &&
          (items[step] as HTMLElement).offsetTop ===
            (items[0] as HTMLElement).offsetTop
        )
          step++;
      }
      const delta = key === "ArrowRight" || key === "ArrowDown" ? step : -step;
      selectAt(
        index < 0 ? 0 : Math.min(files.length - 1, Math.max(0, index + delta)),
      );
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }

  const shortcuts = favorites.map(({ name, path: destination, icon }) => {
    const label = mobile && destination === home ? "Browse" : name;
    const selected =
      path === destination ||
      (destination !== home && path.startsWith(destination + "/"));
    return (
      <button
        key={name}
        onClick={() => navigate(destination)}
        title={label}
        aria-label={label}
        aria-current={selected}
      >
        <MacSymbol name={icon} />
        <span>{label}</span>
      </button>
    );
  });

  const toggleHidden = (
    <button
      title={showHidden ? "Hide hidden files" : "Show hidden files"}
      aria-label="Show hidden files"
      aria-pressed={showHidden}
      onClick={() => {
        if (hiddenFiles === undefined) setLocalHidden(!showHidden);
        onHiddenFiles?.(!showHidden);
        contents.current?.focus({ preventScroll: true });
      }}
    >
      <MacSymbol name={mobile && showHidden ? "eye" : "eyeSlash"} />
    </button>
  );
  const searchField = (
    <label data-filled={!!search}>
      <MacSymbol name="search" />
      <input
        ref={searchRef}
        type="search"
        aria-label="Search this folder"
        placeholder="Search"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          setSelection(undefined);
          setQuickLook(false);
        }}
        onKeyDown={
          mobile
            ? undefined
            : (event) => {
                if (event.key === "ArrowDown" || event.key === "Enter") {
                  event.preventDefault();
                  contents.current?.focus({ preventScroll: true });
                  selectAt(0);
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  setSearch("");
                  contents.current?.focus({ preventScroll: true });
                }
              }
        }
      />
    </label>
  );
  const empty = query ? "No matches" : "Empty folder";
  const filePreview = !node ? (
    <p>This item is no longer here.</p>
  ) : (
    <article className={styles.preview}>
      <Preview node={node} />
    </article>
  );

  if (mobile) {
    const phoneContents = directory ? (
      <div className={styles.files}>
        {files.map((file) => {
          const destination = childPath(file.name);
          return (
            <button key={file.name} onClick={() => navigate(destination)}>
              <FileIcon file={file} />
              {file.name}
              <small>
                {fileDetails(
                  file.type === "symlink"
                    ? navigateToPath(fileSystem, destination)
                    : file,
                  showHidden,
                )}
              </small>
            </button>
          );
        })}
        {!files.length && <p>{empty}</p>}
      </div>
    ) : (
      filePreview
    );
    const back = root
      ? "Home Screen"
      : parent === home
        ? "On My iPhone"
        : getFilename(parent);
    return (
      <div className={styles.phone}>
        <nav className={styles.navigation} aria-label="Files">
          <button
            aria-label={"Back to " + back}
            onClick={root ? onHome : () => navigate(parent)}
          >
            <MacSymbol name="back" />
            <span>{directory ? back : "Files"}</span>
          </button>
          {directory ? (
            toggleHidden
          ) : (
            <>
              <strong>{title}</strong>
              <button onClick={onHome ?? (() => navigate(parent))}>Done</button>
            </>
          )}
        </nav>
        <div className={styles.page} key={path}>
          {directory && (
            <>
              <h1>{root ? "On My iPhone" : title}</h1>
              {searchField}
            </>
          )}
          {phoneContents}
        </div>
        <nav className={styles.favorites} aria-label="Favorites">
          {shortcuts}
        </nav>
      </div>
    );
  }

  return (
    <div
      className={styles.finder}
      data-sidebar={sidebar}
      data-finder-selection={selectedPath}
    >
      {sidebar && (
        <aside className={styles.sidebar}>
          <div data-window-drag />
          <div className={styles.places}>
            <h2>Favorites</h2>
            {shortcuts}
            <button
              onClick={() => navigate(home + "/experience")}
              aria-current={path.startsWith(home + "/experience")}
            >
              <BriefcaseBusiness size={17} aria-hidden />
              Experience
            </button>
            <button
              onClick={() => navigate(home + "/blog")}
              aria-current={path.startsWith(home + "/blog")}
            >
              <Newspaper size={17} aria-hidden />
              Blog
            </button>
            <h2>Locations</h2>
            <button onClick={() => navigate("/")} aria-current={path === "/"}>
              <DesktopIcon name="drive" />
              Macintosh HD
            </button>
          </div>
        </aside>
      )}
      <div className={styles.toolbar} data-window-drag>
        <div className={styles.group}>
          <button
            disabled={!onBack}
            onClick={onBack}
            aria-label="Back"
            title="Back (⌘[)"
          >
            <PhoneGlyph name="chevron.left" />
          </button>
          <button
            disabled={!onForward}
            onClick={onForward}
            aria-label="Forward"
            title="Forward (⌘])"
          >
            <PhoneGlyph name="chevron.right" />
          </button>
          <button
            disabled={root || path === "/"}
            onClick={() => navigate(parent)}
            aria-label="Enclosing folder"
            title="Enclosing folder (⌘↑)"
          >
            <PhoneGlyph name="chevron.up" />
          </button>
        </div>
        <strong title={title}>{title}</strong>
        {directory && onList && (
          <div className={styles.group}>
            {[false, true].map((asList) => (
              <button
                key={String(asList)}
                title={asList ? "List view (⌘2)" : "Icon view (⌘1)"}
                aria-label={asList ? "List view" : "Icon view"}
                aria-pressed={asList === list}
                onClick={() => {
                  onList(asList);
                  contents.current?.focus({ preventScroll: true });
                }}
              >
                {asList ? (
                  <List size={18} aria-hidden />
                ) : (
                  <PhoneGlyph name="square.grid.2x2.fill" />
                )}
              </button>
            ))}
          </div>
        )}
        {(directory || onInfo) && (
          <div className={styles.group}>
            {directory && (
              <>
                <button
                  title="Quick Look (Space)"
                  aria-label="Quick Look"
                  disabled={!selected}
                  onClick={() => setQuickLook(true)}
                >
                  <MacSymbol name="eye" />
                </button>
                {toggleHidden}
              </>
            )}
            {onInfo && (
              <button
                title="Get Info (⌘I)"
                aria-label="Get Info"
                onClick={() => onInfo(selectedPath ?? path)}
              >
                <PhoneGlyph name="info.circle" />
              </button>
            )}
          </div>
        )}
        {directory && searchField}
      </div>
      <div className={styles.main}>
        {directory && list && (
          <div className={styles.headings}>
            {columns.map((item) => (
              <button
                key={item.label}
                onClick={() =>
                  setSort({
                    column: item,
                    reverse: column === item && !reverse,
                  })
                }
              >
                {item.label}
                {column === item && (
                  <PhoneGlyph
                    name={reverse ? "chevron.down" : "chevron.up"}
                    size={12}
                  />
                )}
              </button>
            ))}
          </div>
        )}
        <div
          ref={contents}
          data-finder-contents
          data-list={list}
          className={styles.contents}
          tabIndex={0}
          role={directory ? "listbox" : "region"}
          aria-label={title}
          aria-activedescendant={selected ? id + index : undefined}
          onKeyDown={handleKeys}
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelection(undefined);
          }}
        >
          {directory
            ? files.map((file, i) => (
                <div
                  key={file.name}
                  role="option"
                  id={id + i}
                  aria-label={file.name}
                  title={file.name}
                  aria-selected={file === selected}
                  data-dotfile={file.name.startsWith(".")}
                  onClick={() => {
                    setSelection(file.name);
                    setQuickLook(false);
                    contents.current?.focus({ preventScroll: true });
                  }}
                  onDoubleClick={() => navigate(childPath(file.name))}
                >
                  <ItemIcon file={file} />
                  <span>{file.name}</span>
                  {list && (
                    <>
                      <span>{file.modified}</span>
                      <span>{fileKind(file)}</span>
                    </>
                  )}
                </div>
              ))
            : filePreview}
        </div>
        {directory && !files.length && <p className={styles.empty}>{empty}</p>}
      </div>
      <footer className={styles.footer}>
        <PathBar path={directory ? path : parent} onNavigate={navigate} />
        {directory && (
          <span>
            {selected ? "1 of " : ""}
            {files.length} {files.length === 1 ? "item" : "items"}
          </span>
        )}
      </footer>
      {preview && selectedPath && (
        <div
          className={styles.overlay}
          onClick={(event) => {
            if (event.target === event.currentTarget) setQuickLook(false);
          }}
        >
          <div
            className={styles.quickLook}
            ref={dialog}
            role="dialog"
            aria-label="Quick Look"
            tabIndex={-1}
            onKeyDown={handleKeys}
          >
            <div data-window-drag>
              <button
                aria-label="Close Quick Look"
                onClick={() => setQuickLook(false)}
              >
                <PhoneGlyph name="xmark" size={12} />
              </button>
              <strong>{selection}</strong>
              <button onClick={() => navigate(selectedPath)}>Open</button>
            </div>
            <article key={selectedPath} className={styles.preview}>
              {preview.type === "directory" && !preview.restricted ? (
                <div className={styles.summary}>
                  <ItemIcon file={preview} />
                  <strong>{selection}</strong>
                  <span>Folder · {fileDetails(preview, showHidden)}</span>
                </div>
              ) : (
                <Preview node={preview} />
              )}
            </article>
          </div>
        </div>
      )}
    </div>
  );
}
