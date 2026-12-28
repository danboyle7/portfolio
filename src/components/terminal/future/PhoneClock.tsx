import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { PhoneGlyph } from "./PhoneGlyph";
import { PhoneKeyboard } from "./PhoneKeyboard";
import { alertTone } from "./phoneAudio";
import { choices, cityName, cityTime, wallClock } from "./clockCities";
import {
  type Alarm,
  type PhoneState,
  type PhoneTimer,
  type TimerPick,
  digits,
  durationText,
  focusDuration,
  timerText,
} from "./phoneState";
import type { PhoneControls } from "./phone";
import styles from "./PhoneClock.module.css";

const tabs = {
  world: ["World Clock", "globe.americas.fill"],
  alarms: ["Alarms", "alarm.fill"],
  stopwatch: ["Stopwatch", "stopwatch.fill"],
  timers: ["Timers", "timer"],
} as const;
type Tab = keyof typeof tabs;
type ClockProps = { state: PhoneState };
const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const orderedDays = [1, 2, 3, 4, 5, 6, 0];

function useNow(interval: number) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!interval) return;
    const timer = window.setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return now;
}

function Time({
  hour,
  minute,
  hour24,
}: {
  hour: number;
  minute: number;
  hour24: boolean;
}) {
  return (
    <time className={styles.display}>
      {hour24 ? digits(hour) : hour % 12 || 12}:{digits(minute)}
      {!hour24 && <small>{hour < 12 ? "AM" : "PM"}</small>}
    </time>
  );
}

function Header({
  title,
  onAdd,
  edit,
  onEdit,
}: {
  title: string;
  onAdd?: () => void;
  edit?: boolean;
  onEdit?: () => void;
}) {
  return (
    <>
      <div className={styles.toolbar}>
        {onEdit && <button onClick={onEdit}>{edit ? "Done" : "Edit"}</button>}
        {onAdd && !edit && (
          <button
            aria-label={
              title === "Alarms"
                ? "Add Alarm"
                : title === "Timers"
                  ? "Add Timer"
                  : "Add City"
            }
            onClick={onAdd}
          >
            <PhoneGlyph name="plus" size={24} />
          </button>
        )}
      </div>
      <h1>{title}</h1>
    </>
  );
}

function Sheet({
  title,
  cancel,
  save,
  children,
}: {
  title: string;
  cancel: () => void;
  save?: () => void;
  children: ReactNode;
}) {
  return (
    <div className={styles.sheet} role="dialog" aria-label={title}>
      <header>
        <button onClick={cancel}>
          {title === "Repeat" ? (
            <>
              <PhoneGlyph name="chevron.left" /> Back
            </>
          ) : (
            "Cancel"
          )}
        </button>
        <b>{title}</b>
        {save && <button onClick={save}>Save</button>}
      </header>
      <div className={styles.sheetBody}>{children}</div>
    </div>
  );
}

function Delete({ item, action }: { item: string; action: () => void }) {
  return (
    <button
      className={styles.remove}
      aria-label={"Delete " + item}
      onClick={action}
    >
      <PhoneGlyph name="minus.circle.fill" size={23} />
    </button>
  );
}

function CityPicker({
  cities,
  close,
  choose,
}: {
  cities: string[];
  close: () => void;
  choose: (city: string) => void;
}) {
  const [query, search] = useState("");
  const [all] = useState(choices);
  const matches = all.filter(
    (zone) =>
      !cities.includes(zone) &&
      cityName(zone).toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <Sheet title="Choose a City" cancel={close}>
      <label className={styles.search}>
        <PhoneGlyph name="magnifyingglass" size={17} />
        <input
          type="search"
          autoFocus
          placeholder="Search"
          aria-label="Search cities"
          value={query}
          onChange={(e) => search(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matches[0]) choose(matches[0]);
          }}
        />
      </label>
      <div className={styles.cities}>
        {matches.map((city) => (
          <button key={city} onClick={() => choose(city)}>
            {cityName(city)}
          </button>
        ))}
      </div>
      {!matches.length && <p className={styles.empty}>No results</p>}
    </Sheet>
  );
}

