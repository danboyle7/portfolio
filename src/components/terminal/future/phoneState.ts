export const focusDuration = 25 * 60;

export function secondsLeft(until: number, now: number) {
  return Math.max(0, Math.ceil((until - now) / 1000));
}

export interface TimerPick {
  duration: number;
  label: string;
  repeat: boolean;
}

export interface PhoneTimer extends TimerPick {
  id: number;
  until: number;
  paused: number;
}

export interface Alarm {
  id: number;
  hour: number;
  minute: number;
  label: string;
  days: number[];
  snooze: boolean;
  next: number;
}

export const digits = (value: number) => String(value).padStart(2, "0");

export function phoneTime(date: Date, hour24: boolean) {
  const hour = date.getHours();
  return (
    (hour24 ? digits(hour) : hour % 12 || 12) + ":" + digits(date.getMinutes())
  );
}

const defaultPreferences = {
  airplane: false,
  wifi: true,
  network: "Byte Club",
  bluetooth: true,
  connected: ["MacBook"],
  cellular: true,
  hour24: false,
  nightShift: false,
};

export function durationText(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  return (
    (hours ? hours + ":" : "") +
    digits(Math.floor(seconds / 60) % 60) +
    ":" +
    digits(seconds % 60)
  );
}

export function timerText(timer: PhoneTimer, now: number) {
  return durationText(
    timer.paused
      ? Math.ceil(timer.paused / 1000)
      : secondsLeft(timer.until, now),
  );
}

// All alarms use the visitor's local wall clock. Advance by calendar days
// so repeating alarms keep the chosen hour when daylight saving changes.
function nextAlarm(alarm: Alarm, now: number) {
  const next = new Date(now);
  next.setHours(alarm.hour, alarm.minute, 0, 0);
  while (
    next.getTime() <= now ||
    (alarm.days.length && !alarm.days.includes(next.getDay()))
  ) {
    next.setDate(next.getDate() + 1);
    next.setHours(alarm.hour, alarm.minute, 0, 0);
  }
  return next.getTime();
}

const focus: TimerPick = {
  duration: focusDuration,
  label: "Focus",
  repeat: false,
};
const defaults: Alarm[] = [
  {
    id: 1,
    hour: 7,
    minute: 30,
    label: "Wake Up",
    days: [1, 2, 3, 4, 5],
    snooze: true,
    next: 0,
  },
  {
    id: 2,
    hour: 9,
    minute: 0,
    label: "Alarm",
    days: [0, 6],
    snooze: true,
    next: 0,
  },
];

