import { type Brush, layer, oval, sequence, shape, stops } from "./art";
const { sin, cos, PI } = Math;

// A compound fern frond. Paired leaflets follow the curve of the central rib.
function fern(
  c: Brush,
  x: number,
  y: number,
  size: number,
  angle: number,
  color: string,
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(size, size);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-4, 0);
  c.quadraticCurveTo(-4, -146, 61, -203);
  c.quadraticCurveTo(4, -142, 4, 0);
  c.fill();
  c.beginPath();
  for (let i = 1; i < 16; i++) {
    const k = i / 16,
      a = k * k * 61,
      b = k * (81 * k - 284);
    const length = 21 + 38 * sin(PI * k);
    for (const side of [-1, 1]) {
      const dx = (side * (1 - 0.25 * k) + k * 0.45) * length;
      const dy = (side * 0.67 * k - 0.57) * length;
      c.moveTo(a - side, b - 3);
      c.quadraticCurveTo(a + dx * 0.52, b + dy * 0.62 - 10, a + dx, b + dy + 5);
      c.quadraticCurveTo(a + dx * 0.56, b + dy * 0.55 + 3, a - side, b + 9);
    }
  }
  c.fill();
  c.restore();
}

function centered(width: number, height: number, paint: (c: Brush) => void) {
  const c = layer(width, height);
  c.translate(width / 2, height / 2);
  paint(c);
  return c.canvas;
}

// The valley is printed in receding bands of warm haze, reflected light and jungle.
function valley(c: Brush) {
  const random = sequence(329);
  const sky = stops(
    c.createLinearGradient(0, -550, 0, 330),
    "#62344c",
    "#e96850",
    "#ffac60",
    "#ffde87",
    "#fff5c3",
  );
  c.fillStyle = sky;
  c.fillRect(-1250, -550, 2500, 1100);
  oval(
    c,
    stops(
      c.createRadialGradient(35, -89, 160, 35, -89, 720),
      "#ffed85",
      "#ffaf4600",
    ),
    35,
    -89,
    720,
  );
  oval(
    c,
    stops(
      c.createLinearGradient(0, -314, 0, 70),
      "#fffdd2",
      "#fff7b0",
      "#ffce63",
    ),
    35,
    -89,
    226,
  );
  for (let i = 0; i < 96; i++) {
    const x = random() * 2200 - 1100,
      y = random() * 440 - 287;
    const w = random() * 350 + 20;
    c.fillStyle = i % 2 ? "#ffefac38" : "#ffbd7945";
    c.beginPath();
    c.ellipse(x, y, w, random() * 5, 0.014, 0, 2 * PI);
    c.fill();
  }
  // Basalt striations and incandescent fissures on the caldera.
  shape(
    c,
    "#ba5351",
    "M-70 144L146 36 197 -1 233 -24 292 -94 337 -97 366 -61 404 -41 460 7 749 115 0 226Z",
  );
  shape(
    c,
    "#813b4a",
    "M303 -90L337 -97 366 -61 404 -41 460 7 749 115 417 68 349 -4 320 -54 344 8 285 52Z",
  );
  shape(
    c,
    "#f3764b",
    "M249 -17L292 -94 324 -94 295 -59 309 -84Z M95 91L274 -60 210 20Z M332 -97L352 -37 369 -32 424 25 376 -19 350 -24Z",
  );
  shape(
    c,
    "#ffc15e",
    "M284 -84L293 -96 337 -97 349 -78 334 -87 328 -93 305 -85 280 -44 291 -75Z",
  );
  for (let row = 0; row < 3; row++) {
    const color = ["#d4775a", "#ab5b54", "#754151"][row]!;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-1250, 550);
    for (let x = -1250; x <= 1250; x += 8) {
      const y =
        105 +
        47 * row -
        Math.min(200, Math.abs(x - 80) * 0.22) +
        49 * sin(x * 0.013 + row) +
        9 * sin(x * 0.053) +
        13 * random();
      c.lineTo(x, y);
    }
    c.lineTo(1250, 550);
    c.fill();
  }
  c.fillStyle = stops(
    c.createLinearGradient(0, 65, 0, 255),
    "#ffcc7900",
    "#ffbf74",
  );
  c.fillRect(-1250, 65, 2500, 485);
  for (let i = 0; i < 480; i++) {
    c.fillStyle = i % 3 ? "#fff5a9a6" : "#ff956777";
    c.fillRect(
      80 + (random() - 0.5) * 530,
      171 + random() * 200,
      random() * 120,
      1 + random() * 3,
    );
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    shape(
      c,
      "#604151",
      "M-50 201L286 167 438 61 564 26 712 -87 1250 -47 1250 460 364 296 91 271 216 231Z",
    );
    shape(
      c,
      "#2c3846",
      "M70 269L424 167 565 100 655 76 821 -70 1250 -145V550H95L151 299 73 287 129 275Z",
    );
    for (let i = 0; i < 40; i++) {
      const x = 320 + random() * 950,
        y = 356 - x * 0.42;
      const s = 0.17 + random() * 0.65;
      c.fillStyle = "#263845";
      c.fillRect(x - 4 * s, y - 115 * s, 9 * s, 160 * s);
      for (let j = 0; j < 5; j++)
        fern(c, x, y - 110 * s, s * 0.43, j * 0.73 - 2.1, "#263845");
    }
    c.restore();
  }
  c.fillStyle = stops(
    c.createLinearGradient(0, 63, 0, 385),
    "#f8ab8200",
    "#ffaf8d33",
  );
  c.fillRect(-1250, 63, 2500, 405);
}

