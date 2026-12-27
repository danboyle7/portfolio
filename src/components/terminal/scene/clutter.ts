import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  box,
  contactShade,
  cylinder,
  face,
  paint,
  place,
  randomSequence,
  surface,
  turned,
  wire,
} from "./materials";

function puzzle(root: THREE.Group) {
  const cube = place(root, new THREE.Group(), [-3.24, 0.4, -0.12]);
  cube.name = "puzzleCube";
  cube.rotation.y = -0.3;
  const top = place(cube, new THREE.Group(), [0, 0, 0]);
  top.name = "cubeTop";
  const plastic = surface("#141214", 0.27);
  const vinyl = surface("#ffffff", 0.36);
  const block = new RoundedBoxGeometry(0.258, 0.258, 0.258, 1, 0.019);
  const sticker = new RoundedBoxGeometry(0.222, 0.222, 0.034, 1, 0.015);
  const palette: Record<string, string> = {
    w: "#fff2dd",
    y: "#ffca0b",
    o: "#ff670a",
    g: "#108040",
    r: "#c91a0f",
    b: "#0954bc",
  };
  // A legal scramble, arranged front, right, top, back, left, bottom.
  const faces = [
    "gyrgwrowr",
    "bbwbbrbbr",
    "ygorowwow",
    "booyyoyyw",
    "bgobgwrwy",
    "gryoryggg",
  ];

  // Batch the upper layer separately so it can turn about the central spindle.
  for (const layer of [cube, top]) {
    const blocks = new THREE.InstancedMesh(
      block,
      plastic,
      layer === top ? 9 : 18,
    );
    const tiles = new THREE.InstancedMesh(
      sticker,
      vinyl,
      layer === top ? 21 : 33,
    );
    const matrix = new THREE.Matrix4();
    const cell = 0.265;
    let count = 0;
    for (let y = layer === top ? 1 : -1; y <= (layer === top ? 1 : 0); y++) {
      for (let x = -1; x <= 1; x++) {
        for (let z = -1; z <= 1; z++) {
          blocks.setMatrixAt(
            count++,
            matrix.makeTranslation(x * cell, y * cell, z * cell),
          );
        }
      }
    }
    count = 0;
    for (const [side, colors] of faces.entries()) {
      const angle = side === 2 ? -Math.PI / 2 : side === 5 ? Math.PI / 2 : 0;
      const yaw = ([0, 1, 0, 2, -1, 0][side]! * Math.PI) / 2;
      const rotation = new THREE.Euler(angle, yaw, 0);
      for (let i = 0; i < 9; i++) {
        const p = new THREE.Vector3(
          ((i % 3) - 1) * cell,
          (1 - Math.floor(i / 3)) * cell,
          0.384,
        );
        p.applyEuler(rotation);
        const onTop = p.y > cell / 2;
        if (onTop !== (layer === top)) continue;
        tiles.setMatrixAt(
          count,
          matrix.makeRotationFromEuler(rotation).setPosition(p),
        );
        tiles.setColorAt(count++, new THREE.Color(palette[colors[i]!]));
      }
    }
    blocks.castShadow = blocks.receiveShadow = tiles.receiveShadow = true;
    layer.add(blocks, tiles);
  }
}

