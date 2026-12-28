import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { PhoneContext } from "./phone";
import { keyClicks } from "./phoneAudio";
import { PhoneGlyph } from "./PhoneGlyph";
import styles from "./PhoneKeyboard.module.css";

type Field = HTMLInputElement | HTMLTextAreaElement;
type Layout = "abc" | "numbers" | "symbols" | "emoji";

const keys = {
  abc: ["qwertyuiop", "asdfghjkl", "zxcvbnm"],
  numbers: ["1234567890", '-/:;()$&@"', ".,?!'"],
  symbols: ["[]{}#%^*+=", "_\\|~<>€£¥•", ".,?!'"],
  emoji: ["😀😄😂😊🥲😍😘😎🥳😇", "🙂🙃🤔🤫🙄😴😭😅🤯😬", "🙏👏👋👍👌✨❤🚀💡"],
};
const fields =
  "input:not([type=hidden], [type=checkbox], [type=radio], :disabled, [readonly]), textarea:not(:disabled, [readonly])";
const email = (field: Field) =>
  field.inputMode === "email" || field.type === "email";
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

// Use the browser's editing path for selection, undo and React's input event.
// Some input types do not implement execCommand or selection ranges.
function edit(field: Field, text: string) {
  if (document.activeElement !== field) field.focus({ preventScroll: true });
  const before = field.value;
  if (
    document.execCommand?.(text ? "insertText" : "delete", false, text) ||
    before !== field.value
  )
    return;
  let start = field.selectionStart ?? before.length;
  const end = field.selectionEnd ?? start;
  if (!text && start === end)
    start = segmenter.segment(before).containing(start - 1)?.index ?? 0;
  const next = before.slice(0, start) + text + before.slice(end);
  if (field.maxLength >= 0 && next.length > field.maxLength) return;
  const prototype =
    field instanceof HTMLInputElement
      ? HTMLInputElement.prototype
      : HTMLTextAreaElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(field, next);
  if (field.selectionStart !== null)
    field.setSelectionRange(start + text.length, start + text.length);
  field.dispatchEvent(
    new InputEvent("input", {
      bubbles: true,
      data: text,
      inputType: text ? "insertText" : "deleteContentBackward",
    }),
  );
}

