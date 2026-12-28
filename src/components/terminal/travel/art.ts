export type Brush = CanvasRenderingContext2D;
export type Ink = string | CanvasGradient;

export { randomSequence as sequence } from "../scene/materials";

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
