import * as THREE from "three";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";
import { randomSequence } from "../scene/materials";

const noise = new ImprovedNoise();

export function createRock(seed: number): THREE.BufferGeometry {
  const random = randomSequence(seed);
  const offset = 256 * random();
  const direction = () =>
    new THREE.Vector3().setFromSphericalCoords(
      1,
      Math.acos(2 * random() - 1),
      2 * Math.PI * random(),
    );
  const cuts = Array.from({ length: 7 }, () =>
    direction().divideScalar(0.64 + 0.24 * random()),
  );
  const impacts = Array.from({ length: 9 }, () => ({
    axis: direction(),
    size: 0.13 + 0.27 * random() ** 2,
  }));
  const fracture = direction();
  const stretch = new THREE.Vector3(1.18, 0.71 + 0.24 * random(), 0.93);

  function sample(axis: THREE.Vector3) {
    const { x, y, z } = axis;
    const field = (f: number) => noise.noise(offset + f * x, f * y, f * z);
    // Fracture planes break the silhouette before smaller chips and scars
    // displace the exposed surfaces.
    let radius = 1 + 0.3 * field(1.2) - 0.14 * Math.abs(field(2.4));
    for (const cut of cuts) {
      const depth = axis.dot(cut);
      if (radius * depth > 1) radius = 1 / depth;
    }
    const grain = field(5.7);
    const fault = Math.max(
      0,
      1 - 10 * Math.abs(axis.dot(fracture) + 0.15 * grain),
    );
    radius += 0.09 * grain + 0.052 * field(11) - 0.08 * fault;
    let shade = 0.79 + 0.34 * grain - 0.33 * fault;
    for (const { axis: center, size } of impacts) {
      const d = axis.distanceTo(center) / size;
      if (d > 1.35) continue;
      const bowl = Math.max(0, 1 - d * d);
      const rim = Math.max(0, 1 - 3 * Math.abs(d - 1));
      radius += size * (0.1 * rim - 0.44 * bowl);
      shade += 0.15 * rim - 0.34 * bowl;
    }
    return {
      point: axis.multiplyScalar(radius).multiply(stretch),
      normal: new THREE.Vector3(),
      radius,
      shade,
      tint: 0.13 * field(3),
    };
  }

  // Share the relief across the icosphere's UV seams while retaining a
  // fraction of the facet normal for sharp highlights along broken edges.
  const rock = new THREE.IcosahedronGeometry(1, 10);
  const positions = rock.getAttribute("position");
  const normals = rock.getAttribute("normal");
  const colors = new THREE.BufferAttribute(
    new Float32Array(positions.count * 3),
    3,
  );
  const shared = new Map<number, ReturnType<typeof sample>>();
  const corners: ReturnType<typeof sample>[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < positions.count; i++) {
    v.fromBufferAttribute(positions, i);
    const key =
      Math.round(v.x * 1000) * 1e8 +
      Math.round(v.y * 1000) * 1e4 +
      Math.round(v.z * 1000);
    let corner = shared.get(key);
    if (!corner) {
      corner = sample(v.clone());
      shared.set(key, corner);
    }
    corners.push(corner);
    corner.point.toArray(positions.array, i * 3);
  }
  rock.computeVertexNormals();
  for (let i = 0; i < corners.length; i += 3) {
    v.fromBufferAttribute(normals, i);
    const average =
      (corners[i]!.radius + corners[i + 1]!.radius + corners[i + 2]!.radius) /
      3;
    for (let j = i; j < i + 3; j++) {
      const corner = corners[j]!;
      corner.normal.add(v);
      // Vertices below their neighbors receive less indirect light.
      corner.shade += corner.radius - average;
    }
  }
  for (const corner of shared.values()) corner.normal.normalize();
  for (let i = 0; i < corners.length; i++) {
    const { normal, shade, tint } = corners[i]!;
    const value = THREE.MathUtils.clamp(shade, 0.15, 1 / (1 + Math.abs(tint)));
    colors.setXYZ(i, value * (1 + tint), value, value * (1 - tint));
    v.fromBufferAttribute(normals, i)
      .lerp(normal, 0.67)
      .normalize()
      .toArray(normals.array, 3 * i);
  }
  rock.setAttribute("color", colors);
  rock.center();
  rock.computeBoundingSphere();
  const scale = 1 / rock.boundingSphere!.radius;
  return rock.scale(scale, scale, scale);
}

export function rockMaterial(): THREE.MeshStandardMaterial {
  const random = randomSequence(472);
  const size = 128;
  const data = new Uint8Array(size * size);
  for (let i = 0; i < data.length; i++) data[i] = 255 * random();
  const grit = new THREE.DataTexture(data, size, size, THREE.RedFormat);
  grit.generateMipmaps = true;
  grit.minFilter = THREE.LinearMipmapLinearFilter;
  grit.magFilter = THREE.LinearFilter;
  grit.wrapS = grit.wrapT = THREE.RepeatWrapping;
  grit.repeat.set(3, 1.5);
  grit.needsUpdate = true;
  return new THREE.MeshStandardMaterial({
    color: 0x676977,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.04,
    bumpMap: grit,
    bumpScale: 0.49,
  });
}
