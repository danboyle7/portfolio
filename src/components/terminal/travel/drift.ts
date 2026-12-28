import * as THREE from "three";
import { randomSequence, studioReflections } from "../scene/materials";
import { center, duration, length } from "./tunnel";
import { createRock, rockMaterial } from "./rock";
import { pocketWatch } from "./watch";

// Each grain spans its actual path across the sensor. A single instanced
// strip covers both the sharp white core and its much wider, dimmer halo.
export function stardust(scene: THREE.Scene) {
  const random = randomSequence(831);
  const count = 5700;
  const geometry = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(2, 2);
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.attributes.position!);
  const grains = new THREE.InstancedBufferAttribute(
    new Float32Array(count * 4),
    4,
  );
  const p = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const d = random() * (length + 40) - 20;
    center(d, p);
    const a = random() * Math.PI * 2;
    const r = 0.52 + 3.85 * Math.sqrt(random());
    grains.setXYZW(
      i,
      p.x + r * Math.cos(a),
      p.y + r * Math.sin(a),
      p.z,
      random(),
    );
  }
  geometry.setAttribute("grain", grains);
  const previous = new THREE.Matrix4();
  const aspect = { value: 1 };
  const vapor = { value: 0 };
  const material = new THREE.ShaderMaterial({
    uniforms: { previous: { value: previous }, aspect, vapor },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec4 grain;
      uniform mat4 previous;
      uniform float aspect,vapor;
      varying vec2 coords;
      varying vec3 radiance;
      void main(){
        vec4 grainPos = vec4(grain.xyz,1.);
        vec4 head = projectionMatrix*viewMatrix*grainPos;
        float size = pow(grain.w, 6.);
        float depth = head.w;
        if(depth<.24 || depth>22. || abs(head.x)>depth*1.33 || abs(head.y)>depth*1.33) {
          gl_Position = vec4(2.,2.,2.,1.);
          return;
        }
        vec4 tail = projectionMatrix * previous * grainPos;
        vec2 screen = vec2(aspect,1.);
        vec2 path = (tail.xy/tail.w-head.xy/head.w)*screen;
        float len = length(path);
        float width = (.0025+.004*size)*clamp(4./depth,.87,2.);
        vec2 dir = path/(len+.000001);
        vec2 across = vec2(dir.y,-dir.x);
        head.xy += (across*position.x*width + dir*(len*(position.y+1.)*.5+position.y*width)) * depth/screen;
        gl_Position = head;
        coords = vec2(position.x,position.y);
        float fade = smoothstep(.24,1.,depth)*(1.-smoothstep(11.,22.,depth));
        vec3 tint = fract(grain.w*33.)<.29 ? vec3(1.,.45,.12) : vec3(.35,.78,1.);
        tint = mix(vec3(.075,1.,.47),tint,vapor);
        radiance = mix(tint,vec3(1.),.26*size)*(.39+5.6*size)*fade;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 coords;
      varying vec3 radiance;
      void main(){
        float r = dot(coords,coords);
        float light = (exp(-r*3.)*.18+exp(-41.*coords.x*coords.x))*(1.-smoothstep(.08,1.,abs(coords.y)));
        gl_FragColor = vec4(radiance*light,1.);
      }
    `,
  });
  const specks = new THREE.Mesh(geometry, material);
  specks.frustumCulled = false;
  specks.renderOrder = 4;
  scene.add(specks);
  return (oldCamera: THREE.Camera, ratio: number, ionized: number) => {
    vapor.value = ionized;
    previous.copy(oldCamera.matrixWorldInverse);
    aspect.value = ratio;
  };
}

function fragments(scene: THREE.Scene) {
  const random = randomSequence(157);
  const material = rockMaterial();
  const count = 170;
  const seeds = [71, 195, 874];
  const batch = seeds.map((seed) => {
    const mesh = new THREE.InstancedMesh(
      createRock(seed),
      material,
      Math.ceil(count / seeds.length),
    );
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });
  const chunks = Array.from({ length: count }, (_, i) => {
    const d = random() * length;
    const size = 0.025 + 0.44 * random() ** 4;
    return {
      d,
      size,
      angle: random() * Math.PI * 2,
      radius: 1.27 + 2.59 * random(),
      speed: random() - 0.5,
      mesh: batch[i % batch.length]!,
    };
  });
  const pose = new THREE.Object3D();
  return (d: number, time: number, sign: number, ionized: number) => {
    for (const mesh of batch) mesh.count = 0;
    if (!ionized) return;
    for (const item of chunks) {
      const ahead = (item.d - d) * sign;
      if (ahead > 24 || ahead < -5 || Math.abs(item.d - length * 0.5) < 7)
        continue;
      const a = item.angle + 0.18 * item.speed * time;
      center(item.d, pose.position);
      pose.position.x += item.radius * Math.cos(a);
      pose.position.y += item.radius * Math.sin(a);
      pose.rotation.set(
        item.d + time * 0.22,
        item.angle + item.speed * time,
        item.d * 0.72,
      );
      pose.scale.setScalar(item.size * ionized);
      pose.updateMatrix();
      item.mesh.setMatrixAt(item.mesh.count++, pose.matrix);
    }
    for (const mesh of batch) mesh.instanceMatrix.needsUpdate = true;
  };
}

export function drift(scene: THREE.Scene) {
  const updateRocks = fragments(scene);
  const { group: watch, wind } = pocketWatch();
  watch.scale.setScalar(1.02);
  const rim = new THREE.DirectionalLight(0x57caff, 15);
  const key = new THREE.DirectionalLight(0xffe4c8, 2.1);
  const amber = new THREE.DirectionalLight(0xff7628, 9.4);
  scene.environment = studioReflections();
  scene.environmentIntensity = 0.22;
  scene.fog = new THREE.Fog(0x121633, 8, 24);
  scene.add(watch, rim, key, amber);
  return (d: number, time: number, sign: number, ionized: number) => {
    // Light skims the rock faces as the stream changes temperature.
    const sun = Math.sin(0.13 * d);
    const heat = Math.exp(-(((d - length * 0.5) / 18) ** 2));
    rim.position.set(0.61 + 0.21 * sun, 0.34, -sign);
    rim.intensity = 17 - 14 * heat;
    key.intensity = 0.24 + 1.97 * heat;
    amber.intensity = 4 + 6 * heat;
    amber.position.set(-0.54, -0.39, -sign);
    key.position.set(0.34 * Math.sin(time * 2), 0.62, sign);
    updateRocks(d, time, sign, ionized);
    const t = time - duration * 0.5;
    const station = length * 0.5 + t * 1.62;
    center(station, watch.position);
    watch.position.x += 1.13 + Math.sin(t) * 0.26;
    watch.position.y += -0.53 - 0.14 * Math.sin(t * 2);
    watch.rotation.set(
      -0.34 * sign + (t + sign * 0.45) * 0.77,
      (sign === 1 ? 0 : Math.PI) - 0.74 + (sign * t + 0.45) * 1.83,
      -0.14 + t * 1.07,
      "YXZ",
    );
    wind(t);
    watch.visible = Math.abs(station - d) < 21;
  };
}
