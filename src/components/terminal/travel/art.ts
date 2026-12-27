export type Brush = CanvasRenderingContext2D;
export type Ink = string | CanvasGradient;

// Returning along the same path should restore every star and landmark.
export function sequence(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function layer(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d")!;
}

export function stops(gradient: CanvasGradient, ...colors: string[]) {
  colors.forEach((color, i) =>
    gradient.addColorStop(i / (colors.length - 1), color),
  );
  return gradient;
}

// Only static outlines are cached. Movement lives in the layer transforms.
const outlines = new Map<string, Path2D>();
export function shape(c: Brush, ink: Ink, path: string, stroke = 0) {
  let outline = outlines.get(path);
  if (!outline) {
    outline = new Path2D(path);
    outlines.set(path, outline);
  }
  if (stroke) {
    c.lineWidth = stroke;
    c.strokeStyle = ink;
    c.stroke(outline);
  } else {
    c.fillStyle = ink;
    c.fill(outline);
  }
}

export function oval(
  c: Brush,
  ink: Ink,
  x: number,
  y: number,
  w: number,
  h = w,
) {
  c.fillStyle = ink;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
  c.fill();
}
