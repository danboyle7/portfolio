import * as THREE from "three";
import type { PhoneState } from "../future/phoneState";
import type { BuildDesk } from "./workstation";
import { createLaptop } from "./laptop";
import {
  box,
  contactShade,
  cylinder,
  face,
  paint,
  place,
  randomSequence,
  studioReflections,
  surface,
  turned,
  wire,
} from "./materials";
import { createEcho, createIPhone } from "./futureObjects";

function studio(scene: THREE.Scene) {
  scene.background = new THREE.Color("#ded7cb");
  scene.environment = studioReflections();
  scene.environmentIntensity = 0.23;
  scene.add(new THREE.HemisphereLight(0xf4f8ff, 0xf7e5dc, 0.94));
  const sun = place(
    scene,
    new THREE.DirectionalLight(0xfff6e8, 1.68),
    [-6, 8, 3],
  );
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -7,
    right: 7,
    top: 6,
    bottom: -6,
    near: 0.2,
    far: 25,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.009;
  sun.shadow.bias = -0.0002;
  sun.shadow.radius = 6;
  sun.shadow.camera.updateProjectionMatrix();
  place(scene, new THREE.DirectionalLight(0xddeaff, 0.59), [2, 4, -6]);

  const random = randomSequence(2049);
  const maple = paint(2048, 1024, (ctx) => {
    ctx.fillStyle = "#dec29d";
    ctx.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 4600; i++) {
      const x = random() * 2400 - 520,
        y = random() * 1024;
      ctx.strokeStyle = random() > 0.45 ? "#7554411a" : "#fff8e62b";
      ctx.lineWidth = 0.25 + random() * 1.4;
      ctx.beginPath();
      const end = x + 10 + random() ** 3 * 920;
      for (let u = x; u < end; u += 9) {
        const curl =
          Math.sin(y * 0.019 + u * 0.006) * 4 +
          2 * Math.sin(u * 0.014 + y * 0.06);
        ctx.lineTo(u, y + curl + random() * 0.7);
      }
      ctx.stroke();
    }
  });
  const oak = new THREE.MeshStandardMaterial({
    map: maple,
    roughness: 0.8,
    bumpMap: maple,
    bumpScale: 0.004,
  });
  box(scene, [30, 0.32, 21], [0, -0.16, 7.66], oak, 0.04);

  // Bake diffuse window light and the soft shadow of branches outside into
  // the plaster. These stay fixed in room space while the camera moves.
  const plaster = paint(2048, 768, (ctx) => {
    const light = ctx.createLinearGradient(430, 0, 1450, 620);
    light.addColorStop(0, "#fff4db");
    light.addColorStop(0.54, "#e9ded0");
    light.addColorStop(1, "#c3c1bf");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 2048, 768);
    ctx.save();
    ctx.filter = "blur(12px)";
    ctx.transform(1, -0.39, 0.55, 1, 0, 270);
    ctx.fillStyle = "#62728939";
    for (const x of [-100, 310, 720, 1130]) ctx.fillRect(x, -100, 28, 1100);
    for (const y of [160, 560]) ctx.fillRect(-100, y, 1500, 40);
    ctx.fillRect(1158, -100, 1000, 1200);
    ctx.restore();
    ctx.filter = "blur(9px)";
    ctx.fillStyle = ctx.strokeStyle = "#4e53632e";
    for (let i = 0; i < 18; i++) {
      const x = 170 + random() * 535,
        y = random() * 800;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x - 260, y + 215);
      ctx.quadraticCurveTo(x - 45, y + 87, x, y);
      ctx.stroke();
      for (let j = 0; j < 10; j++) {
        ctx.beginPath();
        ctx.ellipse(
          x + random() * 135 - 80,
          y + random() * 180 - 65,
          17,
          42,
          random() * 3,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
    ctx.filter = "none";
    const floor = ctx.createLinearGradient(0, 611, 0, 756);
    floor.addColorStop(0, "#23172900");
    floor.addColorStop(1, "#3d302654");
    ctx.fillStyle = floor;
    ctx.fillRect(0, 600, 2048, 168);
  });
  face(
    scene,
    24,
    9,
    [0, 4.33, -2.8],
    new THREE.MeshBasicMaterial({ map: plaster }),
  );
  const felt = surface("#776456");
  box(scene, [8, 9, 0.06], [8.28, 4.5, -2.78], felt);
  for (let i = 0; i < 30; i++) {
    box(
      scene,
      [0.2, 9, 0.21],
      [4.38 + i * 0.28, 4.5, -2.65],
      surface(i % 3 ? "#c7a681" : "#bb9973"),
      0.013,
    );
  }
}

