import * as THREE from "three";
import { MarchingCubes } from "three/addons/objects/MarchingCubes.js";
import { paint, place, randomSequence, surface, turned } from "./materials";

const BASE = 1.44;
const TOP = 3.02;
const HEIGHT = TOP - BASE;
const HALF_WIDTH = 0.57;
const HALF_HEIGHT = 0.98;
const MID = (TOP + BASE) / 2;
const RESOLUTION = 40;

// Use a denser grid across the narrow dimension of the flask. Coordinates
// are in lamp space, so the wax stays round even in the anisotropic grid.
function waxField(material: THREE.ShaderMaterial, drops: THREE.Vector4[]) {
  const wax = new MarchingCubes(RESOLUTION, material, false, false, 10000);
  wax.name = "Wax";
  wax.position.y = MID;
  wax.scale.set(HALF_WIDTH, HALF_HEIGHT, HALF_WIDTH);
  wax.isolation = 0;
  // Picking the surrounding glass already covers every drop.
  wax.raycast = () => undefined;

  const step = (2 * HALF_WIDTH) / RESOLUTION;
  const rise = (2 * HALF_HEIGHT) / RESOLUTION;

  // Blend the implicit surfaces over a short distance. The narrowing neck
  // between two drops collapses naturally as their centers drift apart.
  function drop(
    x: number,
    y: number,
    z: number,
    radius: number,
    stretch: number,
  ) {
    const margin = radius + 0.18;
    const column = (n: number) =>
      THREE.MathUtils.clamp(Math.floor((n + HALF_WIDTH) / step), 0, RESOLUTION);
    const x0 = column(x - margin);
    const x1 = column(x + margin);
    const z0 = column(z - margin);
    const z1 = column(z + margin);
    for (let j = 0; j < RESOLUTION; j++) {
      const dy = (MID - HALF_HEIGHT + j * rise - y) / stretch;
      if (Math.abs(dy) > margin) continue;
      for (let k = z0; k < z1; k++) {
        const dz = step * k - HALF_WIDTH - z;
        const row = RESOLUTION * (j + k * RESOLUTION);
        for (let i = x0; i < x1; i++) {
          const dx = step * i - HALF_WIDTH - x;
          const a = wax.field[row + i]!;
          const b = radius - Math.sqrt(dx * dx + dy * dy + dz * dz);
          const blend = Math.max(0, 0.09 - Math.abs(a - b));
          wax.field[row + i] = Math.max(a, b) + (blend * blend) / 0.36;
        }
      }
    }
  }

  // Different cycle times let warm wax rise through the returning cool wax.
  // A drop broadens as it settles against the heater or the cap.
  function circulate(
    id: number,
    angle: number,
    radius: number,
    offset: number,
  ) {
    const height = 0.5 - 0.5 * Math.cos(angle);
    const travel = Math.sin(angle);
    const stretch = 0.87 + travel * travel * 0.42;
    const y = BASE + radius * 0.8 + (HEIGHT - radius * 1.6) * height;
    const drift = Math.min(0.16, 0.43 - 0.17 * height - radius);
    const x = drift * Math.sin(angle * 1.36 + offset);
    const z = drift * Math.cos(angle * 0.91 + offset) * 0.55;
    drops[id]!.set(x, y, z, radius);
    drop(x, y, z, radius / Math.cbrt(stretch), stretch);
  }

  function update(t: number) {
    wax.normal_cache.fill(0);
    wax.field.fill(-1);
    drop(0, BASE - 0.02, 0, 0.456, 0.17);
    circulate(0, t * 0.247 + 0.13, 0.193, 0.2);
    circulate(1, t * 0.291 + 3.28, 0.192, 0.1);
    circulate(2, t * 0.362 + 4.77, 0.12, 2.6);
    circulate(3, t * 0.412 + 1.09, 0.056, 0);
    wax.update();
  }

  update(0);
  return { wax, update };
}

// The amber liquid is drawn behind the opaque wax, then the front glass
// adds a grazing reflection. Both follow the viewer as the camera moves.
const vertexShader = /* glsl */ `
  varying vec3 vNormal, vEye, vLocalEye, vPosition;
  varying float height;
  uniform vec2 heightRange;

  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.);
    vEye = -view.xyz;
    vNormal = normalMatrix * normal;
    vLocalEye = transpose(mat3(modelViewMatrix)) * vEye;
    vPosition = position;
    height = (position.y - heightRange.x) / heightRange.y;
    gl_Position = projectionMatrix * view;
  }
`;

