import * as THREE from "three";
import { buildClock } from "./clock";
import { tapeLabels } from "./tapeLabels";
import { bookshelfSpeaker } from "./speaker";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  box,
  cylinder,
  face,
  paint,
  place,
  randomSequence,
  surface,
  turned,
  wire,
  type Point,
} from "./materials";

// Variations in the paper stock and scuffed plastic are fixed between visits.
function tapeSpine(index: number) {
  const label = tapeLabels[index]!;
  const random = randomSequence(123 + index * 73);
  return paint(960, 168, (ctx) => {
    ctx.scale(2, 2);
    const plastic = ctx.createLinearGradient(0, 0, 0, 84);
    plastic.addColorStop(0, "#4a4035");
    plastic.addColorStop(0.07, "#130f0d");
    plastic.addColorStop(0.79, "#241f1a");
    plastic.addColorStop(0.96, "#090807");
    plastic.addColorStop(1, "#705e4d");
    ctx.fillStyle = plastic;
    ctx.fillRect(0, 0, 480, 84);
    for (const x of [6, 445]) {
      ctx.fillStyle = "#0b0907";
      ctx.fillRect(x, 9, 25, 66);
      ctx.fillStyle = "#604c38";
      ctx.fillRect(x + 2, 10, 2, 61);
      ctx.fillRect(x + 5, 37, 9, 3);
      ctx.fillStyle = "#a78a643f";
      ctx.fillRect(x + 14, 16, 6, 48);
    }
    for (let x = 362; x < 425; x += 5) {
      ctx.fillStyle = "#03020169";
      ctx.fillRect(x, 23, 2, 39);
    }
    ctx.save();
    ctx.translate(46 + random() * 9, 9 + random() * 2);
    ctx.rotate((random() - 0.5) * 0.021);
    const w = 302;
    ctx.fillStyle = ["#d8c5a9", "#c7b698", "#e3d3b9", "#d9c8ae"][index % 4]!;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, 64, 5);
    ctx.fill();
    ctx.fillStyle = "#967d5f91";
    ctx.fillRect(5, 13, w - 10, 1.5);
    ctx.fillRect(5, 53, w - 10, 1.5);
    const pen = new Path2D(label.strokes);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.strokeStyle = label.ink;
    ctx.lineWidth = 3.9;
    ctx.stroke(pen);
    // A felt nib leaves broader strokes along one diagonal.
    ctx.translate(1.25, -0.65);
    ctx.globalAlpha = 0.67;
    ctx.stroke(pen);
    ctx.restore();
    for (let i = 0; i < 460; i++) {
      ctx.fillStyle = random() > 0.52 ? "#f7edce24" : "#27170a37";
      ctx.fillRect(random() * 480, random() * 84, random() * 4, 0.8 + random());
    }
  });
}

function cassettes(scene: THREE.Scene) {
  const stack = place(scene, new THREE.Group(), [-3.82, 0.538, -2.594]);
  const size = 1.54;
  stack.rotation.y = 0.021;
  const cases = new THREE.InstancedMesh(
    new RoundedBoxGeometry(size, 0.33, 1.17, 1, 0.023),
    surface("#161312", 0.37, 0.12),
    tapeLabels.length,
  );
  cases.castShadow = cases.receiveShadow = true;
  stack.add(cases);
  for (const i of tapeLabels.keys()) {
    const tape = place(stack, new THREE.Group(), [
      0.036 * Math.sin(i * 5),
      0.165 + i * 0.338,
      0.034 * Math.sin(i * 1.78),
    ]);
    tape.rotation.y = 0.067 * Math.sin(i * 26);
    tape.updateMatrix();
    cases.setMatrixAt(i, tape.matrix);
    const map = tapeSpine(i);
    face(
      tape,
      size - 0.052,
      0.294,
      [0, 0, 0.588],
      new THREE.MeshStandardMaterial({
        map,
        bumpMap: map,
        bumpScale: 0.008,
        roughness: 0.54,
      }),
    );
  }
}

