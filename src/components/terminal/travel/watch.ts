import * as THREE from "three";
import { layer, oval, sequence, stops } from "./art";

const tau = Math.PI * 2;
const dialRadius = 0.87;
const apertureY = -0.295;

function engraving(back = false) {
  const c = layer(back ? 512 : 1024, back ? 512 : 1024);
  const scale = c.canvas.width / 1024;
  c.scale(scale, scale);
  c.translate(512, 512);
  const ink = "#221e24";
  const shade = c.createRadialGradient(0, 0, 320, 0, 0, 512);
  c.fillStyle = back
    ? stops(shade, "#dea853", "#fdcf7a", "#aa5d1b")
    : stops(shade, "#fff5df", "#fff7e5", "#fff3da", "#ffe8c5", "#967553");
  c.fillRect(-512, -512, 1024, 1024);

  function ring(r: number, weight: number, color: string) {
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.lineWidth = weight;
    c.strokeStyle = color;
    c.stroke();
  }

  // Guilloché rosettes, faint under the enamel and deeply cut into the back.
  c.save();
  c.strokeStyle = back ? "#683b17a8" : "#b5834826";
  c.lineWidth = back ? 2 : 1.3;
  const radius = back ? 466 : 298;
  for (let i = 0; i < 120; i++) {
    c.beginPath();
    c.ellipse(0, -radius * 0.43, radius * 0.14, radius * 0.57, 0, 0, tau);
    c.stroke();
    c.rotate(tau / 120);
  }
  c.restore();
  ring(radius, 5, "#83521e");
  ring(radius + 8, 2, "#b28240");

  if (back) {
    for (const r of [126, 143, 156, 487]) ring(r, 6, "#713c17");
    for (let i = 0; i < 16; i++) {
      c.fillStyle = i % 2 ? "#694127" : "#fff1ab";
      c.beginPath();
      c.moveTo(0, -108);
      c.lineTo(20, -28);
      c.lineTo(0, 0);
      c.fill();
      c.rotate(tau / 16);
    }
  } else {
    const hours = "XII I II III IIII V VI VII VIII IX X XI".split(" ");
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = ink;
    c.font = 'bold 59px "Times New Roman", Georgia, serif';
    c.fillText("CHRONOS", 0, -161);
    c.font = 'italic 36px "Times New Roman", Georgia, serif';
    c.fillText("Nº 147", 0, -106);
    c.font = 'bold 136px "Times New Roman", Georgia, serif';
    ring(452, 2, ink);
    ring(485, 3, ink);
    for (let i = 0; i < 60; i++) {
      c.fillStyle = ink;
      c.fillRect(-2, -485, 4, 33);
      if (i % 5 === 0) {
        oval(c, ink, 0, -469, 11);
        oval(c, "#dca851", 0, -469, 4);
        c.fillStyle = i === 0 ? "#952322" : ink;
        c.fillText(hours[i / 5]!, 0, -371, 139);
      }
      c.rotate(tau / 60);
    }
    const random = sequence(275);
    c.fillStyle = "#803e1233";
    for (let i = 0; i < 2300; i++)
      c.fillRect(random() * 1024 - 512, random() * 1024 - 512, 1 + random(), 2);
  }

  const map = new THREE.CanvasTexture(c.canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Circular profiles run from the case back to the polished lip of the bezel.
function turn(profile: [number, number][], flutes = 0, depth = 0) {
  const geometry = new THREE.LatheGeometry(
    profile.map(([r, z]) => new THREE.Vector2(r, z)),
    flutes ? flutes * 4 : 128,
  );
  if (flutes) {
    const points = geometry.getAttribute("position");
    for (let i = 0; i < points.count; i++) {
      const k =
        1 - depth * (1 - Math.cos((tau / 4) * Math.floor(i / profile.length)));
      points.setX(i, points.getX(i) * k);
      points.setZ(i, points.getZ(i) * k);
    }
    geometry.computeVertexNormals();
  }
  return geometry;
}

function dial() {
  const face = new THREE.Shape();
  face.absarc(0, 0, dialRadius, 0, tau, false);
  const hole = new THREE.Path();
  hole.absarc(0, apertureY, 0.19, 0, tau, true);
  face.holes.push(hole);
  const geo = new THREE.ShapeGeometry(face, 64);
  const uv = geo.getAttribute("uv");
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      0.5 + uv.getX(i) / (2 * dialRadius),
      0.5 + uv.getY(i) / (2 * dialRadius),
    );
  return geo;
}

function wheel(radius: number, teeth: number) {
  const rim = new THREE.Shape();
  for (let i = 0; i < teeth * 4; i++) {
    const r = i % 4 < 2 ? radius : radius - 0.009;
    const a = (i * tau) / (teeth * 4);
    const x = r * Math.cos(a),
      y = r * Math.sin(a);
    if (i === 0) rim.moveTo(x, y);
    else rim.lineTo(x, y);
  }
  for (let i = 0; i < 5; i++) {
    const slot = new THREE.Path();
    const a = (i * tau) / 5;
    slot.absarc(0, 0, radius - 0.02, a + 0.075, a + tau / 5 - 0.075, false);
    slot.absarc(0, 0, 0.022, a + tau / 5 - 0.24, a + 0.24, true);
    rim.holes.push(slot);
  }
  return new THREE.ExtrudeGeometry(rim, {
    depth: 0.01,
    bevelEnabled: false,
    curveSegments: 8,
  });
}

// Blued hands with a pierced circular eye, a tapered point and a counterpoise.
function hand(length: number, r: number) {
  const stem = r * 0.34;
  const eye = length * 0.71;
  const outline = new THREE.Shape();
  outline.moveTo(0, length);
  outline.lineTo(stem, eye + r);
  outline.bezierCurveTo(
    1.45 * r,
    eye + r * 0.6,
    r * 1.45,
    eye - r * 0.6,
    stem,
    eye - r,
  );
  outline.lineTo(stem, 0);
  outline.quadraticCurveTo(r, -0.08, 0, -0.14);
  outline.quadraticCurveTo(-r, -0.08, -stem, 0);
  outline.lineTo(-stem, eye - r);
  outline.bezierCurveTo(
    -1.45 * r,
    eye - r * 0.6,
    -1.45 * r,
    eye + r * 0.6,
    -stem,
    eye + r,
  );
  const cut = new THREE.Path();
  cut.absarc(0, eye, r * 0.61, 0, tau, false);
  outline.holes.push(cut);
  return new THREE.ExtrudeGeometry(outline, {
    depth: 0.006,
    bevelSegments: 1,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    curveSegments: 8,
  });
}

export function pocketWatch() {
  const group = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({
    color: 0xf3b955,
    roughness: 0.24,
    metalness: 0.78,
  });
  const bronze = new THREE.MeshStandardMaterial({
    color: 0xac6429,
    roughness: 0.32,
    metalness: 0.68,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0x0c203d,
    roughness: 0.32,
    metalness: 0.4,
  });
  const ruby = new THREE.MeshStandardMaterial({
    color: 0xc32024,
    roughness: 0.26,
    metalness: 0.34,
  });
  function add(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    z = 0,
    x = 0,
    y = 0,
  ) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }

  const profile: [number, number][] = [
    [0.8, -0.149],
    [0.84, -0.149],
    [0.86, -0.155],
    [0.876, -0.151],
    [0.88, -0.144],
    [0.938, -0.126],
    [0.96, -0.1],
    [0.967, -0.083],
    [0.947, -0.077],
    [0.988, -0.065],
    [0.996, -0.047],
    [0.985, -0.04],
    [0.985, 0.04],
    [0.996, 0.047],
    [0.988, 0.065],
    [0.957, 0.08],
    [0.938, 0.079],
    [0.946, 0.105],
    [0.926, 0.134],
    [0.895, 0.15],
    [0.878, 0.142],
    [0.868, 0.121],
    [0.86, 0.114],
    [0.85, 0.126],
    [0.839, 0.116],
    [0.839, 0.06],
  ];
  add(turn(profile).rotateX(Math.PI / 2), gold);
  add(
    turn(
      [
        [0.99, -0.05],
        [1, -0.04],
        [1, 0.04],
        [0.99, 0.05],
      ],
      128,
      0.006,
    ).rotateX(Math.PI / 2),
    bronze,
  );
  const cover = engraving(true);
  add(
    new THREE.CircleGeometry(0.82, 96).rotateY(Math.PI),
    new THREE.MeshStandardMaterial({
      map: cover,
      bumpMap: cover,
      bumpScale: 0.004,
      roughness: 0.36,
      metalness: 0.63,
    }),
    -0.15,
  );

  // Scalloped onion crown between the ends of an oval suspension bow.
  add(
    turn([
      [0.092, 0.956],
      [0.11, 1.01],
      [0.098, 1.039],
      [0.071, 1.05],
      [0.071, 1.109],
      [0.087, 1.123],
      [0.061, 1.15],
    ]),
    gold,
  );
  add(
    turn(
      [
        [0.065, 1.108],
        [0.108, 1.131],
        [0.125, 1.174],
        [0.115, 1.21],
        [0.082, 1.233],
        [0.037, 1.239],
        [0, 1.24],
      ],
      28,
      0.045,
    ),
    gold,
  );
  add(
    new THREE.TorusGeometry(0.211, 0.026, 12, 56).scale(1, 0.94, 1),
    gold,
    0,
    0,
    1.278,
  );
  add(
    new THREE.CylinderGeometry(0.032, 0.032, 0.25, 24).rotateZ(Math.PI / 2),
    bronze,
    0,
    0,
    1.073,
  );

  const enamel = engraving();
  add(
    dial(),
    new THREE.MeshStandardMaterial({
      map: enamel,
      emissiveMap: enamel,
      emissive: 0x756d5b,
      roughness: 0.46,
    }),
    0.083,
  );
  add(
    turn([
      [0.205, 0.076],
      [0.207, 0.085],
      [0.2, 0.093],
      [0.189, 0.085],
      [0.188, 0.005],
    ]).rotateX(Math.PI / 2),
    gold,
    0,
    0,
    apertureY,
  );
  add(new THREE.CircleGeometry(0.194, 56), steel, 0.006, 0, apertureY);

  // A real opening reveals the train below the enamel, with a raised
  // hairspring and garnet pivots. Each wheel turns around its own arbor.
  const train = [
    [-0.055, -0.329, 0.12, 36],
    [0.099, -0.212, 0.084, 25],
    [0.137, -0.348, 0.066, 20],
  ] as const;
  const bearings = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.016, 0.005, 6, 20),
    gold,
    train.length,
  );
  const stones = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.012, 10, 6),
    ruby,
    train.length,
  );
  group.add(bearings, stones);
  const wheels = train.map(([x, y, r, n], i) => {
    const at = new THREE.Matrix4().makeTranslation(x, y, 0.062);
    bearings.setMatrixAt(i, at);
    stones.setMatrixAt(i, at);
    return add(wheel(r, n), i === 1 ? bronze : gold, 0.026 + 0.006 * i, x, y);
  });
  const spiral = new THREE.CatmullRomCurve3(
    Array.from({ length: 70 }, (_, i) => {
      const r = 0.021 + 0.00095 * i,
        a = i * 0.42;
      return new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), 0);
    }),
  );
  add(
    new THREE.TubeGeometry(spiral, 110, 0.0022, 4),
    steel,
    0.051,
    train[0][0],
    train[0][1],
  );

  const hour = add(hand(0.53, 0.048), steel, 0.098);
  const minute = add(hand(0.762, 0.039), steel, 0.112);
  const second = add(
    new THREE.BoxGeometry(0.011, 1.008, 0.005).translate(0, 0.307, 0),
    ruby,
    0.13,
  );
  const shade = new THREE.MeshBasicMaterial({
    color: 0x361e08,
    transparent: true,
    depthWrite: false,
    opacity: 0.19,
  });
  for (const needle of [hour, minute]) {
    const shadow = new THREE.Mesh(needle.geometry, shade);
    shadow.scale.z = 0.01;
    shadow.position.set(0.009, -0.008, 0.085 - needle.position.z);
    needle.add(shadow);
  }
  add(
    new THREE.CylinderGeometry(0.048, 0.055, 0.042, 40).rotateX(Math.PI / 2),
    gold,
    0.125,
  );
  add(new THREE.SphereGeometry(0.029, 24, 12).scale(1, 1, 0.5), ruby, 0.146);
  // The convex crystal catches a reflection of the outside of the bend
  // that moves across the enamel independently of the hands.
  const glass = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 incident, normalEye;
      void main() {
        vec4 p = modelViewMatrix*vec4(position,1.);
        incident = p.xyz;
        normalEye = normalMatrix*normal;
        gl_Position = projectionMatrix*p;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 incident, normalEye;
      void main() {
        vec3 n = normalize(normalEye), eye = normalize(incident);
        vec3 ray = reflect(eye,n);
        float grazing = pow(max(0.,1.+dot(n,eye)), 3.);
        float band = abs(ray.y - .35*ray.x - .54);
        float highlight = .26*exp(-band*14.) + .09*exp(-abs(band-.12)*50.);
        gl_FragColor = vec4(vec3(.54,.79,1.)*(grazing+highlight),1.);
      }
    `,
  });
  add(
    turn([
      [0.85, 0.119],
      [0.825, 0.142],
      [0.76, 0.157],
      [0.58, 0.182],
      [0.28, 0.204],
      [0, 0.21],
    ]).rotateX(Math.PI / 2),
    glass,
  );
  return {
    group,
    wind: (t: number) => {
      hour.rotation.z = 0.92 - t * 0.39;
      minute.rotation.z = -1.4 - t * 4.68;
      second.rotation.z = -t * 15;
      wheels.forEach((gear, i) => {
        const ratio = train[0][3] / train[i]![3];
        gear.rotation.z = (i % 2 ? -1 : 1) * t * 2 * ratio;
      });
    },
  };
}