function WorldClock({ state }: ClockProps) {
  const { cities, preferences } = state.getSnapshot();
  const [edit, setEdit] = useState(false);
  const [adding, add] = useState(false);
  const zones = useMemo(() => cities.map(wallClock), [cities]);
  const now = new Date(useNow(1000));
  if (adding)
    return (
      <CityPicker
        cities={cities}
        close={() => add(false)}
        choose={(city) => {
          state.setCities([...cities, city]);
          add(false);
        }}
      />
    );
  return (
    <>
      <Header
        title="World Clock"
        onAdd={() => add(true)}
        edit={edit}
        onEdit={cities.length ? () => setEdit(!edit) : undefined}
      />
      {cities.map((city, i) => {
        const { hour, minute, relative } = cityTime(zones[i]!, now);
        return (
          <div className={styles.row} key={city}>
            {edit && (
              <Delete
                item={cityName(city)}
                action={() => {
                  state.setCities(cities.filter((zone) => city !== zone));
                  if (cities.length === 1) setEdit(false);
                }}
              />
            )}
            <div className={styles.city}>
              <small>{relative}</small>
              <div>{cityName(city)}</div>
            </div>
            {!edit && (
              <Time hour24={preferences.hour24} hour={hour} minute={minute} />
            )}
          </div>
        );
      })}
      {!cities.length && <p className={styles.empty}>No Clocks</p>}
    </>
  );
}

// Scroll snapping handles touch momentum. Taps, physical keys and the
// mouse wheel all select the same row, including on a tilted 3D display.
function Wheel({
  label,
  value,
  count,
  format = String,
  set,
  unit,
}: {
  label: string;
  value: number;
  count: number;
  format?: (i: number) => string;
  set: (i: number) => void;
  unit?: string;
}) {
  const wheel = useRef<HTMLDivElement>(null);
  const typed = useRef({ at: 0, number: 0 });
  const drag = useRef<{ y: number; row: number } | null>(null);
  const min = count === 12 ? 1 : 0;
  useLayoutEffect(() => {
    const el = wheel.current!;
    const height = el.clientHeight / 5;
    if (Math.round(el.scrollTop / height) !== value)
      el.scrollTop = height * value;
  }, [value]);
  return (
    <div className={styles.column}>
      <div
        ref={wheel}
        className={styles.wheel}
        role="spinbutton"
        aria-label={label}
        tabIndex={0}
        aria-valuetext={format(value)}
        aria-valuemin={min}
        aria-valuemax={min + count - 1}
        aria-valuenow={min + value}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse")
            drag.current = { y: e.clientY, row: value };
        }}
        onPointerMove={(e) => {
          const start = drag.current;
          if (!start || !e.buttons || e.pointerType !== "mouse") return;
          const distance = start.y - e.clientY;
          if (
            Math.abs(distance) < 4 &&
            !e.currentTarget.hasPointerCapture(e.pointerId)
          )
            return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const height = e.currentTarget.getBoundingClientRect().height / 5;
          const row = start.row + Math.round(distance / height);
          set(Math.max(0, Math.min(count - 1, row)));
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onScroll={(e) => {
          const el = e.currentTarget;
          const row = Math.round((5 * el.scrollTop) / el.clientHeight);
          if (row >= 0 && row < count && row !== value) set(row);
        }}
        onKeyDown={(e) => {
          let next: number;
          if (e.key === "ArrowUp") next = (value + 1) % count;
          else if (e.key === "ArrowDown") next = (value + count - 1) % count;
          else if (e.key === "Home") next = 0;
          else if (e.key === "End") next = count - 1;
          else if (/^\d$/.test(e.key) && count > 2) {
            const now = Date.now();
            const entered =
              now - typed.current.at < 900
                ? 10 * typed.current.number + Number(e.key)
                : Number(e.key);
            typed.current = { at: now, number: entered };
            next = count === 12 ? (entered - 1 + 12) % 12 : entered;
            if (next >= count) next = Number(e.key);
          } else return;
          e.preventDefault();
          set(next);
        }}
      >
        {Array.from({ length: count }, (_, i) => (
          <div
            aria-hidden
            key={i}
            onClick={() => set(i)}
            data-step={Math.abs(i - value)}
          >
            {format(i)}
          </div>
        ))}
      </div>
      {unit && <span>{unit}</span>}
    </div>
  );
}