// The lathe's horizontal texture coordinate follows the spindle angle. Radial
// highlights and concentric milling marks continue over the rounded edge.
function machinedBrass() {
  const map = paint(384, 192, (ctx) => {
    const random = randomSequence(341);
    for (let x = 0; x < 384; x++) {
      const theta = (x * Math.PI) / 192;
      const glow =
        167 + 73 * Math.cos(theta * 2 + 0.6) + 22 * Math.sin(theta * 4);
      ctx.fillStyle = "rgb(" + glow + " " + glow + " " + glow + ")";
      ctx.fillRect(x, 0, 1, 192);
      if (x % 4 === 0) {
        ctx.fillStyle = "#140d0a99";
        ctx.fillRect(x, 83, 1.5, 47);
      }
    }
    for (let i = 0; i < 72; i++) {
      ctx.fillStyle = random() > 0.5 ? "#38261441" : "#fffbda20";
      ctx.fillRect(0, random() * 39, 384, 0.8);
    }
    ctx.fillStyle = "#211b15";
    ctx.fillRect(0, 53, 384, 8);
    ctx.fillRect(0, 134, 384, 17);
    ctx.fillStyle = "#fff1c2";
    ctx.fillRect(0, 43, 384, 4);
    ctx.fillStyle = "#201e13";
    ctx.fillRect(176, 5, 5, 46);
  });
  return new THREE.MeshStandardMaterial({
    color: "#ead0a9",
    map,
    roughness: 0.27,
    metalness: 0.49,
  });
}

function dial(
  parent: THREE.Group,
  position: Point,
  radius: number,
  material: THREE.Material,
) {
  const knob = turned(
    parent,
    [
      [0.98, 0],
      [1.07, 0.025],
      [1.07, 0.115],
      [0.94, 0.16],
      [0.93, 0.28],
      [0.93, 0.71],
      [0.89, 0.76],
      [0.82, 0.765],
      [0.8, 0.735],
      [0.74, 0.76],
      [0, 0.76],
    ],
    position,
    material,
  );
  knob.scale.setScalar(radius);
  knob.rotation.x = Math.PI / 2;
}

type Component = "tape" | "amp" | "tuner";

function brushedPanel(kind: Component) {
  const map = paint(960, 140, (ctx) => {
    const color =
      kind === "tuner" ? "#8b745e" : kind === "amp" ? "#a1907c" : "#554b40";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 960, 140);
    const random = randomSequence(42);
    for (let y = 0; y < 140; y++) {
      ctx.fillStyle = random() > 0.4 ? "#fae1a612" : "#3521191b";
      ctx.fillRect(random() * 220, y, random() * 110 + 690, 1);
    }
    ctx.fillStyle = "#27180574";
    ctx.fillRect(0, 0, 960, 4);
    ctx.fillStyle = "#f5cb9437";
    ctx.fillRect(0, 134, 960, 2);
    for (const x of [18, 941])
      for (const y of [14, 126]) {
        ctx.fillStyle = "#30251d";
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ad9a7e";
        ctx.fillRect(x - 4, y - 1, 8, 1.5);
      }
    ctx.fillStyle = "#2a211b";
    ctx.textAlign = "center";
    ctx.font = "bold 10px Helvetica";
    if (kind === "tuner") {
      ctx.fillText("TUNING", 103, 18);
      ctx.fillText("STEREO RECEIVER", 843, 132);
      for (let x = 182; x < 242; x += 16) {
        ctx.fillStyle = "#dbc6ab";
        ctx.fillRect(x + 3, 28, 11, 87);
        ctx.fillStyle = "#251f18";
        ctx.fillRect(x, 26, 11, 87);
      }
    } else if (kind === "amp") {
      ctx.fillText("INPUT", 105, 18);
      ctx.fillText("MODE", 217, 107);
      ctx.fillText("VOLUME", 318, 18);
      ctx.strokeStyle = "#46382b";
      ctx.strokeRect(265, 21, 104, 98);
      for (let i = 0; i < 25; i++) {
        const t = 0.76 + i * 0.198;
        ctx.fillRect(104 + Math.sin(t) * 48, 68 - Math.cos(t) * 48, 3, 4);
      }
    } else {
      ctx.fillStyle = "#d7c4a7";
      ctx.font = "bold 16px Helvetica";
      ctx.fillText("STEREO CASSETTE DECK", 699, 24);
      ctx.font = "14px monospace";
      ctx.fillText("STOP    PLAY    REW    FWD    PAUSE", 696, 112);
    }
  });
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.45,
    metalness: 0.32,
  });
}

