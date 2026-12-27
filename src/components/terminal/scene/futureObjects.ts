import * as THREE from "three";
import type { PhoneState } from "../future/phoneState";
import { iPhoneScreen } from "./iphoneScreen";
import { plate } from "./laptop";
import { box, cylinder, face, paint, place, surface, wire } from "./materials";

export function createIPhone(
  scene: THREE.Scene,
  invalidate: () => void,
  signal: AbortSignal,
  phoneState: PhoneState,
) {
  const group = new THREE.Group();
  scene.add(group);
  group.rotation.y = -0.31;
  const titanium = surface("#d0c7bb", 0.32, 0.65);
  const black = surface("#07080c", 0.16);
  const silicone = surface("#eae9e5", 0.51);
  cylinder(group, 0.68, 0.1, [0, 0.05, 0], silicone);
  cylinder(group, 0.08, 1.13, [0, 0.66, -0.17], titanium);
  const cord = wire(
    group,
    [
      [0, 0.035, -0.59],
      [0.55, 0.022, -1.2],
      [1.8, 0.022, -1.8],
      [2.4, 0.018, -3.28],
      [2.75, 0.018, -4.78],
    ],
    0.021,
    silicone,
  );
  const phone = place(group, new THREE.Group(), [0, 1.43, 0.11]);
  phone.rotation.x = -0.29;
  cylinder(phone, 0.39, 0.19, [0, 0, -0.16], silicone).rotation.x = Math.PI / 2;
  // Scale Apple's 71.5 × 149.6 × 8.25 mm case to the desk. The titanium
  // edge rounds into the glass independently of the larger corner radius.
  plate(
    phone,
    [1.035, 0.119, 2.166],
    [0, 0, 0],
    titanium,
    0.19,
    0.015,
  ).rotation.x = Math.PI / 2;
  plate(
    phone,
    [1.013, 0.02, 2.144],
    [0, 0, 0.055],
    black,
    0.179,
    0.008,
  ).rotation.x = Math.PI / 2;
  box(
    phone,
    [0.19, 0.009, 0.004],
    [0, 1.058, 0.065],
    surface("#27272b"),
    0.002,
  );
  const trim = surface("#736c69", 0.42, 0.39);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      box(
        phone,
        [0.004, 0.018, 0.095],
        [side * 0.517, end * 0.825, 0],
        trim,
        0.002,
      );
    }
  }
  // Action button, volume pair, side button and recessed Camera Control.
  for (const [x, y, length] of [
    [-0.52, 0.61, 0.109],
    [-0.52, 0.383, 0.177],
    [-0.52, 0.158, 0.177],
    [0.52, 0.26, 0.27],
  ] as const)
    box(phone, [0.025, length, 0.045], [x, y, 0], titanium, 0.012);
  box(phone, [0.008, 0.263, 0.051], [0.516, -0.565, 0], trim, 0.004);

  const torch = place(
    phone,
    new THREE.PointLight(0xe6f5ff, 0, 5.5),
    [0.27, 0.72, -0.24],
  );
  function syncTorch() {
    torch.intensity = phoneState.getSnapshot().flashlight ? 14 : 0;
  }
  syncTorch();
  if (!signal.aborted) {
    signal.addEventListener("abort", phoneState.subscribe(syncTorch), {
      once: true,
    });
  }
  const screen = iPhoneScreen(invalidate, signal, phoneState);
  const glass = face(
    phone,
    0.964,
    2.096,
    [0, 0, 0.066],
    new THREE.MeshBasicMaterial({ map: screen.texture, transparent: true }),
  );
  const shortcuts = {
    flashlight: phoneState.toggleFlashlight,
    camera: phoneState.togglePhoto,
    timer: phoneState.toggleTimer,
  };
  return {
    group,
    cord,
    glass,
    slide: screen.slide,
    hitTest(hit: THREE.Intersection) {
      const uv = hit.object === glass ? hit.uv : undefined;
      const target = uv ? screen.hitTest(uv.x, uv.y) : "phone";
      return target === "phone" || target === "unlock"
        ? target
        : shortcuts[target];
    },
  };
}

// A desk-sized descendant of the green terminal, with a spring-loaded neck.
export function createEcho(scene: THREE.Scene) {
  const group = new THREE.Group();
  scene.add(group);
  group.rotation.y = 0.33;
  const head = place(group, new THREE.Group(), [0, 0.73, 0]);
  const enamel = surface("#f5efe2", 0.3);
  const seal = surface("#191922", 0.32);
  const orange = surface("#fa6324", 0.42);
  cylinder(group, 0.41, 0.12, [0, 0.065, 0], orange, 0.44);
  cylinder(group, 0.17, 0.32, [0, 0.22, 0], seal);
  box(head, [1.04, 0.86, 0.8], [0, 0, 0], enamel, 0.142);
  box(head, [0.928, 0.68, 0.27], [0, 0.03, 0.29], seal, 0.125);
  box(head, [0.25, 0.047, 0.025], [0.155, -0.35, 0.397], orange, 0.012);
  for (let i = 0; i < 6; i++)
    box(head, [0.29, 0.01, 0.021], [0, 0.43, -0.22 + 0.066 * i], seal, 0.004);
  for (const x of [-0.52, 0.52]) {
    cylinder(head, 0.169, 0.055, [x, 0, 0], orange).rotation.z = Math.PI / 2;
    cylinder(head, 0.085, 0.06, [x, 0, 0], seal).rotation.z = Math.PI / 2;
  }
  const display = paint(256, 160, () => undefined);
  const ctx = display.image.getContext("2d")!;
  face(
    head,
    0.805,
    0.502,
    [0, 0.04, 0.427],
    new THREE.MeshBasicMaterial({ map: display }),
  );
  let mood = 0;
  const faces = ["•  •", "^  ^", "♥", "O  o", "1992", ">_"];
  function draw() {
    ctx.fillStyle = "#0b161c";
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = ctx.shadowColor = mood === 2 ? "#ff825e" : "#78ffc7";
    ctx.shadowBlur = 13;
    ctx.font =
      mood === 2 ? "bold 124px system-ui" : "bold 86px Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(faces[mood]!, 128, 80);
    ctx.shadowBlur = 0;
    if (mood === 0 || mood === 1) {
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#78ffc7";
      ctx.beginPath();
      ctx.arc(128, 87, 17, 0.13, Math.PI - 0.13);
      ctx.stroke();
    }
    ctx.fillStyle = "#020c1433";
    for (let y = 0; y < 160; y += 4) ctx.fillRect(0, y, 256, 1);
    display.needsUpdate = true;
  }
  draw();
  let start = -Infinity;
  return {
    group,
    wake() {
      start = performance.now();
      mood = (mood + 1) % faces.length;
      draw();
    },
    update(time: number, reduced: boolean) {
      const t = Math.max(0, (time - start) / 1000);
      const wobble =
        reduced || t > 1.4 ? 0 : Math.exp(-3.4 * t) * Math.sin(17 * t);
      head.rotation.set(-0.33 + 0.28 * wobble, 0.36 * wobble, 0.42 * wobble);
      head.position.y = 0.73 + Math.abs(wobble) * 0.17;
      return !reduced && t <= 1.4;
    },
  };
}