function layers() {
  const power = { value: 1 };
  const drops = Array.from({ length: 4 }, () => new THREE.Vector4());
  function layer(body: string, wax = false) {
    return new THREE.ShaderMaterial({
      uniforms: {
        power,
        drops: { value: drops },
        heightRange: {
          value: wax
            ? new THREE.Vector2(
                -HEIGHT / (2 * HALF_HEIGHT),
                HEIGHT / HALF_HEIGHT,
              )
            : new THREE.Vector2(BASE, HEIGHT),
        },
      },
      transparent: !wax,
      depthWrite: wax,
      vertexShader,
      fragmentShader: /* glsl */ `
        uniform float power;
        uniform vec4 drops[4];
        varying vec3 vNormal, vEye, vLocalEye, vPosition;
        varying float height;
        void main() {
          vec3 n = normalize(vNormal);
          float rim = 1. - abs(dot(n, normalize(vEye)));
          float h = clamp(height, 0., 1.);
          float heat = exp(-4.3 * h);
          vec3 tint;
          float alpha;
          ${body}
          gl_FragColor = vec4(pow(clamp(tint, 0., 1.), vec3(2.2)), alpha);
          #include <colorspace_fragment>
        }
      `,
    });
  }

  const wax = layer(
    /* glsl */ `
    float lit = .5 - n.y * .5;
    vec3 cold = vec3(.19, .053, .023) * (.7 + .45 * lit);
    tint = vec3(1., .26 + .29 * (1. - h), .005);
    tint += vec3(.18, .16, .014) * lit + vec3(.3, .13, .05) * rim;
    tint += vec3(.1, .34, .36) * heat + vec3(0., .28, .84) * exp(-21. * h);
    tint = mix(cold, tint, power);
    alpha = 1.;
  `,
    true,
  );

  const liquid = layer(/* glsl */ `
    tint = vec3(.45, .13, .028) + vec3(.95, .48, .015) * heat;
    tint += vec3(.4, .13, .01) * pow(rim, 1.6);
    tint = mix(vec3(.15, .065, .026), tint, power);
    alpha = .63 + .27 * heat;
  `);
  liquid.side = THREE.BackSide;

  const glass = layer(/* glsl */ `
    // Scatter amber light into the liquid around each moving drop.
    float scatter = 0.;
    vec3 ray = normalize(vLocalEye);
    for (int i = 0; i < 4; ++i) {
      float d = length(cross(drops[i].xyz - vPosition, ray));
      float halo = exp(-12. * abs(d - drops[i].w));
      scatter = max(scatter, power * halo);
    }
    float edge = pow(rim, 1.42);
    float seam = exp(-90. * min(h, 1. - h));
    float meniscus = smoothstep(.95,.975,h) * (1. - smoothstep(.982,.99,h));
    float heater = length(cross(vec3(0.,1.47,0.) - vPosition, ray));
    float highlight = power * exp(-48. * heater * heater);
    float glint = .47 * exp(-36. * abs(n.x + .79)) + .83 * exp(-47. * abs(n.x - .9));
    tint = mix(vec3(.24, .16, .105), vec3(1., .42 + .2 * heat, .025), power);
    tint += vec3(.5, .47, .32) * glint + vec3(0., .17, .02) * scatter;
    tint = mix(tint, vec3(1.,.984,.825),highlight);
    alpha = min(.97, .023 + 1.12 * edge + .32 * heat + .4 * glint + .64 * seam + .19 * scatter
                      + power * .4 * meniscus + .75 * highlight);
  `);
  return { wax, liquid, glass, power, drops };
}

function metalwork(group: THREE.Group) {
  const dark = surface("#29231f", 0.27, 0.54);
  const trim = surface("#93846d", 0.25, 0.76);
  const metal = surface("#79634e", 0.34, 0.57);
  const collar = surface("#916443", 0.28, 0.71);
  collar.emissive.set("#b74d05");
  // A brushed finish and soft reflected bands around the turned housings.
  const random = randomSequence(45);
  metal.map = paint(256, 256, (ctx) => {
    const finish = ctx.createLinearGradient(0, 0, 256, 0);
    for (const [stop, color] of [
      [0, "#756964"],
      [0.05, "#e7d2a6"],
      [0.19, "#575955"],
      [0.5, "#c8c8cc"],
      [0.82, "#bcb2a6"],
      [0.94, "#514a44"],
      [1, "#756964"],
    ] as const) {
      finish.addColorStop(stop, color);
    }
    ctx.fillStyle = finish;
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      ctx.fillStyle = random() < 0.5 ? "#2815060d" : "#fff8ed04";
      ctx.fillRect(0, y, 256, 1);
    }
  });
  metal.emissiveMap = dark.map = metal.map;
  metal.emissive.set("#4c2b15");
  const part = (profile: [number, number][], material: THREE.Material) =>
    turned(group, profile, [0, 0, 0], material);
  part(
    [
      [0.39, 0],
      [0.483, 0.009],
      [0.487, 0.034],
      [0.472, 0.045],
    ],
    dark,
  );
  part(
    [
      [0.478, 0.023],
      [0.485, 0.035],
      [0.484, 0.051],
      [0.47, 0.056],
    ],
    trim,
  );
  part(
    [
      [0.478, 0.045],
      [0.476, 0.077],
      [0.187, 0.64],
      [0.184, 0.677],
      [0.189, 0.706],
      [0.493, 1.37],
      [0.52, 1.396],
      [0.524, 1.424],
    ],
    metal,
  );
  part(
    [
      [0.183, 0.663],
      [0.19, 0.67],
      [0.188, 0.688],
      [0.183, 0.695],
    ],
    dark,
  );
  part(
    [
      [0.512, 1.392],
      [0.532, 1.414],
      [0.531, 1.438],
      [0.506, 1.449],
      [0, 1.449],
    ],
    collar,
  );
  part(
    [
      [0.311, 3.01],
      [0.311, 3.037],
      [0.218, 3.546],
      [0.213, 3.565],
      [0.2, 3.577],
      [0, 3.58],
    ],
    dark,
  );
  part(
    [
      [0.306, 3.011],
      [0.314, 3.02],
      [0.314, 3.033],
      [0.309, 3.04],
    ],
    collar,
  );
  return { metal, collar };
}

