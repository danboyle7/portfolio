import dust from "./dust.webp";
import { type Brush, sequence, stops } from "./art";
const { sin, cos, PI } = Math;
const tau = 2 * PI;

function ramp(x: number, from: number, to: number) {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

function flare(ctx: Brush, x: number, y: number, r: number, color: string) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(0.18, color + "83");
  light.addColorStop(0.55, color + "25");
  light.addColorStop(1, color + "00");
  ctx.fillStyle = light;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// A single camera projects the curved tube, its particles and the exit.
const bendX = (d: number) => 0.68 * sin(0.55 * d) + 0.19 * sin(d * 1.21);
const bendY = (d: number) => 0.44 * cos(0.84 * d) + 0.19 * cos(d * 0.47);
const lanes = 36;
const radius = 1.3;
const charge = (t: number, z: number) => ramp(t + z * 0.07, 2.42, 1.06);
const angle = (lane: number, depth: number) =>
  (tau * lane) / lanes + 0.23 * depth + 0.17 * sin(depth * 1.23);

function camera(w: number, h: number, d: number) {
  const lens = Math.min(w * 1.2, h) * 0.63;
  const x0 = bendX(d),
    y0 = bendY(d);
  const aimX = lens * (x0 - bendX(d + 4)) * 0.19;
  const aimY = lens * (y0 - bendY(d + 4)) * 0.19;
  function slice(z: number) {
    const s = lens / z;
    return {
      s,
      x: aimX + (bendX(d + z) - x0) * s,
      y: aimY + (bendY(d + z) - y0) * s,
    };
  }
  return { d, lens, aimX, aimY, slice };
}
type Camera = ReturnType<typeof camera>;

// A three-dimensional dust lane.
// Each trail joins projections of the same particle before and after a short
// exposure, so the streaks lean into a turn before the camera gets there.
function starfield(texture: HTMLImageElement) {
  const random = sequence(12971);
  const field = Array.from({ length: 1160 }, (_, i) => {
    const cloud = i < 38;
    const a = tau * random();
    const r = cloud ? 1.25 + random() * 1.45 : 0.33 + random() ** 1.6 * 4;
    return {
      bearing: a,
      x: cos(a) * r,
      y: sin(a) * r,
      z: random() * 11,
      cloud,
      size: cloud ? 2.8 + random() * 3 : 0.4 + random() ** 4 * 3.5,
      tilt: (random() - 0.5) * 1.45,
      warm: sin(a + 0.32) > random() - 0.43,
      alpha: 0.34 + random() * 0.65,
      tail: random() ** 4,
    };
  });
  return (c: Brush, w: number, h: number, view: Camera, t: number) => {
    const { d, lens, aimX, aimY, slice } = view;
    c.save();
    c.fillStyle = "#05081e";
    c.fillRect(-w / 2, -h / 2, w, h);
    c.globalCompositeOperation = "lighter";
    flare(c, aimX, aimY, lens * 0.96, "#324cb5");
    flare(c, aimX, aimY, lens * 0.28, "#ff9567");
    c.lineCap = "round";
    for (const p of field) {
      const z = 11 - ((d + p.z) % 11);
      if (z < 0.22) continue;
      const section = slice(z);
      const s = section.s;
      // Each particle peels off its nearest rail as the far end becomes gas.
      const lock = charge(t, z);
      let u = p.x,
        v = p.y;
      if (lock) {
        const twist = angle(0, d + z);
        const lane = Math.round(((p.bearing - twist) * lanes) / tau);
        const a = twist + (tau * lane) / lanes;
        u += (radius * cos(a) - u) * lock;
        v += (radius * sin(a) - v) * lock;
      }
      const x = section.x + u * s;
      const y = section.y + v * s;
      const fade = ramp(z, 11, 7.5) * ramp(z, 0.22, 0.72);
      if (p.cloud) {
        if (!texture.naturalWidth) continue;
        const width = p.size * s;
        c.save();
        c.translate(x, y);
        c.rotate(Math.atan2(y - aimY, x - aimX) + p.tilt);
        c.globalAlpha = fade * p.alpha * (0.74 - 0.53 * lock);
        const height = width * (0.28 + 0.11 * p.tilt);
        c.drawImage(
          texture,
          0,
          p.warm ? 768 : 0,
          1280,
          768,
          -0.59 * width,
          -height / 2,
          width,
          height,
        );
        c.restore();
        continue;
      }
      if (Math.abs(x) > w * 0.65 || Math.abs(y) > h * 0.65) continue;
      const elapsed = (0.05 + 0.65 * p.tail) * (1 - lock * 0.87);
      const before = lens / (z + elapsed);
      const bx = aimX + (u + bendX(d + z) - bendX(d - elapsed)) * before;
      const by = aimY + (v + bendY(d + z) - bendY(d - elapsed)) * before;
      c.globalAlpha = fade * p.alpha;
      c.strokeStyle = p.size > 2.5 ? "#ffffff" : p.warm ? "#ffbb81" : "#8bdeff";
      c.lineWidth = Math.min(5, Math.max(0.68, p.size * s * 0.0048));
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(x, y);
      c.stroke();
      if (p.size > 3.35 && z < 5)
        flare(c, x, y, s * 0.067, p.warm ? "#ff751b" : "#40aaff");
    }
    if (charge(t, 0)) {
      c.globalAlpha = ramp(t, 2.35, 0.95);
      c.globalCompositeOperation = "multiply";
      c.fillStyle = "#09d572";
      c.fillRect(-w / 2, -h / 2, w, h);
      c.globalCompositeOperation = "lighter";
      const throat = slice(8);
      flare(c, throat.x, throat.y, lens * 0.26, "#9affc9");
      circuitry(c, view, t);
    }
    c.restore();
  };
}

// The energized scan line splits and runs to the edges of the tube.
function scan(c: Brush, w: number, h: number, t: number, edge: number) {
  c.save();
  c.globalAlpha = ramp(t, 0, 0.12) * ramp(t, 0.94, 0.7);
  c.fillStyle = "#00ff8527";
  for (let y = -h / 2; y < h / 2; y += 4) c.fillRect(-w / 2, y, w, 1);
  c.globalCompositeOperation = "lighter";
  const length = w * 0.52 * ramp(t, 0, 0.24);
  for (const side of [-1, 1]) {
    const y = edge * side;
    c.fillStyle = stops(
      c.createLinearGradient(0, y - 48, 0, y + 48),
      "#00ff6600",
      "#00ff8455",
      "#caffc2",
      "#00ff8455",
      "#00ff6600",
    );
    c.fillRect(-length, y - 48, length * 2, 96);
    c.beginPath();
    for (let i = -96; i <= 96; i++) {
      const jump = sin(i * 1.73 + t * 28) * cos(i * 0.35 - t * 17);
      c.lineTo(
        (length * i) / 96,
        y + jump * (4 + sin(i * 0.14 - t * 8) ** 8 * 37),
      );
    }
    c.strokeStyle = "#adffbf";
    c.lineWidth = 1.5;
    c.stroke();
    flare(c, length * side, y, h * 0.27, "#39ff7b");
  }
  c.restore();
}

// The mesh is fixed in world space. Short packets race along its spiral
// rails and change lanes across the sloping edges of the tessellation.
function circuitry(c: Brush, { d, slice }: Camera, t: number) {
  const step = 0.46;
  for (let row = Math.ceil((d + 0.24) / step); row * step - d < 11; row++) {
    const z = row * step - d;
    const strength = charge(t, z) * ramp(z, 11, 6);
    if (!strength) continue;
    const near = slice(z),
      far = slice(z + step);
    const mesh = new Path2D(),
      data = new Path2D(),
      dots = new Path2D();
    for (let lane = 0; lane < lanes; lane++) {
      const a = angle(lane, d + z),
        b = angle(lane, d + z + step);
      const x = near.x + radius * cos(a) * near.s;
      const y = near.y + radius * sin(a) * near.s;
      const u = far.x + radius * cos(b) * far.s;
      const v = far.y + radius * sin(b) * far.s;
      const branch = b - tau / lanes;
      const left = far.x + radius * cos(branch) * far.s;
      const top = far.y + radius * sin(branch) * far.s;
      const diagonal = (row + lane) % 2;
      mesh.moveTo(x, y);
      mesh.lineTo(u, v);
      if (diagonal || (row + lane) % 3) mesh.lineTo(left, top);
      if (diagonal) mesh.lineTo(x, y);
      const signal = sin(row * 0.8 + lane * 12.1 - 5 * t + 14 * sin(lane * 3));
      if (signal < 0.49) continue;
      const pulse = ramp(signal, 0.49, 0.94);
      const px = x + ((diagonal ? left : u) - x) * pulse;
      const py = y + ((diagonal ? top : v) - y) * pulse;
      data.moveTo(x, y);
      data.lineTo(px, py);
      if (diagonal) {
        const r = Math.max(1, far.s * 0.018) * pulse;
        dots.moveTo(px + r, py);
        dots.arc(px, py, r, 0, tau);
      }
    }
    c.globalAlpha = strength;
    c.lineWidth = 1;
    c.strokeStyle = "#29fc9344";
    c.stroke(mesh);
    c.strokeStyle = "#1aff7540";
    c.lineWidth = 6;
    c.stroke(data);
    c.strokeStyle = "#65ffc9";
    c.lineWidth = 1.45;
    c.stroke(data);
    c.fillStyle = "#b9ffdf";
    c.fill(dots);
  }
}

// Light escapes from the far side of the bend. The seam then unfurls in
// two rippling filaments, carrying the edges of the starfield out of frame.
function fracture(
  c: Brush,
  w: number,
  h: number,
  view: Camera,
  t: number,
  forward: boolean,
) {
  const origin = view.slice(7);
  const tilt = ((view.slice(3).y - origin.y) / view.lens) * 0.55;
  const hue = forward ? "#65dfff" : "#77ffb0";
  const tear = new Path2D(),
    wisps = new Path2D();
  const span = (w * 0.7 + h * Math.abs(tilt) + 55) * ramp(t, 0, 0.4);
  const reach = h * 0.8 + Math.abs(tilt) * w;
  for (const side of [-1, 1]) {
    for (let i = -90; i <= 90; i++) {
      const k = (side * i) / 90;
      const split = ramp(t, 0.14 + 0.26 * Math.abs(k), 0.95);
      const x = k * span;
      const wave =
        sin(7 * k + side + 4 * t) +
        0.52 * sin(17 * k - side * 8 * t) +
        0.19 * sin(41 * k + 9 * t) +
        0.09 * sin(123 * k + side * 7 * t);
      const y =
        view.lens * 0.07 * sin(6 * k) * ramp(t, 0, 0.38) +
        side * reach * (split + 0.068 * sin(PI * split) * wave);
      tear.lineTo(x, y);
      const drift = h * sin(PI * split) * (0.032 + wave * 0.035);
      if (i === -90) wisps.moveTo(x, y);
      wisps.lineTo(x, y + drift);
    }
  }
  tear.closePath();
  c.save();
  c.translate(origin.x, origin.y);
  c.rotate(tilt);
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000";
  c.fill(tear);
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = ramp(t, 0, 0.16) * ramp(t, 1, 0.72);
  c.lineJoin = "round";
  c.strokeStyle = "#fff6d177";
  c.stroke(wisps);
  for (const [size, color] of [
    [80, hue + "06"],
    [48, hue + "09"],
    [28, hue + "0c"],
    [17, hue + "14"],
    [10, hue + "23"],
    [5, hue + "4f"],
    [2.6, hue + "aa"],
    [1.2, "#fffbe4"],
  ] as const) {
    c.lineWidth = size;
    c.strokeStyle = color;
    c.stroke(tear);
  }
  c.globalAlpha *= ramp(t, 0.59, 0.23);
  flare(c, 0, 0, h * 0.58, "#ffcb80");
  c.scale(1, 0.085);
  flare(c, 0, 0, w * 0.68, "#fffde9");
  c.restore();
}

// A shorter continuous flight for browsers without WebGL2.
export function fallback(canvas: HTMLCanvasElement, forward: boolean) {
  const c = canvas.getContext("2d");
  if (!c) return;
  const image = new Image();
  image.src = dust.src;
  const space = starfield(image);
  const duration = 5;
  return {
    duration,
    paint(elapsed: number) {
      const w = innerWidth,
        h = innerHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, w, h);
      if (elapsed <= 0 || elapsed >= duration) return;
      c.translate(w / 2, h / 2);
      const t = forward ? elapsed : duration - elapsed;
      const edge = h * 0.61 * ramp(elapsed, 0.11, 0.94);
      c.save();
      if (elapsed < 0.94) {
        c.beginPath();
        c.rect(-w / 2, -edge, w, 2 * edge);
        c.clip();
      }
      const view = camera(w, h, t * 5.3);
      space(c, w, h, view, elapsed);
      c.restore();
      if (elapsed < 0.94) scan(c, w, h, elapsed, edge);
      if (elapsed > duration - 1)
        fracture(c, w, h, view, elapsed - duration + 1, forward);
    },
    dispose() {
      image.removeAttribute("src");
    },
  };
}