function Switch({
  label,
  on,
  toggle,
}: {
  label: string;
  on: boolean;
  toggle: () => void;
}) {
  return (
    <button
      className={styles.switch}
      aria-label={label}
      aria-checked={on}
      role="switch"
      onClick={toggle}
    />
  );
}

function Label({
  value,
  placeholder,
  set,
}: {
  value: string;
  placeholder: string;
  set: (value: string) => void;
}) {
  return (
    <label>
      Label
      <input
        aria-label="Label"
        placeholder={placeholder}
        maxLength={40}
        value={value}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </label>
  );
}

function repeatText(repeat: number[]) {
  if (!repeat.length) return "Never";
  if (repeat.length === 7) return "Every day";
  const list = orderedDays.filter((i) => repeat.includes(i));
  if (list.join() === "1,2,3,4,5") return "Weekdays";
  if (list.join() === "6,0") return "Weekends";
  if (repeat.length === 1) return "Every " + days[repeat[0]!]!;
  return list.map((i) => days[i]!.slice(0, 3)).join(" ");
}

function AlarmEditor({
  state,
  alarm,
  close,
}: ClockProps & { alarm: Alarm; close: () => void }) {
  const { hour24 } = state.getSnapshot().preferences;
  const [draft, set] = useState(alarm);
  const [repeat, showRepeat] = useState(false);
  const { hour, minute, label, days: selected, snooze } = draft;
  if (repeat)
    return (
      <Sheet title="Repeat" cancel={() => showRepeat(false)}>
        <div className={styles.group}>
          {orderedDays.map((i) => {
            const on = selected.includes(i);
            return (
              <button
                key={i}
                aria-pressed={on}
                onClick={() =>
                  set({
                    ...draft,
                    days: on
                      ? selected.filter((d) => d !== i)
                      : [...selected, i],
                  })
                }
              >
                Every {days[i]}
                {on && <PhoneGlyph name="checkmark" size={19} />}
              </button>
            );
          })}
        </div>
      </Sheet>
    );
  return (
    <Sheet
      title={draft.id ? "Edit Alarm" : "Add Alarm"}
      cancel={close}
      save={() => {
        state.saveAlarm(draft);
        close();
      }}
    >
      <div className={styles.picker}>
        <Wheel
          label="Hour"
          count={hour24 ? 24 : 12}
          value={hour24 ? hour : (hour + 11) % 12}
          format={hour24 ? digits : (i) => String(i + 1)}
          set={(i) =>
            set({
              ...draft,
              hour: hour24 ? i : ((i + 1) % 12) + (hour >= 12 ? 12 : 0),
            })
          }
        />
        <Wheel
          label="Minute"
          count={60}
          value={minute}
          format={digits}
          set={(i) => set({ ...draft, minute: i })}
        />
        {!hour24 && (
          <Wheel
            label="AM or PM"
            count={2}
            value={hour >= 12 ? 1 : 0}
            format={(i) => (i ? "PM" : "AM")}
            set={(i) => set({ ...draft, hour: (hour % 12) + i * 12 })}
          />
        )}
      </div>
      <div className={styles.group}>
        <button aria-label="Repeat" onClick={() => showRepeat(true)}>
          Repeat
          <span>
            {repeatText(selected)}
            <PhoneGlyph name="chevron.right" size={14} />
          </span>
        </button>
        <Label
          value={label}
          placeholder="Alarm"
          set={(text) => set({ ...draft, label: text })}
        />
        <div>
          Snooze
          <Switch
            label="Snooze"
            on={snooze}
            toggle={() => set({ ...draft, snooze: !snooze })}
          />
        </div>
      </div>
      {draft.id > 0 && (
        <div className={styles.group}>
          <button
            className={styles.delete}
            onClick={() => {
              state.deleteAlarm(draft.id);
              close();
            }}
          >
            Delete Alarm
          </button>
        </div>
      )}
    </Sheet>
  );
}

