import { type Brush, sequence } from "./art";
const { sin, cos, PI } = Math;
const tau = 2 * PI;

export function ramp(x: number, from: number, to: number) {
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

// A three-dimensional dust lane. The camera follows the two bends below.
// Each trail joins projections of the same particle before and after a short
// exposure, so the streaks lean into a turn before the camera gets there.
export function starfield(texture: HTMLImageElement) {
  const random = sequence(12971);
  const field = Array.from({ length: 1160 }, (_, i) => {
    const cloud = i < 38;
    const a = tau * random();
    const r = cloud ? 1.25 + random() * 1.45 : 0.33 + random() ** 1.6 * 4;
    return {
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
  const bendX = (d: number) => 0.68 * sin(0.55 * d) + 0.19 * sin(d * 1.21);
  const bendY = (d: number) => 0.44 * cos(0.84 * d) + 0.19 * cos(d * 0.47);
  return (c: Brush, w: number, h: number, d: number, exposure: number) => {
    const lens = Math.min(w * 1.2, h) * 0.63;
    const x0 = bendX(d),
      y0 = bendY(d);
    const aimX = lens * (x0 - bendX(d + 4)) * 0.19;
    const aimY = lens * (y0 - bendY(d + 4)) * 0.19;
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
      const s = lens / z;
      const x = aimX + (p.x + bendX(d + z) - x0) * s;
      const y = aimY + (p.y + bendY(d + z) - y0) * s;
      const fade = ramp(z, 11, 7.5) * ramp(z, 0.22, 0.72);
      if (p.cloud) {
        if (!texture.naturalWidth) continue;
        const width = p.size * s;
        c.save();
        c.translate(x, y);
        c.rotate(Math.atan2(y - aimY, x - aimX) + p.tilt);
        c.globalAlpha = fade * p.alpha * 0.74;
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
      const elapsed = exposure * (0.05 + 0.65 * p.tail);
      const before = lens / (z + elapsed);
      const bx = aimX + (p.x + bendX(d + z) - bendX(d - elapsed)) * before;
      const by = aimY + (p.y + bendY(d + z) - bendY(d - elapsed)) * before;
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
    c.restore();
  };
}

// A tear races along a fault, then pulls apart across its short axis.
// The edge stays coherent as it grows, with smaller ripples riding the rim.
export function breach(
  c: Brush,
  radius: number,
  x: number,
  y: number,
  tilt: number,
  t: number,
  u: number,
  paint: () => void,
) {
  if (u <= 0) return;
  if (u >= 1) {
    paint();
    return;
  }
  const shape = new Path2D();
  const sparks = new Path2D();
  const arc = new Path2D();
  const knots = [];
  const a = radius * (0.2 * Math.sin(u * Math.PI) + u * u) * 1.48;
  const b = radius * u * u * 1.45;
  const angle = tilt * (1 - u);
  const dx = cos(angle),
    dy = sin(angle);
  for (let i = 0; i < 240; i++) {
    const phi = (tau * i) / 240;
    const rim =
      1 +
      0.12 * sin(phi * 3 + t * 3) +
      0.063 * sin(phi * 7 - t * 4) +
      0.055 * cos(phi * 5 + t * 4.8) +
      0.026 * sin(phi * 14 + t * 6) +
      0.013 * sin(phi * 41 - t * 9);
    const px = a * cos(phi) * rim;
    const py = b * sin(phi) * rim + 0.08 * px * cos(6 * cos(phi) + t * 3);
    const rx = dx * px - dy * py;
    const ry = dy * px + dx * py;
    shape.lineTo(x + rx, y + ry);
    // Splinters of light break away from the tear at different speeds.
    const wave = sin(11 * phi + 5 * t) * cos(4 * phi - 8 * t);
    const offset = 1 + 0.034 * wave + 0.01 * sin(i * 3.82 + t * 22);
    arc.lineTo(x + rx * offset, y + ry * offset);
    if (i % 13 === 0) knots.push([x + rx, y + ry, 96 + 76 * wave] as const);
    const speed = sin(791 * i) ** 8;
    const start = 1 + ((i * 0.618 + t * 1.7) % 1) * speed;
    const end = start + 0.17 * speed;
    sparks.moveTo(x + rx * start, y + ry * start);
    sparks.lineTo(x + rx * end, y + ry * end);
  }
  shape.closePath();
  c.save();
  c.clip(shape);
  paint();
  c.restore();
  c.save();
  c.globalCompositeOperation = "lighter";
  c.lineJoin = "round";
  c.globalAlpha = ramp(u, 0, 0.16);
  for (const [width, color] of [
    [79, "#3a83ff14"],
    [31, "#488fff24"],
    [13, "#3de7ff43"],
    [6, "#64dcffb3"],
    [2, "#fffbe4"],
  ] as const) {
    c.lineWidth = width * (0.35 + u);
    c.strokeStyle = color;
    c.stroke(shape);
  }
  c.strokeStyle = "#cffdff99";
  c.lineWidth = 1.5;
  c.stroke(arc);
  c.stroke(sparks);
  c.globalAlpha *= ramp(u, 0, 0.38);
  for (const [cx, cy, r] of knots) flare(c, cx, cy, r, "#2ba1e9");
  const light = 1 - ramp(u, 0.09, 0.37);
  if (light > 0) {
    c.globalAlpha = light * ramp(u, 0, 0.16);
    flare(c, x, y, radius * 0.44, "#66eaff");
    c.translate(x, y);
    c.rotate(angle);
    c.scale(1, 0.08);
    flare(c, 0, 0, radius * 0.71, "#fffbd9");
  }
  c.restore();
}
