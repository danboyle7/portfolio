import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type Point = [number, number, number];

// Keep the grain and the illustrations stable when returning to the desk.
export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function paint(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function surface(color: string, roughness = 0.72, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export function place<T extends THREE.Object3D>(
  parent: THREE.Object3D,
  object: T,
  position: Point,
) {
  object.position.set(...position);
  parent.add(object);
  return object;
}

export function box(
  parent: THREE.Object3D,
  size: Point,
  position: Point,
  material: THREE.Material,
  radius = 0,
) {
  const geometry = radius
    ? new RoundedBoxGeometry(...size, 2, radius)
    : new THREE.BoxGeometry(...size);
  const mesh = place(parent, new THREE.Mesh(geometry, material), position);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function face(
  parent: THREE.Object3D,
  width: number,
  height: number,
  position: Point,
  material: THREE.Material,
) {
  const mesh = place(
    parent,
    new THREE.Mesh(new THREE.PlaneGeometry(width, height), material),
    position,
  );
  mesh.receiveShadow = true;
  return mesh;
}

export function turned(
  parent: THREE.Object3D,
  profile: [number, number][],
  position: Point,
  material: THREE.Material,
) {
  const shape = new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    56,
  );
  const mesh = place(parent, new THREE.Mesh(shape, material), position);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function cylinder(
  parent: THREE.Object3D,
  radius: number,
  height: number,
  position: Point,
  material: THREE.Material,
  bottomRadius = radius,
) {
  const shape = new THREE.CylinderGeometry(radius, bottomRadius, height, 36);
  const mesh = place(parent, new THREE.Mesh(shape, material), position);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function wire(
  parent: THREE.Object3D,
  points: Point[],
  radius: number,
  material: THREE.Material,
) {
  const path = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
  );
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(path, 32, radius, 8),
    material,
  );
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

export function contactShade() {
  const map = paint(128, 128, (ctx) => {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, "#170d10fa");
    gradient.addColorStop(0.45, "#170d10c0");
    gradient.addColorStop(0.7, "#170d1044");
    gradient.addColorStop(1, "#170d1000");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  });
  const material = new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
  });
  return (
    parent: THREE.Object3D,
    x: number,
    z: number,
    width: number,
    depth: number,
  ) => {
    face(parent, width, depth, [x, 0.004, z], material).rotation.x =
      -Math.PI / 2;
  };
}

// Uneven bands of latewood curl around knots. Use the color map as a subtle
// relief map too, so the highlights follow the fibers under the desk lamp.
export function walnut() {
  const random = randomSequence(26);
  const grain = paint(2048, 1024, (ctx) => {
    const image = ctx.createImageData(2048, 1024);
    const rows = Float32Array.from({ length: 2048 }, () => random() - 0.5);
    for (let x = 0; x < 2048; x++) {
      const bend = Math.sin(x / 160) * 5 + Math.sin(x / 48) * 0.6;
      for (let y = 0; y < 1024; y++) {
        const knot = Math.exp(
          -(((x - 890) / 230) ** 2 + ((y - 720) / 54) ** 2),
        );
        const f =
          y + bend * Math.sin(y / 90) + 18 * knot * Math.sin((y - 720) / 19);
        const fine =
          Math.sin(f * 2.25 + Math.sin(f * 0.33)) * 3.5 +
          rows[Math.floor(f + 64)]! * 12;
        const soft =
          Math.sin(f / 27 + Math.sin(f / 40)) * 6 + Math.sin(f / 7) * 4;
        const value = fine + soft + (random() - 0.5) * 14 - knot * 14;
        const i = (y * 2048 + x) * 4;
        image.data[i] = 114 + value;
        image.data[i + 1] = 62 + value * 0.82;
        image.data[i + 2] = 31 + value * 0.65;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = random() > 0.5 ? "#36251a1c" : "#e5af8520";
      ctx.fillRect(
        random() * 2048,
        random() * 1024,
        random() * 95,
        random() * 1.6,
      );
    }
  });
  return new THREE.MeshStandardMaterial({
    map: grain,
    bumpMap: grain,
    bumpScale: 0.028,
    roughness: 0.64,
  });
}

// An indoor reflection map gives the metal knobs, glass and glazed stoneware
// broad highlights that move with the viewer. No external environment asset.
export function studioReflections() {
  const width = 256,
    height = 128;
  const pixels = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width,
        v = y / height;
      const ceiling = 0.06 + 0.21 * v;
      const panel = (xCenter: number, yCenter: number, w: number, h: number) =>
        Math.exp(-(((u - xCenter) / w) ** 8 + ((v - yCenter) / h) ** 6));
      const warm =
        12 * panel(0.61, 0.717, 0.034, 0.18) +
        6 * panel(0.78, 0.949, 0.15, 0.042);
      const cool =
        10 * panel(0.91, 0.598, 0.042, 0.125) +
        4 * panel(0.29, 0.67, 0.045, 0.22);
      const i = (x + y * width) * 4;
      pixels[i] = ceiling + warm + cool * 0.84;
      pixels[i + 1] = ceiling * 0.72 + warm * 0.72 + cool * 0.93;
      pixels[i + 2] = ceiling * 0.56 + warm * 0.42 + cool;
      pixels[i + 3] = 1;
    }
  }
  const map = new THREE.DataTexture(
    pixels,
    width,
    height,
    THREE.RGBAFormat,
    THREE.FloatType,
  );
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}
