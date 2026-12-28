import * as THREE from "three";
import { randomSequence } from "../scene/materials";
import { center } from "./tunnel";

// Fractal discharge paths between two outcrops in the wall. Split the arc
// repeatedly, then let a few weaker branches peel away from the main bolt.
export function lightning(scene: THREE.Scene) {
  const random = randomSequence(5673);
  const points: number[] = [],
    factors: number[] = [],
    triangles: number[] = [];
  const time = { value: 0 };
  const offset = () =>
    new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5);

  function arc(
    start: THREE.Vector3,
    end: THREE.Vector3,
    depth: number,
    strength: number,
    when: number,
  ) {
    if (depth) {
      const mid = start
        .clone()
        .lerp(end, 0.5)
        .addScaledVector(offset(), start.distanceTo(end) * 0.41);
      arc(start, mid, depth - 1, strength, when);
      arc(mid, end, depth - 1, strength, when);
      if (depth > 2 && strength > 0.4 && random() < 0.29) {
        const tip = mid
          .clone()
          .lerp(end, 0.48)
          .addScaledVector(offset(), mid.distanceTo(end) * 1.18);
        arc(mid, tip, depth - 1, strength * 0.46, when);
      }
      return;
    }
    const direction = end.clone().sub(start).normalize();
    const i = points.length / 3;
    triangles.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
    for (const p of [start, end]) {
      const side = new THREE.Vector3(-direction.y, direction.x, 0).normalize();
      for (const s of [-1, 1]) {
        const v = p.clone().addScaledVector(side, s * 0.055);
        points.push(v.x, v.y, v.z);
        factors.push(s, when, strength);
      }
    }
  }
  function point(d: number, a: number, r: number) {
    const p = center(d, new THREE.Vector3());
    p.x += Math.cos(a) * r;
    p.y += Math.sin(a) * r;
    return p;
  }
  for (const [d, a, sweep] of [
    [24, -0.7, 1.4],
    [32, 2.4, -1.82],
    [82, -0.95, -1.9],
    [89, 2.2, -1.94],
    [97, 0.8, -1.47],
  ] as const) {
    arc(point(d, a, 3.7), point(d + 5, a + sweep, 3.45), 7, 1, d);
  }
  const shape = new THREE.BufferGeometry();
  shape.setIndex(triangles);
  shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  shape.setAttribute("spark", new THREE.Float32BufferAttribute(factors, 3));
  const bolt = new THREE.Mesh(
    shape,
    new THREE.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
      attribute vec3 spark;
      varying float offset, power;
      uniform float time;
      void main(){
        vec3 p=position;
        float t=time+spark.y;
        p.x+=.037*sin(13.*t+p.z*4.);
        p.y+=.047*sin(15.*t+p.x*5.+p.z*3.);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        offset=spark.x;
        float flicker=.54+.46*sin(t*9.+p.z*.34);
        power=spark.z*flicker*smoothstep(1.,3.,-eye.z)*(1.-smoothstep(6.,15.,-eye.z));
        gl_Position=projectionMatrix*eye;
      }
    `,
      fragmentShader: /* glsl */ `
      varying float offset,power;
      void main(){
        float x=abs(offset);
        vec3 aura=vec3(.16,.61,1.9)*exp(-x*3.9);
        vec3 core=vec3(1.9,3.5,4.)*exp(-x*16.);
        gl_FragColor=vec4((aura+core)*power,1.);
      }
    `,
    }),
  );
  bolt.renderOrder = 3;
  scene.add(bolt);
  return (seconds: number) => {
    time.value = seconds;
  };
}
