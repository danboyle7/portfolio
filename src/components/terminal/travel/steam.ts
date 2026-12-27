import { type Ink, oval, shape, stops } from "./art";

export function steam() {
  const pi = Math.PI,
    dark = "#1c142a",
    copper = "#b56a54",
    gold = "#ffdc8c";
  // Build the two skylines once. Drawing in reverse uses the same skyline,
  // wheel angles and drifting steam as the forward trip.
  let seed = 3819;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const skyline = new Path2D(),
    lights = new Path2D(),
    cliffs = new Path2D();
  for (let x = -1360; x < 1360; ) {
    const w = 19 + rand() * 50;
    const y = -15 - Math.min(180, Math.abs(x) * 0.32) - rand() * 60;
    skyline.rect(x, y, w + 1, 60 - y);
    skyline.moveTo(x, y);
    skyline.lineTo(x + w * 0.72, y - 7 - rand() * 20);
    skyline.lineTo(x + w, y);
    if (rand() < 0.46) skyline.rect(x + w * 0.66, y - 38, 6, 41);
    for (let a = x + 4; a < x + w - 3; a += 10)
      for (let b = y + 4; b < 28; b += 14)
        if (rand() < 0.3) lights.rect(a, b, 4, 7);
    x += w;
  }
  // Trace one continuous evergreen ridge, then fold it back into a sheer bluff.
  cliffs.moveTo(49, 218);
  for (let x = 54; x < 1420; x += 7 + rand() * 11) {
    const y = 199 - x * 0.44 + 18 * Math.sin(x * 0.028) + 16 * rand();
    const h = 12 + 65 * rand() ** 2;
    const b = h * 0.16;
    for (const i of [-3, -2, -1, 0, 1, 2, 3]) {
      const top = y - h + (h * Math.abs(i)) / 3;
      if (i < 0) cliffs.lineTo(x + (b * i) / 6, top - 3);
      cliffs.lineTo(x + (b * i) / 3, top);
      if (i > 0) cliffs.lineTo(x + (b * i) / 6, top - 3);
    }
  }
  cliffs.lineTo(1460, 750);
  cliffs.lineTo(255, 750);
  cliffs.lineTo(156, 458);
  cliffs.lineTo(108, 385);
  cliffs.lineTo(84, 277);
  cliffs.closePath();

  const joints = new Path2D(),
    railing = new Path2D();
  for (let j = 0; j <= 28; j++) {
    const a = pi + (pi * j) / 28;
    joints.moveTo(153 * Math.cos(a), 236 + 153 * Math.sin(a));
    joints.lineTo(174 * Math.cos(a), 236 + 174 * Math.sin(a));
  }
  railing.rect(-187, -15, 374, 3);
  for (let x = -187; x < 187; x += 17) railing.rect(x, -15, 2, 15);

  return (
    c: CanvasRenderingContext2D,
    t: number,
    beyondBridge?: () => void,
  ) => {
    function path(ink: Ink, d: string, stroke = 0) {
      shape(c, ink, d, stroke);
    }
    function box(ink: Ink, x: number, y: number, w: number, h: number) {
      c.fillStyle = ink;
      c.fillRect(x, y, w, h);
    }
    function disk(ink: Ink, x: number, y: number, r: number) {
      oval(c, ink, x, y, r);
    }
    function wash(y: number, end: number, ...colors: string[]) {
      return stops(c.createLinearGradient(0, y, 0, end), ...colors);
    }
    function glow(x: number, y: number, r: number) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "#fff8b9ef");
      g.addColorStop(0.32, "#ffb34b82");
      g.addColorStop(1, "#f45f2100");
      disk(g, x, y, r);
    }
    function layer(x: number, y: number, scale: number) {
      c.save();
      c.translate(x, y);
      c.scale(scale, scale);
    }

    const dive = t ** 3;
    box(
      wash(-540, 215, "#3d385f", "#b06b83", "#ffaf80", "#ffebad"),
      -1250,
      -550,
      2500,
      1100,
    );
    layer(138 - 42 * t, -142 - 115 * dive, 1 + t * 0.07);
    glow(0, 0, 492);
    disk("#fff4bb", 0, 0, 142);
    for (let i = 0; i < 10; i++) {
      layer(
        990 * Math.sin(i * 4.22) - t * 81,
        -275 + 43 * i,
        0.54 + 0.4 * Math.cos(i * 1.9),
      );
      path(
        "#ffd9a56b",
        "M-427 0Q-202 -6 -168 -23Q-94 -60 -33 -29Q-4 -17 237 -13L100 -4L490 1L-153 6L44 14Z",
      );
      c.restore();
    }
    c.restore();

    layer(0, 155 - 195 * dive, 1 + 0.18 * t);
    path(
      "#b66a8170",
      "M-1360 -420L-890 -201L-550 -284L-171 -22L93 -65L282 -125L479 -101L882 -327L1360 -193V90H-1360Z",
    );
    c.fillStyle = wash(-330, 38, "#975476", "#d78179", "#bd7888");
    c.fill(skyline);
    c.fillStyle = "#ffcf87";
    c.fill(lights);
    for (const x of [-740, -612, -540, -490, 410, 502, 784]) {
      layer(x, -102, 1 + 0.26 * Math.sin(x));
      path("#985270", "M-9 -250H10L23 148H-23ZM-14 -261H14V-247H-14");
      path("#ffb379", "M9 -246L21 43", 3);
      path("#934763", "M-15 -233H15M-17 -166H17M-19 -119H19", 6);
      for (let j = 0; j < 10; j++) {
        const v = (j / 10 + t * 0.66) % 1;
        disk(
          "#bc73774a",
          -222 * v,
          -267 - 50 * Math.sin(v * 1.9),
          7 + 25 * Math.sin(v * pi),
        );
      }
      c.restore();
    }
    layer(-277, 0, 1);
    path(
      "#874c68",
      "M-29 17V-199H-37L-15 -249L0 -316L13 -252L36 -199H26V17ZM-33 -157H33V-151H-33",
    );
    disk("#f5b076", 0, -179, 14);
    path("#693a5b", "M0 -191V-179L9 -175", 2);
    c.restore();
    box(
      wash(12, 395, "#ffca8f", "#de8f86", "#896689", "#3e3a69"),
      -1340,
      12,
      2680,
      660,
    );
    path(
      "#a56077",
      "M-1500 12V-5L-570 -11L-463 3L-129 -9L-103 2L231 -6L370 -2L750 -30L1430 -29V12Z",
    );
    for (let i = 0; i < 78; i++) {
      const x = 26 + 49 * Math.sin(i * 197) + i * Math.sin(i * 21);
      box(
        "#fff6be83",
        x,
        16 + i * 4,
        18 + 20 * Math.sin(i * 11 + t * 3) + i * 0.33,
        2,
      );
    }
    c.restore();

    function walls(zoom: number, y: number, fill: Ink) {
      layer(0, y, zoom);
      c.fillStyle = fill;
      c.fill(cliffs);
      c.scale(-1.35, 0.79);
      c.fill(cliffs);
      c.restore();
    }
    walls(
      1 + 0.37 * t,
      30 - 95 * dive,
      wash(-150, 265, "#5e4068", "#975879", "#f3af92"),
    );
    walls(
      1.6 + t * 0.76,
      102 - 180 * dive,
      wash(-40, 310, "#37294f", "#635078", "#bd8395"),
    );
    for (let i = 0; i < 3; i++) {
      layer((i - 1) * 450 - t * 35, 340 - i * 56 - dive * 150, 1);
      path(
        wash(-47, 41, "#ffdab000", "#ffd8b563", "#ffd09000"),
        "M-567 15Q-408 -21 -309 -13T-75 -25Q4 -69 117 -22T513 2L78 49H-510Z",
      );
      c.restore();
    }

    // Copper-ribbed airship, with stabilizers, cables and a suspended saloon.
    layer(41 + 300 * t, -351 - 22 * t - 80 * dive, 0.8 + 0.21 * t);
    c.rotate(-0.105);
    path(
      "#55344e",
      "M-121 -11L-168 -52H-197L-180 -6L-200 34H-175L-116 9M-97 5L-41 68H54L90 4M-39 21V63",
      2,
    );
    path(
      "#5a354c",
      "M-121 -11L-168 -52H-197L-180 -6L-200 34H-175L-116 9M-57 55H77L62 73H-42ZM-24 71H8V77H-23",
    );
    path(
      wash(-58, 54, "#ffe2a3", "#ed9b68", "#92506a", "#482e4a"),
      "M-190 0Q-81 -65 59 -54C208 -44 210 39 71 52Q-45 63 -190 0Z",
    );
    path(
      "#75415ebd",
      "M-190 0Q91 -73 167 -4Q125 62 -190 0M-190 0L167 -4M-136 -21L-136 20M94 -48Q111 3 95 47",
      2,
    );
    path("#5d3952", "M-194 -2L-83 -5L-152 10H-193Z");
    for (let i = -35; i < 60; i += 11) box(gold, i, 60, 6, 5);
    c.restore();

    // The camera passes under the train. The far side opens into space
    // while the masonry and engine are still rushing past overhead.
    beyondBridge?.();
    const z = 0.84 / Math.max(0.046, 1 - 0.43 * t - 0.78 * t ** 4);
    layer(0, (32 - 275 * dive) * z, z);
    const face = wash(15, 450, "#291b37", "#3e2541", "#714263", "#9d6278");
    const spans = Math.round(1250 / (374 * z));
    for (let i = -spans; i <= spans; i++) {
      layer(i * 374, 0, 1);
      path(
        "#170f23",
        "M-183 650V23H183V650H137V243A137 137 0 0 0 -137 243V650Z",
      );
      path("#704053", "M-139 640V243A139 139 0 0 1 139 243V640", 4);
      path(face, "M-188 650V17H188V650H154V236A154 154 0 0 0 -154 236V650Z");
      path("#6a3b53", "M-164 650V236A164 164 0 0 1 164 236V650", 17);
      c.strokeStyle = "#2a1a31";
      c.lineWidth = 2;
      c.stroke(joints);
      for (const side of [-1, 1]) {
        layer(side * 187, 0, 1);
        path("#21162e", "M-17 514V69A17 17 0 0 1 17 69V514Z");
        box("#be775a", -16, 70, 3, 118);
        box("#322139", -26, 196, 52, 425);
        box("#1a132b", -32, 193, 64, 9);
        c.restore();
      }
      box(dark, -188, 0, 376, 28);
      box(copper, -188, 6, 376, 3);
      box("#754156", -188, 23, 376, 2);
      c.restore();
    }

    const nose = -232 + 785 * t;
    layer(nose, 0, 1);
    // Steam expands as it lifts away from the stack. The lower bank is in shadow.
    const steam = new Path2D();
    for (let i = 0; i < 60; i++) {
      const a = (i / 60 + t * 0.65) % 1;
      const x = -35 - 1510 * a ** 1.36;
      const y =
        -120 -
        201 * (1 - (1 - a) ** 6) +
        24 * Math.sin(15 * a) +
        24 * a * Math.cos(i * 1.7);
      const r = 10 + 124 * a ** 0.77 * (0.72 + 0.28 * Math.sin(i * 29 + a * 7));
      steam.moveTo(x + r, y);
      steam.arc(x, y, r, 0, pi * 2);
    }
    c.save();
    for (const ink of ["#f9af78", "#75405b", "#482b49", "#35233f"]) {
      c.fillStyle = ink;
      c.fill(steam);
      c.translate(-6, 6);
    }
    c.restore();
    const windows = wash(-66, -42, "#ffc273", "#fff4b4", "#f69955");
    for (let j = 0; j < 8; j++) {
      if ((nose - 380 - j * 274) * z < -1250) break;
      layer(-380 - j * 274, 0, 1);
      box(dark, -270, -76, 270, 58);
      box(dark, -274, -22, 306, 7);
      box("#542b3a", -263, -57, 256, 24);
      path(dark, "M-277 -75L-259 -87H-11L5 -75Z");
      for (let i = -254; i < -11; i += 22) {
        box(windows, i, -66, 15, 23);
        if (Math.sin(i + j) > 0) {
          disk(dark, i + 8, -47, 4);
          disk(dark, i + 8, -40, 7);
        }
      }
      box("#542b3a", -263, -43, 256, 10);
      box(copper, -267, -39, 264, 2);
      box("#59334b", -260, -80, 253, 2);
      for (const x of [-250, -218, -48, -18]) disk(dark, x, -12, 12);
      c.restore();
    }
    path(
      dark,
      "M-375 -61H-354L-324 -77L-282 -74L-266 -66H-242V-23H-375ZM-244 -99H-156V-94H-160V-73H-12V-31L16 -8H-230V-94H-244ZM-48 -76L-53 -117H-18L-26 -76ZM-97 -68V-86Q-85 -100 -73 -86V-68ZM-148 -69V-87H-127V-69",
    );
    box(dark, -380, -27, 378, 9);
    for (const x of [-356, -329, -272, -246, -215, -21]) disk(dark, x, -13, 13);
    for (const x of [-220, -193]) box(gold, x, -89, 20, 25);
    path(
      copper,
      "M-156 -69H-9M-162 -40H-11M-231 -53H-171M-54 -111H-16M-51 -107H-20M-110 -72V-42M-65 -72V-42",
      3,
    );
    path(
      "#f4bd78",
      "M-235 -95H-158M-150 -74H-124M-55 -116H-15M-308 -64H-253",
      2,
    );
    path(
      "#4e2840",
      "M-164 -60H-9M-168 -46H-12M-9 -26L2 -11M-16 -26L-7 -11M-23 -26L-16 -11",
      3,
    );
    for (const x of [-356, -329, -272, -246, -215, -21])
      disk("#70394a", x, -13, 5);
    disk(dark, -186, -78, 5);
    path(dark, "M-195 -64Q-187 -85 -177 -66V-64Z");
    const rotation = nose / 24;
    for (const x of [-176, -122, -68]) {
      layer(x, -24, 1);
      disk(dark, 0, 0, 24);
      disk(copper, 0, 0, 21);
      disk(dark, 0, 0, 18);
      c.rotate(rotation);
      for (let i = 0; i < 6; i++) {
        box("#8b4850", -19, -1, 38, 2);
        c.rotate(pi / 6);
      }
      c.restore();
    }
    box(
      "#ef9b60",
      -180 + 10 * Math.cos(rotation),
      -27 + 10 * Math.sin(rotation),
      119,
      5,
    );
    const beam = c.createLinearGradient(0, 0, 408, 0);
    beam.addColorStop(0, "#fff6bdd4");
    beam.addColorStop(1, "#fff6bd00");
    path(beam, "M-6 -68L413 -137V-8Z");
    glow(-9, -68, 55);
    disk("#fffad0", -8, -68, 8);
    c.restore();
    for (let i = -spans; i <= spans; i++) {
      layer(374 * i, 0, 1);
      c.fillStyle = dark;
      c.fill(railing);
      box(dark, 185, -96, 4, 96);
      path(dark, "M-187 -85Q0 -45 187 -85", 2);
      glow(187, -96, 27);
      disk(gold, 187, -96, 5);
      c.restore();
    }
    c.restore();
    if (t < 0.75) walls(2.3 / (1 - t * 1.2), 108, "#191328");
  };
}
