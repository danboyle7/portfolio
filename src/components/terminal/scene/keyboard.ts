import * as THREE from "three";
import {
  box,
  contactShade,
  face,
  paint,
  randomSequence,
  surface,
  wire,
} from "./materials";

const PITCH = 0.234;
const ROW = 0.225;
const CASE = "#d8d0b8";
const IVORY = "#e6deca";
const TAUPE = "#a59c8b";

type KeySpec = [
  code: string,
  legend: string,
  width?: number,
  color?: string,
  height?: number,
];

function rowCenter(row: number, height = 1) {
  return (row - 3 + (height - 1) / 2) * ROW + (row ? 0.095 : 0);
}

function keyLayout() {
  const keys: {
    code: string;
    legend: string;
    x: number;
    z: number;
    width: number;
    depth: number;
    color: string;
    row: number;
  }[] = [];

  function place(row: number, column: number, ...specs: KeySpec[]) {
    for (const [code, legend, width = 1, color = TAUPE, height = 1] of specs) {
      keys.push({
        code,
        legend,
        color,
        x: (column + width / 2 - 11.5) * PITCH,
        z: rowCenter(row, height),
        width: width * PITCH - 0.012,
        depth: height * ROW - 0.012,
        row,
      });
      column += width;
    }
  }

  const letters = (row: string) =>
    Array.from(row, (char): KeySpec => ["Key" + char, char, 1, IVORY]);
  const numpad = (row: string) =>
    Array.from(row, (char): KeySpec => ["Numpad" + char, char, 1, IVORY]);

  // The gaps between function-key banks and navigation clusters are intentional.
  place(0, 0, ["Escape", "Esc", 1, "#d9632a"]);
  for (let bank = 0; bank < 3; bank++) {
    for (let finger = 0; finger < 4; finger++) {
      const code = "F" + (bank * 4 + finger + 1);
      place(0, 2 + bank * 4.5 + finger, [
        code,
        code,
        1,
        bank === 1 ? IVORY : TAUPE,
      ]);
    }
  }
  place(
    0,
    15.5,
    ["PrintScreen", "Print\nScrn"],
    ["ScrollLock", "Scroll\nLock"],
    ["Pause", "Pause"],
  );
  place(
    1,
    0,
    ["Backquote", "~\n`", 1, IVORY],
    ...Array.from(
      "1234567890",
      (digit, i): KeySpec => [
        "Digit" + digit,
        "!@#$%^&*()"[i] + "\n" + digit,
        1,
        IVORY,
      ],
    ),
    ["Minus", "_\n-", 1, IVORY],
    ["Equal", "+\n=", 1, IVORY],
    ["Backspace", "← Backspace", 2],
  );
  place(
    2,
    0,
    ["Tab", "Tab", 1.5],
    ...letters("QWERTYUIOP"),
    ["BracketLeft", "{\n[", 1, IVORY],
    ["BracketRight", "}\n]", 1, IVORY],
    ["Backslash", "|\n\\", 1.5, IVORY],
  );
  place(
    3,
    0,
    ["CapsLock", "Caps Lock", 1.75],
    ...letters("ASDFGHJKL"),
    ["Semicolon", ":\n;", 1, IVORY],
    ["Quote", "\"\n'", 1, IVORY],
    ["Enter", "Enter   ↵", 2.25],
  );
  place(
    4,
    0,
    ["ShiftLeft", "⇧ Shift", 2.25],
    ...letters("ZXCVBNM"),
    ["Comma", "<\n,", 1, IVORY],
    ["Period", ">\n.", 1, IVORY],
    ["Slash", "?\n/", 1, IVORY],
    ["ShiftRight", "⇧ Shift", 2.75],
  );
  place(5, 0, ["ControlLeft", "Ctrl", 1.5]);
  place(
    5,
    2.5,
    ["AltLeft", "Alt", 1.5],
    ["Space", "", 7, IVORY],
    ["AltRight", "Alt", 1.5],
  );
  place(5, 13.5, ["ControlRight", "Ctrl", 1.5]);
  place(
    1,
    15.5,
    ["Insert", "Insert"],
    ["Home", "Home"],
    ["PageUp", "Page\nUp"],
  );
  place(
    2,
    15.5,
    ["Delete", "Delete"],
    ["End", "End"],
    ["PageDown", "Page\nDown"],
  );
  place(4, 16.5, ["ArrowUp", "↑"]);
  place(5, 15.5, ["ArrowLeft", "←"], ["ArrowDown", "↓"], ["ArrowRight", "→"]);
  place(
    1,
    19,
    ["NumLock", "Num\nLock"],
    ["NumpadDivide", "/"],
    ["NumpadMultiply", "*"],
    ["NumpadSubtract", "−"],
  );
  place(2, 19, ...numpad("789"), ["NumpadAdd", "+", 1, TAUPE, 2]);
  place(3, 19, ...numpad("456"));
  place(4, 19, ...numpad("123"), ["NumpadEnter", "Enter", 1, TAUPE, 2]);
  place(5, 19, ["Numpad0", "0", 2, IVORY], ["NumpadDecimal", ".", 1, IVORY]);

  return keys;
}

