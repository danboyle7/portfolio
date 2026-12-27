import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  box,
  cylinder,
  face,
  paint,
  place,
  surface,
  type Point,
} from "./materials";

// The large plan-view corner radii are independent of the tiny edge bevels.
function plateGeometry(
  [width, height, depth]: Point,
  radius: number,
  bevel: number,
  scoop = false,
) {
  const x = width / 2 - radius;
  const z = depth / 2 - radius;
  const r = radius - bevel;
  const shape = new THREE.Shape();
  const half = Math.PI / 2;
  shape.absarc(x, z, r, 0, half, false);
  shape.absarc(-x, z, r, half, 2 * half, false);
  shape.absarc(-x, -z, r, 2 * half, 3 * half, false);
  if (scoop) {
    // The thumb recess stops at the upper shell, exposing a silver ledge.
    const edge = -z - r;
    shape.lineTo(-0.65, edge);
    shape.bezierCurveTo(-0.57, edge, -0.58, edge + 0.068, -0.5, edge + 0.068);
    shape.lineTo(0.5, edge + 0.068);
    shape.bezierCurveTo(0.58, edge + 0.068, 0.57, edge, 0.65, edge);
  }
  shape.absarc(x, -z, r, 3 * half, 4 * half, false);
  const body = height - 2 * bevel;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: body,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: radius > 0.05 ? 6 : 2,
  });
  return geometry.translate(0, 0, -body / 2).rotateX(-half);
}

