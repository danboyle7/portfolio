import * as THREE from "three";
import {
  box,
  cylinder,
  face,
  paint,
  place,
  randomSequence,
  surface,
} from "./materials";

const SCREEN_Y = 2.55;
const PANEL_Y = 0.55;
const PANEL_Z = 0.17;
const POWER_X = -1.84;
const PANEL_X = 1.61;
const DIAL_X = 1.51;
const ZOOM_X = 1.79;
type Opening = [x: number, y: number, w: number, h: number, radius: number];
const POWER: Opening = [POWER_X, PANEL_Y, 0.338, 0.246, 0.028];
const CONTROLS: Opening = [PANEL_X, PANEL_Y, 0.769, 0.243, 0.031];
const TUBE: Opening = [0, SCREEN_Y, 4.793, 3.307, 0.051];
const PLUNGER: Opening = [ZOOM_X - PANEL_X, 0, 0.219, 0.154, 0.023];
const WHEEL: Opening = [DIAL_X - PANEL_X, 0, 0.133, 0.121, 0.019];

// The case, reveal, and tube are continuous surfaces. Each row describes a
// rounded section of the mould, travelling from the back towards the glass.
type Section = [
  width: number,
  height: number,
  radius: number,
  z: number,
  occlusion?: number,
  centerY?: number,
];

