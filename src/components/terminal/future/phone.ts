import { createContext, useSyncExternalStore } from "react";
import type { PhoneState } from "./phoneState";

const query =
  "(max-width: 740px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)";

export function phoneViewport() {
  return window.matchMedia(query).matches;
}

function subscribe(notify: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

export function usePhoneLayout() {
  return useSyncExternalStore(subscribe, phoneViewport, () => false);
}

export type DeviceView = "desk" | "locked" | "unlocked";

export interface PhoneControls {
  state: PhoneState;
  brightness: number;
  setBrightness: (level: number) => void;
  sound: boolean;
  toggleSound: () => void;
  desk?: () => void;
  back?: () => void;
  keyboard: () => void;
  closeHelp?: () => void;
}

export const PhoneContext = createContext<PhoneControls | undefined>(undefined);