// The desk, lock screen and Clock share deadlines. Updating a running
// readout never publishes a snapshot or invalidates the whole desk.
export function createPhoneState() {
  let id = defaults.length;
  let wifiBeforeFlight = defaultPreferences.wifi;
  let snapshot = {
    preferences: defaultPreferences,
    photo: false,
    wallpaper: "",
    flashlight: false,
    alertVolume: 0.65,
    keyboardClicks: false,
    haptics: false,
    until: 0,
    timer: undefined as PhoneTimer | undefined,
    timers: [] as PhoneTimer[],
    picks: [
      focus,
      { duration: 300, label: "Break", repeat: false },
      { duration: 60, label: "Timer", repeat: false },
    ],
    alarms: defaults,
    alerts: [] as (PhoneTimer | Alarm)[],
    cities: [
      "America/New_York",
      "Europe/London",
      "Asia/Tokyo",
      "Australia/Sydney",
    ],
    stopwatch: { started: 0, elapsed: 0, laps: [] as number[] },
  };
  const listeners = new Set<() => void>();

  function update(change: Partial<typeof snapshot>) {
    snapshot = { ...snapshot, ...change };
    if (change.timers) {
      snapshot.timer = change.timers.reduce<PhoneTimer | undefined>(
        (first, timer) =>
          !first || (timer.until && (!first.until || timer.until < first.until))
            ? timer
            : first,
        undefined,
      );
      snapshot.until = snapshot.timer?.until ?? 0;
    }
    listeners.forEach((notify) => notify());
  }

  function startTimer({ duration, label, repeat }: TimerPick) {
    if (!duration) return;
    const pick = { duration, label: label.trim() || "Timer", repeat };
    const others = snapshot.picks.filter(
      (p) =>
        p.duration !== duration ||
        p.label !== pick.label ||
        p.repeat !== repeat,
    );
    update({
      timers: [
        ...snapshot.timers,
        { ...pick, id: ++id, until: Date.now() + duration * 1000, paused: 0 },
      ],
      picks: [pick, ...others.slice(0, 7)],
    });
  }

  function cancelTimer(key: number) {
    update({
      timers: snapshot.timers.filter((timer) => timer.id !== key),
      alerts: snapshot.alerts.filter((alert) => alert.id !== key),
    });
  }

  function pauseTimer(key: number) {
    const now = Date.now();
    update({
      timers: snapshot.timers.map((timer) => {
        if (timer.id !== key) return timer;
        if (timer.paused)
          return { ...timer, paused: 0, until: now + timer.paused };
        return timer.until > now
          ? { ...timer, paused: timer.until - now, until: 0 }
          : timer;
      }),
    });
  }

  function saveAlarm(alarm: Alarm, enabled = true) {
    const saved = {
      ...alarm,
      label: alarm.label.trim() || "Alarm",
      id: alarm.id || ++id,
      next: enabled ? nextAlarm(alarm, Date.now()) : 0,
    };
    update({
      alarms: [...snapshot.alarms.filter((a) => a.id !== saved.id), saved].sort(
        (a, b) => a.hour - b.hour || a.minute - b.minute,
      ),
      alerts: snapshot.alerts.filter((a) => a.id !== saved.id),
    });
  }

  function checkClock() {
    const now = Date.now();
    const { alarms, timers, alerts } = snapshot;
    const ringing = [
      ...alarms.filter((a) => a.next && a.next <= now),
      ...timers.filter((a) => a.until && a.until <= now),
    ];
    if (!ringing.length) return;
    update({
      alerts: [
        ...alerts,
        ...ringing.filter((item) => !alerts.some((a) => a.id === item.id)),
      ],
      alarms: alarms.map((a) =>
        ringing.includes(a)
          ? { ...a, next: a.days.length ? nextAlarm(a, now) : 0 }
          : a,
      ),
      timers: timers.flatMap((timer) => {
        if (!ringing.includes(timer)) return [timer];
        if (!timer.repeat) return [];
        const period = timer.duration * 1000;
        return [
          { ...timer, until: now + period - ((now - timer.until) % period) },
        ];
      }),
    });
  }

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    startTimer,
    cancelTimer,
    pauseTimer,
    saveAlarm,
    checkClock,
    dismissAlert: (again: boolean) => {
      const [alert, ...alerts] = snapshot.alerts;
      if (!alert) return;
      if ("duration" in alert) {
        if (alert.repeat && !again) cancelTimer(alert.id);
        else {
          update({ alerts });
          if (!alert.repeat && again) startTimer(alert);
        }
      } else {
        update({
          alerts,
          alarms: snapshot.alarms.map((a) =>
            again && a.id === alert.id
              ? { ...a, next: Date.now() + 9 * 60000 }
              : a,
          ),
        });
      }
    },
    deleteAlarm: (key: number) =>
      update({
        alarms: snapshot.alarms.filter((a) => a.id !== key),
        alerts: snapshot.alerts.filter((a) => a.id !== key),
      }),
    setCities: (cities: string[]) => update({ cities }),
    toggleAirplane: () => {
      const prefs = snapshot.preferences;
      if (!prefs.airplane) wifiBeforeFlight = prefs.wifi;
      update({
        preferences: {
          ...prefs,
          airplane: !prefs.airplane,
          wifi: prefs.airplane && (wifiBeforeFlight || prefs.wifi),
        },
      });
    },
    setPreferences: (changes: Partial<typeof defaultPreferences>) =>
      update({ preferences: { ...snapshot.preferences, ...changes } }),
    lapOrReset: () => {
      const { started, elapsed, laps } = snapshot.stopwatch;
      update({
        stopwatch: started
          ? {
              started,
              elapsed,
              laps: [...laps, elapsed + Date.now() - started],
            }
          : { started: 0, elapsed: 0, laps: [] },
      });
    },
    toggleStopwatch: () => {
      const { started, elapsed, laps } = snapshot.stopwatch;
      update({
        stopwatch: started
          ? { started: 0, elapsed: elapsed + Date.now() - started, laps }
          : { started: Date.now(), elapsed, laps },
      });
    },
    toggleTimer: () => {
      const { timer } = snapshot;
      if (!timer) startTimer(focus);
      else if (timer.paused) pauseTimer(timer.id);
      else cancelTimer(timer.id);
    },
    setWallpaper: (wallpaper: string) => update({ wallpaper, photo: false }),
    setAlertVolume: (value: number) =>
      update({ alertVolume: Math.min(1, Math.max(0, value || 0)) }),
    toggleKeyboardClicks: () =>
      update({ keyboardClicks: !snapshot.keyboardClicks }),
    toggleHaptics: () => update({ haptics: !snapshot.haptics }),
    togglePhoto: () => update({ photo: !snapshot.photo, wallpaper: "" }),
    toggleFlashlight: () => {
      update({ flashlight: !snapshot.flashlight });
    },
  };
}

export type PhoneState = ReturnType<typeof createPhoneState>;
