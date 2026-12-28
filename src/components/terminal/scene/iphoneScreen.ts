import {
  phoneTime,
  secondsLeft,
  timerText,
  type PhoneState,
} from "../future/phoneState";
import { paint } from "./materials";
import wallpaper from "./aurora.webp";
import memory from "./1992.webp";
import symbols from "./iphone-symbols.webp";

// iPhone 16 Pro logical points. Ray hits and the texture share this layout.
const width = 402;
const height = 874;
const activityY = 665;
const activityRadius = 46;
const activityInset = 21;
const shortcutY = 775;
const shortcutX = 69;
const touchRadius = shortcutY - (activityY + activityRadius);
const hintY = 836;
const hintWidth = 244;
const glyphs = [
  "signal",
  "wifi",
  "battery",
  "flashlight",
  "camera",
  "timer",
  "play",
  "stop",
] as const;

function hitTest(
  u: number,
  v: number,
): "flashlight" | "camera" | "timer" | "unlock" | "phone" {
  const x = u * width;
  const y = (1 - v) * height;
  const dx = Math.abs(x - width / 2);
  if (y >= hintY - 32 && dx <= hintWidth / 2) return "unlock";
  // Distance to the center segment of the Live Activity's capsule.
  const end = width / 2 - activityInset - activityRadius;
  if (Math.hypot(Math.max(0, dx - end), y - activityY) <= activityRadius)
    return "timer";
  if (Math.hypot(x - shortcutX, y - shortcutY) < touchRadius)
    return "flashlight";
  if (Math.hypot(x - (width - shortcutX), y - shortcutY) < touchRadius)
    return "camera";
  return "phone";
}

