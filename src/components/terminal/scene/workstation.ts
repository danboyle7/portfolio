import * as THREE from "three";
import { buildBackdrop } from "./backdrop";
import { workstationCamera } from "./camera";
import { createClutter } from "./clutter";
import { buildDesk } from "./desk";
import { deskSounds, virtualKeyboard } from "./input";
import { createKeyboard } from "./keyboard";
import { createLavaLamp } from "./lava";
import { place, studioReflections } from "./materials";
import { createMonitor } from "./monitor";
import { contactLighting } from "./occlusion";
import { buildStereo } from "./radio";
import { radioPlayer } from "./radioAudio";

export interface Settings {
  power: boolean;
  brightness: number;
  focus: boolean;
  sound: boolean;
  lamp: boolean;
}

export type Action =
  | "power"
  | "focus"
  | "lamp"
  | "sound"
  | "help"
  | "projects"
  | "blog"
  | "fortune"
  | "cube"
  | "brightness"
  | "contact";

function lamps(scene: THREE.Scene) {
  scene.environment = studioReflections();
  scene.environmentIntensity = 0.127;
  scene.add(new THREE.HemisphereLight(0xffdac3, 0x632d20, 0.17));
  const key = place(
    scene,
    new THREE.DirectionalLight(0xffdfc5, 1.69),
    [4.1, 7.1, 4.3],
  );
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    left: -7.8,
    right: 7.8,
    bottom: -6,
    top: 6,
    near: 0.2,
    far: 26,
  });
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 0.012;
  key.shadow.bias = -0.00025;
  key.shadow.radius = 4;
  key.shadow.camera.updateProjectionMatrix();
  place(scene, new THREE.DirectionalLight(0xffae60, 0.36), [-4, 5, -4]);
  place(scene, new THREE.PointLight(0xffecdf, 9.8, 8), [4.8, 4.6, 2.7]);
  // The light on the typing surface comes from the right rear. Limit
  // the throw so it picks out the key wells and the rim of the mug.
  place(scene, new THREE.PointLight(0xffe5c5, 3.7, 5), [1.55, 2.7, 1.65]);
  const spill = place(
    scene,
    new THREE.PointLight(0x76ffb0, 1, 4),
    [0, 1.62, 0.93],
  );
  const bounce = place(
    scene,
    new THREE.PointLight(0xff8a35, 7.45, 7),
    [-3.18, 1.92, 1.9],
  );
  return { spill, bounce };
}

function disposeObjects(scene: THREE.Scene) {
  const resources = new Set<
    THREE.Material | THREE.BufferGeometry | THREE.Texture
  >();
  scene.environment?.dispose();
  scene.traverse((item) => {
    if (
      item instanceof THREE.Mesh ||
      item instanceof THREE.Sprite ||
      item instanceof THREE.Line
    ) {
      const materials: THREE.Material[] = [];
      if (item.material instanceof THREE.Material) {
        materials.push(item.material);
      } else if (Array.isArray(item.material)) {
        for (const material of item.material) {
          if (material instanceof THREE.Material) materials.push(material);
        }
      }
      resources.add(item.geometry as THREE.BufferGeometry);
      for (const material of materials) {
        resources.add(material);
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) resources.add(value);
        }
      }
    }
    if (item instanceof THREE.InstancedMesh) item.dispose();
    if (item instanceof THREE.DirectionalLight) item.shadow.dispose();
  });
  resources.forEach((resource) => resource.dispose());
}

