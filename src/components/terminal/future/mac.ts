import { createContext } from "react";
import type { Action } from "../scene/workstation";

export const MacContext = createContext<{
  ready: boolean;
  brightness: number;
  sound: boolean;
  act: (action: Action, value?: number) => void;
} | null>(null);

export interface MenuItem {
  label: string;
  run: () => void;
  shortcut?: string;
  disabled?: boolean;
  checked?: boolean;
  divider?: boolean;
}

export interface AppMenu {
  name: string;
  items: MenuItem[];
}

// Match the same key equivalents that the menu displays. Native text
// editing stays with the focused input, including its undo stack.
export function menuShortcut(event: KeyboardEvent, menus: AppMenu[]) {
  if (!event.metaKey || event.isComposing || event.defaultPrevented) return;
  const symbol = event.key.toUpperCase();
  const key =
    symbol === "ARROWUP"
      ? "↑"
      : symbol === "-"
        ? "−"
        : symbol === "="
          ? "+"
          : symbol === ">"
            ? "."
            : symbol;
  const modifiers =
    (event.ctrlKey ? "⌃" : "") +
    (event.altKey ? "⌥" : "") +
    (event.shiftKey && key !== "+" ? "⇧" : "");
  const equivalent = modifiers + "⌘" + key;
  for (const menu of menus) {
    if (menu.name === "Edit" && key !== "K") continue;
    const item = menu.items.find((row) => row.shortcut === equivalent);
    if (item && !item.disabled) {
      event.preventDefault();
      event.stopPropagation();
      item.run();
      return;
    }
  }
}