function smokedGlass(kind: Component) {
  const map = paint(840, 124, (ctx) => {
    ctx.fillStyle = "#130e0a";
    ctx.fillRect(0, 0, 840, 124);
    if (kind === "tuner") {
      ctx.fillStyle = "#c17f3e";
      ctx.font = "bold 20px monospace";
      ctx.fillText("FM     88     92    96    100    104    108", 26, 39);
      ctx.fillText("AM    530    650   800   1000   1200   1400", 26, 103);
      for (let i = 0; i <= 100; i++)
        ctx.fillRect(92 + i * 4.87, 52, 2, i % 5 === 0 ? 22 : 9);
      ctx.fillStyle = "#ff6731";
      ctx.fillRect(383, 8, 4, 108);
      for (const x of [623, 727]) {
        ctx.fillStyle = "#644429";
        ctx.fillRect(x, 25, 91, 59);
        ctx.strokeStyle = "#180c06";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x + 45, 108, 66, -2.15, -1.01);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 43, 84);
        ctx.lineTo(x === 623 ? x + 63 : x + 31, 36);
        ctx.stroke();
      }
    } else if (kind === "amp") {
      ctx.fillStyle = "#986a3b";
      ctx.font = "23px monospace";
      ctx.fillText("AUX", 20, 48);
      ctx.fillText("STEREO", 20, 91);
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = i > 21 ? "#64321d" : i > 15 ? "#93652e" : "#b88e53";
        ctx.fillRect(143 + i * 15, 31, 11, 20);
        if (i < 19) ctx.fillRect(143 + i * 15, 63, 11, 20);
      }
      ctx.fillStyle = "#cb8d3b";
      ctx.font = "43px monospace";
      ctx.fillText("−18.0", 631, 74);
      ctx.font = "18px monospace";
      ctx.fillText("dB", 778, 76);
    } else {
      ctx.fillStyle = "#544539";
      ctx.fillRect(43, 7, 754, 110);
      ctx.fillStyle = "#201a15";
      ctx.fillRect(93, 24, 654, 75);
      ctx.strokeStyle = "#b5a181";
      ctx.lineWidth = 7;
      for (const x of [225, 615]) {
        ctx.beginPath();
        ctx.arc(x, 62, 28, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "#977b56";
      ctx.fillRect(307, 42, 226, 39);
    }
    const glass = ctx.createLinearGradient(0, 0, 18, 124);
    glass.addColorStop(0, "#000000b8");
    glass.addColorStop(0.29, "#9a70442a");
    glass.addColorStop(0.62, "#170e0422");
    glass.addColorStop(1, "#050101af");
    ctx.fillStyle = glass;
    ctx.fillRect(0, 0, 840, 124);
  });
  return new THREE.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: "#745b3a",
    roughness: 0.22,
    metalness: 0.16,
  });
}

function receiverLid(unit: THREE.Group) {
  const map = paint(720, 460, (ctx) => {
    ctx.fillStyle = "#3b3027";
    ctx.fillRect(0, 0, 720, 460);
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < 48; i++) {
        ctx.fillStyle = "#83674c";
        ctx.fillRect(48 + i * 12, 52 + row * 103, 7, 86);
        ctx.fillStyle = "#110e0c";
        ctx.fillRect(48 + i * 12, 50 + row * 103, 7, 86);
      }
    ctx.shadowBlur = 25;
    ctx.fillStyle = ctx.shadowColor = "#0d0907db";
    ctx.fillRect(340, 0, 400, 257);
    ctx.fillRect(117, 337, 413, 29);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#bd977657";
    ctx.strokeRect(2, 2, 716, 456);
  });
  face(
    unit,
    3.46,
    2.26,
    [0, 2.118, 0],
    new THREE.MeshStandardMaterial({ map, roughness: 0.48, metalness: 0.26 }),
  ).rotation.x = -Math.PI / 2;
}

