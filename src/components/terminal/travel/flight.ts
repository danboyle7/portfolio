import * as THREE from "three";
import { disposeObjects } from "../scene/workstation";
import { circuitMap } from "./circuit";
import { drift, stardust } from "./drift";
import { lightning } from "./lightning";
import { optics } from "./optics";
import { distanceAt, duration, leadIn, pilot, tunnel } from "./tunnel";
import plasmaMap from "./plasma.webp";

export interface Flight {
  duration: number;
  paint: (elapsed: number) => void;
  dispose: () => void;
}

export async function flight(
  canvas: HTMLCanvasElement,
  forward: boolean,
  signal: AbortSignal,
): Promise<Flight | undefined> {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
  });
  if (!context) {
    const { fallback } = await import("./rift");
    return fallback(canvas, forward);
  }
  const image = new Image();
  image.src = plasmaMap.src;
  await image.decode();
  if (signal.aborted) return;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true });
  const scene = new THREE.Scene();
  const plasma = new THREE.Texture(image);
  plasma.wrapS = plasma.wrapT = THREE.RepeatWrapping;
  plasma.anisotropy = 4;
  plasma.needsUpdate = true;
  const lens = optics(renderer, forward);
  const camera = new THREE.PerspectiveCamera(78, 1, 0.06, 36);
  const previous = camera.clone();
  const sign = forward ? 1 : -1;
  const circuit = circuitMap();
  const clouds = tunnel(scene, plasma, circuit, forward);
  const objects = drift(scene);
  const arcs = lightning(scene);
  const specks = stardust(scene);

  function draw(elapsed: number, width: number, height: number) {
    if (canvas.width !== width || canvas.height !== height)
      renderer.setSize(width, height, false);
    // The approach extends the same path, preserving the watch encounter
    // and the speed of the original nebula flight in both directions.
    const seconds = elapsed - leadIn;
    const t = forward ? seconds : duration - seconds;
    const d = distanceAt(t);
    const speed = Math.abs(distanceAt(t + 0.01) - d) * 100;
    camera.aspect = width / height;
    const lensHeight =
      (0.74 + speed * 0.007) / Math.min(1, Math.pow(camera.aspect, 0.72));
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(lensHeight));
    camera.updateProjectionMatrix();
    pilot(camera, d, sign);
    pilot(previous, distanceAt(t - sign * 0.01), sign);
    clouds(t, d);
    arcs(t);
    const ionized = THREE.MathUtils.smoothstep(elapsed, 1.25, 3.95);
    objects(d, t, sign, ionized);
    specks(previous, camera.aspect, ionized);
    lens.render(scene, camera, previous, elapsed);
  }

  // Exercise every shader, including the watch and the compositor, on a
  // thumbnail during the countdown, before the live desk opens up.
  draw(0.6, 64, 48);
  draw(leadIn + duration * 0.5 - 0.75, 64, 48);
  draw(leadIn + duration - 0.9, 64, 48);
  renderer.clear();
  let quality = 1;
  let last = 0;
  let slowFrames = 0;
  return {
    duration: duration + leadIn,
    paint(elapsed) {
      if (context.isContextLost()) throw new Error("Lost the flight context");
      // A single slow frame during the desk swap is expected. Only spend
      // fewer pixels if the device consistently falls below 30 fps.
      slowFrames = elapsed - last > 0.036 ? slowFrames + 1 : 0;
      last = elapsed;
      if (slowFrames >= 8 && quality > 0.6) {
        quality *= 0.76;
        slowFrames = 0;
      }
      const scale =
        quality *
        Math.min(
          devicePixelRatio,
          1.5,
          Math.sqrt(1650000 / (innerWidth * innerHeight)),
        );
      draw(
        elapsed,
        Math.max(1, Math.round(innerWidth * scale)),
        Math.max(1, Math.round(innerHeight * scale)),
      );
    },
    dispose() {
      disposeObjects(scene);
      circuit.dispose();
      plasma.dispose();
      lens.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