function mould(sections: Section[], detail = 10, openings: Opening[] = []) {
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const stride = 4 * (detail + 1);

  function ring(section: Section, left = 0) {
    const [w, h, r, z, light = 1, center = SCREEN_Y] = section;
    const outline: THREE.Vector2[] = [];
    for (let corner = 0; corner < 4; corner++) {
      const cx = (corner === 0 || corner === 3 ? 1 : -1) * (w / 2 - r);
      const cy = (corner < 2 ? 1 : -1) * (h / 2 - r);
      for (let i = 0; i <= detail; i++) {
        const theta = ((corner + i / detail) * Math.PI) / 2;
        const x = left + cx + Math.cos(theta) * r;
        const y = cy + Math.sin(theta) * r + center;
        outline.push(new THREE.Vector2(x, y));
        positions.push(x, y, z);
        colors.push(light, light, light);
        // Let the grain follow both bevels instead of smearing along the reveal.
        uvs.push(
          0.5 + (x * (1 + z * 0.21)) / 8,
          0.5 + ((y - SCREEN_Y) * (1 + z * 0.23)) / 8,
        );
      }
    }
    return outline;
  }

  for (const [row, section] of sections.entries()) {
    const outline = ring(section);
    // Cut real openings into the last section so a pressed switch can
    // travel behind the face and the thumbwheel is occluded by its slot.
    if (row === sections.length - 1 && openings.length) {
      const holes = openings.map(([x, y, w, h, r]) =>
        ring([w, h, r, section[3], section[4], y], x),
      );
      for (const triangle of THREE.ShapeUtils.triangulateShape(
        outline,
        holes,
      )) {
        for (const index of triangle) indices.push(row * stride + index);
      }
    }
    if (!row) continue;
    for (let i = 0; i < stride; i++) {
      const a = (row - 1) * stride + i;
      const b = (row - 1) * stride + ((i + 1) % stride);
      indices.push(a, b, a + stride, b, b + stride, a + stride);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Fine stipple catches the key light like textured injection-moulded ABS.
function caseTexture() {
  const random = randomSequence(37);
  const size = 1024;
  return paint(size, size, (ctx) => {
    const image = ctx.createImageData(size, size);
    for (let i = 0; i < image.data.length; i += 4) {
      const value = 233 + 20 * random() - (random() > 0.998 ? 34 : 0);
      image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    // Slight, uneven yellowing and fine scuffs, fixed in object space.
    for (let i = 0; i < 450; i++) {
      const x = random() * size;
      const y = random() * size;
      const spot = ctx.createRadialGradient(x, y, 0, x, y, 2 + random() * 40);
      spot.addColorStop(0, "#97572211");
      spot.addColorStop(1, "#97572200");
      ctx.fillStyle = spot;
      ctx.fillRect(x - 42, y - 42, 84, 84);
      ctx.strokeStyle = random() > 0.5 ? "#ffffff70" : "#5e401423";
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - random() * 9, y + random() * 6);
      ctx.stroke();
    }
  });
}

function housing(parent: THREE.Group) {
  const grain = caseTexture();
  const shell = new THREE.MeshStandardMaterial({
    color: 0xe6d8bd,
    map: grain,
    bumpMap: grain,
    bumpScale: 0.0038,
    vertexColors: true,
    roughness: 0.71,
  });

  // Rear bucket with a stepped seam separating it from the removable face.
  const cabinet = mould(
    [
      [0, 0, 0, -3.7, 0.75, 2.39],
      [3.33, 2.68, 0.23, -3.7, 0.75, 2.39],
      [3.56, 2.91, 0.24, -3.64, 0.83, 2.39],
      [4.98, 3.93, 0.22, -1.98, 0.9, 2.39],
      [5.28, 4.12, 0.17, -1.84, 0.93, 2.39],
      [5.28, 4.12, 0.17, -0.45, 0.93, 2.39],
      [5.24, 4.08, 0.16, -0.42, 0.67, 2.39],
      [5.18, 4.02, 0.15, -0.412, 0.09, 2.39],
      [5.18, 4.02, 0.15, -0.38, 0.09, 2.39],
      [5.29, 4.13, 0.16, -0.37, 0.71, 2.39],
      [5.36, 4.2, 0.122, -0.335, 0.94, 2.39],
      [5.36, 4.2, 0.122, 0.12, 0.99, 2.39],
      [5.348, 4.188, 0.115, 0.145, 1, 2.39],
      [5.31, 4.15, 0.095, 0.164, 1, 2.39],
      [5.26, 4.1, 0.072, PANEL_Z, 1, 2.39],
      [5.245, 4.085, 0.065, PANEL_Z, 1, 2.39],
    ],
    8,
    [TUBE, POWER, CONTROLS],
  );

  const reveal = mould(
    [
      [TUBE[2], TUBE[3], TUBE[4], PANEL_Z],
      [4.77, 3.284, 0.045, PANEL_Z],
      [4.754, 3.268, 0.044, 0.164, 0.99],
      [4.742, 3.256, 0.044, 0.153, 0.96],
      [4.608, 3.122, 0.044, 0.018, 0.62],
      [4.598, 3.112, 0.044, 0.004, 0.46],
      [4.598, 3.112, 0.044, -0.043, 0.19],
    ],
    8,
  );
  for (const part of [cabinet, reveal]) {
    const body = new THREE.Mesh(part, shell);
    body.castShadow = body.receiveShadow = true;
    parent.add(body);
  }

  const gasket = mould([
    [4.628, 3.145, 0.064, -0.021, 0.1],
    [4.59, 3.102, 0.056, -0.02, 0.83],
    [4.566, 3.09, 0.055, -0.032, 0.97],
    [4.536, 3.082, 0.055, -0.062, 0.53],
    [4.52, 3.075, 0.055, -0.1, 0.12],
    [4.52, 3.075, 0.055, -0.21, 0.08],
  ]);
  const rubber = surface("#353631", 0.57);
  rubber.vertexColors = true;
  parent.add(new THREE.Mesh(gasket, rubber));

  const glass = new THREE.MeshStandardMaterial({
    emissiveIntensity: 0.15,
    color: 0x111915,
    roughness: 0.43,
    metalness: 0.16,
    emissive: 0x163f27,
    vertexColors: true,
  });
  // A shallow spherical tube keeps reflections continuous at oblique angles.
  // Its corners finish behind the gasket, which masks the rectangular edges.
  const lens = new THREE.PlaneGeometry(4.68, 3.23, 30, 20);
  const positions = lens.getAttribute("position");
  const normals = lens.getAttribute("normal");
  const tint = [];
  const radius = 21;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = Math.sqrt(radius * radius - x * x - y * y);
    positions.setZ(i, z - radius);
    normals.setXYZ(i, x / radius, y / radius, z / radius);
    const edge = Math.max(Math.abs(x) / 2.26, Math.abs(y) / 1.54);
    const shade = 1 - THREE.MathUtils.smoothstep(edge, 0.84, 1.03);
    tint.push(shade, shade, shade);
  }
  lens.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
  place(parent, new THREE.Mesh(lens, glass), [0, SCREEN_Y, 0]);
  return glass;
}

function stand(parent: THREE.Group) {
  const rubber = surface("#31302a");
  box(parent, [2.54, 0.042, 2.85], [0, 0.021, -1.06], rubber, 0.016);
  box(
    parent,
    [2.66, 0.128, 2.96],
    [0, 0.086, -1.06],
    surface("#7b6b55"),
    0.036,
  );
  box(parent, [2.62, 0.065, 2.02], [0, 0.153, -1.35], rubber, 0.02);
  for (const x of [-0.83, 0.83])
    cylinder(parent, 0.05, 0.006, [x, 0.148, 0.295], rubber);
  box(parent, [4.31, 0.172, 2.14], [0, 0.24, -0.96], surface("#a5967c"), 0.025);
}

function vents(parent: THREE.Group) {
  const rim = surface("#cec7b4");
  rim.vertexColors = true;
  // Each slot has its own bevel and dark interior. Batch each bank into one
  // draw call, even on a machine with a long row of vents along the side.
  const slot = (w: number, h: number) =>
    mould(
      [
        [w + 0.012, h + 0.012, 0.009, 0, 0.83, 0],
        [w + 0.004, h + 0.004, 0.008, 0.005, 1, 0],
        [w - 0.006, h - 0.006, 0.007, 0.002, 0.045, 0],
        [0, 0, 0, 0.001, 0.008, 0],
      ],
      1,
    );

  const rear = slot(0.045, 1.06);
  const top = new THREE.InstancedMesh(rear, rim, 46);
  const side = new THREE.InstancedMesh(rear, rim, 36);
  const m = new THREE.Matrix4();
  m.makeRotationX(-Math.PI / 2);
  for (let i = 0; i < top.count; i++) {
    const x = ((i % 23) - 11) * 0.093 + (i < 23 ? -1.2 : 1.2);
    top.setMatrixAt(i, m.setPosition(x, 4.45, -1.12));
  }
  for (let i = 0; i < side.count; i++) {
    const sign = i < 18 ? -1 : 1;
    m.makeRotationFromEuler(
      new THREE.Euler(Math.PI / 2, 0, (sign * Math.PI) / 2, "ZXY"),
    );
    side.setMatrixAt(
      i,
      m.setPosition(sign * 2.64, 3.98 - (i % 18) * 0.09, -1.12),
    );
  }
  parent.add(top, side);
}

// The two plungers have independent travel and latching positions. The
// sleeve stays still, leaving a fine shadow line as the cap slides into it.
function plunger(parent: THREE.Group, opening: Opening, rim: THREE.Material) {
  const [, , w, h, r] = opening;
  const sleeve = mould(
    [
      [w, h, r, 0, 1, 0],
      [w - 0.011, h - 0.011, r - 0.005, -0.006, 0.42, 0],
      [w - 0.011, h - 0.011, r - 0.005, -0.085, 0.035, 0],
      [0, 0, 0, -0.085, 0.01, 0],
    ],
    8,
  );
  parent.add(new THREE.Mesh(sleeve, rim));
  const resin = surface("#d7c8aa", 0.46);
  const cap = box(
    parent,
    [w - 0.031, h - 0.031, 0.072],
    [0, 0, 0],
    resin,
    0.016,
  );
  let latched = false;
  let held = false;
  const move = () => {
    cap.position.z = (held ? -0.011 : latched ? 0.013 : 0.048) - 0.036;
    // In the down position the sleeve shadows the face of the key.
    resin.color.set(held ? "#a5987e" : latched ? "#cdbfa3" : "#d7c8aa");
  };
  return {
    latch(active: boolean) {
      latched = active;
      move();
    },
    press(active: boolean) {
      held = active;
      move();
    },
  };
}

function thumbwheel(parent: THREE.Group, rim: THREE.Material) {
  // The wheel rotates on a vertical shaft, with only its knurled front edge
  // exposed through the rectangular opening next to the engraved sun.
  const grip = new THREE.Shape();
  for (let i = 0; i < 72; i++) {
    const r = i % 2 ? 0.091 : 0.086;
    const angle = (i * Math.PI) / 36;
    if (i) grip.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else grip.moveTo(r, 0);
  }
  grip.closePath();
  const geometry = new THREE.ExtrudeGeometry(grip, {
    depth: 0.102,
    bevelEnabled: false,
  });
  geometry.translate(0, 0, -0.051);
  geometry.rotateX(Math.PI / 2);
  const wheel = place(
    parent,
    new THREE.Mesh(geometry, [surface("#3f362a"), surface("#8f8066", 0.52)]),
    [0, 0, -0.067],
  );
  const [, , w, h, r] = WHEEL;
  const socket = mould(
    [
      [w, h, r, 0, 0.62, 0],
      [w - 0.009, h - 0.009, r - 0.004, -0.007, 0.12, 0],
      [w - 0.009, h - 0.009, r - 0.004, -0.105, 0.035, 0],
      [0, 0, 0, -0.105, 0.015, 0],
    ],
    8,
  );
  parent.add(new THREE.Mesh(socket, rim));
  const mark = paint(128, 128, (ctx) => {
    ctx.translate(64, 64);
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    for (let i = 0; i < 8; i++) {
      ctx.moveTo(0, 37);
      ctx.lineTo(0, 47);
      ctx.rotate(Math.PI / 4);
    }
    ctx.shadowOffsetY = 4;
    ctx.shadowColor = "#fff9dba1";
    ctx.strokeStyle = "#442f1fb5";
    ctx.stroke();
  });
  face(
    parent,
    0.178,
    0.178,
    [-0.15, 0, 0.002],
    new THREE.MeshStandardMaterial({
      map: mark,
      transparent: true,
      depthWrite: false,
    }),
  );
  return wheel;
}

function frontControls(group: THREE.Group) {
  const plastic = surface("#dbceb5", 0.63);
  plastic.vertexColors = true;
  const power = place(group, new THREE.Group(), [POWER_X, PANEL_Y, PANEL_Z]);
  const zoom = place(group, new THREE.Group(), [
    ZOOM_X,
    PANEL_Y,
    PANEL_Z - 0.009,
  ]);
  const brightness = place(group, new THREE.Group(), [
    DIAL_X,
    PANEL_Y,
    PANEL_Z - 0.009,
  ]);

  const [, , w, h, r] = CONTROLS;
  const strip = mould(
    [
      [w, h, r, 0, 0.99, 0],
      [w - 0.009, h - 0.009, r - 0.004, -0.006, 0.45, 0],
      [w - 0.014, h - 0.014, r - 0.006, -0.023, 0.018, 0],
      [w - 0.025, h - 0.025, r - 0.009, -0.023, 0.026, 0],
      [w - 0.031, h - 0.031, r - 0.013, -0.014, 0.63, 0],
      [w - 0.042, h - 0.042, r - 0.015, -0.009, 0.93, 0],
      [w - 0.05, h - 0.05, r - 0.017, -0.009, 0.93, 0],
    ],
    8,
    [PLUNGER, WHEEL],
  );
  place(zoom, new THREE.Mesh(strip, plastic), [PANEL_X - ZOOM_X, 0, 0.009]);
  const wheel = thumbwheel(brightness, plastic);
  const buttons = {
    power: plunger(power, POWER, plastic),
    focus: plunger(zoom, PLUNGER, plastic),
  };
  const indicator = new THREE.MeshStandardMaterial({
    color: 0x192418,
    emissive: 0x7cfe45,
    roughness: 0.21,
  });
  cylinder(
    power,
    0.021,
    0.007,
    [0.222, 0, 0],
    surface("#534d3f"),
    0.023,
  ).rotation.x = Math.PI / 2;
  place(
    power,
    new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), indicator),
    [0.222, 0, 0],
  );
  return { controls: { power, zoom, brightness }, buttons, indicator, wheel };
}

export function createMonitor() {
  const group = new THREE.Group();
  group.name = "DB Systems VT-84";
  const glass = housing(group);
  stand(group);
  vents(group);
  const { controls, buttons, indicator, wheel } = frontControls(group);
  buttons.power.latch(true);
  buttons.focus.latch(false);
  return {
    group,
    controls,
    press(which: "power" | "focus", held: boolean) {
      buttons[which].press(held);
    },
    setPower(on: boolean) {
      buttons.power.latch(on);
      indicator.emissiveIntensity = on ? 1 : 0;
      glass.emissiveIntensity = on ? 0.15 : 0;
    },
    setZoom(zoomed: boolean) {
      buttons.focus.latch(zoomed);
    },
    setBrightness(value: number) {
      wheel.rotation.y = (value - 1) * Math.PI * 1.5;
    },
  };
}