function sauropod(c: Brush, t: number) {
  const hide = "#0b2630",
    shade = "#081d27";
  c.save();
  c.translate(-25, 7);
  // Far legs, flexing tail and the barrel of the torso.
  shape(
    c,
    "#23343b",
    "M-260 140Q-173 131 -198 216L-184 284Q-159 291 -171 302H-219L-225 238 -256 193Z M-95 125L-49 141 -54 226 -28 284Q-2 292 -12 302H-65L-81 244Z",
  );
  const tip = 43 * sin(6 * t);
  c.fillStyle = hide;
  c.beginPath();
  c.moveTo(-224, 60);
  c.bezierCurveTo(-371, 91, -444, 212 + tip, -758, 87 + tip);
  c.bezierCurveTo(-568, 194 + tip, -400, 192 + tip, -220, 168);
  c.fill();
  c.translate(0, 2 * sin(t * 8));
  shape(
    c,
    hide,
    "M-331 93C-213 49 -165 -10 -76 10Q-17 17 9 109C9 161 -87 209 -165 194L-238 178Z",
  );
  shape(
    c,
    "#174047",
    "M-289 77C-214 41 -130 -13 -65 17Q-166 4 -204 108L-221 61Z",
  );
  shape(c, shade, "M-280 128Q-135 193 -43 124Q-75 200 -165 194L-242 184Z");
  // Hindquarters and weight-bearing foreleg.
  shape(
    c,
    hide,
    "M-264 65C-202 33 -169 107 -212 167Q-229 193 -239 205L-263 266 -257 287Q-229 293 -239 306H-304Q-313 292 -290 259L-287 220Q-281 205 -270 186Q-293 93 -264 65Z",
  );
  shape(
    c,
    hide,
    "M-124 95Q-76 37 -56 111Q-65 208 -103 278L-101 290Q-74 292 -77 308H-140L-142 286 -129 241 -130 207Z",
  );
  shape(
    c,
    "#21454a",
    "M-282 158Q-290 48 -225 65Q-278 69 -282 158 M-132 248Q-110 192 -113 142L-95 113Z",
  );
  // Independent neck, skull and lower jaw motion.
  c.rotate(0.118 * sin(t * 5.8 - 1.4));
  shape(
    c,
    hide,
    "M-129 28C-5 2 -27 -214 109 -229L126 -205C16 -181 103 122 -62 146Z",
  );
  shape(c, "#215058", "M-88 29C-9 -31 -2 -199 88 -220C3 -165 9 -5 -88 29");
  shape(c, "#c57952", "M-24 114C60 38 6 -185 120 -204C36 -172 68 46 -24 114");
  shape(c, "#ba764b", "M61 -183Q-18 -41 -3 56Q7 -158 108 -216");
  c.translate(105, -216);
  c.rotate(0.16 * cos(9 * t));
  shape(
    c,
    hide,
    "M-32 -1Q0 -31 32 -24Q41 -39 59 -24L76 -16Q83 -8 79 -3L37 -1 18 17 -25 21Z",
  );
  shape(
    c,
    "#35565a",
    "M-9 -17Q10 -31 32 -24Q41 -39 59 -24L75 -16 57 -20Q47 -25 38 -20Z",
  );
  oval(c, "#ffcf67", 23, -13, 2.6);
  oval(c, "#d39157", 65, -12, 1.5);
  c.translate(25, 0);
  c.rotate(0.13 + 0.12 * sin(11 * t));
  shape(c, hide, "M-12 0L52 0Q47 10 3 13L-8 10Z");
  c.restore();
}

function flyer(c: Brush, x: number, y: number, size: number, phase: number) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.22 + 0.11 * sin(phase * 0.4));
  c.scale(size, size);
  shape(
    c,
    "#442a35",
    "M-45 9L-19 2Q-10 -7 13 -3L29 -16 14 -32 36 -21 67 -12 38 -12 21 4 -4 8 -36 18 -22 9Z",
  );
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(1, sign * 0.66 + 0.57 * sin(phase));
    shape(c, "#442a35", "M-20 3Q-29 38 -78 92L-17 52 9 7 7 -3Z");
    c.restore();
  }
  c.restore();
}

