import * as THREE from "three";
import { layer, sequence } from "./art";

// Tile around the tube. Separate channels let a pulse light the tracks,
// contact pads and banks of data independently, with mipmaps at the bends.
export function circuitMap() {
  const size = 2048;
  const c = layer(size, size);
  const random = sequence(147);
  c.fillStyle = "#000";
  c.fillRect(0, 0, size, size);
  c.globalCompositeOperation = "lighter";
  c.lineJoin = "round";
  c.lineCap = "round";

  for (let band = 0; band < 24; band++) {
    const center = ((band + 0.5) * size) / 24;
    const offset = random() * size;
    const count = 2 + Math.floor(5 * random());
    const gap = 7 + random() * 5;
    const direction = random() < 0.5 ? 1 : -1;
    // Draw both sides of the wrap. Every bundle returns to its own lane.
    for (let i = 0; i < count; i++) {
      const y = center + (i - count * 0.5) * gap;
      const end = 520 + random() * 880;
      const x = offset + direction * i * 14;
      const width = random() < 0.13 ? 5 : 2.2;
      const run = 55 + random() * 55;
      for (const start of [x - size, x]) {
        c.lineWidth = width;
        c.strokeStyle = i === 0 ? "#ff0000" : "#940000";
        c.beginPath();
        c.moveTo(start, y);
        c.lineTo(start + 120, y);
        c.lineTo(start + 120 + run, y + direction * run);
        c.lineTo(start + end - 90 - run, y + direction * run);
        c.lineTo(start + end - 90, y);
        c.lineTo(start + end, y);
        c.stroke();
        c.strokeStyle = "#00ff00";
        c.lineWidth = 2.6;
        for (const px of [start, start + end]) {
          c.beginPath();
          c.arc(px, y, 5.4, 0, Math.PI * 2);
          c.stroke();
        }
      }
    }
  }
  for (let row = 0; row < 128; row++) {
    const y = row * 16;
    for (let block = 0; block < 16; block++) {
      if (random() < 0.6) continue;
      const x = block * 128;
      const count = 3 + Math.floor(random() * 10);
      c.fillStyle = random() < 0.19 ? "#0000ff" : "#000074";
      for (let i = 0; i < count; i++)
        if (random() < 0.68)
          c.fillRect(x + i * 10, y, 7, random() < 0.3 ? 3 : 9);
    }
  }
  const map = new THREE.CanvasTexture(c.canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