function Alarms({ state }: ClockProps) {
  const { alarms, preferences } = state.getSnapshot();
  const [editor, open] = useState<Alarm>();
  const [edit, setEdit] = useState(false);
  if (editor)
    return (
      <AlarmEditor
        state={state}
        alarm={editor}
        close={() => {
          open(undefined);
          setEdit(false);
        }}
      />
    );
  return (
    <>
      <Header
        title="Alarms"
        onAdd={() => {
          const next = new Date(Date.now() + 60000);
          open({
            id: 0,
            hour: next.getHours(),
            minute: next.getMinutes(),
            days: [],
            label: "",
            next: 0,
            snooze: true,
          });
        }}
        edit={edit}
        onEdit={alarms.length ? () => setEdit(!edit) : undefined}
      />
      {alarms.map((a) => (
        <div className={styles.row} key={a.id}>
          {edit && (
            <Delete
              item={a.label}
              action={() => {
                state.deleteAlarm(a.id);
                if (alarms.length === 1) setEdit(false);
              }}
            />
          )}
          <button
            className={styles.alarm}
            data-on={!!a.next}
            onClick={() => open(a)}
          >
            <Time hour24={preferences.hour24} hour={a.hour} minute={a.minute} />
            <span>
              {a.label}
              {a.days.length > 0 ? ", " + repeatText(a.days) : ""}
            </span>
          </button>
          {edit ? (
            <button aria-label={"Edit " + a.label} onClick={() => open(a)}>
              <PhoneGlyph name="chevron.right" />
            </button>
          ) : (
            <Switch
              label={a.label}
              on={!!a.next}
              toggle={() => state.saveAlarm(a, !a.next)}
            />
          )}
        </div>
      ))}
      {!alarms.length && <p className={styles.empty}>No Alarms</p>}
    </>
  );
}

function watchText(ms: number) {
  return (
    durationText(Math.floor(ms / 1000)) +
    "." +
    digits(Math.floor(ms / 10) % 100)
  );
}