// A single indexed mesh and legend atlas keep all 101 moving caps to one draw call.
function makeCaps() {
  const keys = keyLayout();
  const atlasWidth = 2048;
  const atlasHeight = 1024;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tile = 128;

  const atlas = paint(atlasWidth, atlasHeight, (ctx) => {
    keys.forEach((key, index) => {
      const u = (index % 16) * tile;
      const v = Math.floor(index / 16) * tile;
      ctx.fillStyle = key.color;
      ctx.fillRect(u, v, tile, tile);
      if (!key.legend) return;

      const aspect = (key.width - 0.062) / (key.depth - 0.056);
      const width = Math.max(1, aspect) * 100;
      const height = Math.max(1, 1 / aspect) * 100;
      const lines = key.legend.split("\n");
      const centered =
        key.row === 0 ||
        key.code.startsWith("Arrow") ||
        key.code.startsWith("Numpad");
      const size =
        key.legend.length === 1
          ? 57
          : lines[0]!.length === 1
            ? 42
            : key.row === 0
              ? 37
              : 30;
      ctx.save();
      ctx.translate(u + 14, v + 14);
      ctx.scale(100 / width, 100 / height);
      ctx.fillStyle = key.code === "Escape" ? "#fff6db" : "#302f2a";
      ctx.textBaseline = "middle";
      ctx.textAlign = centered ? "center" : "left";
      ctx.font = "bold " + size + "px Arial, sans-serif";
      lines.forEach((line, i) => {
        const lineY =
          lines.length === 2 ? 27 + i * 47 : centered ? height / 2 : 39;
        ctx.fillText(line, centered ? width / 2 : 10, lineY, width - 18);
      });
      if (key.code === "KeyF" || key.code === "KeyJ") {
        ctx.fillStyle = "#b9b5a5";
        ctx.fillRect(34, 88, 36, 6);
      }
      ctx.restore();
    });
  });

  keys.forEach((key, index) => {
    const u = (index % 16) * tile;
    const v = Math.floor(index / 16) * tile;
    const w = key.width / 2;
    const d = key.depth / 2;
    const faceWidth = w - 0.031;
    const faceDepth = d - 0.028;
    // Loft a flared skirt into a rounded crown. The shallow dish and varying
    // slopes across rows give the board its characteristic side profile.
    const top = 0.119 + (key.row < 2 ? 0.014 : 0);
    const slope = (key.row - 3) * -0.035;
    const start = positions.length / 3;
    const steps = 12;
    function ring(
      rx: number,
      rz: number,
      radius: number,
      y: number,
      shade: number,
    ) {
      const first = positions.length / 3;
      for (let i = 0; i < steps; i++) {
        const corner = Math.floor(i / 3);
        const angle = ((corner + (i % 3) / 2) * Math.PI) / 2;
        const x =
          (corner === 0 || corner === 3 ? 1 : -1) * (rx - radius) +
          radius * Math.cos(angle);
        const z =
          (corner < 2 ? 1 : -1) * (rz - radius) + radius * Math.sin(angle);
        positions.push(key.x + x, y + slope * z, key.z + z);
        colors.push(shade, shade, shade);
        const s = THREE.MathUtils.clamp(x / faceWidth, -1, 1);
        const t = THREE.MathUtils.clamp(z / faceDepth, -1, 1);
        uvs.push(
          (u + 64 + 50 * s) / atlasWidth,
          1 - (v + 64 + 50 * t) / atlasHeight,
        );
        if (first !== start) {
          const a = first + i;
          const b = first + ((i + 1) % steps);
          indices.push(a - steps, a, b, a - steps, b, b - steps);
        }
      }
    }
    ring(w, d, 0.015, -0.04, 0.17);
    ring(w, d, 0.015, 0.005, 0.46);
    ring(w - 0.022, d - 0.019, 0.016, top - 0.01, 0.91);
    ring(w - 0.025, d - 0.022, 0.014, top - 0.003, 1);
    ring(faceWidth, faceDepth, 0.011, top, 1);
    ring(faceWidth * 0.74, faceDepth * 0.74, 0.009, top - 0.008, 0.99);
    const center = positions.length / 3;
    positions.push(key.x, top - 0.014, key.z);
    colors.push(0.98, 0.98, 0.98);
    uvs.push((u + 64) / atlasWidth, 1 - (v + 64) / atlasHeight);
    for (let i = 0; i < steps; i++) {
      indices.push(
        center - steps + i,
        center,
        center - steps + ((i + 1) % steps),
      );
    }
  });

  const geometry = new THREE.BufferGeometry();
  const position = new THREE.Float32BufferAttribute(positions, 3);
  position.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("position", position);
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      map: atlas,
      vertexColors: true,
      roughness: 0.68,
    }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = "keycaps";

  const facesPerCap = indices.length / (3 * keys.length);
  const verticesPerCap = position.count / keys.length;
  const held = new Set<string>();
  function press(code: string, down: boolean) {
    const key = keys.findIndex((key) => key.code === code);
    if (key === -1 || held.has(code) === down) return false;
    if (down) held.add(code);
    else held.delete(code);
    const start = key * verticesPerCap;
    for (let i = start; i < start + verticesPerCap; i++) {
      position.setY(i, positions[i * 3 + 1]! - (down ? 0.045 : 0));
    }
    position.addUpdateRange(start * 3, verticesPerCap * 3);
    position.needsUpdate = true;
    return true;
  }

  function pickKey(hit: THREE.Intersection) {
    if (hit.object !== mesh || hit.faceIndex == null) return;
    return keys[Math.floor(hit.faceIndex / facesPerCap)]?.code;
  }
  return { mesh, press, pickKey };
}