function createLamp(scene: THREE.Scene) {
  const lamp = new THREE.Group();
  scene.add(lamp);
  const ceramic = surface("#fbf1e2", 0.35);
  const chrome = surface("#b9afa5", 0.23, 0.81);
  turned(
    lamp,
    [
      [0, 0.005],
      [0.64, 0.005],
      [0.68, 0.021],
      [0.68, 0.068],
      [0.66, 0.103],
      [0.54, 0.135],
      [0.19, 0.15],
      [0.1, 0.183],
      [0, 0.183],
    ],
    [0, 0, 0],
    ceramic,
  );
  cylinder(lamp, 0.069, 1.7, [0, 0.99, 0], chrome);
  cylinder(lamp, 0.14, 0.14, [0, 1.76, 0], chrome);
  const cord = wire(
    lamp,
    [
      [0, 0.06, -0.4],
      [-0.13, 0.025, -1.01],
      [-0.82, 0.025, -1.6],
      [-1.98, 0.025, -2.25],
    ],
    0.018,
    ceramic,
  );
  const glass = surface("#ffe8d9", 0.31);
  // A ribbed opal diffuser on a spun steel stem.
  const ribs = new THREE.LatheGeometry(
    Array.from({ length: 33 }, (_, i) => {
      const a = (i / 32) * Math.PI;
      return new THREE.Vector2(0.92 * Math.sin(a) ** 0.75, 0.705 * Math.cos(a));
    }).reverse(),
    256,
  );
  const pos = ribs.attributes.position!;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    const flute = 1 + 0.007 * Math.cos(64 * Math.atan2(z, x));
    pos.setXYZ(i, x * flute, pos.getY(i), z * flute);
  }
  ribs.computeVertexNormals();
  const diffuser = place(lamp, new THREE.Mesh(ribs, glass), [0, 2.45, 0]);
  diffuser.castShadow = true;
  const spill = place(
    lamp,
    new THREE.PointLight(0xff9c49, 9, 5.2),
    [0, 1.76, 0.1],
  );
  const pool = paint(256, 256, (ctx) => {
    const light = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    light.addColorStop(0, "#ffffffc9");
    light.addColorStop(0.42, "#ffffff6c");
    light.addColorStop(1, "#ffffff00");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 256, 256);
  });
  const wash = new THREE.MeshBasicMaterial({
    map: pool,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.33,
  });
  const reflection = face(lamp, 5.9, 5.9, [0, 2.4, -1.57], wash);
  reflection.raycast = () => undefined;
  glass.emissiveMap = paint(128, 256, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, "#bcbcbc");
    gradient.addColorStop(0.53, "#fff");
    gradient.addColorStop(1, "#acacac");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 256);
  });
  const colors = ["#ff9440", "#7eafff", "#ff659f", "#000000"];
  let index = 0;
  function update() {
    const color = colors[index]!;
    wash.color.set(color);
    glass.emissive.set(color);
    glass.emissiveIntensity = 1.35;
    glass.color.set(index === 3 ? "#e2e4eb" : "#675c58");
    spill.color.set(color);
    spill.visible = index !== 3;
  }
  update();
  return {
    group: lamp,
    reflection,
    cord,
    cycle() {
      index = (index + 1) % colors.length;
      update();
    },
  };
}

export function buildFutureDesk(phoneState: PhoneState): BuildDesk {
  return (scene, bind, invalidate, _sound, reduced, signal) => {
    studio(scene);
    const laptop = createLaptop();
    scene.add(laptop.group);
    const lamp = createLamp(scene);
    const phone = createIPhone(scene, invalidate, signal, phoneState);
    const echo = createEcho(scene);
    const shade = contactShade();
    shade(lamp.group, 0, 0, 2.5, 2.35);
    shade(echo.group, 0, 0, 1.68, 1.12);
    shade(phone.group, 0, 0, 2.22, 1.72);
    shade(scene, 0, 1.78, 8, 5.4);
    bind(laptop.trackpad, "focus");
    bind(laptop.display, "focus");
    bind(lamp.group, () => {
      lamp.cycle();
      invalidate();
    });
    bind(echo.group, () => {
      echo.wake();
      invalidate();
    });
    const glow = place(
      scene,
      new THREE.PointLight(0x9ad3ff, 0.6, 3),
      [0, 1.37, 0.88],
    );
    return {
      keyboard: laptop,
      display: laptop.display,
      phone,
      // Bring the accessories to the near edge when the wings of the desk
      // would be outside the portrait camera's field of view.
      layout(portrait) {
        lamp.reflection.visible =
          lamp.cord.visible =
          phone.cord.visible =
            !portrait;
        lamp.group.scale.setScalar(portrait ? 0.78 : 1);
        if (portrait) {
          lamp.group.position.set(-1.84, 0, 8.24);
          echo.group.position.set(0, 0, 7.07);
          phone.group.position.set(1.88, 0, 8.04);
        } else {
          lamp.group.position.set(-4.12, 0, -1.21);
          echo.group.position.set(-3.22, 0, 2.21);
          phone.group.position.set(3.6, 0, 0.72);
        }
      },
      update({ brightness, power }) {
        glow.intensity = power ? 0.6 * brightness : 0;
      },
      animate(time) {
        return { moving: echo.update(time, reduced.matches) };
      },
    };
  };
}
