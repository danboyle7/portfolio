import * as THREE from "three";
import {
  box,
  cylinder,
  paint,
  place,
  randomSequence,
  surface,
  turned,
} from "./materials";

// A two-way bookshelf speaker tucked behind the clock on the receiver.
export function bookshelfSpeaker(rack: THREE.Group) {
  const cabinet = place(rack, new THREE.Group(), [0.55, 2.118, -0.51]);
  const veneer = paint(384, 512, (ctx) => {
    const random = randomSequence(178);
    ctx.fillStyle = "#8a482a";
    ctx.fillRect(0, 0, 384, 512);
    for (let i = 0; i < 3600; i++) {
      const x = random() * 384;
      const y = random() * 640 - 128;
      ctx.strokeStyle = i % 3 ? "#39130a36" : "#e5a15c38";
      ctx.lineWidth = 0.5 + random() * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.sin(x / 16) * 7, y + 76, x + 2, y + 157);
      ctx.stroke();
    }
  });
  const wood = new THREE.MeshStandardMaterial({
    map: veneer,
    bumpMap: veneer,
    bumpScale: 0.009,
    roughness: 0.48,
  });
  const graphite = surface("#232222", 0.65);
  const rubber = surface("#191819", 0.47);
  const trim = surface("#c6b393", 0.32, 0.66);
  box(cabinet, [1.84, 2.35, 1.22], [0, 1.175, 0], wood, 0.037);
  box(cabinet, [1.705, 2.22, 0.026], [0, 1.175, 0.612], graphite, 0.012);

  // The frame, suspension and paper cone have different depths so the
  // highlight travels across the driver when the camera moves sideways.
  const woofer = place(cabinet, new THREE.Group(), [0, 1.465, 0.625]);
  woofer.rotation.x = Math.PI / 2;
  const origin: [number, number, number] = [0, 0, 0];
  turned(
    woofer,
    [
      [0.782, 0],
      [0.782, 0.048],
      [0.768, 0.067],
      [0.69, 0.067],
      [0.677, 0.05],
    ],
    origin,
    trim,
  );
  turned(
    woofer,
    [
      [0.68, 0.051],
      [0.655, 0.069],
      [0.639, 0.101],
      [0.608, 0.119],
      [0.581, 0.116],
      [0.557, 0.099],
      [0.538, 0.077],
      [0.52, 0.073],
    ],
    origin,
    rubber,
  );
  turned(
    woofer,
    [
      [0.522, 0.074],
      [0.484, 0.067],
      [0.477, 0.071],
      [0.47, 0.065],
      [0.425, 0.059],
      [0.419, 0.062],
      [0.413, 0.057],
      [0.231, 0.009],
    ],
    origin,
    surface("#ac8953", 0.9),
  );
  turned(
    woofer,
    [
      [0.235, 0.009],
      [0.22, 0.022],
      [0.193, 0.071],
      [0.158, 0.107],
      [0.106, 0.137],
      [0.05, 0.149],
      [0, 0.152],
    ],
    origin,
    rubber,
  );
  for (const x of [-0.514, 0.514])
    for (const z of [-0.514, 0.514])
      cylinder(woofer, 0.034, 0.014, [x, 0.068, z], graphite);

  // Flush-mounted dome tweeter below the woofer.
  const tweeter = place(cabinet, new THREE.Group(), [0, 0.388, 0.625]);
  tweeter.rotation.x = Math.PI / 2;
  cylinder(tweeter, 0.284, 0.04, [0, 0.02, 0], trim);
  turned(
    tweeter,
    [
      [0.266, 0.04],
      [0.257, 0.061],
      [0.224, 0.061],
      [0.106, 0.041],
      [0.09, 0.069],
      [0.065, 0.094],
      [0, 0.109],
    ],
    origin,
    rubber,
  );
}