function barrelCactus(root: THREE.Group) {
  const pot = place(root, new THREE.Group(), [-4.26, 0, 0.12]);
  pot.name = "cactus";
  const random = randomSequence(31);
  const clay = paint(512, 256, (ctx) => {
    const glaze = ctx.createLinearGradient(0, 0, 0, 256);
    glaze.addColorStop(0, "#bf633b");
    glaze.addColorStop(0.4, "#844028");
    glaze.addColorStop(0.54, "#a84727");
    glaze.addColorStop(1, "#71311b");
    ctx.fillStyle = glaze;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 21000; i++) {
      ctx.fillStyle = i % 2 ? "#ffd7a629" : "#2a100c39";
      ctx.fillRect(random() * 512, random() * 256, 1.7, 1.2);
    }
  });
  const vessel = turned(
    pot,
    [
      [0.24, 0.003],
      [0.278, 0.01],
      [0.287, 0.036],
      [0.355, 0.493],
      [0.389, 0.496],
      [0.396, 0.509],
      [0.404, 0.646],
      [0.397, 0.66],
      [0.37, 0.66],
      [0.361, 0.647],
      [0.357, 0.59],
    ],
    [0, 0, 0],
    new THREE.MeshStandardMaterial({
      map: clay,
      bumpMap: clay,
      bumpScale: 0.013,
      roughness: 0.93,
    }),
  );
  vessel.scale.set(1.11, 1.39, 1.11);
  const potUV = vessel.geometry.getAttribute("uv");
  const profile = vessel.geometry.getAttribute("position");
  for (let i = 0; i < potUV.count; i++) potUV.setY(i, profile.getY(i) / 0.66);
  cylinder(pot, 0.396, 0.048, [0, 0.819, 0], surface("#291a12"));
  const dirt = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.022),
    surface("#ffffff"),
    142,
  );
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < dirt.count; i++) {
    const a = random() * Math.PI * 2;
    const radius = 0.18 + random() * 0.185;
    const s = 0.5 + random();
    dirt.setMatrixAt(
      i,
      matrix
        .makeScale(s, s * 0.8, s * 0.73)
        .setPosition(radius * Math.cos(a), 0.843, radius * Math.sin(a)),
    );
    dirt.setColorAt(
      i,
      new THREE.Color(i % 7 === 0 ? "#ad8261" : i % 2 ? "#60412d" : "#392618"),
    );
  }
  pot.add(dirt);

  const ribs = 14;
  const centerY = 1.165;
  const radius = 0.358;
  const height = 0.393;
  const body = new THREE.SphereGeometry(1, ribs * 6, 28);
  const vertex = body.getAttribute("position");
  const colors: number[] = [];
  for (let i = 0; i < vertex.count; i++) {
    const x = vertex.getX(i),
      y = vertex.getY(i),
      z = vertex.getZ(i);
    const ridge = 0.5 + 0.5 * Math.cos(ribs * Math.atan2(z, x));
    const r =
      radius * (0.78 + 0.22 * ridge) * (1 + Math.cos(y * 34) * 0.018 * ridge);
    vertex.setXYZ(i, x * r, y * height, z * r);
    const tint = new THREE.Color("#183617").lerp(
      new THREE.Color("#6b812c"),
      ridge * (0.7 + 0.3 * y),
    );
    colors.push(tint.r, tint.g, tint.b);
  }
  body.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  body.computeVertexNormals();
  const plant = place(
    pot,
    new THREE.Mesh(
      body,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    ),
    [0, centerY, 0],
  );
  plant.castShadow = plant.receiveShadow = true;

  // Needles splay out in small rosettes at each of the raised ribs.
  const tufts = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.015, 5, 3),
    surface("#c2a558"),
    ribs * 9,
  );
  const needle = surface("#d9ae59");
  needle.emissive.setHex(0x331503);
  const spines = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.0065, 1, 3, 1, true),
    needle,
    tufts.count * 6,
  );
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < tufts.count; i++) {
    const theta = ((i % ribs) * 2 * Math.PI) / ribs;
    const phi = (Math.floor(i / ribs) - 3) * 0.255 + (i % 2) * 0.065;
    const normal = new THREE.Vector3(
      Math.cos(theta) * Math.cos(phi),
      Math.sin(phi),
      Math.sin(theta) * Math.cos(phi),
    );
    const origin = normal
      .clone()
      .multiply(new THREE.Vector3(radius, height, radius));
    origin.y += centerY;
    tufts.setMatrixAt(i, matrix.makeTranslation(origin));
    const tangent = new THREE.Vector3(-Math.sin(theta), 0, Math.cos(theta));
    for (let j = 0; j < 6; j++) {
      const length = 0.05 + 0.078 * random();
      const direction = tangent
        .clone()
        .applyAxisAngle(normal, (j * Math.PI) / 3 + i);
      direction
        .multiplyScalar(j ? 1.5 : 0.1)
        .add(normal)
        .normalize();
      matrix.makeRotationFromQuaternion(
        new THREE.Quaternion().setFromUnitVectors(up, direction),
      );
      matrix.scale(new THREE.Vector3(1, length, 1));
      matrix.setPosition(origin.clone().addScaledVector(direction, length / 2));
      spines.setMatrixAt(i * 6 + j, matrix);
    }
  }
  pot.add(tufts, spines);
}

