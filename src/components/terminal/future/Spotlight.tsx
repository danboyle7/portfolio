import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { FileSystemNode } from "@/lib/terminal/types";
import { navigateToPath } from "@/lib/terminal/file-system";
import { apps, appIcons, type App } from "./DesktopWindow";
import { DesktopIcon, MacSymbol } from "./DesktopIcons";
import { FileIcon, home } from "./Finder";
import { desktopFiles } from "./MacDesktop";
import styles from "./Spotlight.module.css";

interface Result {
  name: string;
  detail: string;
  icon: ReactNode;
  run: () => void;
}
interface Props {
  fileSystem: FileSystemNode;
  open: (app: App) => void;
  browse: (path: string) => void;
  close: () => void;
}
function index({ fileSystem, open, browse }: Props) {
  const results: Result[] = apps.map((app) => ({
    name: app,
    detail: "Application",
    icon: <DesktopIcon name={appIcons[app]} />,
    run: () => open(app),
  }));
  for (const { name, icon, path } of desktopFiles)
    results.push({
      name,
      icon: <DesktopIcon name={icon} />,
      detail: "Desktop",
      run: () => browse(path),
    });
  const seen = new Set<FileSystemNode>();
  function walk(folder: FileSystemNode | null, path: string) {
    if (!folder || folder.restricted || seen.has(folder)) return;
    seen.add(folder);
    for (const file of Object.values(folder.children ?? {})) {
      if (file.restricted || file.name.startsWith(".")) continue;
      const next = path + "/" + file.name;
      // Projects is a link to /var/www/projects in the guest filesystem.
      const target =
        file.type === "symlink" ? navigateToPath(fileSystem, next) : file;
      if (!target || target.restricted) continue;
      if (
        !desktopFiles.some(
          (item) =>
            item.path === next &&
            item.name.toLowerCase() === file.name.toLowerCase(),
        )
      )
        results.push({
          name: file.name,
          detail: path.replace(home, "~"),
          icon: <FileIcon file={file} />,
          run: () => browse(next),
        });
      if (target.type === "directory") walk(target, next);
    }
  }
  walk(navigateToPath(fileSystem, home), home);
  return results;
}

export function Spotlight(props: Props) {
  const [query, set] = useState("");
  const [selected, select] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const term = query.toLowerCase().trim();
  const options = index(props);
  const results = term
    ? options
        .filter(({ name }) => name.toLowerCase().includes(term))
        .sort(
          (a, b) =>
            a.name.toLowerCase().indexOf(term) -
            b.name.toLowerCase().indexOf(term),
        )
    : options.slice(0, 6);
  useLayoutEffect(() => {
    list.current
      ?.querySelector("[aria-selected=true]")
      ?.scrollIntoView({ block: "nearest" });
  }, [selected, query]);
  function choose(result?: Result) {
    if (result) {
      props.close();
      result.run();
    }
  }
  return (
    <div
      className={styles.scrim}
      onPointerDown={(e) => {
        if (e.currentTarget === e.target) props.close();
      }}
    >
      <section
        role="dialog"
        aria-label="Spotlight Search"
        aria-modal="true"
        className={styles.search}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Escape") {
            e.preventDefault();
            props.close();
          } else if (e.key === "Tab") {
            e.preventDefault();
          } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            choose(results[selected]);
          } else if (
            results.length &&
            (e.key === "ArrowDown" || e.key === "ArrowUp")
          ) {
            e.preventDefault();
            select(
              (selected + results.length + (e.key === "ArrowUp" ? -1 : 1)) %
                results.length,
            );
          }
        }}
      >
        <label>
          <MacSymbol name="search" />
          <input
            type="search"
            role="combobox"
            aria-label="Spotlight Search"
            placeholder="Spotlight Search"
            autoFocus
            autoComplete="off"
            value={query}
            aria-expanded={!!results.length}
            aria-controls="spotlight-results"
            aria-activedescendant={
              results.length ? "match-" + selected : undefined
            }
            onChange={(e) => {
              set(e.target.value);
              select(0);
            }}
          />
        </label>
        <div
          className={styles.results}
          id="spotlight-results"
          role="listbox"
          aria-label={term ? "Results" : "Applications"}
          ref={list}
        >
          {results.map((item, i) => (
            <button
              key={i}
              id={"match-" + i}
              tabIndex={-1}
              role="option"
              aria-selected={selected === i}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(item)}
            >
              {item.icon}
              <span>{item.name}</span>
              <small>{item.detail}</small>
            </button>
          ))}
        </div>
        {!results.length && <p>No results for “{query}”</p>}
      </section>
    </div>
  );
}