function keyboardShade(parent: THREE.Group) {
  const map = paint(512, 256, (ctx) => {
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.roundRect(42, 32, 428, 192, 24);
    ctx.fill();
  });
  const shadow = new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });
  face(
    parent,
    (5.69 * 512) / 428,
    (1.7 * 256) / 192,
    [0, 0.002, 2.1],
    shadow,
  ).rotation.x = -Math.PI / 2;
}

function rounded(
  path: THREE.Path,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const left = x - w / 2,
    right = x + w / 2;
  const bottom = y - h / 2,
    top = y + h / 2;
  path.moveTo(left + r, bottom);
  path.lineTo(right - r, bottom);
  path.quadraticCurveTo(right, bottom, right, bottom + r);
  path.lineTo(right, top - r);
  path.quadraticCurveTo(right, top, right - r, top);
  path.lineTo(left + r, top);
  path.quadraticCurveTo(left, top, left, top - r);
  path.lineTo(left, bottom + r);
  path.quadraticCurveTo(left, bottom, left + r, bottom);
  path.closePath();
}

// The wells are actual holes through the upper half of the clamshell.
function makeCase(
  board: THREE.Group,
  shell: THREE.Material,
  trim: THREE.Material,
) {
  const shape = new THREE.Shape();
  rounded(shape, 0, 0, 5.72, 1.72, 0.06);
  function well(row: number, column: number, columns: number, rows: number) {
    const hole = new THREE.Path();
    const z = rowCenter(row, rows);
    rounded(
      hole,
      (column + columns / 2 - 11.5) * PITCH,
      -z,
      columns * PITCH + 0.012,
      rows * ROW + 0.012,
      0.022,
    );
    shape.holes.push(hole);
  }
  well(0, 0, 1, 1);
  well(0, 2, 4, 1);
  well(0, 6.5, 4, 1);
  well(0, 11, 4, 1);
  well(0, 15.5, 3, 1);
  well(1, 0, 15, 5);
  well(1, 15.5, 3, 2);
  well(1, 19, 4, 5);
  well(4, 15.5, 3, 2);

  const fascia = new THREE.ExtrudeGeometry(shape, {
    depth: 0.062,
    bevelSegments: 3,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    curveSegments: 4,
  });
  fascia.rotateX(-Math.PI / 2);
  fascia.translate(0, -0.076, 0);
  const mesh = new THREE.Mesh(fascia, shell);
  mesh.castShadow = mesh.receiveShadow = true;
  board.add(mesh);
  box(board, [5.68, 0.044, 1.69], [0, -0.081, 0], trim, 0.019);
  box(board, [5.72, 0.05, 1.72], [0, -0.123, 0], shell, 0.024);

  // Full-height partitions either side of the spacebar and inverted T.
  for (const [column, row] of [
    [2, 5],
    [13, 5],
    [16, 4],
    [18, 4],
  ] as const) {
    box(
      board,
      [PITCH + 0.014, 0.078, ROW + 0.008],
      [(column - 11.5) * PITCH, -0.041, rowCenter(row)],
      shell,
      0.009,
    );
  }
}

