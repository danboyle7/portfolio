import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { MacSymbol } from "./DesktopIcons";
import { MacContext, type AppMenu, type MenuItem } from "./mac";
import { MacStatus } from "./MacStatus";
import styles from "./MacMenuBar.module.css";

interface Props {
  menus: AppMenu[];
  onSettings: () => void;
  onSpotlight: () => void;
  night: boolean;
  onNight: (night: boolean) => void;
}

export function MacMenuBar({
  menus,
  night,
  onNight,
  onSpotlight,
  onSettings,
}: Props) {
  const desk = useContext(MacContext)!;
  const bar = useRef<HTMLElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const previous = useRef<HTMLElement | null>(null);
  const held = useRef(false);
  const [menu, setMenu] = useState<string>();
  const [highlight, setHighlight] = useState(-1);
  const [query, setQuery] = useState("");
  const active = menus.find((group) => group.name === menu);
  const searching = menu === "Help" && !!query.trim();
  const items: MenuItem[] = searching
    ? menus.flatMap((group) =>
        group.items.flatMap((item, i) => {
          if (!item.label.toLowerCase().includes(query.trim().toLowerCase()))
            return [];
          if (group.name === "Help") return [item];
          // Locate a command in its original menu without executing it.
          return [
            {
              label: group.name + " › " + item.label,
              run: () => show(group.name, i),
            },
          ];
        }),
      )
    : (active?.items ?? []);

  function show(next?: string, index = -1) {
    if (!menu && next) {
      const target = document.activeElement;
      previous.current = target instanceof HTMLElement ? target : null;
    }
    if (!next || (menu === "Help" && next !== "Help"))
      previous.current?.focus({ preventScroll: true });
    setMenu(next);
    setHighlight(index);
    setQuery("");
  }

  function choose(item: MenuItem) {
    if (item.disabled) return;
    show();
    item.run();
  }

  useLayoutEffect(() => {
    const panel = popup.current;
    if (!panel) {
      if (menu)
        bar.current
          ?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')
          ?.focus({ preventScroll: true });
      return;
    }
    // Use local pixels. The whole desktop is projected through a 3D camera.
    const fit = () => {
      const anchor = panel.parentElement!;
      panel.style.left =
        Math.min(
          0,
          bar.current!.clientWidth - anchor.offsetLeft - panel.offsetWidth - 5,
        ) + "px";
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(bar.current!);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [menu]);

  useLayoutEffect(() => {
    const row = popup.current?.querySelector<HTMLElement>(
      '[data-highlight="true"]',
    );
    if (row) row.scrollIntoView({ block: "nearest" });
  }, [menu, highlight]);

  useEffect(() => {
    if (!menu) return;
    const outside = (event: PointerEvent) => {
      if (!bar.current?.contains(event.target as Node)) show();
    };
    const release = (event: MouseEvent) => {
      if (held.current && !bar.current?.contains(event.target as Node)) show();
      held.current = false;
    };
    const dismiss = () => show();
    function keys(event: KeyboardEvent) {
      if (
        event.key === "F1" ||
        (event.ctrlKey && event.key.toLowerCase() === "h")
      ) {
        show();
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing)
        return;
      const key = event.key;
      if (key === "Escape" || (active && key === "Tab")) {
        show();
        if (key === "Tab") return;
      } else if (!active) return;
      else if (key === "ArrowDown" || key === "ArrowUp") {
        const direction = key === "ArrowDown" ? 1 : -1;
        let i = highlight === -1 && direction === -1 ? 0 : highlight;
        let remaining = items.length;
        while (remaining-- > 0) {
          i = (i + direction + items.length) % items.length;
          if (!items[i]!.disabled) {
            setHighlight(i);
            break;
          }
        }
      } else if ((key === "ArrowLeft" || key === "ArrowRight") && !query) {
        const index = menus.indexOf(active) + (key === "ArrowRight" ? 1 : -1);
        show(menus[(index + menus.length) % menus.length]!.name);
      } else if (key === "Enter" || (key === " " && menu !== "Help")) {
        const entry = items[highlight] ?? items.find((item) => !item.disabled);
        if (entry) choose(entry);
      } else if (menu === "Help" && event.target instanceof HTMLInputElement)
        return;
      else if (key.length === 1) {
        const index = items.findIndex(
          (item) =>
            !item.disabled &&
            item.label.toLowerCase().startsWith(key.toLowerCase()),
        );
        if (index !== -1) setHighlight(index);
      } else return;
      event.preventDefault();
      event.stopPropagation();
    }
    document.addEventListener("pointerdown", outside, true);
    window.addEventListener("mouseup", release);
    window.addEventListener("blur", dismiss);
    window.addEventListener("keydown", keys, true);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("mouseup", release);
      window.removeEventListener("blur", dismiss);
      window.removeEventListener("keydown", keys, true);
    };
  });

  return (
    <nav
      className={styles.bar}
      ref={bar}
      aria-label="Menu bar"
      onBlur={(event) => {
        if (!menu || active || !event.relatedTarget) return;
        const trigger = bar.current?.querySelector(
          'button[aria-expanded="true"]',
        );
        if (
          event.relatedTarget !== trigger &&
          !trigger?.nextElementSibling?.contains(event.relatedTarget)
        )
          setMenu(undefined);
      }}
    >
      <div
        className={styles.menus}
        role="menubar"
        aria-label="Application menus"
      >
        {menus.map(({ name }, i) => (
          <div className={styles.anchor} key={name} role="none">
            <button
              type="button"
              role="menuitem"
              aria-label={name}
              aria-expanded={menu === name}
              aria-haspopup="menu"
              onPointerEnter={(event) => {
                if (active && name !== menu && event.pointerType === "mouse")
                  show(name);
              }}
              onMouseDown={(event) => {
                if (event.button !== 0) return;
                event.preventDefault();
                held.current = menu !== name;
                show(menu === name ? undefined : name);
              }}
              onClick={(event) => {
                if (!event.detail) show(menu === name ? undefined : name);
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" && !menu) {
                  event.preventDefault();
                  show(name, 0);
                }
              }}
            >
              {i === 0 ? <MacSymbol name="apple" /> : name}
            </button>
            {menu === name && (
              <div
                role="menu"
                aria-label={name}
                ref={popup}
                className={styles.popup}
                onMouseDown={(event) => {
                  if (!(event.target instanceof HTMLInputElement))
                    event.preventDefault();
                  held.current = false;
                }}
                onMouseLeave={() => setHighlight(-1)}
              >
                {name === "Help" && (
                  <label className={styles.search}>
                    <MacSymbol name="search" />
                    <input
                      autoFocus
                      type="search"
                      placeholder="Search"
                      aria-label="Search menu items and help"
                      onKeyDown={(event) => {
                        if (event.key !== "F1" && !event.ctrlKey)
                          event.stopPropagation();
                      }}
                      value={query}
                      onChange={(event) => {
                        setQuery(event.target.value);
                        setHighlight(-1);
                      }}
                    />
                  </label>
                )}
                {!items.length && <p>No results</p>}
                {items.map((item, index) => (
                  <div role="none" key={item.label}>
                    {item.divider && index > 0 && <hr />}
                    <button
                      type="button"
                      role={
                        item.checked === undefined
                          ? "menuitem"
                          : "menuitemcheckbox"
                      }
                      aria-checked={item.checked}
                      disabled={item.disabled}
                      data-highlight={highlight === index}
                      tabIndex={-1}
                      onMouseMove={() => setHighlight(index)}
                      onMouseUp={(event) => {
                        if (held.current && event.button === 0) choose(item);
                      }}
                      onClick={() => choose(item)}
                    >
                      <span aria-hidden>{item.checked && "✓"}</span>
                      <span>{item.label}</span>
                      {item.shortcut && <kbd aria-hidden>{item.shortcut}</kbd>}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <span className={styles.notch} aria-hidden />
      <MacStatus
        onSpotlight={onSpotlight}
        onSettings={onSettings}
        menu={menu}
        onMenu={show}
        night={night}
        onNight={onNight}
        brightness={desk.brightness}
        onBrightness={(value) => desk.act("brightness", value)}
        sound={desk.sound}
        onSound={(enabled) => {
          if (enabled !== desk.sound) desk.act("sound");
        }}
      />
    </nav>
  );
}
