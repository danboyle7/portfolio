import * as THREE from "three";
import { box, face, paint, place, randomSequence, surface } from "./materials";

// The seven bars run clockwise from the top, followed by the center bar.
const SEGMENTS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
const BARS = [
  [0, -65, 0],
  [35, -33, 1],
  [35, 33, 1],
  [0, 65, 0],
  [-35, 33, 1],
  [-35, -33, 1],
  [0, 0, 0],
] as const;

function illuminate(ctx: CanvasRenderingContext2D, lit: boolean) {
  ctx.fillStyle = lit ? "#ff4b28" : "#351615";
  ctx.shadowColor = "#ff2100";
  ctx.shadowBlur = lit ? 15 : 0;
}

function digit(ctx: CanvasRenderingContext2D, x: number, character: string) {
  const mask = character === " " ? 0 : SEGMENTS[Number(character)]!;
  ctx.save();
  ctx.translate(x, 107);
  ctx.transform(1, 0, -0.065, 1, 0, 0);
  for (const [bit, [left, top, vertical]] of BARS.entries()) {
    ctx.save();
    ctx.translate(left, top);
    if (vertical) ctx.rotate(Math.PI / 2);
    const length = vertical ? 29 : 32;
    ctx.beginPath();
    ctx.moveTo(-length, 0);
    ctx.lineTo(-length + 7, -7);
    ctx.lineTo(length - 7, -7);
    ctx.lineTo(length, 0);
    ctx.lineTo(length - 7, 7);
    ctx.lineTo(-length + 7, 7);
    ctx.closePath();
    illuminate(ctx, Boolean(mask & (1 << bit)));
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawTime(ctx: CanvasRenderingContext2D, date: Date) {
  const hour = date.getHours();
  const text =
    String(hour % 12 || 12).padStart(2, " ") +
    String(date.getMinutes()).padStart(2, "0");
  ctx.fillStyle = "#120908";
  ctx.fillRect(0, 0, 564, 216);
  ctx.font = "bold 25px Helvetica,Arial,sans-serif";
  for (let i = 0; i < 2; i++) {
    illuminate(ctx, i === Number(hour >= 12));
    ctx.fillText(i ? "PM" : "AM", 21, 86 + i * 66);
  }
  illuminate(ctx, true);
  for (const y of [76, 138]) ctx.fillRect(297, y - 7, 14, 14);
  ctx.shadowBlur = 0;
  [128, 233, 377, 482].forEach((x, i) => digit(ctx, x, text[i]!));
  const reflection = ctx.createLinearGradient(0, 0, 15, 205);
  reflection.addColorStop(0, "#ffe6cc1f");
  reflection.addColorStop(0.43, "#ffe6cc08");
  reflection.addColorStop(0.44, "#f22b1403");
  reflection.addColorStop(1, "#f22b1414");
  ctx.fillStyle = reflection;
  ctx.fillRect(0, 0, 564, 216);
}

export function buildClock(rack: THREE.Group) {
  const clock = place(rack, new THREE.Group(), [-0.535, 2.118, 0.69]);
  clock.rotation.y = -0.085;
  const shell = surface("#2a211b", 0.38);
  const rim = surface("#b09874", 0.37, 0.52);
  const key = surface("#564539", 0.52);
  const veneer = paint(512, 192, (ctx) => {
    const rand = randomSequence(63);
    ctx.fillStyle = "#73371c";
    ctx.fillRect(0, 0, 512, 192);
    for (let i = 0; i < 950; i++) {
      ctx.fillStyle = rand() > 0.5 ? "#220d052e" : "#dd994825";
      ctx.fillRect(rand() * 610 - 100, rand() * 192, rand() * 144, rand() * 2);
    }
  });
  for (const x of [-0.62, 0.62])
    box(clock, [0.21, 0.072, 0.46], [x, 0.036, 0], shell, 0.016);
  box(
    clock,
    [1.78, 0.836, 0.653],
    [0, 0.481, 0],
    new THREE.MeshStandardMaterial({ map: veneer, roughness: 0.45 }),
    0.064,
  );
  box(clock, [1.731, 0.797, 0.077], [0, 0.481, 0.327], rim, 0.038);
  box(clock, [1.7, 0.765, 0.072], [0, 0.481, 0.34], shell, 0.033);
  box(clock, [0.69, 0.044, 0.177], [0.13, 0.914, 0.076], shell, 0.017);
  for (const x of [-0.606, -0.422])
    box(clock, [0.14, 0.044, 0.177], [x, 0.917, 0.076], key, 0.012);
  const date = new Date();
  const display = paint(564, 216, (ctx) => drawTime(ctx, date));
  face(
    clock,
    1.582,
    0.606,
    [0, 0.482, 0.381],
    new THREE.MeshBasicMaterial({ map: display }),
  );
  const ctx = display.image.getContext("2d")!;
  return (now: Date) => {
    drawTime(ctx, now);
    display.needsUpdate = true;
  };
}