function lights(board: THREE.Group, trim: THREE.Material) {
  const codes = ["NumLock", "CapsLock", "ScrollLock"];
  const map = paint(576, 140, (ctx) => {
    ctx.fillStyle = "#433e34";
    ctx.font = "bold 30px Arial, sans-serif";
    ctx.textAlign = "center";
    codes.forEach((code, i) => {
      ctx.fillText(code.replace("Lock", "") + " Lock", 96 + i * 192, 114);
    });
  });
  const labels = new THREE.MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
  });
  face(board, 0.87, 0.208, [PITCH * 9.5, 0.002, -0.675], labels).rotation.x =
    -Math.PI / 2;
  const leds = codes.map((code, i) => {
    const x = PITCH * 9.5 + (i - 1) * 0.29;
    box(board, [0.128, 0.012, 0.052], [x, 0.002, -0.715], trim, 0.006);
    const material = surface("#304031");
    box(board, [0.095, 0.014, 0.031], [x, 0.006, -0.715], material, 0.006);
    return { code, material };
  });
  function toggle(code: string) {
    const light = leds.find((led) => led.code === code);
    if (light) {
      const on = !light.material.emissive.getHex();
      light.material.emissive.setHex(on ? 0x7ce95e : 0);
    }
  }
  toggle("NumLock");
  return toggle;
}

function keyboardCord(
  parent: THREE.Group,
  board: THREE.Group,
  material: THREE.Material,
) {
  box(board, [0.125, 0.098, 0.16], [-1.35, -0.075, -0.89], material, 0.025);
  const points = [
    new THREE.Vector3(-1.35, 0.25, 1.16),
    new THREE.Vector3(-1.35, 0.16, 0.93),
  ];
  for (let i = 0; i <= 12 * 8; i++) {
    const t = (i / 8) * Math.PI * 2;
    points.push(
      new THREE.Vector3(
        -1.43 - i * 0.008,
        0.113 + 0.083 * Math.cos(t),
        0.83 - 0.083 * Math.sin(t),
      ),
    );
  }
  points.push(
    new THREE.Vector3(-2.34, 0.14, 0.7),
    new THREE.Vector3(-2.48, 0.029, 0.49),
    new THREE.Vector3(-2.41, 0.029, -0.39),
    new THREE.Vector3(-2.23, 0.029, -1.06),
    new THREE.Vector3(-1.14, 0.029, -1.24),
  );
  const path = new THREE.CatmullRomCurve3(points);
  const coil = new THREE.Mesh(
    new THREE.TubeGeometry(path, 288, 0.025, 7),
    material,
  );
  coil.castShadow = coil.receiveShadow = true;
  parent.add(coil);
}

