const symbols: Record<string, string> = {
  Space: " ",
  Backquote: "`~",
  Minus: "-_",
  Equal: "=+",
  BracketLeft: "[{",
  BracketRight: "]}",
  Backslash: "\\|",
  Semicolon: ";:",
  Quote: "'\"",
  Comma: ",<",
  Period: ".>",
  Slash: "/?",
  NumpadDecimal: ".",
  NumpadAdd: "+",
  NumpadSubtract: "-",
  NumpadMultiply: "*",
  NumpadDivide: "/",
};

export function keyName(code: string, shift = false, caps = false) {
  if (code.startsWith("Key"))
    return shift !== caps ? code.slice(3) : code.slice(3).toLowerCase();
  if (code.startsWith("Digit"))
    return shift ? ")!@#$%^&*("[Number(code[5])]! : code.slice(5);
  if (/^Numpad(\d|Enter)$/.test(code)) return code.slice(6);
  return symbols[code]?.[shift ? 1 : 0] ?? symbols[code]?.[0] ?? code;
}

export function focusShell(screen: HTMLElement) {
  const field = screen.querySelector<HTMLInputElement>(
    ".terminal-input:not(:disabled)",
  );
  if (field?.closest("[inert], [hidden]")) return null;
  field?.focus({ preventScroll: true });
  return field;
}

// A dispatched KeyboardEvent reaches the terminal shortcuts and interactive
// apps, but the browser only performs native editing for trusted key events.
function editField(field: HTMLInputElement | HTMLTextAreaElement, key: string) {
  let from = field.selectionStart ?? field.value.length;
  let to = field.selectionEnd ?? from;
  if (key === "Enter" && field instanceof HTMLInputElement) {
    field.form?.requestSubmit();
    return;
  }
  const move: Record<string, number> = {
    ArrowLeft: Math.max(0, from - 1),
    ArrowRight: to + 1,
    Home: 0,
    End: field.value.length,
  };
  if (move[key] !== undefined) {
    if (field.selectionStart !== null)
      field.setSelectionRange(move[key], move[key]);
    return;
  }
  let text = key === "Enter" ? "\n" : key;
  if (key === "Backspace" || key === "Delete") {
    if (from === to) {
      if (key === "Backspace") from = Math.max(0, from - 1);
      else to++;
    }
    text = "";
  } else if (text.length !== 1) return;
  if (field.selectionStart === null) {
    // Input types such as email have no selection API.
    const next = field.value.slice(0, from) + text + field.value.slice(to);
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set?.call(field, next);
  } else field.setRangeText(text, from, to, "end");
  field.dispatchEvent(new InputEvent("input", { bubbles: true, data: text }));
}

export function virtualKeyboard(screen: HTMLElement) {
  let shift = false,
    caps = false,
    ctrl = false,
    alt = false;
  return (code: string) => {
    if (code.startsWith("Shift")) {
      shift = !shift;
      return;
    }
    if (code.startsWith("Control")) {
      ctrl = !ctrl;
      return;
    }
    if (code.startsWith("Alt")) {
      alt = !alt;
      return;
    }
    if (code === "CapsLock") {
      caps = !caps;
      return;
    }
    const key = keyName(code, shift, caps);
    const active = document.activeElement;
    const target =
      active instanceof HTMLElement && screen.contains(active)
        ? active
        : (focusShell(screen) ?? screen);
    const options = {
      key,
      code,
      bubbles: true,
      cancelable: true,
      shiftKey: shift,
      ctrlKey: ctrl,
      altKey: alt,
    };
    const accepted = target.dispatchEvent(
      new KeyboardEvent("keydown", options),
    );
    if (accepted && !ctrl && !alt) {
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement
      )
        editField(target, key);
    }
    target.dispatchEvent(new KeyboardEvent("keyup", options));
    shift = ctrl = alt = false;
  };
}

// Short mechanical effects share one context, independent of the radio.
export function deskSounds() {
  let context: AudioContext | undefined;
  let output: GainNode | undefined;
  // SpaceJoe's CC0 Rubik Cube Turns 5–8, trimmed to four 250 ms takes.
  // https://freesound.org/people/SpaceJoe/sounds/486581/ through 486584
  const cubeData = fetch("/workstation/cube-turns.mp3")
    .then((response) => (response.ok ? response.arrayBuffer() : undefined))
    .catch(() => undefined);
  let turns: Promise<AudioBuffer | undefined> | undefined;
  let lastTake = -1;

  function wake() {
    if (!context || !output) return;
    if (context.state === "suspended") void context.resume();
    return { audio: context, destination: output };
  }

  return {
    setEnabled(enabled: boolean) {
      if (!enabled) {
        // Drop the entire queue. A quick unmute must not replay old turns.
        output?.disconnect();
        output = undefined;
      } else if (!output && window.AudioContext) {
        context ??= new AudioContext();
        output = context.createGain();
        output.connect(context.destination);
      }
    },
    key() {
      const sound = wake();
      if (!sound) return;
      const { audio, destination } = sound;
      const source = audio.createBufferSource();
      const buffer = audio.createBuffer(
        1,
        Math.ceil(audio.sampleRate * 0.048),
        audio.sampleRate,
      );
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const t = i / audio.sampleRate;
        const snap = Math.exp(-t * 350);
        const rebound = t > 0.014 ? 0.35 * Math.exp(-220 * (t - 0.014)) : 0;
        samples[i] = (Math.random() - 0.5) * 0.26 * (snap + rebound);
      }
      source.buffer = buffer;
      const filter = audio.createBiquadFilter();
      filter.frequency.value = 2100 + Math.random() * 700;
      source.connect(filter).connect(destination);
      source.start();
    },
    cubeTurn(instant: boolean, delay: number) {
      const sound = wake();
      if (!sound) return;
      const { audio, destination } = sound;
      const when = audio.currentTime + delay;
      turns ??= cubeData
        .then((data) => data && audio.decodeAudioData(data))
        .catch(() => undefined);
      void turns.then((buffer) => {
        if (!buffer || destination !== output || audio.state === "closed")
          return;
        // Choose a different take each time, keeping the recorded pitch.
        const choices = lastTake < 0 ? 4 : 3;
        lastTake = (lastTake + 1 + Math.floor(Math.random() * choices)) % 4;
        const source = audio.createBufferSource();
        source.buffer = buffer;
        const gain = audio.createGain();
        const start = Math.max(when, audio.currentTime);
        // Reduced motion skips the slide. Fade into the final clack to
        // avoid a discontinuity when starting partway through a take.
        const skip = instant ? 0.135 : 0;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.77, start + 0.004);
        source.connect(gain).connect(destination);
        source.start(start, lastTake * 0.25 + skip, 0.25 - skip);
      });
    },
    dispose() {
      void context?.close();
    },
  };
}