function calendarStock(ctx: CanvasRenderingContext2D) {
  const random = randomSequence(57);
  ctx.fillStyle = "#eee0c7";
  ctx.fillRect(0, 0, 256, 256);
  const edges = ctx.createRadialGradient(132, 122, 68, 132, 122, 184);
  edges.addColorStop(0, "#ad764000");
  edges.addColorStop(1, "#8049186a");
  ctx.fillStyle = edges;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1100; i++) {
    ctx.fillStyle = i % 2 ? "#40302223" : "#fffaef85";
    ctx.fillRect(random() * 256, random() * 256, 1.4, 1.1);
  }
  ctx.strokeStyle = "#5040326e";
  ctx.strokeRect(7, 7, 242, 242);
  for (const x of [11, 245])
    for (const y of [11, 245]) {
      ctx.beginPath();
      ctx.fillStyle = "#594532";
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#dac284";
      ctx.fillRect(x - 3, y - 1, 6, 1);
    }
}

function receivers(scene: THREE.Scene, brass: THREE.Material) {
  const unit = place(scene, new THREE.Group(), [4.779, 0, -2.24]);
  unit.rotation.y = -0.169;
  const metal = surface("#927b61", 0.33, 0.54);
  const deep = surface("#15100c", 0.39, 0.19);
  const rack = surface("#42362b", 0.38, 0.36);
  const decks = [
    { kind: "tape", x: -0.83, w: 1.52 },
    { kind: "amp", x: 0.735, w: 1.89 },
    { kind: "tuner", x: 0.452, w: 2.32 },
  ] as const;
  for (const [i, { kind, x, w }] of decks.entries()) {
    const component = place(unit, new THREE.Group(), [0, 0.36 + i * 0.704, 0]);
    box(component, [3.57, 0.696, 2.34], [0, 0, 0], deep, 0.045);
    box(component, [3.52, 0.623, 0.09], [0, 0, 1.184], rack, 0.024);
    box(component, [3.477, 0.545, 0.029], [0, 0.004, 1.24], metal, 0.013);
    face(component, 3.447, 0.506, [0, 0.007, 1.256], brushedPanel(kind));
    box(component, [w + 0.065, 0.408, 0.04], [x, 0.017, 1.265], deep, 0.019);
    face(component, w, 0.341, [x, 0.017, 1.286], smokedGlass(kind));
    if (kind === "tuner") {
      dial(component, [-1.35, 0, 1.255], 0.156, brass);
    } else if (kind === "amp") {
      dial(component, [-1.34, 0, 1.255], 0.143, brass);
      dial(component, [-0.943, -0.015, 1.255], 0.071, brass);
      dial(component, [-0.581, 0, 1.255], 0.115, brass);
    } else {
      for (let n = 0; n < 5; n++)
        box(
          component,
          [0.25, 0.123, 0.132],
          [0.19 + 0.278 * n, -0.014, 1.282],
          n === 1 ? metal : deep,
          0.012,
        );
    }
  }
  receiverLid(unit);
  bookshelfSpeaker(unit);
  const updateClock = buildClock(unit);
  const holder = place(unit, new THREE.Group(), [0.93, 2.615, 0.576]);
  holder.rotation.x = -0.114;
  holder.rotation.z = -0.018;
  box(holder, [0.987, 1, 0.123], [0, 0, 0], deep, 0.036);
  const map = paint(256, 256, calendarStock);
  face(
    holder,
    0.88,
    0.87,
    [0, 0, 0.065],
    new THREE.MeshStandardMaterial({ map }),
  );
  const context = map.image.getContext("2d")!;
  let lastDay = "";
  function updateTime(date: Date) {
    updateClock(date);
    if (lastDay === date.toDateString()) return;
    lastDay = date.toDateString();
    calendarStock(context);
    context.textAlign = "center";
    context.fillStyle = "#301e13";
    context.font = "italic bold 26px Helvetica";
    context.fillText(
      date.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase(),
      128,
      43,
    );
    context.fillRect(26, 57, 204, 2);
    context.font = "bold 153px Helvetica";
    context.fillText(String(date.getDate()).padStart(2, "0"), 128, 205);
    context.fillRect(26, 229, 204, 2);
    map.needsUpdate = true;
  }
  updateTime(new Date());
  return updateTime;
}