export function createLavaLamp() {
  const group = new THREE.Group();
  group.name = "Lava lamp";
  const { metal, collar } = metalwork(group);
  const materials = layers();
  const field = waxField(materials.wax, materials.drops);
  group.add(field.wax);

  const profile: [number, number][] = [
    [0.515, 1.427],
    [0.54, 1.451],
    [0.539, 1.496],
    [0.31, 2.99],
    [0.301, 3.023],
  ];
  const liquid = turned(group, profile, [0, 0, 0], materials.liquid);
  const glass = new THREE.Mesh(liquid.geometry, materials.glass);
  group.add(glass);
  liquid.castShadow = false;
  liquid.renderOrder = -1;
  glass.renderOrder = 1;

  const heater = new THREE.MeshBasicMaterial({
    color: "#ffe992",
    toneMapped: false,
  });
  turned(
    group,
    [
      [0, 1.447],
      [0.526, 1.447],
      [0.518, 1.47],
      [0, 1.47],
    ],
    [0, 0, 0],
    heater,
  );
  const lightIntensity = 8.5;
  const light = place(
    group,
    new THREE.PointLight(0xff8a28, lightIntensity, 6, 2),
    [0, 1.76, 0.12],
  );
  const halo = paint(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fff5b2d4");
    g.addColorStop(0.14, "#ffa34187");
    g.addColorStop(0.27, "#ff720549");
    g.addColorStop(0.56, "#ff570517");
    g.addColorStop(1, "#ff450000");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const glow = new THREE.SpriteMaterial({
    map: halo,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const haze = place(group, new THREE.Sprite(glow), [0, 1.89, -0.14]);
  haze.material.opacity = 0.45;
  haze.renderOrder = -2;
  haze.scale.set(2.8, 3.1, 1);
  haze.raycast = () => undefined;

  const random = randomSequence(82);
  const bubbles = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.005, 0),
    new THREE.MeshBasicMaterial({
      color: "#ffe89e",
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
    52,
  );
  const pose = new THREE.Matrix4();
  for (let i = 0; i < bubbles.count; i++) {
    const h = random();
    const theta = 2 * Math.PI * random();
    const r = (0.51 - 0.226 * h) * (0.8 + 0.16 * random());
    const s = 0.48 + random();
    pose
      .makeScale(s, s, s)
      .setPosition(r * Math.cos(theta), BASE + h * HEIGHT, r * Math.sin(theta));
    bubbles.setMatrixAt(i, pose);
  }
  bubbles.raycast = () => undefined;
  group.add(bubbles);

  let elapsed = 0;
  let previous: number | undefined;
  return {
    group,
    setPower(on: boolean) {
      const power = on ? 1 : 0;
      if (materials.power.value === power) return;
      materials.power.value = power;
      // Changing the light count recompiles the desk shaders on first switch-off.
      light.intensity = lightIntensity * power;
      haze.visible = bubbles.visible = on;
      collar.emissiveIntensity = power;
      metal.emissiveIntensity = on ? 1 : 0.2;
      heater.color.set(on ? "#ffe992" : "#392519");
      previous = undefined;
    },
    update(time: number) {
      if (!materials.power.value) return;
      previous ??= time;
      const delta = time - previous;
      if (delta < 1 / 31) return;
      elapsed += Math.min(delta, 0.25);
      previous = time;
      field.update(elapsed);
    },
  };
}
