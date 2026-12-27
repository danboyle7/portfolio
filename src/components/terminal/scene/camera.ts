import * as THREE from "three";

// The DOM remains a live, selectable surface in the same coordinate system
// as the CRT. Project its upper-left origin and local axes through the camera
// in homogeneous coordinates so pointer hit testing follows the perspective.
function projectScreen(
  camera: THREE.PerspectiveCamera,
  screen: HTMLElement,
  width: number,
  height: number,
) {
  const screenWidth = screen.offsetWidth;
  const screenHeight = screen.offsetHeight;
  const localToWorld = new THREE.Matrix4().makeScale(
    4.4 / screenWidth,
    -3 / screenHeight,
    1,
  );
  localToWorld.setPosition(-2.2, 4.05, 0.01);
  const pixels = new THREE.Matrix4().set(
    width / 2,
    0,
    0,
    width / 2,
    0,
    -height / 2,
    0,
    height / 2,
    0,
    0,
    1,
    0,
    0,
    0,
    0,
    1,
  );
  const matrix = pixels
    .multiply(camera.projectionMatrix)
    .multiply(camera.matrixWorldInverse)
    .multiply(localToWorld);
  // Flatten only the CSS depth axis. Keep the perspective divide in row 4.
  const m = matrix.elements;
  matrix.multiplyScalar(1 / m[15]);
  m[2] = m[6] = m[8] = m[9] = m[11] = m[14] = 0;
  m[10] = 1;
  screen.style.transform = "matrix3d(" + m.join(",") + ")";
}

const initialYaw = 0;
const initialPitch = 0.256;

export function workstationCamera(screen: HTMLElement) {
  const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 55);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let yaw = initialYaw,
    pitch = initialPitch,
    pan = 0;
  let focus = 0,
    start = 0,
    goal = 0,
    since = 0;
  return {
    camera,
    orbit(dx: number, dy: number) {
      const travel = THREE.MathUtils.clamp(5.9 - camera.aspect * 3.23, 0, 2.87);
      pan = THREE.MathUtils.clamp(pan - dx * 0.012, -travel, travel);
      yaw = THREE.MathUtils.clamp(
        yaw - dx * (travel > 1 ? 0.001 : 0.0035),
        -0.51,
        0.51,
      );
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.003, 0.055, 0.47);
    },
    reset() {
      pan = 0;
      yaw = initialYaw;
      pitch = initialPitch;
    },
    focus(on: boolean) {
      if (goal === Number(on)) return;
      since = performance.now();
      start = focus;
      goal = Number(on);
    },
    update(width: number, height: number, time: number) {
      const t = reducedMotion.matches
        ? 1
        : THREE.MathUtils.clamp((time - since) / 520, 0, 1);
      focus = THREE.MathUtils.lerp(start, goal, t * t * (3 - 2 * t));
      camera.aspect = width / height;
      const deskHeight = Math.max(
        6.47,
        Math.min(7.65, 11.6 / camera.aspect),
        6.32 / camera.aspect,
      );
      const focusedHeight = Math.max(3.39, 4.66 / camera.aspect);
      const visibleHeight = THREE.MathUtils.lerp(
        deskHeight,
        focusedHeight,
        focus,
      );
      const distance =
        visibleHeight /
        (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      const turn = yaw * (1 - focus);
      const targetX = pan * (1 - focus);
      const tilt = pitch * (1 - focus);
      const targetY = THREE.MathUtils.lerp(1.56, 2.55, focus);
      camera.position.set(
        targetX + distance * Math.sin(turn) * Math.cos(tilt),
        targetY + distance * Math.sin(tilt),
        distance * Math.cos(turn) * Math.cos(tilt),
      );
      camera.lookAt(targetX, targetY, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      projectScreen(camera, screen, width, height);
      return focus !== goal;
    },
  };
}