export function plate(
  parent: THREE.Group,
  size: Point,
  center: Point,
  material: THREE.Material,
  radius: number,
  bevel: number,
  scoop = false,
) {
  const geometry = plateGeometry(size, radius, bevel, scoop);
  const mesh = place(parent, new THREE.Mesh(geometry, material), center);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

type Key = [code: string, label: string, units?: number];

function keyLayout() {
  const letters = (chars: string) =>
    Array.from(chars, (letter): Key => ["Key" + letter, letter]);
  const rows: Key[][] = [
    [
      ["Escape", "esc", 1.4],
      ...[
        "☼",
        "☀︎",
        "▥",
        "⌕",
        "◉",
        "☾",
        "◀︎◀︎",
        "▶︎Ⅱ",
        "▶︎▶︎",
        "◁×",
        "◁)",
        "◁))",
      ].map((icon, i): Key => ["F" + (i + 1), icon + "\nF" + (i + 1), 1.04]),
      ["Power", "", 1.12],
    ],
    [
      ["Backquote", "~\n`"],
      ...Array.from(
        "1234567890",
        (n, i): Key => ["Digit" + n, "!@#$%^&*()"[i] + "\n" + n],
      ),
      ["Minus", "_\n−"],
      ["Equal", "+\n="],
      ["Backspace", "delete", 2],
    ],
    [
      ["Tab", "tab", 1.5],
      ...letters("QWERTYUIOP"),
      ["BracketLeft", "{\n["],
      ["BracketRight", "}\n]"],
      ["Backslash", "|\n\\", 1.5],
    ],
    [
      ["CapsLock", "caps lock", 1.75],
      ...letters("ASDFGHJKL"),
      ["Semicolon", ":\n;"],
      ["Quote", "\"\n'"],
      ["Enter", "return", 2.25],
    ],
    [
      ["ShiftLeft", "shift", 2.25],
      ...letters("ZXCVBNM"),
      ["Comma", "<\n,"],
      ["Period", ">\n."],
      ["Slash", "?\n/"],
      ["ShiftRight", "shift", 2.75],
    ],
    [
      ["Fn", "fn"],
      ["ControlLeft", "⌃\ncontrol"],
      ["AltLeft", "⌥\noption"],
      ["MetaLeft", "⌘\ncommand", 1.25],
      ["Space", "", 5.5],
      ["MetaRight", "⌘\ncommand", 1.25],
      ["AltRight", "⌥\noption"],
      ["ArrowLeft", "◀︎"],
      ["ArrowDown", "▼︎"],
      ["ArrowRight", "▶︎"],
    ],
  ];
  const keys = rows.flatMap((row, index) => {
    let column = 0;
    return row.map(([code, label, width = 1]) => {
      const half = code.startsWith("Arrow");
      const x = column + width / 2;
      column += width;
      return {
        code,
        label,
        x,
        z: index + (half ? 0.75 : 0.5),
        width,
        height: half ? 0.5 : 1,
      };
    });
  });
  keys.push({
    code: "ArrowUp",
    label: "▲︎",
    x: 13.5,
    z: 5.25,
    width: 1,
    height: 0.5,
  });
  return keys;
}

// Map the entire keyboard in pitch units so wider keys do not stretch the type.
function keyTexture(keys: ReturnType<typeof keyLayout>) {
  const unit = 128;
  return paint(15 * unit, 6 * unit, (ctx) => {
    ctx.fillStyle = "#25252a";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.textBaseline = "middle";
    for (const { code, label, x, z, width, height } of keys) {
      ctx.save();
      ctx.translate(x * unit, z * unit);
      const [top, bottom] = label.split("\n");
      ctx.fillStyle = "#fafafa";
      ctx.textAlign = "center";
      const limit = width * unit - 36;
      const text = (value: string, size: number, y: number, x = 0) => {
        ctx.font = "500 " + size + 'px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText(value, x, y, limit);
      };
      if (code === "Power") {
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#4b4b52";
        ctx.fillStyle = "#111115";
        ctx.beginPath();
        ctx.arc(0, 0, 40, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      } else if (height === 0.5) {
        text(label, 23, 0);
      } else if (bottom) {
        const small = z < 1 || z > 5;
        text(top!, 36, -20);
        text(bottom, small ? 23 : 36, 25);
      } else if (label.length === 1) {
        text(label, 46, 2);
        if (label === "F" || label === "J") ctx.fillRect(-16, 39, 32, 4);
      } else {
        const right =
          code === "Enter" || code === "Backspace" || code === "ShiftRight";
        ctx.textAlign = right ? "right" : "left";
        text(label, 26, 29, ((right ? 1 : -1) * limit) / 2);
        if (code === "CapsLock") ctx.fillRect(-limit / 2, -34, 9, 9);
      }
      ctx.restore();
    }
  });
}

function keyboard(group: THREE.Group) {
  const pitch = 0.294;
  const keys = keyLayout();
  const forms = new Map<string, THREE.BufferGeometry>();
  const caps = keys.map(({ width, height }) => {
    const id = width + "/" + height;
    let form = forms.get(id);
    if (!form) {
      form = plateGeometry(
        [width * pitch - 0.03, 0.032, height * pitch - 0.03],
        0.034,
        0.007,
      );
      forms.set(id, form);
    }
    return form;
  });

  // Merge the caps into one draw. The same vertex ranges identify ray hits
  // and limit the dynamic buffer upload to the key that actually moved.
  const geo = mergeGeometries(caps);
  const uv = geo.getAttribute("uv");
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  pos.setUsage(THREE.DynamicDrawUsage);
  const rest = new Float32Array(pos.count);
  let start = 0;
  const ranges = caps.map((cap, index) => {
    const { code, x, z } = keys[index]!;
    const count = cap.getAttribute("position").count;
    const range = { code, start, count };
    for (let i = start; i < start + count; i++) {
      const u = x + pos.getX(i) / pitch;
      const v = z + pos.getZ(i) / pitch;
      rest[i] = pos.getY(i);
      pos.setX(i, (u - 7.5) * pitch);
      pos.setZ(i, (v - 3) * pitch);
      uv.setXY(i, u / 15, 1 - v / 6);
    }
    start += count;
    return range;
  });
  const material = new THREE.MeshStandardMaterial({
    map: keyTexture(keys),
    roughness: 0.78,
  });
  const mesh = place(group, new THREE.Mesh(geo, material), [0, 0.168, 1.07]);
  mesh.castShadow = mesh.receiveShadow = true;
  plate(
    group,
    [4.45, 0.014, 1.804],
    [0, 0.149, 1.07],
    surface("#0c0c0f"),
    0.07,
    0.005,
  );

  return {
    pickKey(hit: THREE.Intersection) {
      if (hit.object !== mesh || !hit.face) return;
      const vertex = hit.face.a;
      return ranges.find((key) => vertex < key.start + key.count)?.code;
    },
    press(code: string, down: boolean) {
      const key = ranges.find((key) => key.code === code);
      if (!key) return;
      for (let i = key.start; i < key.start + key.count; i++) {
        pos.setY(i, rest[i]! - (down ? 0.019 : 0));
      }
      pos.addUpdateRange(key.start * 3, key.count * 3);
      pos.needsUpdate = true;
    },
  };
}

function grilles(group: THREE.Group) {
  const holes = paint(128, 1024, (ctx) => {
    ctx.fillStyle = "#181a20";
    for (let y = 4; y < 1024; y += 8) {
      for (let x = 4; x < 128; x += 8) {
        ctx.beginPath();
        ctx.arc(x, y, 2.45, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  });
  const grille = new THREE.MeshBasicMaterial({
    map: holes,
    transparent: true,
    depthWrite: false,
  });
  for (const x of [-2.404, 2.404]) {
    face(group, 0.212, 1.696, [x, 0.151, 1.07], grille).rotation.x =
      -Math.PI / 2;
  }
}

export function createLaptop() {
  const group = new THREE.Group();
  const silver = surface("#d5d9e1", 0.49, 0.36);
  const graphite = surface("#151518", 0.48);
  const trim = surface("#777d85", 0.34, 0.5);
  plate(group, [5.174, 0.075, 3.644], [0, 0.06, 1.725], silver, 0.183, 0.031);
  plate(
    group,
    [5.18, 0.069, 3.65],
    [0, 0.1155, 1.725],
    silver,
    0.185,
    0.009,
    true,
  );
  for (const x of [-2.22, 2.22]) {
    for (const z of [0.26, 3.19])
      cylinder(group, 0.14, 0.026, [x, 0.013, z], graphite);
  }
  grilles(group);
  const trackpad = place(group, new THREE.Group(), [0, 0.15, 2.725]);
  plate(trackpad, [2.359, 0.006, 1.339], [0, 0, 0], trim, 0.089, 0.002);
  plate(
    trackpad,
    [2.34, 0.01, 1.32],
    [0, 0.001, 0],
    surface("#ced2d9", 0.48, 0.27),
    0.08,
    0.004,
  );

  // The face of the glass is z=0 in lid space. The DOM uses this same
  // transform with its origin at the lower midpoint of the active panel.
  const display = place(group, new THREE.Group(), [0, 0.29, 0]);
  display.rotation.x = -0.145;
  plate(
    display,
    [5.18, 0.075, 3.36],
    [0, 1.5255, -0.0525],
    silver,
    0.165,
    0.018,
  ).rotation.x = Math.PI / 2;
  plate(
    display,
    [5.155, 0.02, 3.335],
    [0, 1.5255, -0.01],
    surface("#090a0d", 0.28),
    0.153,
    0.006,
  ).rotation.x = Math.PI / 2;
  cylinder(group, 0.062, 4.34, [0, 0.143, -0.001], graphite).rotation.z =
    Math.PI / 2;
  for (const sign of [-1, 1]) {
    cylinder(
      group,
      0.063,
      0.247,
      [sign * 2.3, 0.143, -0.001],
      trim,
    ).rotation.z = Math.PI / 2;
    for (const z of [0.37, 0.62]) {
      box(
        group,
        [0.012, 0.043, 0.139],
        [sign * 2.588, 0.095, z],
        graphite,
        0.006,
      );
    }
  }
  return { group, display, trackpad, ...keyboard(group) };
}