function Stopwatch({ state }: ClockProps) {
  const { stopwatch } = state.getSnapshot();
  const { started, elapsed, laps } = stopwatch;
  const total = (now: number) =>
    elapsed + (started ? Math.max(0, now - started) : 0);
  const time = Math.max(total(useNow(started ? 24 : 0)), laps.at(-1) ?? 0);
  const split = (i: number) => laps[i]! - (laps[i - 1] ?? 0);
  const completed = laps.map((_, i) => split(i));
  const best = Math.min(...completed),
    worst = Math.max(...completed);
  return (
    <div className={styles.stopwatch}>
      <time data-long={time >= 3600000}>{watchText(time)}</time>
      <div className={styles.actions}>
        <button disabled={!started && !elapsed} onClick={state.lapOrReset}>
          {started || !elapsed ? "Lap" : "Reset"}
        </button>
        <button
          data-tone={started ? "red" : "green"}
          onClick={state.toggleStopwatch}
        >
          {started ? "Stop" : "Start"}
        </button>
      </div>
      <div className={styles.laps}>
        {(started || elapsed > 0) && (
          <div>
            Lap {laps.length + 1}
            <span>{watchText(time - (laps.at(-1) ?? 0))}</span>
          </div>
        )}
        {completed.reverse().map((duration, index) => (
          <div
            key={laps.length - index}
            data-tone={
              best === worst
                ? undefined
                : duration === best
                  ? "green"
                  : duration === worst
                    ? "red"
                    : undefined
            }
          >
            Lap {laps.length - index}
            <span>{watchText(duration)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TimerEditor({ state, close }: ClockProps & { close?: () => void }) {
  const [duration, set] = useState(focusDuration);
  const [label, setLabel] = useState("");
  const [repeat, setRepeat] = useState(false);
  const hours = Math.floor(duration / 3600),
    minutes = Math.floor(duration / 60) % 60,
    seconds = duration % 60;
  const reset = () => {
    set(0);
    setRepeat(false);
    setLabel("");
  };
  return (
    <>
      <div className={styles.picker} data-units>
        <Wheel
          label="Hours"
          count={24}
          value={hours}
          unit={hours === 1 ? "hour" : "hours"}
          set={(v) => set(duration + (v - hours) * 3600)}
        />
        <Wheel
          label="Minutes"
          count={60}
          value={minutes}
          unit="min"
          set={(v) => set(duration + (v - minutes) * 60)}
        />
        <Wheel
          label="Seconds"
          count={60}
          value={seconds}
          unit="sec"
          set={(v) => set(duration + v - seconds)}
        />
      </div>
      <div className={styles.group}>
        <Label placeholder="Timer" value={label} set={setLabel} />
        <div>
          Repeat
          <Switch
            label="Repeat"
            on={repeat}
            toggle={() => setRepeat(!repeat)}
          />
        </div>
      </div>
      <div className={styles.actions}>
        <button disabled={!duration && !label && !repeat} onClick={reset}>
          {close ? "Clear" : "Cancel"}
        </button>
        <button
          data-tone="green"
          disabled={!duration}
          onClick={() => {
            state.startTimer({ duration, label, repeat });
            close?.();
          }}
        >
          Start
        </button>
      </div>
    </>
  );
}

function RunningTimer({ state, timer }: ClockProps & { timer: PhoneTimer }) {
  const now = useNow(timer.paused ? 0 : 100);
  const remaining = timer.paused || Math.max(0, timer.until - now);
  const progress = Math.min(1, remaining / (timer.duration * 1000));
  const value = timerText(timer, now);
  return (
    <>
      <div className={styles.progress}>
        <svg viewBox="0 0 200 200" aria-hidden>
          <circle cx="100" cy="100" r="96" stroke="#262628" />
          <circle
            cx="100"
            cy="100"
            r="96"
            stroke="currentColor"
            strokeLinecap="round"
            pathLength="1"
            strokeDasharray={progress + " 1"}
          />
        </svg>
        <span>
          {timer.repeat && <PhoneGlyph name="repeat" />}
          {timer.label}
        </span>
        <time data-long={value.length > 5}>{value}</time>
        <small>
          {timer.paused ? (
            "Paused"
          ) : (
            <>
              <PhoneGlyph name="bell.fill" size={16} />
              {new Date(timer.until).toLocaleTimeString("en-US", {
                hourCycle: state.getSnapshot().preferences.hour24
                  ? "h23"
                  : "h12",
                hour: "numeric",
                minute: "2-digit",
              })}
            </>
          )}
        </small>
      </div>
      <div className={styles.actions}>
        <button onClick={() => state.cancelTimer(timer.id)}>Cancel</button>
        <button data-tone="orange" onClick={() => state.pauseTimer(timer.id)}>
          {timer.paused ? "Resume" : "Pause"}
        </button>
      </div>
    </>
  );
}

function TimerList({ state, timers }: ClockProps & { timers: PhoneTimer[] }) {
  const now = useNow(250);
  return timers.map((timer) => (
    <div className={styles.timerRow} key={timer.id}>
      <div>
        <time>{timerText(timer, now)}</time>
        <small>{timer.label}</small>
      </div>
      <button
        data-tone="orange"
        aria-label={(timer.paused ? "Resume " : "Pause ") + timer.label}
        onClick={() => state.pauseTimer(timer.id)}
      >
        <PhoneGlyph
          name={timer.paused ? "play.fill" : "pause.fill"}
          size={20}
        />
      </button>
      <button
        aria-label={"Cancel " + timer.label}
        onClick={() => state.cancelTimer(timer.id)}
      >
        <PhoneGlyph name="xmark" size={20} />
      </button>
    </div>
  ));
}

function TimerShortcut({ state, pick }: ClockProps & { pick: TimerPick }) {
  return (
    <div className={styles.timerRow}>
      <div>
        <time>{durationText(pick.duration)}</time>
        <small>
          {pick.repeat && <PhoneGlyph name="repeat" />} {pick.label}
        </small>
      </div>
      <button
        aria-label={"Start " + pick.label + " " + durationText(pick.duration)}
        data-tone="green"
        onClick={() => state.startTimer(pick)}
      >
        <PhoneGlyph name="play.fill" size={22} />
      </button>
    </div>
  );
}

function Timers({ state }: ClockProps) {
  const { timers, picks } = state.getSnapshot();
  const [adding, add] = useState(false);
  if (adding)
    return (
      <Sheet title="Add Timer" cancel={() => add(false)}>
        <TimerEditor state={state} close={() => add(false)} />
      </Sheet>
    );
  return (
    <>
      <Header
        title="Timers"
        onAdd={timers.length ? () => add(true) : undefined}
      />
      {!timers.length ? (
        <TimerEditor state={state} />
      ) : timers.length === 1 ? (
        <RunningTimer key={timers[0]!.until} state={state} timer={timers[0]!} />
      ) : (
        <TimerList state={state} timers={timers} />
      )}
      <h2>Recents</h2>
      {picks.map((pick) => (
        <TimerShortcut
          key={pick.label + ":" + pick.duration + ":" + Number(pick.repeat)}
          state={state}
          pick={pick}
        />
      ))}
    </>
  );
}

export function PhoneClock({
  controls,
  initialTab,
}: {
  controls: PhoneControls;
  initialTab?: "timers";
}) {
  const { state } = controls;
  const [tab, setTab] = useState<Tab>(initialTab ?? "world");
  useSyncExternalStore(state.subscribe, state.getSnapshot);
  return (
    <section aria-label="Clock" className={styles.clock}>
      <div className={styles.content} key={tab}>
        {tab === "world" && <WorldClock state={state} />}
        {tab === "alarms" && <Alarms state={state} />}
        {tab === "stopwatch" && <Stopwatch state={state} />}
        {tab === "timers" && <Timers state={state} />}
      </div>
      <nav aria-label="Clock tabs" className={styles.tabs}>
        {(Object.keys(tabs) as Tab[]).map((key) => (
          <button
            key={key}
            aria-current={key === tab ? "page" : undefined}
            onClick={() => setTab(key)}
          >
            <PhoneGlyph name={tabs[key][1]} size={27} />
            {tabs[key][0]}
          </button>
        ))}
      </nav>
      <PhoneKeyboard dark />
    </section>
  );
}

export function ClockAlerts({
  controls,
}: {
  controls: Pick<PhoneControls, "state" | "sound">;
}) {
  const { state, sound } = controls;
  const { until, alarms, alerts } = useSyncExternalStore(
    state.subscribe,
    state.getSnapshot,
  );
  const alert = alerts[0];
  const deadline = alarms.reduce(
    (first, a) => (a.next && (!first || a.next < first) ? a.next : first),
    until,
  );
  useEffect(() => {
    if (!deadline) return;
    let handle: number;
    function schedule() {
      clearTimeout(handle);
      const remaining = deadline - Date.now();
      if (remaining <= 0) state.checkClock();
      else handle = window.setTimeout(schedule, remaining);
    }
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(handle);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [deadline, state]);
  useEffect(() => {
    if (!alert || !sound) return;
    const tone = alertTone(state.getSnapshot().alertVolume);
    if (!tone) return;
    const unsubscribe = state.subscribe(() =>
      tone.setVolume(state.getSnapshot().alertVolume),
    );
    return () => {
      unsubscribe();
      tone.stop();
    };
  }, [alert, sound, state]);
  if (!alert) return null;
  const timer = "duration" in alert;
  return (
    <aside className={styles.alert} role="alert">
      <PhoneGlyph name={timer ? "timer" : "alarm.fill"} size={30} />
      <div>
        <small>
          {timer
            ? durationText(alert.duration)
            : new Date(alert.next).toLocaleTimeString("en-US", {
                hourCycle: state.getSnapshot().preferences.hour24
                  ? "h23"
                  : "h12",
                hour: "numeric",
                minute: "2-digit",
              })}
        </small>
        <strong>{alert.label}</strong>
      </div>
      {(timer || alert.snooze) && (
        <button onClick={() => state.dismissAlert(true)}>
          {timer ? (alert.repeat ? "Continue" : "Repeat") : "Snooze"}
        </button>
      )}
      <button onClick={() => state.dismissAlert(false)}>Stop</button>
    </aside>
  );
}