function tuner() {
  return paint(640, 136, (ctx) => {
    const face = ctx.createLinearGradient(0, 0, 0, 136);
    face.addColorStop(0, "#8d704e");
    face.addColorStop(0.2, "#ead2a5");
    face.addColorStop(0.57, "#dac8a8");
    face.addColorStop(1, "#aa8d65");
    ctx.fillStyle = face;
    ctx.fillRect(0, 0, 640, 136);
    ctx.fillStyle = "#33231a";
    ctx.font = "bold 27px monospace";
    ctx.fillText("FM    88   92   96  100  104   108", 13, 33);
    ctx.fillText("AM   530  650  800  1000 1200 1400", 13, 121);
    for (let i = 0; i <= 72; i++) {
      const size = i % 4 ? 8 : 19;
      ctx.fillRect(90 + i * 7.36, 61 - size, 2, size);
      ctx.fillRect(90 + i * 7.36, 69, 2, size);
    }
  });
}

function portableRadio(scene: THREE.Scene, brass: THREE.Material) {
  const radio = place(scene, new THREE.Group(), [4.051, 0, -0.006]);
  radio.rotation.y = -0.201;
  const black = surface("#151719", 0.42);
  const rim = surface("#aba093", 0.34, 0.41);
  const red = surface("#931b10", 0.32, 0.27);
  box(radio, [2.37, 1.012, 0.717], [0, 0.55, 0], rim, 0.092);
  box(radio, [2.296, 0.936, 0.22], [0, 0.549, 0.31], red, 0.063);
  box(radio, [1.21, 0.323, 0.058], [-0.449, 0.721, 0.426], black, 0.031);
  const scale = tuner();
  const backlight = new THREE.MeshStandardMaterial({
    map: scale,
    emissiveMap: scale,
    emissive: "#ffac45",
    emissiveIntensity: 0.05,
    roughness: 0.28,
  });
  face(radio, 1.14, 0.264, [-0.45, 0.725, 0.458], backlight);
  const needle = box(
    radio,
    [0.018, 0.25, 0.007],
    [-0.84, 0.725, 0.464],
    new THREE.MeshBasicMaterial({ color: "#ac1c09" }),
  );
  needle.castShadow = false;
  box(radio, [1.22, 0.36, 0.062], [-0.445, 0.305, 0.434], black, 0.036);
  const weave = paint(96, 96, (ctx) => {
    ctx.fillStyle = "#080804";
    ctx.fillRect(0, 0, 96, 96);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        ctx.fillStyle = "#5f5648";
        ctx.beginPath();
        ctx.arc(x * 12 + 3 + (y % 2) * 4, y * 12 + 5, 3.22, 0, Math.PI * 2);
        ctx.fill();
      }
  });
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(4.8, 4.8);
  cylinder(radio, 0.408, 0.057, [0.649, 0.551, 0.427], rim).rotation.x =
    Math.PI / 2;
  cylinder(
    radio,
    0.369,
    0.023,
    [0.649, 0.551, 0.461],
    new THREE.MeshStandardMaterial({ map: weave }),
  ).rotation.x = Math.PI / 2;
  const knob = place(radio, new THREE.Group(), [-0.78, 0.304, 0.466]);
  dial(knob, [0, 0, -0.001], 0.132, brass);
  box(knob, [0.016, 0.092, 0.02], [0, 0.059, 0.102], black);
  const pilot = new THREE.MeshBasicMaterial({ color: "#622316" });
  cylinder(radio, 0.041, 0.019, [-1.0, 0.342, 0.473], rim).rotation.x =
    Math.PI / 2;
  cylinder(radio, 0.032, 0.021, [-1.0, 0.342, 0.482], pilot).rotation.x =
    Math.PI / 2;
  const glow = paint(64, 64, (ctx) => {
    const light = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    light.addColorStop(0, "#ffe4aa");
    light.addColorStop(0.26, "#ff4815a0");
    light.addColorStop(1, "#ff280000");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 64, 64);
  });
  const halo = face(
    radio,
    0.28,
    0.28,
    [-1.0, 0.342, 0.496],
    new THREE.MeshBasicMaterial({
      map: glow,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  knob.rotation.z = 1.26;
  box(radio, [0.838, 0.022, 0.279], [-0.27, 1.054, 0.05], black, 0.01);
  const keys = new THREE.InstancedMesh(
    new RoundedBoxGeometry(0.126, 0.076, 0.213, 1, 0.016),
    surface("#867564", 0.45, 0.26),
    5,
  );
  const pose = new THREE.Matrix4();
  for (let i = 0; i < 5; i++) {
    keys.setMatrixAt(
      i,
      pose.makeTranslation(-0.58 + i * 0.155, i === 1 ? 1.059 : 1.077, 0.05),
    );
  }
  keys.castShadow = keys.receiveShadow = true;
  radio.add(keys);
  const screws = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.026, 0.026, 0.016, 12),
    black,
    4,
  );
  pose.makeRotationX(Math.PI / 2);
  for (let i = 0; i < 4; i++)
    screws.setMatrixAt(
      i,
      pose.setPosition(
        i < 2 ? -1.088 : 1.088,
        i % 2 === 0 ? 0.151 : 0.943,
        0.422,
      ),
    );
  radio.add(screws);
  cylinder(radio, 0.039, 0.17, [-0.953, 1.074, 0], black);
  cylinder(radio, 0.019, 0.838, [-0.953, 1.548, 0], rim);
  cylinder(radio, 0.027, 0.031, [-0.953, 1.958, 0], rim);
  wire(
    scene,
    [
      [3.08, 0.063, 0.15],
      [2.98, 0.034, 0.29],
      [2.724, 0.032, 0.1],
      [2.51, 0.039, -0.64],
      [2.29, 0.042, -2.78],
    ],
    0.023,
    black,
  );
  return {
    radio,
    updateRadio(
      on: boolean,
      progress: number,
      elapsed: number,
      reducedMotion: boolean,
    ) {
      pilot.color.set(on ? "#ff9b3b" : "#622316");
      halo.visible = on;
      const target = on ? -1.21 : 1.26;
      const speed = reducedMotion ? 3 : 15 * elapsed;
      knob.rotation.z += THREE.MathUtils.clamp(
        target - knob.rotation.z,
        -speed,
        speed,
      );
      const t = reducedMotion && on ? 1 : progress;
      // The needle coasts past the station and settles as the static clears.
      const travel =
        THREE.MathUtils.smoothstep(t, 0.02, 0.79) -
        0.16 * THREE.MathUtils.smoothstep(t, 0.79, 0.95);
      needle.position.x = -0.84 + 0.326 * travel;
      backlight.emissiveIntensity = on
        ? 0.65 + 1.18 * THREE.MathUtils.smoothstep(t, 0, 0.24)
        : 0.05;
      return Math.abs(knob.rotation.z - target) > 0.001 || (t > 0 && t < 1);
    },
  };
}

export function buildStereo(scene: THREE.Scene) {
  const brass = machinedBrass();
  const updateTime = receivers(scene, brass);
  const shelf = surface("#422819", 0.49);
  box(scene, [2.1, 0.538, 1.497], [-3.839, 0.269, -2.546], shelf, 0.049);
  cassettes(scene);
  return { ...portableRadio(scene, brass), updateTime };
}
