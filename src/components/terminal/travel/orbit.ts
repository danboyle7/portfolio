import { type Brush, layer, oval, sequence, shape, stops } from "./art";
const pi = Math.PI;

function flare(c: Brush, x: number, y: number, radius: number, color: string) {
  oval(
    c,
    stops(
      c.createRadialGradient(x, y, 0, x, y, radius),
      color,
      color.slice(0, 7) + "00",
    ),
    x,
    y,
    radius,
  );
}

// In the tilted equatorial plane, the nearer half of the rings occludes
// the atmosphere. Two broad divisions split the belts into thinner bands.
function giant(c: Brush, random: () => number) {
  c.save();
  c.translate(-32, -195);
  c.rotate(-0.37);
  flare(c, -72, -97, 356, "#32fff5cf");
  flare(c, 136, 56, 280, "#ff7594d9");
  const ice = stops(
    c.createLinearGradient(-480, 0, 480, 0),
    "#ffe0ba",
    "#6ffffa",
    "#a0a3ff",
    "#ff88bc",
    "#fff4c6",
  );
  function rings(angle: number) {
    for (let r = 278; r <= 488; r += 2) {
      if ((r > 352 && r < 366) || (r > 424 && r < 450) || (r > 454 && r < 485))
        continue;
      c.globalAlpha = (r < 308 ? 0.22 : 0.84) * (0.22 + 0.93 * random());
      c.strokeStyle = r % 14 === 0 ? "#fff5da" : ice;
      c.lineWidth = r === 350 || r === 424 ? 3 : 0.8;
      c.beginPath();
      c.ellipse(0, 0, r, r * 0.216, 0, angle, angle + pi);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  rings(pi);
  oval(c, ice, 0, 0, 203);
  oval(
    c,
    stops(
      c.createLinearGradient(0, -200, 0, 200),
      "#b8ffff",
      "#25e4ee",
      "#4375d2",
      "#8658bd",
      "#f280aa",
      "#ffcc94",
    ),
    0,
    0,
    200,
  );
  c.save();
  c.clip();
  for (let i = 0; i < 120; i++) {
    const y = random() * 400 - 212,
      h = random() ** 3 * 23 + 1,
      bend = 35 + random() * 6;
    const tone = ["#d8fffc44", "#131d7029", "#4463c24d", "#ffb9de38"][i % 4]!;
    shape(
      c,
      tone,
      `M-210 ${y} Q0 ${y + bend * 2} 210 ${y} Q0 ${y + bend * 2 + h} -210 ${y + h * 0.3}`,
    );
  }
  oval(c, "#d5ffff5e", -116, -39, 36, 6);
  oval(c, "#2f76b0", -112, -39, 24, 4);
  oval(
    c,
    stops(
      c.createRadialGradient(73, 62, 28, 73, 62, 291),
      "#15103efb",
      "#201858f4",
      "#212b6dd6",
      "#15266340",
      "#acfff900",
    ),
    0,
    0,
    202,
  );
  c.restore();
  rings(0);
  c.restore();
}

function vista(random: () => number) {
  const c = layer(2080, 920);
  c.translate(1040, 460);
  c.scale(0.8, 0.8);
  const sky = stops(
    c.createLinearGradient(0, -550, 0, 295),
    "#060c30",
    "#17235a",
    "#633f9d",
    "#ed6898",
    "#ffcea9",
    "#7255ad",
  );
  c.fillStyle = sky;
  c.fillRect(-1300, -575, 2600, 1150);
  flare(c, -530, -115, 620, "#1fb9d4bd");
  flare(c, 460, -44, 570, "#ff4384b2");
  for (let i = 0; i < 1350; i++) {
    const x = random() * 2600 - 1300,
      y = random() * 600 - 575;
    c.fillStyle = i % 3 ? "#b8f4ff4e" : "#fff3dfb5";
    c.fillRect(x, y, random() * 1.5 + 0.7, 1.5);
    if (i % 48 === 0) {
      c.fillRect(x - 5, y, 11, 1);
      c.fillRect(x, y - 5, 1, 12);
      flare(c, x, y, 13, "#ccffff80");
    }
  }
  for (const [x, y, r] of [
    [-301, -335, 25],
    [245, -103, 48],
    [319, -112, 10],
  ] as const) {
    oval(
      c,
      stops(
        c.createRadialGradient(
          x + r * 0.44,
          y + r * 0.36,
          0.2 * r,
          x + r * 0.44,
          y + r * 0.36,
          r * 1.56,
        ),
        "#3d296c",
        "#a55698",
        "#ffe4b6",
      ),
      x,
      y,
      r,
    );
  }
  giant(c, random);
  // Clouds catch the last sunlight in long, broken horizontal planes.
  for (let i = 0; i < 68; i++) {
    const x = random() * 2600 - 1300,
      y = random() * 388 - 282 + 180 * Math.exp((-x * x) / 150000);
    c.save();
    c.translate(x, y);
    c.scale((0.3 + random()) * (x < 0 ? 1 : -1), 0.3 + random());
    shape(
      c,
      i % 3 ? "#ffe9d133" : "#ffc1ce45",
      "M-370 10Q-116 6 -56 -9Q-10 -23 16 -13Q50 -38 109 -24L167 -19Q95 -18 49 -7L170 -6Q102 3 -370 10",
    );
    c.restore();
  }
  for (let row = 0; row < 4; row++) {
    const y = 140 + row * 112;
    c.fillStyle = ["#bb6090", "#985399", "#634698", "#393483"][row]!;
    for (let x = -1300; x < 1300; x += 8 + row * 4 + random() * 12) {
      const h = (30 + random() ** 3 * 135) * (1 + row * 0.38);
      const w = 12 + random() * (18 + row * 8);
      c.fillRect(x, y - h, w, h + 150);
      c.fillRect(x + w * 0.23, y - h - 12, w * 0.54, 16);
      c.fillRect(x + w * 0.44, y - h * 1.24 - 11, 2, h * 0.28 + 12);
    }
    c.fillStyle = stops(
      c.createLinearGradient(0, y - 95, 0, y + 46),
      "#ef94b000",
      ["#ffc4ac", "#ec94bc", "#ba7ebc", "#8060af"][row]!,
    );
    c.fillRect(-1300, y - 95, 2600, 248);
    for (let i = 0; i < 30; i++) {
      c.save();
      c.translate(random() * 2680 - 1340, y + random() * 54 - 68);
      c.scale(random() + 0.5, random() + 0.38);
      shape(
        c,
        "#ffdbb344",
        "M-210 21 Q-21 2 1 -9 Q25 -18 38 -12 Q71 -49 128 -25 Q165 -28 189 -6 L248 7 Q4 2 -210 21",
      );
      c.restore();
    }
  }
  return c.canvas;
}

// Glass fins, needle masts and illuminated observation decks. Render each
// silhouette once so flying past the windows costs one sprite per tower.
function spires(random: () => number) {
  const c = layer(4 * 216, 988);
  for (let i = 0; i < 4; i++) {
    const light = i % 2 ? "#ffa095" : "#56f6ff";
    c.save();
    c.translate(108 + i * 216, 11);
    shape(
      c,
      "#091338",
      "M-3 109L0 0L3 102L17 167L24 272L47 424L47 980H-47V424L-20 217L-13 153Z",
    );
    shape(c, "#2d3675", "M-2 64L-22 256L-43 449L-38 880L-17 492Z");
    shape(c, "#142459", "M5 100L23 335L33 938H6Z");
    shape(c, "#ff9aa4", "M-3 77L-26 319L-22 323Z");
    c.fillStyle = light;
    c.fillRect(-2, 91, 3, 364);
    for (let side = -1; side <= 1; side += 2) {
      c.save();
      c.scale(side, 1);
      c.translate(0, side > 0 ? i * 31 : 0);
      shape(c, "#080e30", "M38 231L47 305L69 381L69 980H25V345Z");
      shape(
        c,
        side > 0 ? "#2c2d66" : "#454581",
        "M38 231L38 693L23 797L26 339Z",
      );
      c.fillStyle = light;
      c.fillRect(37, 260, 2, 411);
      for (let j = 0; j < 110; j++) {
        const y = 316 + j * 6;
        c.fillStyle = random() > 0.82 ? light : "#344374";
        c.fillRect(7, y, 6 + random() * 15, 2);
        c.fillStyle = random() > 0.73 ? "#ffe3b1" : "#293969";
        c.fillRect(44, y + 62, 16, 2);
      }
      c.restore();
    }
    for (const y of [[161, 193, 452], [357], [171, 281], [493]][i]!) {
      const r = i === 0 || i === 2 ? 42 + random() * 44 : 16 + random() * 18;
      const steel = stops(
        c.createLinearGradient(-r, 0, r, 0),
        "#7c6ca5",
        "#272b5f",
        "#080d32",
        "#221d4d",
      );
      shape(c, steel, `M${-r} ${y}h${2 * r}L19 ${y + 56}h-38Z`);
      oval(c, "#22639a", 0, y + 11, r * 0.82, 13);
      oval(c, light, 0, y + 6, r * 0.93, 13);
      oval(c, "#141338", 0, y, r, 15);
      oval(c, "#a59aca", 0, y - 5, r, 13);
      oval(c, "#333776", 0, y - 6, r * 0.96, 11);
      oval(c, "#161945", 0, y - 10, r * 0.65, 9);
      oval(c, light, 0, y - 10, r * 0.45, 3);
      shape(c, "#101637", `M-9 ${y - 10}l5 -29h8l6 29Z`);
      for (let j = -9; j <= 9; j++) {
        c.fillStyle = j % 5 ? "#fff1c8" : light;
        c.fillRect((r * j) / 10 - 2, y + 11 - 7 * Math.pow(j / 10, 2), 4, 3);
      }
    }
    if (i % 2) {
      shape(
        c,
        "#091338",
        "M-52 628L-36 150L-26 72L-18 355L28 239L35 106L51 432L23 813Z",
      );
      shape(c, "#544885", "M-26 72L-18 355L-32 555Z");
      shape(c, "#31437b", "M36 102L41 421L6 607L23 287Z");
      shape(c, "#5cffe8", "M-31 172L-32 485L-45 572ZM35 161L29 410L19 438Z");
      shape(c, "#ff869c", "M-4 169L-2 619L-9 660ZM57 413L65 645L60 707Z");
      c.fillStyle = "#a7f5ff";
      for (let i = 0; i < 47; i++) c.fillRect(-26, 292 + i * 6, 8, 2);
    }
    flare(c, 0, 0, 11, "#ff4898");
    oval(c, "#fff4cf", 0, 0, 2.5);
    c.restore();
  }
  c.globalCompositeOperation = "destination-in";
  c.fillStyle = stops(c.createLinearGradient(0, 692, 0, 948), "#fff", "#fff0");
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  return c.canvas;
}

function shuttle(c: Brush, t: number, offset: number, size: number) {
  const u = t - 0.515 + offset;
  c.save();
  c.translate(
    (920 * u) / (1 - u * 0.53),
    129 - 93 * u - 940 * u * u + offset * 690,
  );
  // Follow the tangent of the projected flight path as the formation banks.
  c.rotate(Math.atan(((-93 - 1880 * u) * (1 - u * 0.53) ** 2) / 920));
  const scale = size / (1.12 - u * 1.06);
  c.scale(scale, scale);
  const plasma = stops(
    c.createLinearGradient(-465, 0, -35, 0),
    "#00e5ff00",
    "#0cfbff78",
    "#ecffff",
  );
  for (const y of [-6, 13]) {
    c.save();
    c.translate(-85, y);
    shape(c, plasma, "M0 -6 Q-169 -2 -496 -85 Q-164 5 0 6Z");
    flare(c, -12, 0, 25, "#55fcff");
    c.restore();
  }
  c.scale(1, 0.88 + 0.23 * Math.sin(t * 9 - 2));
  shape(c, "#101338", "M-84 -17L-12 -12L30 -10L116 2L55 13L-66 20L-85 10Z");
  shape(
    c,
    "#ffc3aa",
    "M-74 -13L-106 -56L-77 -49L-6 -10L29 -6L116 2L48 7L-67 3Z",
  );
  shape(c, "#fa464d", "M-74 -13L-106 -56L-90 -52L-45 -12ZM-53 -8L75 2L-54 0Z");
  shape(
    c,
    "#fff5d3",
    "M-20 -10L14 -10L100 1L28 -3ZM-90 -47L-78 -44L-27 -13L-36 -13Z",
  );
  shape(c, "#233c6c", "M0 -7Q30 -34 63 -1Z");
  shape(c, "#67fff2", "M22 -15Q45 -21 63 -1L54 -2Z");
  shape(c, "#081433", "M-75 2L-20 -2L72 5L-32 18L-80 19Z");
  shape(c, "#8db4de", "M-18 1L49 4L-68 55L-103 56Z");
  shape(c, "#fff0cc", "M-21 1L19 1L-92 53L-103 56Z");
  shape(c, "#eb455a", "M-91 49L-43 44L-68 55L-103 56Z");
  shape(c, "#212047", "M-87 11L-12 5L5 9L-50 22L-82 22Z");
  shape(c, "#426190", "M-78 12L-34 8L-13 9L-66 16Z");
  shape(c, "#ffe3af", "M-83 11L-36 6L-53 10Z");
  oval(c, "#9bffff", -84, 16, 4, 6);
  oval(c, "#c8ffff", -84, -6, 4, 9);
  c.restore();
}

export function orbit() {
  const random = sequence(1977);
  const sky = vista(random),
    towers = spires(random);
  // Anchors in camera space, from back to front. Height increases downwards.
  // Each row gives the spire tip (x, y, depth), its scale and atlas index.
  const city = [
    [175, -210, 3.8, 0.84, 2],
    [-413, -385, 3.45, 1.6, 1],
    [-95, -82, 3, 0.9, 0],
    [310, -255, 2.74, 1.32, 1],
    [-425, -162, 2.51, 1.32, 3],
    [583, -668, 2.38, 1.43, 2],
    [-255, -329, 2.27, 1.25, 2],
    [130, -94, 2.14, 0.9, 0],
    [342, -229, 1.94, 1.12, 1],
    [-557, -586, 1.8, 1.5, 0],
    [-237, -103, 1.63, 1.11, 3],
    [263, -96, 1.52, 1.3, 2],
    [492, -374, 1.42, 1.62, 1],
    [-405, -184, 1.32, 1.64, 2],
    [244, -182, 1.14, 1.04, 0],
    [-238, -254, 1, 1.05, 3],
    [231, -135, 0.87, 1.03, 2],
    [-253, -259, 0.74, 1.1, 1],
    [231, -390, 0.61, 1.5, 3],
    [-216, -153, 0.5, 1.1, 0],
  ] as const;
  return (c: Brush, t: number) => {
    c.save();
    c.drawImage(
      sky,
      -1300 - 42 * t,
      -575 - 29 * t,
      2600 + 120 * t,
      1150 + 60 * t,
    );
    for (const [i, [x, y, z, s, index]] of city.entries()) {
      // Two wind-swept cloud banks run between groups of towers.
      if (i === 8 || i === 13) {
        c.save();
        c.globalAlpha = 1;
        c.translate(0, i === 8 ? 211 : 382);
        c.scale(i === 8 ? 1 : -1.2, i === 8 ? 0.85 : 1);
        const fog = stops(
          c.createLinearGradient(0, -210, 0, 225),
          "#d373dc00",
          "#a480dd73",
          "#3a3375",
        );
        c.fillStyle = fog;
        c.fillRect(-1300, -210, 2600, 630);
        c.translate(63 * t, 33 * t);
        for (let j = -3; j <= 3; j++) {
          c.save();
          c.translate(j * 513, 22 * Math.sin(3 * j + i));
          c.scale(1 + 0.22 * Math.cos(j), 0.8 + 0.3 * Math.sin(i + j));
          shape(
            c,
            "#f8a9cf63",
            "M-349 84Q-180 61 -129 29Q-117 14 -98 14Q-72 -33 -11 -20Q72 -112 141 -55Q164 -51 177 -17Q264 -29 317 19L402 47Q71 22 -349 84",
          );
          shape(
            c,
            "#7158a5c2",
            "M-217 87Q-76 61 -108 35Q-38 -18 -8 1Q56 -74 74 -45Q164 -50 160 4Q231 -15 283 56Q119 34 -217 87",
          );
          c.restore();
        }
        c.restore();
      }
      if (i === 17) {
        c.globalAlpha = 1;
        shuttle(c, t, -0.13, 0.6);
        shuttle(c, t, 0.12, 0.43);
        shuttle(c, t, 0, 1.46);
      }
      const depth = z - t;
      if (depth <= 0 || Math.abs(x) - 110 * s > 1250 * depth) continue;
      c.globalAlpha = Math.min(1, 1.24 - depth * 0.21);
      c.drawImage(
        towers,
        index * 216,
        0,
        216,
        988,
        (x - 108 * s) / depth,
        94 + y / depth,
        (216 * s) / depth,
        (988 * s) / depth,
      );
    }
    c.restore();
  };
}