export function mountWorkstation(
  canvas: HTMLCanvasElement,
  screen: HTMLElement,
  initial: Settings,
  handle: (action: Action, value?: number) => void,
) {
  const context = canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
  });
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    antialias: true,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  let disposed = false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#20130d");
  const view = workstationCamera(screen);
  const { spill, bounce } = lamps(scene);
  const keyboard = createKeyboard();
  const monitor = createMonitor();
  const clutter = createClutter();
  const lamp = createLavaLamp();
  const stereo = buildStereo(scene);
  const desk = buildDesk(scene);
  buildBackdrop(scene, invalidate);
  scene.add(keyboard.group, monitor.group, clutter);
  place(scene, lamp.group, [-5.18, 0.261, -0.44]);

  keyboard.group.position.z = 0.115;
  const shading = contactLighting(renderer, scene, view.camera);
  const virtualKey = virtualKeyboard(screen);
  const sound = deskSounds();
  const radio = radioPlayer(invalidate);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cube = clutter.getObjectByName("cubeTop");
  const quarterTurn = Math.PI / 2;
  const turnMs = 200;
  let cubeGoal = 0;
  let cubeEnd = 0;
  let frame = 0,
    timer = 0,
    lastTime = 0;
  let settings = initial;
  let width = 0,
    height = 0,
    dirty = true;
  let moving = true;
  const held = new Set<string>();

  // Coalesce hardware and camera updates. When the lamp is outside the view,
  // off or motion is reduced the renderer sleeps until the next interaction.
  const lampBounds = new THREE.Sphere(
    new THREE.Vector3(-5.18, 2.04, -0.44),
    1.87,
  );
  const steamBounds = new THREE.Sphere(
    new THREE.Vector3(3.793, 1.57, 1.43),
    0.7,
  );
  const frustum = new THREE.Frustum();
  const clip = new THREE.Matrix4();
  function draw(time: number) {
    frame = 0;
    if (document.hidden || !width || !height) return;
    const elapsed = Math.min((time - lastTime) / 1000, 0.1);
    lastTime = time;
    if (moving || dirty) {
      moving = view.update(width, height, time);
      frustum.setFromProjectionMatrix(
        clip.multiplyMatrices(
          view.camera.projectionMatrix,
          view.camera.matrixWorldInverse,
        ),
      );
    }
    let twisting = false;
    if (cube && cube.rotation.y !== cubeGoal) {
      const remaining = reduced.matches ? 0 : Math.max(0, cubeEnd - time);
      cube.rotation.y = Math.max(
        cube.rotation.y,
        cubeGoal - (quarterTurn * remaining) / turnMs,
      );
      twisting = cube.rotation.y !== cubeGoal;
    }
    const tuning = stereo.updateRadio(
      radio.powered,
      radio.progress,
      elapsed,
      reduced.matches,
    );
    const animated = !reduced.matches && (!settings.focus || moving);
    const wax =
      animated && settings.lamp && frustum.intersectsSphere(lampBounds);
    const steam = animated && frustum.intersectsSphere(steamBounds);
    if (wax) lamp.update(time / 1000);
    if (steam) desk.steam.material.uniforms.seconds!.value = time / 1000;
    renderer.render(scene, view.camera);
    shading?.render(twisting || dirty);
    dirty = false;
    if (moving || twisting || tuning) frame = requestAnimationFrame(draw);
    else if (wax || steam)
      timer = window.setTimeout(() => {
        frame = requestAnimationFrame(draw);
      }, 32);
  }
  function invalidate() {
    if (disposed) return;
    dirty = true;
    clearTimeout(timer);
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function update(next: Settings) {
    settings = next;
    view.focus(next.focus);
    monitor.setBrightness(next.brightness);
    monitor.setPower(next.power);
    monitor.setZoom(next.focus);
    lamp.setPower(next.lamp);
    bounce.visible = next.lamp;
    spill.intensity = next.power ? 0.85 * next.brightness : 0;
    invalidate();
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    shading?.resize(width, height);
    invalidate();
  }

  type DeskAction = Action | "radio";
  const actions = new Map<THREE.Object3D, DeskAction>();
  function bind(node: THREE.Object3D | undefined, action: DeskAction) {
    if (node) actions.set(node, action);
  }
  bind(monitor.controls.power, "power");
  bind(monitor.controls.brightness, "brightness");
  bind(monitor.controls.zoom, "focus");
  bind(monitor.group, "focus");
  bind(lamp.group, "lamp");
  bind(desk.disks, "projects");
  bind(desk.cup, "fortune");
  bind(desk.note, "contact");
  bind(stereo.radio, "radio");
  bind(clutter.getObjectByName("puzzleCube"), "cube");
  bind(clutter.getObjectByName("books"), "blog");
  const ray = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  function pick(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    cursor.set(
      (2 * (e.clientX - rect.left)) / width - 1,
      1 - (2 * (e.clientY - rect.top)) / height,
    );
    ray.setFromCamera(cursor, view.camera);
    const hit = ray
      .intersectObjects(scene.children, true)
      .find((h) => h.object instanceof THREE.Mesh);
    if (!hit) return {};
    const code = keyboard.pickKey(hit);
    if (code) return { code };
    let obj: THREE.Object3D | null = hit.object;
    while (obj) {
      const action = actions.get(obj);
      if (action) return { action };
      obj = obj.parent;
    }
    return {};
  }
  function press(code: string, down: boolean) {
    if (down && !settings.power) return;
    if (held.has(code) === down) return;
    if (down) {
      held.add(code);
      if (settings.sound) sound.key();
    } else held.delete(code);
    keyboard.press(code, down);
    invalidate();
  }
  type Drag = {
    id: number;
    x: number;
    y: number;
    brightness: number;
    dragging: boolean;
    code?: string;
    action?: DeskAction;
  };
  let drag: Drag | undefined;
  function start(e: PointerEvent) {
    if (e.button !== 0 || drag) return;
    e.preventDefault();
    const target = pick(e);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      brightness: settings.brightness,
      dragging: false,
      ...target,
    };
    canvas.setPointerCapture(e.pointerId);
    if (target.code) press(target.code, true);
    if (target.action === "focus" || target.action === "power") {
      monitor.press(target.action, true);
      invalidate();
    }
  }
  function move(e: PointerEvent) {
    if (!drag) {
      if (e.pointerType === "touch") return;
      const { code, action } = pick(e);
      canvas.style.cursor =
        action === "brightness"
          ? "ew-resize"
          : code || action
            ? "pointer"
            : settings.focus
              ? "default"
              : "grab";
      return;
    }
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.dragging && Math.hypot(dx, dy) < 4) return;
    drag.dragging = true;
    if (drag.action === "brightness") {
      const value = THREE.MathUtils.clamp(
        drag.brightness + (dx - dy) / 142,
        0.5,
        1.5,
      );
      handle("brightness", value);
    } else if (!settings.focus) {
      canvas.style.cursor = "grabbing";
      view.orbit(dx, dy);
      drag.x = e.clientX;
      drag.y = e.clientY;
      invalidate();
    }
  }
  function release(e: PointerEvent) {
    if (e.pointerId !== drag?.id) return;
    const { action, code, dragging } = drag;
    drag = undefined;
    canvas.style.cursor = settings.focus ? "default" : "grab";
    if (code) press(code, false);
    if (action === "focus" || action === "power") {
      monitor.press(action, false);
      invalidate();
    }
    if (dragging || e.type !== "pointerup") return;
    if (code) {
      if (settings.power) virtualKey(code);
    } else if (action === "radio") {
      radio.toggle();
    } else if (action === "cube") {
      // Queue rapid clicks on the same timeline as the mechanical sounds.
      const now = performance.now();
      const delay = reduced.matches ? 0 : Math.max(0, cubeEnd - now);
      const duration = reduced.matches ? 0 : turnMs;
      cubeGoal += quarterTurn;
      cubeEnd = now + delay + duration;
      sound.cubeTurn(reduced.matches, delay / 1000);
      invalidate();
    } else if (action === "brightness") {
      handle("brightness", 1);
    } else if (action) {
      if (settings.sound && settings.power) sound.key();
      handle(action);
    }
  }

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener("pointerdown", start, { signal });
  canvas.addEventListener("pointermove", move, { signal });
  canvas.addEventListener("pointerup", release, { signal });
  canvas.addEventListener("pointercancel", release, { signal });
  canvas.addEventListener("lostpointercapture", release, { signal });
  canvas.addEventListener(
    "dblclick",
    () => {
      view.reset();
      invalidate();
    },
    { signal },
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.isTrusted && e.code) press(e.code, true);
    },
    { signal },
  );
  window.addEventListener("keyup", (e) => press(e.code, false), { signal });
  window.addEventListener(
    "blur",
    () => held.forEach((code) => press(code, false)),
    { signal },
  );
  document.addEventListener("visibilitychange", syncClock, { signal });
  document.addEventListener(
    "visibilitychange",
    () => radio.visibilityChanged(),
    { signal },
  );
  reduced.addEventListener("change", invalidate, { signal });
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  // Align to the local minute rollover, including after a suspended tab wakes.
  let clockTimer: number;
  function syncClock() {
    clearTimeout(clockTimer);
    if (document.hidden) return;
    const now = new Date();
    stereo.updateTime(now);
    invalidate();
    clockTimer = window.setTimeout(syncClock, 60000 - (now.getTime() % 60000));
  }
  syncClock();
  resize();
  update(initial);
  lamp.update(0);
  return {
    update,
    click: () => sound.key(),
    dispose() {
      disposed = true;
      events.abort();
      observer.disconnect();
      clearTimeout(timer);
      clearTimeout(clockTimer);
      cancelAnimationFrame(frame);
      sound.dispose();
      radio.dispose();
      shading?.dispose();
      disposeObjects(scene);
      renderer.dispose();
    },
  };
}
