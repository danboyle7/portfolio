import * as THREE from "three";
import { box, face, paint, place, randomSequence, surface } from "./materials";

// Hand-drawn synthwave print for the part of the wall revealed on orbit.
function gridPrint() {
  return paint(640, 700, (ctx) => {
    const random = randomSequence(190);
    const sky = ctx.createLinearGradient(0, 0, 0, 470);
    sky.addColorStop(0, "#080e24");
    sky.addColorStop(0.56, "#263063");
    sky.addColorStop(0.84, "#995375");
    sky.addColorStop(1, "#fa7851");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 640, 700);
    for (let i = 0; i < 220; i++) {
      ctx.fillStyle = "#b4e0ff99";
      ctx.fillRect(random() * 640, random() * 400, 2, 2);
    }
    const sun = ctx.createLinearGradient(0, 239, 0, 530);
    sun.addColorStop(0, "#ffdf38");
    sun.addColorStop(0.68, "#fa4431");
    sun.addColorStop(1, "#ef2694");
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(320, 369, 130, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = "#662546";
      ctx.fillRect(165, 367 + i * 11, 300, i * 0.81);
    }
    for (const direction of [-1, 1]) {
      ctx.save();
      ctx.translate(320, 0);
      ctx.scale(direction, 1);
      ctx.fillStyle = "#11172a";
      ctx.strokeStyle = "#f85941";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 476);
      for (let i = 0; i < 32; i++)
        ctx.lineTo(i * 11, 476 - i * 3.9 - random() * 30);
      ctx.lineTo(340, 483);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#091025";
    ctx.fillRect(0, 473, 640, 227);
    ctx.lineWidth = 3;
    ctx.shadowBlur = 6;
    for (let i = -14; i <= 14; i++) {
      ctx.strokeStyle = ctx.shadowColor = i % 3 ? "#00acf4" : "#ff4274";
      ctx.beginPath();
      ctx.moveTo(320 + i * 11, 473);
      ctx.lineTo(320 + i * 115, 700);
      ctx.stroke();
    }
    ctx.fillStyle = ctx.shadowColor = "#1684d4";
    for (let i = 0; i < 10; i++)
      ctx.fillRect(0, 473 + i * i * 2.6, 640, 1 + i * 0.25);
    ctx.font = "italic 900 84px Helvetica, sans-serif";
    ctx.fillStyle = "#d4dcfc";
    ctx.textAlign = "center";
    ctx.fillText("NIGHT DRIVE", 320, 134);
    ctx.font = "28px monospace";
    ctx.fillStyle = "#eabc64";
    ctx.fillText("S Y N T H   F M    1 0 1 . 5", 320, 189);
  });
}

function computerClub() {
  return paint(200, 200, (ctx) => {
    ctx.fillStyle = "#f3e7cf";
    ctx.fillRect(0, 0, 200, 200);
    ctx.strokeStyle = "#332528";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 184, 184);
    ["#47aa5f", "#f4bc25", "#f58417", "#cc3441", "#9d43a9", "#2491d4"].forEach(
      (color, i) => {
        ctx.fillStyle = color;
        ctx.fillRect(48, 23 + i * 18, 105, 18);
      },
    );
    ctx.fillStyle = "#262122";
    ctx.fillRect(70, 23, 53, 33);
    ctx.fillRect(61, 98, 76, 34);
    ctx.fillStyle = "#f3e7cf";
    ctx.fillRect(103, 27, 11, 20);
    ctx.fillRect(70, 106, 57, 18);
    ctx.fillStyle = "#261d1c";
    ctx.font = "bold 31px Helvetica";
    ctx.textAlign = "center";
    ctx.fillText("byte club", 100, 168);
  });
}

export function buildBackdrop(scene: THREE.Scene, invalidate: () => void) {
  const random = randomSequence(6);
  const plaster = paint(768, 768, (ctx) => {
    const image = ctx.createImageData(768, 768);
    for (let i = 0; i < image.data.length; i += 4) {
      const x = (i / 4) % 768,
        y = Math.floor(i / 3072);
      const grain =
        (random() - 0.5) * 44 +
        Math.sin(x / 31) * 3 +
        Math.cos(x / 17 + y / 18) * 3;
      image.data[i] = 157 + grain;
      image.data[i + 1] = 109 + grain;
      image.data[i + 2] = 72 + grain;
      image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    for (let i = 0; i < 12000; i++) {
      ctx.fillStyle = i % 2 ? "#f1e0c826" : "#34190b30";
      ctx.fillRect(random() * 768, random() * 768, random() * 6, random() * 4);
    }
  });
  plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping;
  plaster.repeat.set(5, 3);
  const wall = new THREE.MeshStandardMaterial({
    map: plaster,
    bumpMap: plaster,
    bumpScale: 0.013,
    roughness: 0.92,
  });
  const cork = place(scene, new THREE.Group(), [0, 0, -4.94]);
  face(cork, 34, 18, [0, 5, 0], wall);
  const pin = surface("#423628", 0.38, 0.42);
  const paper = surface("#bca180");
  const loader = new THREE.TextureLoader();
  function poster(
    asset: string | THREE.Texture,
    x: number,
    y: number,
    w: number,
    h: number,
    angle: number,
  ) {
    // The original desk artwork supplies a few individual printed labels.
    // Their paper, pins and the board itself are separate physical surfaces.
    const texture =
      typeof asset === "string"
        ? loader.load("/workstation/" + asset + ".webp", invalidate)
        : asset;
    texture.colorSpace = THREE.SRGBColorSpace;
    const poster = place(cork, new THREE.Group(), [
      x,
      y,
      0.043 + random() * 0.032,
    ]);
    poster.rotation.z = angle;
    box(poster, [w, h, 0.016], [0, 0, 0], paper);
    face(
      poster,
      w,
      h,
      [0, 0, 0.01],
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.72 }),
    );
    if (w > 1.1) {
      for (const sign of [-1, 1])
        place(
          poster,
          new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), pin),
          [sign * (w / 2 - 0.07), h / 2 - 0.067, 0.036],
        );
    }
  }
  poster("mountains", -4.64, 2.3, 1.94, 2.24, 0.006);
  poster("concert", -5.81, 4.16, 2.48, 1.48, 0.007);
  poster("flyer", -7.8, 4.37, 1.32, 1.8, 0.032);
  poster("postcard", -0.99, 4.66, 3.39, 0.32, -0.036);
  poster("print", -3.6, 4.39, 1.12, 0.36, 0.04);
  poster("flyer", -6.95, 1.91, 1.34, 1.75, -0.112);
  poster("concert", -6.65, 0.94, 1.88, 1.11, -0.022);
  poster("sticker", 5.02, 3.06, 0.52, 0.401, 0.036);
  poster(computerClub(), 4.19, 2.84, 0.748, 0.748, -0.025);
  const sunset = gridPrint();
  poster(sunset, 3.62, 5.2, 2.85, 3.118, -0.017);
  poster(sunset, -6.39, 6.84, 2.8, 3.06, 0.021);
  poster("mountains", 7.73, 4.22, 2.41, 2.82, -0.009);
  poster("concert", 7.81, 1.94, 2.56, 1.52, 0.07);
  poster("flyer", 5.92, 5.79, 1.72, 2.33, -0.032);
  poster("mountains", 0.48, 6.93, 2.6, 3.05, -0.054);
  poster("concert", -2.44, 6.39, 2.83, 1.76, -0.042);
  poster(sunset, 10.71, 3.92, 2.84, 3.09, 0.03);
}