// Split a superellipsoid along its mould seam and button boundaries. The
// three button caps and shell share a continuous curved profile.
function mouseSurface(
  parent: THREE.Group,
  material: THREE.Material,
  left: number,
  right: number,
  front: number,
  back: number,
  lower = false,
) {
  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const columns = Math.ceil((right - left) * 16);
  const rows = Math.ceil((back - front) * 18);
  function curve(angle: number) {
    return Math.sign(angle) * Math.abs(Math.sin(angle)) ** 0.66;
  }
  for (let row = 0; row <= rows; row++) {
    const phi = (THREE.MathUtils.lerp(front, back, row / rows) * Math.PI) / 2;
    for (let col = 0; col <= columns; col++) {
      const theta =
        (THREE.MathUtils.lerp(left, right, col / columns) * Math.PI) / 2;
      const x = 0.396 * Math.cos(phi) ** 0.63 * curve(theta);
      const z = 0.584 * curve(phi);
      const dome = Math.cos(phi) * Math.cos(theta);
      const y = lower
        ? 0.138 - 0.136 * dome ** 0.27
        : 0.149 + 0.265 * dome ** 0.84;
      positions.push(x, y, z);
      uvs.push(x, z);
      if (!row || !col) continue;
      const a = (row - 1) * (columns + 1) + col - 1;
      const b = a + columns + 1;
      if (lower) indices.push(a, a + 1, b, b, a + 1, b + 1);
      else indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addMouse(
  parent: THREE.Group,
  shell: THREE.Material,
  trim: THREE.Material,
  cable: THREE.Material,
) {
  const pad = new THREE.Group();
  parent.add(pad);
  pad.position.set(3.77, 0, 3.16);
  box(pad, [1.7, 0.04, 2], [0, 0.021, 0], surface("#252629"), 0.02);
  const map = paint(512, 600, (fabric) => {
    fabric.fillStyle = "#344f68";
    fabric.fillRect(0, 0, 512, 600);
    const noise = randomSequence(29);
    for (let i = 0; i < 26000; i++) {
      fabric.fillStyle = i % 2 ? "#91908c16" : "#0e101420";
      fabric.fillRect(noise() * 512, noise() * 600, 2, 1);
    }
    fabric.strokeStyle = "#5e6064";
    fabric.lineWidth = 2;
    fabric.setLineDash([5, 3]);
    fabric.beginPath();
    fabric.roundRect(6, 6, 500, 588, 10);
    fabric.stroke();
    fabric.fillStyle = "#c2baa7";
    fabric.font = "bold 24px Arial, sans-serif";
    fabric.fillText("DB Systems", 347, 571);
    fabric.translate(297, 553);
    fabric.transform(1, 0, -0.37, 1, 0, 0);
    ["#ae4631", "#d96a2e", "#edac46"].forEach((color, i) => {
      fabric.fillStyle = color;
      fabric.fillRect(14 * i, 0, 12, 18);
    });
  });
  face(
    pad,
    1.68,
    1.98,
    [0, 0.042, 0],
    new THREE.MeshStandardMaterial({ map, roughness: 0.94 }),
  ).rotation.x = -Math.PI / 2;

  const mouse = new THREE.Group();
  parent.add(mouse);
  mouse.position.set(3.68, 0.045, 2.85);
  mouse.rotation.y = 0.095;
  mouse.scale.set(0.974, 0.84, 0.95);
  const shade = contactShade();
  shade(mouse, 0, 0, 1.19, 1.69);
  mouseSurface(mouse, surface("#bdb398"), -1, 1, -1, 1, true);
  const seam = mouseSurface(mouse, trim, -1, 1, -1, 1);
  seam.scale.set(0.994, 0.91, 0.994);
  mouseSurface(mouse, shell, -1, 1, 0.037, 1);
  mouseSurface(mouse, shell, -1, -0.143, -1, 0.029);
  mouseSurface(mouse, shell, -0.132, 0.132, -1, 0.029);
  mouseSurface(mouse, shell, 0.143, 1, -1, 0.029);
  box(mouse, [0.1, 0.076, 0.152], [0, 0.149, -0.62], cable, 0.032);
  wire(
    parent,
    [
      [3.616, 0.17, 2.221],
      [3.28, 0.08, 2.085],
      [2.97, 0.03, 1.994],
      [2.86, 0.03, 1.644],
      [2.58, 0.03, 0.44],
      [1.46, 0.03, -1.62],
    ],
    0.023,
    cable,
  );
}

export function createKeyboard() {
  const group = new THREE.Group();
  const board = new THREE.Group();
  const shell = surface(CASE, 0.52);
  const grain = paint(256, 256, (ctx) => {
    const random = randomSequence(194);
    const pixels = ctx.createImageData(256, 256);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const grey = 240 + 15 * random();
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = grey;
      pixels.data[i + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
  });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  shell.map = shell.bumpMap = grain;
  shell.bumpScale = 0.003;
  const trim = surface("#34332e");
  const cable = surface("#938974");
  group.add(board);
  board.position.set(0, 0.235, 2.1);
  board.rotation.x = 0.083;
  const caps = makeCaps();
  board.add(caps.mesh);
  makeCase(board, shell, trim);
  const toggleLight = lights(board, trim);
  keyboardShade(group);
  for (const x of [-2.48, 2.48]) {
    box(group, [0.23, 0.15, 0.22], [x, 0.075, 1.44], trim, 0.024);
    box(group, [0.21, 0.038, 0.129], [x, 0.019, 2.82], trim, 0.014);
  }
  keyboardCord(group, board, cable);
  addMouse(group, shell, trim, cable);
  return {
    group,
    press(code: string, down: boolean) {
      if (caps.press(code, down) && down) toggleLight(code);
    },
    pickKey: caps.pickKey,
  };
}