export function primordial() {
  const sky = centered(2000, 880, (c) => {
    c.scale(0.8, 0.8);
    valley(c);
  });
  const thicket = centered(2000, 520, (c) => {
    c.fillStyle = "#061922";
    c.fillRect(-1000, 90, 2000, 200);
    for (let i = 0; i < 90; i++) {
      const x = i * 23 - 1000;
      fern(
        c,
        x,
        129,
        0.25 + 0.53 * cos(i * 86) ** 2,
        1.4 * sin(i * 111) - 0.5,
        "#061922",
      );
    }
    for (const sign of [-1, 1])
      for (let i = 0; i < 8; i++)
        fern(c, sign * 609, 138, 1.64, i * 0.43 - 2, "#041720");
  });
  const leaves = centered(730, 620, (c) => {
    shape(
      c,
      "#061921",
      "M-14 -310L365 -310 365 310 295 310 153 -123Q0 -199 -14 -310",
    );
    for (let j = 0; j < 5; j++) {
      fern(c, 149, -148, 1.31 + 0.38 * sin(j * 51), 2.3 + j * 0.65, "#061921");
    }
    shape(
      c,
      "#061921",
      "M98 -220Q-215 -260 -311 -47L-222 -95 -169 -147 -195 -107 -133 -132 -108 -181 -120 -137 -65 -150 -46 -174 -43 -157Z M183 -169Q-52 -144 -79 184L-29 80 -20 19 -17 53 22 1 43 -79 46 -18Z",
    );
  });
  return (c: Brush, t: number) => {
    c.save();
    const distance = 1 + 0.09 * t;
    c.scale(distance, distance);
    c.drawImage(sky, -1250, -550, 2500, 1100);
    // Shear the rising plume into the upper wind. Shade the billows in groups.
    for (const side of [1, 0, -1]) {
      const ink = side === 1 ? "#72344b" : side === 0 ? "#973e4e" : "#b35050";
      for (let i = 0; i < 29; i++) {
        const k = ((i + 3 * t) % 29) / 23;
        const x = 314 + 424 * k * k + 32 * k * sin(i * 21) + side * 36 * k;
        const y = -101 - 460 * k + 17 * k * sin(i * 6);
        oval(c, ink, x, y, (12 + 77 * k) * (0.96 + 0.23 * sin(17 * i + side)));
      }
    }
    oval(c, "#a8494b", 314, -109, 14);
    oval(
      c,
      stops(
        c.createRadialGradient(317, -94, 0, 317, -94, 93),
        "#ffbe50",
        "#ff441e00",
      ),
      317,
      -94,
      93,
    );
    c.fillStyle = "#fff095";
    for (let i = 0; i < 48; i++) {
      const k = (t * 3 + i * 0.63) % 1;
      c.fillRect(
        315 + 81 * k * sin(i * 106),
        -98 - 302 * k * (1 - k) * cos(i) ** 2,
        2,
        3,
      );
    }
    // Meteor and detached fragments in a descending plume.
    c.save();
    c.translate(559 - 543 * t, -547 + 594 * t);
    c.rotate(-0.77);
    shape(c, "#ffda6a99", "M-15 0Q-14 -39 397 0Q-12 35 -15 0");
    shape(c, "#fffcca", "M-10 0Q-14 -17 221 0Q-6 16 -10 0");
    oval(
      c,
      stops(c.createRadialGradient(0, 0, 0, 0, 0, 76), "#ffffc8", "#ff901400"),
      0,
      0,
      76,
    );
    c.fillStyle = "#fffabe";
    for (let i = 0; i < 26; i++)
      c.fillRect(
        (i * 41 + t * 240) % 220,
        24 * sin(i * 83),
        9 + 13 * sin(i),
        2,
      );
    oval(c, "#fff", 0, 0, 10);
    c.restore();
    flyer(c, -424 + 425 * t, -197 + 35 * sin(6 * t), 1.19, 14 * t);
    flyer(c, -440 + 267 * t, -354 + 35 * cos(6 * t), 0.69, 14 * t + 2);
    flyer(c, -514 + 375 * t, -150 + 24 * cos(6 * t), 0.52, 16 * t);
    c.restore();
    c.save();
    const near = 0.74 + t * 0.55;
    c.scale(near, near);
    sauropod(c, t);
    shape(
      c,
      "#0b2630",
      "M-1820 215L-762 173 -534 273 -275 302 -96 300 101 312 487 279 1800 177 1800 840H-1820Z",
    );
    c.restore();
    c.save();
    const rush = 1.28 / (1 - 0.62 * t);
    c.scale(rush, rush);
    c.drawImage(thicket, -1000, -117);
    c.fillStyle = "#061921";
    c.fillRect(849, -696, 290, 896);
    c.fillRect(-1050, -696, 263, 896);
    c.drawImage(leaves, 157, -600);
    c.scale(-1, 1);
    c.drawImage(leaves, 96, -539);
    c.restore();
    // Wind-borne sparks on the near side of the lens.
    c.save();
    for (let i = 0; i < 40; i++) {
      const z = 1 / (1.24 - 0.91 * t + 0.31 * cos(i * 3));
      const x = (478 * sin(i * 82) - 47 * t) * z;
      const y = (368 + 129 * sin(i * 56) - 172 * t) * z;
      oval(
        c,
        i % 2 ? "#ffac5580" : "#ff8f4555",
        x,
        y,
        z * (1.7 + 1.2 * sin(i)),
      );
    }
    c.restore();
  };
}
