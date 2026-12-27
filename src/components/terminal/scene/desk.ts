import * as THREE from "three";
import {
  box,
  contactShade,
  face,
  paint,
  place,
  surface,
  walnut,
} from "./materials";

import { pourCoffee } from "./coffee";

function stickyNote(scene: THREE.Scene, orange: boolean) {
  const note = place(
    scene,
    new THREE.Group(),
    orange ? [2.294, 0.136, 3.298] : [-3.554, 0.014, 3.233],
  );
  note.rotation.y = orange ? 0.082 : -0.17;
  const print = paint(336, 224, (ctx) => {
    ctx.fillStyle = orange ? "#f78f44" : "#e8b647";
    ctx.fillRect(0, 0, 336, 224);
    ctx.fillStyle = "#412b19";
    ctx.font = "italic 39px 'Bradley Hand', 'Comic Sans MS', cursive";
    const lines = orange
      ? [" TO DO", "- Take out trash", "- Walk the dog", "- Get milk"]
      : ["  TODAY", "Fix that bug", "Call Mom"];
    ctx.rotate(-0.018);
    lines.forEach((line, i) => ctx.fillText(line, 21, 47 + i * 49));
    ctx.fillRect(40, 53, 120, 2);
  });
  const geo = new THREE.PlaneGeometry(0.91, 0.694, 1, 9);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getZ(i) / 0.694 + 0.5;
    const rise = orange
      ? Math.max(-0.121, 0.105 - 0.284 * t)
      : 0.014 * t - 0.012 * Math.sin(Math.PI * t);
    pos.setY(i, rise + 0.016 * t * t);
  }
  geo.computeVertexNormals();
  const sheet = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ map: print, side: THREE.DoubleSide }),
  );
  sheet.castShadow = sheet.receiveShadow = true;
  note.add(sheet);
  return note;
}
function diskettes(scene: THREE.Scene) {
  const disks = place(scene, new THREE.Group(), [4.984, 0.578, 0.966]);
  disks.rotation.set(1.168, -0.16, 0, "YXZ");
  disks.scale.setScalar(0.93);
  const dark = surface("#181a20", 0.5);
  const blue = surface("#345d92", 0.56);
  const metal = surface("#bbb6a7", 0.37, 0.52);
  for (let i = 0; i < 2; i++) {
    const disk = place(disks, new THREE.Group(), [
      i * 0.034,
      0.038 + 0.075 * i,
      0,
    ]);
    disk.rotation.y = i ? 0.018 : -0.011;
    box(disk, [1.14, 0.072, 1.195], [0, 0, 0], i ? blue : dark, 0.019);
    box(disk, [0.734, 0.011, 0.379], [0.08, 0.037, -0.395], dark, 0.01);
    box(disk, [0.571, 0.022, 0.375], [0.15, 0.04, -0.406], metal, 0.012);
    box(disk, [0.141, 0.012, 0.278], [0.039, 0.051, -0.41], dark);
    if (!i) continue;
    const map = paint(336, 220, (ctx) => {
      ctx.fillStyle = "#e7ddbd";
      ctx.fillRect(0, 0, 336, 220);
      ctx.fillStyle = "#bd421b";
      ctx.fillRect(0, 0, 336, 36);
      ctx.fillStyle = "#fff3e5";
      ctx.font = "bold 23px monospace";
      ctx.fillText("01                 HD", 13, 26);
      ctx.fillStyle = "#938f83";
      for (let y = 100; y < 220; y += 50) ctx.fillRect(0, y, 336, 2);
      ctx.fillStyle = "#252d42";
      ctx.rotate(-0.048);
      ctx.font = "italic 42px 'Bradley Hand', cursive";
      ctx.fillText("D.B. / vol. 1", 23, 106);
      ctx.fillText("12-08-92", 39, 160);
    });
    face(
      disk,
      0.938,
      0.62,
      [0, 0.039, 0.22],
      new THREE.MeshStandardMaterial({ map }),
    ).rotation.x = -Math.PI / 2;
    for (const x of [-0.51, 0.51])
      box(disk, [0.066, 0.012, 0.085], [x, 0.039, 0.489], dark);
  }
  return disks;
}

export function buildDesk(scene: THREE.Scene) {
  const shadow = contactShade();
  const wood = walnut();
  box(scene, [26, 0.32, 19], [0, -0.16, 4.59], wood, 0.054);
  // A pair of record sleeves lifts the lamp on the left of the desk.
  const stack = place(scene, new THREE.Group(), [-5.18, 0, -0.44]);
  for (let i = 0; i < 3; i++) {
    box(
      stack,
      [1.35, 0.087, 1.22],
      [0, 0.0435 + i * 0.087, 0],
      surface(["#23201e", "#74431a", "#181718"][i]!),
      0.019,
    ).rotation.y = i * 0.092 - 0.12;
  }
  shadow(scene, 0, -0.82, 7.8, 5.5);
  shadow(scene, 0, -0.84, 5.8, 4.9);
  shadow(scene, -5.2, -0.44, 2.2, 1.66);
  shadow(scene, -4.19, 0.12, 1.81, 1.38);
  shadow(scene, -3.24, -0.12, 1.82, 1.58);
  shadow(scene, -4, 1.6, 3.82, 2.45);
  shadow(scene, 3.63, 1.52, 1.72, 1.62);

  shadow(scene, 4.46, -1.5, 5.5, 4.75);
  shadow(scene, 4.12, 0.146, 4.37, 2.2);
  shadow(scene, -3.87, -2.68, 4.52, 3.6);

  stickyNote(scene, false);
  return {
    disks: diskettes(scene),
    ...pourCoffee(scene),
    note: stickyNote(scene, true),
  };
}
