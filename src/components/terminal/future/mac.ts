import { createContext, useState } from "react";
import type { Action } from "../scene/workstation";
import type { PhoneState } from "./phoneState";

export const MacContext = createContext<{
  ready: boolean;
  brightness: number;
  sound: boolean;
  phoneState: PhoneState;
  act: (action: Action, value?: number) => void;
} | null>(null);

export type SettingsPage =
  | "Apple Account"
  | "Wi-Fi"
  | "Bluetooth"
  | "Battery"
  | "General"
  | "About"
  | "Date & Time"
  | "Desktop & Dock"
  | "Displays"
  | "Menu Bar"
  | "Wallpaper"
  | "Sound";

// The status menus, Dock and System Settings all belong to the same Mac.
const defaults = {
  page: "Wallpaper" as SettingsPage,
  lake: false,
  magnify: true,
  autoHideDock: false,
  showDesktop: true,
  dockSize: 52,
  wifi: true,
  network: "Byte Club",
  bluetooth: true,
  paired: ["iPhone"],
  percentage: false,
  hour24: false,
  showSeconds: false,
  showDate: true,
  showWifi: true,
  showBattery: true,
  showBluetooth: false,
};

export function useMacPreferences() {
  const [preferences, set] = useState(defaults);
  return {
    ...preferences,
    change: (patch: Partial<typeof defaults>) =>
      set((current) => ({ ...current, ...patch })),
  };
}

export const MacPreferences = createContext<ReturnType<
  typeof useMacPreferences
> | null>(null);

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