export function iPhoneScreen(
  invalidate: () => void,
  signal: AbortSignal,
  phoneState: PhoneState,
) {
  const texture = paint(width * 2, height * 2, () => undefined);
  const ctx = texture.image.getContext("2d")!;
  ctx.scale(2, 2);
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 62);
  ctx.clip();
  ctx.textAlign = "center";
  let timer: number;
  let lift = 0;

  function load(src: string) {
    const image = new Image();
    image.addEventListener("load", draw, { once: true, signal });
    image.src = src;
    return image;
  }

  const aurora = load(wallpaper.src);
  const icons = load(symbols.src);
  let snapshot: HTMLImageElement | undefined;
  let custom: { src: string; image: HTMLImageElement } | undefined;

  function fill(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(w, h) / 2);
    ctx.fill();
  }

  function icon(
    name: (typeof glyphs)[number],
    x: number,
    y: number,
    size: number,
  ) {
    if (!icons.naturalWidth) return;
    ctx.drawImage(
      icons,
      glyphs.indexOf(name) * 96,
      0,
      96,
      96,
      x - size / 2,
      y - size / 2,
      size,
      size,
    );
  }

  function shortcut(name: "flashlight" | "camera", x: number, active: boolean) {
    fill(x - 30, shortcutY - 30, 60, 60, active ? "#ffffff" : "#07092577");
    ctx.strokeStyle = "#ffffff50";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    if (active) ctx.globalCompositeOperation = "difference";
    icon(name, x, shortcutY, 29);
    ctx.globalCompositeOperation = "source-over";
  }

  function draw() {
    clearTimeout(timer);
    if (document.hidden || signal.aborted) return;
    const {
      until,
      timer: countdown,
      preferences,
      photo,
      flashlight,
      wallpaper,
    } = phoneState.getSnapshot();
    if (photo) snapshot ??= load(memory.src);
    if (custom?.src !== wallpaper)
      custom = wallpaper
        ? { src: wallpaper, image: load(wallpaper) }
        : undefined;
    const timestamp = Date.now();
    const remaining = secondsLeft(until, timestamp);
    const background = custom?.image.naturalWidth
      ? custom.image
      : photo && snapshot?.naturalWidth
        ? snapshot
        : aurora;
    ctx.fillStyle = "#20318a";
    ctx.fillRect(0, 0, width, height);
    if (background.naturalWidth) {
      const scale = Math.max(
        width / background.naturalWidth,
        height / background.naturalHeight,
      );
      const w = background.naturalWidth * scale,
        h = background.naturalHeight * scale;
      ctx.drawImage(background, (width - w) / 2, (height - h) / 2, w, h);
    }
    // Fade the clock and gesture areas into either wallpaper without a hard
    // edge across the old photograph or obscuring the monitor in its center.
    const shade = ctx.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, photo || custom ? "#0a061a99" : "#0a061a40");
    shade.addColorStop(0.24, photo || custom ? "#0a061a69" : "#0a061a1c");
    shade.addColorStop(0.38, "#0a061a00");
    shade.addColorStop(0.65, "#07082200");
    shade.addColorStop(1, "#04051bb0");
    ctx.fillStyle = shade;
    ctx.globalAlpha = 1 - lift;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;

    // Dynamic Island, front camera and status bar.
    fill(138, 11, 126, 36, "#020205");
    fill(238, 21, 16, 16, "#0d101b");
    fill(242, 24, 7, 7, "#222846");
    ctx.fillStyle = "#fff";
    ctx.font = "600 15px system-ui";
    ctx.fillText(preferences.airplane ? "Airplane Mode" : "Chronos", 72, 36);
    if (!preferences.airplane) icon("signal", 296, 30, 21);
    if (preferences.wifi) icon("wifi", 321, 30, 20);
    else if (!preferences.airplane && preferences.cellular)
      ctx.fillText("5G", 321, 36);
    icon("battery", 351, 30, 29);

    // The Lock Screen follows the finger. The clock recedes more slowly
    // than the controls, while the glass, wallpaper and island stay fixed.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 49, width, height - 49);
    ctx.clip();
    ctx.translate(0, -lift * 60);
    ctx.globalAlpha = Math.max(0, 1 - 4 * lift);
    ctx.beginPath();
    ctx.arc(width / 2, 70, 6, Math.PI, 0);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(width / 2 - 10, 70, 20, 15, 4);
    ctx.fill();

    ctx.globalAlpha = 1 - lift;
    const now = new Date(timestamp);
    ctx.font = "560 24px system-ui";
    ctx.fillText(
      now.toLocaleDateString("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric",
      }),
      width / 2,
      118,
    );
    ctx.save();
    ctx.font = "620 112px -apple-system, system-ui, sans-serif";
    ctx.letterSpacing = "-5px";
    ctx.fillText(phoneTime(now, preferences.hour24), width / 2, 219);
    ctx.restore();

    ctx.translate(0, -lift * 130);
    // Keep the clock readable while the timer runs as a Live Activity.
    const value = countdown ? timerText(countdown, timestamp) : "25 min";
    fill(
      activityInset,
      activityY - activityRadius,
      width - 2 * activityInset,
      2 * activityRadius,
      countdown ? "#0b0b11ee" : "#07092590",
    );
    ctx.strokeStyle = "#ffffff42";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    icon("timer", 65, activityY, 35);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    const room = value.length > 5 ? 78 : 91;
    const name = countdown?.label ?? "Focus";
    ctx.font = "550 24px system-ui";
    if (ctx.measureText(name).width > room) ctx.font = "550 18px system-ui";
    let label = name;
    if (ctx.measureText(label).width > room) {
      const letters = Array.from(name);
      while (letters.length && ctx.measureText(label).width > room) {
        letters.pop();
        label = letters.join("") + "…";
      }
    }
    ctx.fillText(label, 96, activityY + (countdown?.paused ? -2 : 8));
    if (countdown?.paused) {
      ctx.font = "500 15px system-ui";
      ctx.fillStyle = "#ffffffaa";
      ctx.fillText("Paused", 96, activityY + 19);
    }
    ctx.textAlign = "right";
    ctx.font = countdown
      ? value.length > 5
        ? "550 26px system-ui"
        : "550 32px system-ui"
      : "500 24px system-ui";
    ctx.fillStyle = countdown ? "#ffae3f" : "#ffffffde";
    ctx.fillText(value, 291, activityY + 9, value.length > 5 ? 111 : 96);
    ctx.textAlign = "center";
    fill(306, activityY - 28, 56, 56, until ? "#ff95004a" : "#ffffff40");
    icon(until ? "stop" : "play", until ? 334 : 336, activityY, 23);
    shortcut("flashlight", shortcutX, flashlight);
    shortcut("camera", width - shortcutX, photo);
    ctx.save();
    ctx.fillStyle = "#fff";
    ctx.shadowColor = "#020317bb";
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 2;
    ctx.font = "600 23px -apple-system, system-ui, sans-serif";
    ctx.letterSpacing = "-0.45px";
    ctx.fillText("Swipe up to unlock", width / 2, hintY, hintWidth);
    ctx.restore();
    ctx.restore();
    fill(width / 2 - 70, 858, 140, 5, "#fff");
    if (preferences.nightShift) {
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = "#ff922616";
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "source-over";
    }
    texture.needsUpdate = true;
    invalidate();
    const nextTick = remaining
      ? until - (remaining - 1) * 1000
      : timestamp + 60000 - (timestamp % 60000);
    timer = window.setTimeout(draw, nextTick - Date.now());
  }

  if (!signal.aborted) {
    const unsubscribe = phoneState.subscribe(draw);
    signal.addEventListener(
      "abort",
      () => {
        unsubscribe();
        clearTimeout(timer);
      },
      { once: true },
    );
  }
  document.addEventListener("visibilitychange", draw, { signal });
  draw();
  return {
    texture,
    hitTest,
    slide: (progress: number) => {
      if (lift === progress) return;
      lift = progress;
      draw();
    },
  };
}
