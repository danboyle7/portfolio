import { layer, sequence } from "./art";
import { primordial } from "./primordial";
import { steam } from "./steam";
import { orbit } from "./orbit";
import { breach, ramp, starfield } from "./rift";

// Both directions sample the same flight path. Reversing it pulls the meteor
// back into the sky, rewinds the train and draws the ships into formation.
export const duration = 9.5;
const epochs = [
  {
    start: 1.16,
    end: 3.32,
    create: primordial,
    bank: -0.065,
    exit: [0.1, -0.085],
  },
  { start: 3.65, end: 5.95, create: steam, bank: 0.056, exit: [0, 0.15] },
  { start: 6.19, end: 8.38, create: orbit, bank: -0.081, exit: [-0.04, -0.19] },
] as const;

function grain(c: CanvasRenderingContext2D) {
  const ctx = layer(160, 160);
  const tile = ctx.canvas;
  const random = sequence(28);
  const pixels = ctx.createImageData(tile.width, tile.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const gray = random() * 255;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = gray;
    pixels.data[i + 3] = 13;
  }
  ctx.putImageData(pixels, 0, 0);
  return c.createPattern(tile, "repeat");
}

export function flight(canvas: HTMLCanvasElement, texture: HTMLImageElement) {
  const c = canvas.getContext("2d");
  if (!c) return;
  const space = starfield(texture);
  const paper = grain(c);
  // Release the previous landscape's cached layers when it leaves the frame.
  let active: (typeof epochs)[number] | undefined;
  let paint: ReturnType<typeof steam> | undefined;
  return (seconds: number) => {
    const scale = Math.min(
      devicePixelRatio,
      1.5,
      1728 / innerWidth,
      1440 / innerHeight,
    );
    const width = Math.round(innerWidth * scale),
      height = Math.round(innerHeight * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const h = 1000,
      w = (h * width) / height;
    const radius = Math.hypot(w, h) / 2;
    const edge = Math.min(seconds, duration - seconds);
    const era = epochs.find(
      (shot) => seconds >= shot.start && seconds < shot.end,
    );
    if (era !== active) {
      active = era;
      paint = era?.create();
    }
    const t = era ? (seconds - era.start) / (era.end - era.start) : 0;
    const entry = ramp(t, 0, 0.255);
    const bridge = era?.create === steam;
    const exit = bridge ? ramp(t, 0.72, 0.94) : ramp(t, 0.76, 1);
    const distance = seconds * 4.35 + 0.36 * Math.sin(seconds * 3.2);
    const tunnel = () =>
      space(c, w, h, distance, 1 + 0.3 * Math.cos(seconds * 3.2));
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, width, height);
    c.setTransform(height / h, 0, 0, height / h, width / 2, height / 2);
    if (!era) {
      // Rip directly through the live CRT/laptop, then let the other screen
      // show through the closing seam. Only the middle of the trip is opaque.
      const u = ramp(edge, 0.18, 0.96);
      breach(
        c,
        radius,
        0,
        -99 * (1 - u),
        seconds < 1 ? -0.23 : 0.35,
        seconds,
        u,
        tunnel,
      );
      return;
    }
    const landscape = () => {
      const narrow = 1 - ramp(w, 540, 1220);
      const leave = () => {
        if (!exit) return;
        const [x, y] = era.exit;
        c.save();
        c.setTransform(height / h, 0, 0, height / h, width / 2, height / 2);
        breach(
          c,
          radius,
          x * w * (1 - exit),
          y * h * (1 - exit),
          era.create === primordial ? -0.77 : -era.bank * 8,
          seconds,
          exit,
          tunnel,
        );
        c.restore();
      };
      c.save();
      const bank =
        era.bank * (Math.cos(Math.PI * t) + 0.5 * Math.sin(2 * Math.PI * t));
      const zoom =
        Math.max(1, w / 2260) *
        (1.07 +
          0.14 * t +
          0.32 * exit -
          0.26 * (1 - entry) -
          narrow * (0.11 + 0.1 * t));
      if (era.create === primordial) c.translate(-82 * narrow * t, 0);
      c.rotate(bank);
      c.scale(zoom, zoom);
      paint?.(c, t, bridge ? leave : undefined);
      c.restore();
      // The illustrations share a subtle film texture and peripheral shade.
      c.save();
      if (bridge) c.globalAlpha = 1 - exit;
      const shade = c.createRadialGradient(0, 0, radius * 0.32, 0, 0, radius);
      shade.addColorStop(0, "#0b061200");
      shade.addColorStop(1, "#0b06128f");
      c.fillStyle = shade;
      c.fillRect(-w / 2, -h / 2, w, h);
      if (paper) {
        c.fillStyle = paper;
        c.fillRect(-w / 2, -h / 2, w, h);
      }
      c.restore();
      if (!bridge) leave();
    };
    if (entry < 1) {
      tunnel();
      breach(
        c,
        radius,
        -era.bank * w * (1 - entry),
        0,
        era.bank * 7,
        seconds,
        entry,
        landscape,
      );
    } else {
      landscape();
    }
  };
}