function shades(books: THREE.Group, y: number) {
  const glasses = place(books, new THREE.Group(), [0.14, y + 0.174, 0.073]);
  glasses.name = "sunglasses";
  glasses.rotation.set(-0.57, 0.686, 0.008, "YXZ");
  const acetate = surface("#23130e", 0.2, 0.18);
  const hinge = surface("#bea879", 0.27, 0.8);
  const reflection = paint(256, 144, (ctx) => {
    const tint = ctx.createLinearGradient(0, 0, 0, 144);
    tint.addColorStop(0, "#130f17");
    tint.addColorStop(0.47, "#1b1014");
    tint.addColorStop(1, "#63382d");
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 256, 144);
    ctx.transform(1, 0, 0.43, 1, 0, 0);
    ctx.fillStyle = "#f6dfef25";
    ctx.fillRect(73, -30, 32, 180);
    ctx.fillRect(110, -30, 8, 180);
    const glint = ctx.createRadialGradient(99, 41, 0, 99, 41, 42);
    glint.addColorStop(0, "#fff8deea");
    glint.addColorStop(0.14, "#fffaf5a9");
    glint.addColorStop(0.35, "#fcdbf053");
    glint.addColorStop(1, "#fff4dc00");
    ctx.fillStyle = glint;
    ctx.fillRect(0, 0, 256, 144);
  });
  const glass = new THREE.MeshPhysicalMaterial({
    map: reflection,
    emissiveMap: reflection,
    emissive: 0x857f7b,
    roughness: 0.16,
    specularIntensity: 0.32,
  });
  const outline = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.056, 0.133),
      new THREE.Vector3(0.316, 0.205),
      new THREE.Vector3(0.689, 0.166),
      new THREE.Vector3(0.637, -0.102),
      new THREE.Vector3(0.516, -0.192),
      new THREE.Vector3(0.209, -0.174),
    ],
    true,
  );
  const outer = outline.getPoints(44).map((p) => new THREE.Vector2(p.x, p.y));
  const inner = outer.map(
    (p) => new THREE.Vector2(0.37 + (p.x - 0.37) * 0.886, p.y * 0.835),
  );
  const rim = new THREE.Shape(outer);
  rim.holes.push(new THREE.Path(inner));
  const frame = new THREE.ExtrudeGeometry(rim, {
    depth: 0.051,
    bevelThickness: 0.009,
    bevelSize: 0.006,
    bevelSegments: 3,
  });
  // Bow the lenses so reflections travel across the tint as the camera orbits.
  const lens = new THREE.CircleGeometry(1, inner.length - 1);
  const v = lens.getAttribute("position");
  const normal = lens.getAttribute("normal");
  const uv = lens.getAttribute("uv");
  v.setXYZ(0, 0.37, 0, 0.032);
  for (let i = 1; i < v.count; i++) {
    const p = inner[inner.length - i]!;
    v.setXYZ(i, p.x, p.y, 0);
    const n = new THREE.Vector3((p.x - 0.37) * 0.72, p.y * 1.8, 1).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
    uv.setXY(i, (p.x - 0.066) / 0.62, 0.5 + p.y / 0.35);
  }
  const opposite = lens.clone();
  const oppositeUV = opposite.getAttribute("uv");
  for (let i = 0; i < oppositeUV.count; i++)
    oppositeUV.setX(i, 1 - oppositeUV.getX(i));
  for (const side of [-1, 1]) {
    const half = place(glasses, new THREE.Group(), [0, 0, 0]);
    half.scale.x = side;
    place(half, new THREE.Mesh(frame, acetate), [0, 0, 0]).castShadow = true;
    const pane = place(
      half,
      new THREE.Mesh(side === 1 ? lens : opposite, glass),
      [-0.02, 0, 0.033],
    );
    pane.scale.set(1.054, 1.087, 1);
    pane.castShadow = true;
    box(half, [0.042, 0.018, 0.01], [0.669, 0.135, 0.063], hinge, 0.004);
    wire(
      half,
      [
        [0.67, 0.138, 0],
        [0.717, 0.122, -0.143],
        [0.622, 0.074, -0.34],
        [0.12, 0.076, -0.37],
        [-0.405, 0.06, -0.36],
      ],
      0.021,
      acetate,
    );
  }
  wire(
    glasses,
    [
      [-0.065, 0.088, 0.023],
      [0, 0.109, 0.034],
      [0.065, 0.088, 0.023],
    ],
    0.03,
    acetate,
  );
}

