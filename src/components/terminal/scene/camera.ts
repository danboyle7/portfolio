import * as THREE from "three";

// Project a live DOM surface onto a physical display. The CRT uses fixed world
// coordinates, the lid pivots at its bottom edge and the glass at its center.
function projectScreen(
  pixels: THREE.Matrix4,
  screen: HTMLElement,
  width: number,
  height: number,
  top: number,
  panel?: THREE.Object3D,
) {
  const screenWidth = screen.offsetWidth;
  const screenHeight = screen.offsetHeight;
  if (!screenWidth || !screenHeight) return;
  const matrix = new THREE.Matrix4()
    .makeScale(width / screenWidth, -height / screenHeight, 1)
    .setPosition(-width / 2, top, panel ? 0 : 0.01);
  if (panel) {
    panel.updateWorldMatrix(true, false);
    matrix.premultiply(panel.matrixWorld);
  }
  matrix.premultiply(pixels);
  // Keep the perspective divide and its sign, even when the laptop passes
  // behind the camera as we fly through the phone.
  const m = matrix.elements;
  matrix.multiplyScalar(1 / Math.max(1e-6, Math.abs(m[15])));
  m[2] = m[6] = m[8] = m[9] = m[11] = m[14] = 0;
  m[10] = 1;
  screen.style.transform = "matrix3d(" + m.join(",") + ")";
}

const initialYaw = 0;

// The camera and the desk objects must change composition together.
export function portraitDesk(width: number, height: number) {
  return width < height * 0.76;
}

export function workstationCamera(
  screen: HTMLElement,
  lid?: THREE.Object3D,
  glass?: THREE.Mesh<THREE.PlaneGeometry>,
  laptopBackdrop?: HTMLElement,
) {
  const initialPitch = lid ? 0.298 : 0.256;
  const center = lid
    ? new THREE.Vector3(0, 3.125 / 2, 0)
        .applyEuler(lid.rotation)
        .add(lid.position)
    : new THREE.Vector3(0, 2.55, 0);
  const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 55);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let yaw = initialYaw,
    pitch = initialPitch,
    pan = 0;

  // x and y are the monitor and handset weights. Any remaining weight
  // belongs to the orbit view, including when a move is interrupted.
  const focus = new THREE.Vector2();
  const start = new THREE.Vector2();
  const goal = new THREE.Vector2();
  const target = new THREE.Vector3();
  const phoneCenter = new THREE.Vector3();
  const phoneScale = new THREE.Vector3();
  const phoneRotation = new THREE.Quaternion();
  let since = 0;
  let onGlass = false;
  let pixels: THREE.Matrix4 | undefined;

  function project() {
    if (!pixels) return;
    if (onGlass && glass) {
      const { width, height } = glass.geometry.parameters;
      projectScreen(pixels, screen, width, height, height / 2, glass);
    }
    const desktop = onGlass ? laptopBackdrop : screen;
    if (!desktop) return;
    if (lid) projectScreen(pixels, desktop, 5, 3.125, 3.125, lid);
    else projectScreen(pixels, desktop, 4.4, 3, 4.05);
  }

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
    focus(on: boolean, handset = false, unlocked = false) {
      const phone = !!glass && handset;
      const nextScreen = !!glass && unlocked;
      const monitor = on && !phone;
      if (goal.x !== Number(monitor) || goal.y !== Number(phone)) {
        since = performance.now();
        start.copy(focus);
        goal.set(Number(monitor), Number(phone));
      } else if (onGlass === nextScreen) return;
      // The DOM has already changed size in the layout effect. Reuse the
      // last rendered camera immediately, before the next animation frame.
      onGlass = nextScreen;
      project();
    },
    update(width: number, height: number, time: number, flight: number) {
      const t = reducedMotion.matches
        ? 1
        : THREE.MathUtils.clamp((time - since) / 520, 0, 1);
      if (t === 1) focus.copy(goal);
      else focus.lerpVectors(start, goal, t * t * (3 - 2 * t));
      camera.aspect = width / height;
      const portrait = lid && portraitDesk(width, height);
      const deskHeight = lid
        ? Math.max(5.83, (portrait ? 7.65 : 10.3) / camera.aspect)
        : Math.max(
            6.47,
            Math.min(7.65, 11.6 / camera.aspect),
            6.32 / camera.aspect,
          );
      const focusedHeight = lid
        ? Math.max(
            3.42,
            5.25 / camera.aspect,
            (3.125 * height) / Math.max(1, height - 123),
          )
        : Math.max(3.39, 4.66 / camera.aspect);

      // Flight finishes the approach to whichever display is in use.
      const phone = THREE.MathUtils.lerp(focus.y, goal.y, flight);
      const monitor = THREE.MathUtils.lerp(focus.x, 1 - goal.y, flight);
      const aim = phone < 1 ? monitor / (1 - phone) : 0;
      let visibleHeight = THREE.MathUtils.lerp(deskHeight, focusedHeight, aim);
      const tilt = THREE.MathUtils.lerp(
        pitch + (portrait ? 0.18 : 0),
        lid ? -lid.rotation.x : 0,
        aim,
      );
      camera.rotation.set(-tilt, yaw * (1 - aim), 0, "YXZ");
      target.set(pan, lid ? 0.94 : 1.56, portrait ? 3 : 0).lerp(center, aim);
      if (glass && phone > 0) {
        glass.updateWorldMatrix(true, false);
        glass.matrixWorld.decompose(phoneCenter, phoneRotation, phoneScale);
        const panel = glass.geometry.parameters;
        // The titanium case adds 0.035 units on each edge of the glass.
        const framedHeight =
          Math.max(
            (panel.height + 0.07) * phoneScale.y,
            ((panel.width + 0.07) * phoneScale.x) / camera.aspect,
          ) / 0.94;
        // Compensate for perspective so the close-up grows steadily instead
        // of doing nearly all of its visible zoom in the last few frames.
        const mix =
          phone /
          (phone + (1 - phone) * Math.sqrt(framedHeight / visibleHeight));
        visibleHeight = THREE.MathUtils.lerp(visibleHeight, framedHeight, mix);
        target.lerp(phoneCenter, mix);
        camera.quaternion.slerp(phoneRotation, mix);
      }
      const distance =
        (visibleHeight * (1 - 0.87 * flight)) /
        (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      camera.position
        .set(0, 0, distance)
        .applyQuaternion(camera.quaternion)
        .add(target);
      camera.rotateZ(flight * flight * (lid ? -0.14 : 0.14));
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      pixels ??= new THREE.Matrix4();
      pixels
        .set(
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
        )
        .multiply(camera.projectionMatrix)
        .multiply(camera.matrixWorldInverse);
      project();
      return !focus.equals(goal);
    },
  };
}
