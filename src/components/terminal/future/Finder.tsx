import { lazy, Suspense, useState, type Ref } from "react";
import { contentDataToMarkdown } from "@/lib/terminal/content-to-markdown";
import {
  getFilename,
  getParentPath,
  navigateToPath,
} from "@/lib/terminal/file-system";
import type { FileSystemNode } from "@/lib/terminal/types";
import { DesktopIcon, MacSymbol } from "./DesktopIcons";
import styles from "./Finder.module.css";

const Markdown = lazy(() => import("react-markdown"));

export const home = "/home/guest";
export const chronos = "/root/projects/chronos/README.md";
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
  mobile?: boolean;
  onHome?: () => void;
  list?: boolean;
  sidebar?: boolean;
  hiddenFiles?: boolean;
  onHiddenFiles?: (shown: boolean) => void;
  searchRef?: Ref<HTMLInputElement>;
}

function Preview({ node }: { node: FileSystemNode }) {
  const content = node.content;
  if (!content) return <p>This file is empty.</p>;
  if (content === "__RESTRICTED__") return <p>Permission denied.</p>;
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

export function Finder({
  fileSystem,
  path,
  onNavigate,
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
  const node = navigateToPath(fileSystem, path);
  const directory = node?.type === "directory";
  const listView = directory && !mobile && list;
  const query = search.trim().toLowerCase();
  const files = Object.values(node?.children ?? {}).filter(
    (file) =>
      (showHidden || !file.name.startsWith(".")) &&
      file.name.toLowerCase().includes(query),
  );
  if (listView)
    files.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  const root = path === home;
  const parent = path === chronos ? home : getParentPath(path);
  const title = root
    ? "Home"
    : path === chronos
      ? "Chronos"
      : getFilename(path) || "Macintosh HD";

  function navigate(destination: string) {
    setSearch("");
    onNavigate(destination);
  }

  function childPath(name: string) {
    return path === "/" ? "/" + name : path + "/" + name;
  }

  const shortcuts = favorites.map(({ name, path: destination, icon }) => {
    const label = mobile && destination === home ? "Browse" : name;
    const selected =
      path === destination ||
      (mobile && destination !== home && path.startsWith(destination + "/"));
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
      title="Show hidden files"
      aria-label="Show hidden files"
      aria-pressed={showHidden}
      onClick={() => {
        if (hiddenFiles === undefined) setLocalHidden(!showHidden);
        onHiddenFiles?.(!showHidden);
      }}
    >
      <MacSymbol name={showHidden ? "eye" : "eyeSlash"} />
    </button>
  );
  const searchField = (
    <label>
      <MacSymbol name="search" />
      <input
        ref={searchRef}
        type="search"
        aria-label="Search this folder"
        placeholder="Search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
    </label>
  );
  const empty = query ? "No matches" : "Empty folder";
  const contents = !node ? (
    <p>This item is no longer here.</p>
  ) : listView ? (
    <table className={styles.list} aria-label={title}>
      <thead>
        <tr>
          <th scope="col" aria-sort="ascending">
            Name
          </th>
          <th scope="col">Kind</th>
          <th scope="col">Date Modified</th>
        </tr>
      </thead>
      <tbody>
        {files.map((file) => (
          <tr key={file.name}>
            <td>
              <button
                title={file.name}
                onClick={() => navigate(childPath(file.name))}
              >
                <FileIcon file={file} />
                <span>{file.name}</span>
              </button>
            </td>
            <td>{fileKind(file)}</td>
            <td>{file.modified || "—"}</td>
          </tr>
        ))}
        {!files.length && (
          <tr>
            <td colSpan={3}>{empty}</td>
          </tr>
        )}
      </tbody>
    </table>
  ) : directory ? (
    <div className={styles.files}>
      {files.map((file) => {
        const destination = childPath(file.name);
        return (
          <button key={file.name} onClick={() => navigate(destination)}>
            <FileIcon file={file} />
            {file.name}
            {mobile && (
              <small>
                {fileDetails(
                  file.type === "symlink"
                    ? navigateToPath(fileSystem, destination)
                    : file,
                  showHidden,
                )}
              </small>
            )}
          </button>
        );
      })}
      {!files.length && <p>{empty}</p>}
    </div>
  ) : (
    <article className={styles.preview}>
      <Preview node={node} />
    </article>
  );

  if (mobile) {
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
          {contents}
        </div>
        <nav className={styles.favorites} aria-label="Favorites">
          {shortcuts}
        </nav>
      </div>
    );
  }

  return (
    <div className={styles.finder} data-sidebar={sidebar}>
      {sidebar && (
        <aside className={styles.sidebar}>
          <span>Favorites</span>
          {shortcuts}
        </aside>
      )}
      <div className={styles.toolbar}>
        <button
          disabled={root || path === "/"}
          onClick={() => navigate(parent)}
          aria-label="Enclosing folder"
          title="Enclosing folder"
        >
          <MacSymbol name="back" />
        </button>
        <strong>{title}</strong>
        {directory && (
          <>
            {toggleHidden}
            {searchField}
          </>
        )}
      </div>
      <div className={styles.contents} data-list={listView}>
        {contents}
      </div>
    </div>
  );
}