function magazines(root: THREE.Group) {
  const books = place(root, new THREE.Group(), [-4.02, 0, 1.74]);
  books.name = "books";
  const paper = paint(512, 128, (ctx) => {
    ctx.fillStyle = "#a99273";
    ctx.fillRect(0, 0, 512, 128);
    const random = randomSequence(4);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = i % 2 ? "#ead9b570" : "#29170970";
      ctx.fillRect(0, random() * 128, 512, 1.5);
    }
  });
  const pages = new THREE.MeshStandardMaterial({ map: paper, roughness: 0.92 });
  const issues = [
    ["PC Review", "#261a17", "#ffae3d", -0.275],
    ["BYTE", "#192231", "#f8dd94", -0.125],
    ["COMPUTE!", "#a4aea4", "#272328", -0.34],
  ] as const;
  for (const [i, [title, bg, ink, angle]] of issues.entries()) {
    const issue = place(books, new THREE.Group(), [
      i === 0 ? -0.04 : 0,
      0.071 + i * 0.142,
      i === 1 ? 0.051 : 0,
    ]);
    issue.rotation.y = angle;
    const cover = surface(bg, 0.49);
    box(issue, [1.893, 0.119, 1.138], [0, 0, 0], pages, 0.012);
    box(issue, [1.932, 0.019, 1.177], [0, 0.061, 0], cover, 0.008);
    box(issue, [1.932, 0.019, 1.177], [0, -0.061, 0], cover, 0.008);
    const spine = paint(768, 56, (ctx) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 768, 56);
      ctx.fillStyle = ink;
      ctx.font = "900 42px Arial";
      ctx.fillText(title, 161, 43, 203);
      ctx.font = "bold 26px monospace";
      ctx.fillText(
        ["PC GRAPHICS", "THE UNIX ISSUE", "ARCADE SPECIAL"][i]!,
        393,
        39,
        185,
      );
      ctx.fillText(["APR 1988", "MAY 1988", "JUN 1988"][i]!, 610, 39);
      for (let j = 0; j < 3; j++) {
        ctx.fillStyle = ["#e43d25", "#e38539", "#dda94e"][j]!;
        ctx.fillRect(92 + j * 13, 8, 10, 40);
      }
    });
    face(
      issue,
      1.928,
      0.14,
      [0, 0, 0.589],
      new THREE.MeshStandardMaterial({ map: spine }),
    );
    if (i !== 2) continue;
    const art = paint(768, 464, (ctx) => {
      ctx.fillStyle = "#8699a8";
      ctx.fillRect(0, 0, 768, 464);
      for (let j = 0; j < 14; j++) {
        ctx.fillStyle = j % 2 ? "#ec9b52" : "#eac277";
        ctx.fillRect(178 + j * 32, 335 - j * 14, 30, 150 + j * 14);
      }
      ctx.fillStyle = "#19364d";
      ctx.font = "900 116px Arial";
      ctx.fillText(title, 14, 111);
      ctx.font = "bold 26px Arial";
      ctx.fillText("GAMES AND GRAPHICS", 25, 157);
      ctx.font = "bold 22px monospace";
      ctx.fillText("SPECIAL ISSUE   •   JUNE 1988", 22, 439);
    });
    face(
      issue,
      1.918,
      1.165,
      [0, 0.0715, 0],
      new THREE.MeshStandardMaterial({ map: art }),
    ).rotation.x = -Math.PI / 2;
  }
  const shade = contactShade();
  const coverShadow = place(books, new THREE.Group(), [0.12, 0.425, 0.058]);
  coverShadow.rotation.y = 0.686;
  shade(coverShadow, 0, 0, 2.05, 0.79);
  shades(books, 0.426);
}

export function createClutter() {
  const group = new THREE.Group();
  puzzle(group);
  barrelCactus(group);
  magazines(group);
  return group;
}