export function PhoneKeyboard({ dark = false }: { dark?: boolean }) {
  const phone = useContext(PhoneContext);
  const clicks = useRef<ReturnType<typeof keyClicks>>(undefined);
  const holder = useRef<HTMLDivElement>(null);
  const [field, setField] = useState<Field>();
  const [native, setNative] = useState(false);
  const [layout, setLayout] = useState<Layout>("abc");
  const [shift, setShift] = useState<"off" | "once" | "caps">("off");
  const [popup, setPopup] = useState("");
  const lastShift = useRef(0);
  const repeat = useRef<number | undefined>(undefined);
  const release = () => {
    window.clearTimeout(repeat.current);
    setPopup("");
  };

  useLayoutEffect(() => {
    const parent = holder.current!.parentElement!;
    const viewport = window.visualViewport;
    let focusFrame = 0;
    const resize = () => {
      // Keep the real keyboard, including IMEs and accessibility features,
      // when a touch OS reduces its visual viewport for text input.
      setNative(!!viewport && window.innerHeight - viewport.height > 100);
    };
    const focus = () => {
      const target = document.activeElement;
      if (
        !(
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement
        ) ||
        !parent.contains(target) ||
        !target.matches(fields)
      ) {
        setField(undefined);
        return;
      }
      setField(target);
      setLayout("abc");
      setShift(
        !email(target) && !target.value && target.type !== "search"
          ? "once"
          : "off",
      );
      cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(() =>
        target.scrollIntoView({ block: "nearest", inline: "nearest" }),
      );
    };
    const blur = () => {
      window.clearTimeout(repeat.current);
      setField(undefined);
    };
    resize();
    focus();
    parent.addEventListener("focusin", focus);
    parent.addEventListener("focusout", blur);
    viewport?.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(focusFrame);
      window.clearTimeout(repeat.current);
      parent.removeEventListener("focusin", focus);
      parent.removeEventListener("focusout", blur);
      viewport?.removeEventListener("resize", resize);
    };
  }, []);

  useEffect(() => {
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
    };
  }, []);

  useEffect(() => {
    return () => {
      clicks.current?.close();
      clicks.current = undefined;
    };
  }, [field, native, phone?.sound]);

  function feedback(heavy: boolean) {
    if (!phone) return;
    const { keyboardClicks, haptics } = phone.state.getSnapshot();
    if (haptics) navigator.vibrate?.(7);
    if (phone.sound && keyboardClicks) {
      clicks.current ??= keyClicks();
      clicks.current?.play(heavy);
    }
  }

  if (!field || native) return <div ref={holder} hidden />;
  const address = email(field);
  const letters = layout === "abc";
  const emoji = layout === "emoji";
  const rows = keys[layout];
  const enter =
    field instanceof HTMLTextAreaElement
      ? "return"
      : field.type === "search"
        ? "search"
        : "next";

  function write(text: string) {
    if (!field) return;
    edit(field, text);
    if (shift === "once") setShift("off");
    if (text === " " && !emoji) {
      setLayout("abc");
      if (!address && /[.!?] $/.test(field.value)) setShift("once");
    }
  }

  function submit() {
    if (!field) return;
    if (enter === "return") {
      write("\n");
      return;
    }
    const items = Array.from(
      holder.current!.parentElement!.querySelectorAll<Field>(fields),
    );
    const next = items[items.indexOf(field) + 1];
    if (next) next.focus({ preventScroll: true });
    else field.blur();
  }
  function key(
    value: string,
    face: ReactNode = value,
    action = () => write(value),
    kind = "letter",
  ) {
    return (
      <button
        key={value}
        type="button"
        aria-label={value}
        data-kind={kind}
        onPointerDown={(e) => {
          e.preventDefault();
          feedback(kind !== "letter");
          if (kind === "letter") setPopup(value);
          if (value === "Delete") {
            action();
            const again = () => {
              action();
              repeat.current = window.setTimeout(again, 70);
            };
            repeat.current = window.setTimeout(again, 420);
          }
        }}
        onClick={(e) => {
          if (e.detail === 0) feedback(kind !== "letter");
          if (value !== "Delete" || e.detail === 0) action();
        }}
      >
        {face}
        {popup === value && (
          <span className={styles.pop} aria-hidden>
            {face}
          </span>
        )}
      </button>
    );
  }
  const remove = key(
    "Delete",
    <PhoneGlyph name="delete.left" size={25} />,
    () => write(""),
    "action",
  );
  const toggle = letters
    ? key(
        "Shift",
        <PhoneGlyph
          name={
            shift === "caps"
              ? "capslock.fill"
              : shift === "once"
                ? "shift.fill"
                : "shift"
          }
          size={21}
        />,
        () => {
          const now = Date.now();
          setShift(
            now - lastShift.current < 325
              ? "caps"
              : shift === "off"
                ? "once"
                : "off",
          );
          lastShift.current = now;
        },
        shift === "off" ? "action" : "shift",
      )
    : key(
        layout === "numbers" ? "#+=" : "123",
        undefined,
        () => setLayout(layout === "numbers" ? "symbols" : "numbers"),
        "toggle",
      );
  return (
    <div
      ref={holder}
      className={styles.keyboard}
      data-iphone-keys={dark ? "dark" : "light"}
      data-dark={dark}
      role="group"
      aria-label="iPhone keyboard"
      onMouseDown={(e) => e.preventDefault()}
    >
      {rows.map((row, i) => (
        <div key={i} className={styles.row} data-indent={letters && i === 1}>
          {i === 2 && !emoji && toggle}
          {Array.from(row).map((k) =>
            key(letters && shift !== "off" ? k.toUpperCase() : k),
          )}
          {i === 2 && remove}
        </div>
      ))}
      <div className={styles.row}>
        {key(
          letters ? "123" : "ABC",
          undefined,
          () => setLayout(letters ? "numbers" : "abc"),
          "switch",
        )}
        {key("space", "space", () => write(" "), "space")}
        {address && letters && key("@")}
        {address && letters && key(".")}
        {key(enter, enter, submit, "return")}
      </div>
      <div className={styles.footer}>
        {key(
          "Emoji",
          <PhoneGlyph name={emoji ? "globe" : "face.smiling"} size={28} />,
          () => setLayout(emoji ? "abc" : "emoji"),
        )}
        {key(
          "Hide keyboard",
          <PhoneGlyph name="keyboard.chevron.compact.down" size={28} />,
          () => field.blur(),
        )}
      </div>
    </div>
  );
}
