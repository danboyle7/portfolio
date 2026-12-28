import * as THREE from "three";
import { sequence } from "./art";

export const fractureDuration = 2.05;

// Impact sends long cracks out from the end of the tunnel. Split the
// wedges across their long axis, with the finest splinters near the impact.
// Each resulting polygon moves as one piece, including its reflected sky.
function glass() {
  const random = sequence(2991);
  const points: number[] = [],
    pieces: number[] = [],
    edges: number[] = [];
  function split(vertices: THREE.Vector2[], depth: number) {
    const center = new THREE.Vector2();
    for (const v of vertices) center.add(v);
    center.multiplyScalar(1 / vertices.length);
    let area = 0;
    const axis = new THREE.Vector2();
    for (const [i, v] of vertices.entries()) {
      const next = vertices[(i + 1) % vertices.length]!;
      area += v.cross(next);
      if (v.distanceToSquared(center) > axis.lengthSq())
        axis.subVectors(v, center);
    }
    const size = Math.sqrt(Math.abs(area) * 0.5);
    const radius = center.length();
    if (
      depth > 0 &&
      (size > (0.024 + radius * 0.36) * (0.4 + random()) ||
        axis.length() > 0.038 + 0.58 * radius)
    ) {
      axis.rotateAround(new THREE.Vector2(), (random() - 0.5) * 1.74);
      const where =
        center.dot(axis) + (0.46 * random() - 0.23) * axis.lengthSq();
      const a: THREE.Vector2[] = [],
        b: THREE.Vector2[] = [];
      for (const [i, v] of vertices.entries()) {
        const next = vertices[(i + 1) % vertices.length]!;
        const x = v.dot(axis) - where,
          y = next.dot(axis) - where;
        (x > 0 ? a : b).push(v);
        if (x * y < 0) {
          const hit = v.clone().lerp(next, x / (x - y));
          a.push(hit);
          b.push(hit);
        }
      }
      if (a.length >= 3 && b.length >= 3) {
        split(a, depth - 1);
        split(b, depth - 1);
        return;
      }
    }
    const seed = random();
    // Only the outside of this triangle fan catches the light.
    for (const [i, v] of vertices.entries()) {
      const next = vertices[(i + 1) % vertices.length]!;
      for (const point of [v, next, center]) {
        points.push(point.x, point.y, 0);
        pieces.push(center.x, center.y, seed, size);
        edges.push(Number(point === center));
      }
    }
  }
  const count = 19;
  const rays = Array.from({ length: count }, (_, i) => {
    const angle = ((i + 0.86 * random()) * Math.PI * 2) / count;
    return new THREE.Vector2(Math.cos(angle), Math.sin(angle)).multiplyScalar(
      3.3,
    );
  });
  for (const [i, v] of rays.entries())
    split([new THREE.Vector2(), v, rays[(i + 1) % count]!], 11);
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  mesh.setAttribute("piece", new THREE.Float32BufferAttribute(pieces, 4));
  mesh.setAttribute("edge", new THREE.Float32BufferAttribute(edges, 1));
  return mesh;
}

const vertexShader = /* glsl */ `
  attribute vec4 piece;
  attribute float edge;
  uniform float time;
  uniform vec2 origin, metric;
  varying float rim, seed, motion;
  varying vec2 source, relative;
  varying vec3 face;
  vec3 rotate(vec3 p,vec3 axis,float angle){
    float s=sin(angle), c=cos(angle);
    return p*c+cross(axis,p)*s+axis*dot(axis,p)*(1.-c);
  }
  void main(){
    relative=position.xy;
    source=(position.xy/metric+origin)*.5+.5;
    rim=edge;
    seed=piece.z;
    float mass=smoothstep(.02,.38,piece.w);
    vec2 center=piece.xy;
    float radius=length(center);
    vec2 outwards=normalize(center);
    vec2 tangent=vec2(-outwards.y,outwards.x);
    // A curved front breaks through in the distance, reaches the rim
    // and carries the shards past the lens at different depths.
    float delay=.64+.31*smoothstep(0.,1.47,radius)+.19*seed+.11*mass;
    motion=max(0.,time-delay);
    float twist=motion*(1.6+4.6*seed)*sin(seed*61.)*(1.1-.5*mass);
    vec3 axis=vec3(cos(seed*75.),sin(seed*75.),0.);
    face=rotate(vec3(0.,0.,1.),axis,twist);
    vec3 local=rotate(vec3(position.xy-center,0.),axis,twist);
    float v=motion*(.14+motion);
    float speed=.22+1.17*fract(seed*17.);
    vec2 displacement=(outwards*speed+tangent*(seed-.32)*.82)*v;
    float z=1.-v*(.44+seed*.83)-local.z;
    vec2 pos=(center+displacement+local.xy)/metric;
    gl_Position=vec4(pos+origin*z,z-.13,z);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D glass;
  uniform float time;
  uniform vec3 light;
  varying float rim, seed, motion;
  varying vec2 source,relative;
  varying vec3 face;
  void main(){
    float r=length(relative);
    float border=rim/max(fwidth(rim),.00001);
    float arrival=.42+.37*smoothstep(0.,1.65,r)+.12*seed;
    float crack=smoothstep(arrival,arrival+.11,time);
    float heat=exp(-abs(time-.61)*4.2)*smoothstep(0.,.47,time);
    float angle=1.-abs(face.z);
    float pressure=exp(-abs(r-(time-.36)*2.4)*6.)*smoothstep(.33,.56,time);
    vec2 offset=face.xy*(.043+angle*.18)+relative*(seed-.5)*.046*crack;
    vec2 uv=source+offset+relative*(.011*pressure-.064*heat);
    vec2 dispersion=offset*.086+relative*pressure*.011;
    vec3 color=vec3(texture2D(glass,uv+dispersion).r,
      texture2D(glass,uv).g,texture2D(glass,uv-dispersion).b);

    float vein=exp(-border*1.52)+.17*exp(-border*.26);
    float spark=pow(max(0.,dot(face,vec3(.47,.31,.826))),48.);
    vec3 reflected=texture2D(glass,.5+face.xy*.42).rgb;
    color=mix(color,reflected*.75+vec3(.02,.043,.066),angle*.75);
    color+=mix(light,vec3(.68,.9,1.),seed)*vein*crack*(.31+pressure*1.34+angle*1.78);
    color+=vec3(.72,.88,1.)*spark*min(1.,motion*10.);
    float streak=exp(-abs(relative.y-.094*relative.x)*111.)*exp(-abs(relative.x)*2.6);
    color+=light*(2.*streak+1.35*exp(-r*5.)+.26*pressure)*heat;
    color+=vec3(.58,.85,1.)*exp(-r*16.)*heat;
    float alpha=(1.-smoothstep(1.47,1.98,time))*(1.-smoothstep(.17,.96,motion)*(.39+.46*seed));
    gl_FragColor=vec4(color,alpha);
  }
`;

// Residual light spills between the separating pieces and scatters off
// small flecks moving faster than the large shards.
const afterglow = /* glsl */ `
  uniform float time;
  uniform vec2 origin,metric;
  uniform vec3 light;
  varying vec2 st;
  void main(){
    vec2 p=(st-origin)*metric;
    float r=length(p);
    float t=max(0.,time-.56);
    float a=atan(p.y,p.x)*45.;
    float seed=fract(sin(floor(a)*83.5)*1791.);
    float speck=abs(fract(a)-.5)*r;
    float head=t*t*(.25+2.41*seed*seed);
    float tail=max(head-r,0.);
    float dust=exp(-speck*62.-tail*14.-max(r-head,0.)*143.);
    float ghost=exp(-abs(r-.95*t)*7.)*t;
    float haze=.94*exp(-r*3.4)+.24*ghost+.72*dust;
    float gleam=exp(-abs(p.y-p.x*.084)*58.)*exp(-abs(p.x)*3.);
    float fade=smoothstep(.0,.26,t)*(1.-smoothstep(.3,1.27,t));
    vec3 tint=mix(light,vec3(.85,.95,1.),clamp(ghost+dust+r*.5,0.,1.));
    gl_FragColor=vec4(tint,min(1.,haze+gleam*.83)*fade);
  }
`;

// Keep the resolved frame on the GPU. The pass has no screen readback and
// only needs a full-size colour buffer while the exit is on screen.
export function fracture(forward: boolean) {
  const target = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const time = { value: 0 };
  const origin = { value: new THREE.Vector2() };
  const metric = { value: new THREE.Vector2() };
  const light = {
    value: forward
      ? new THREE.Vector3(1, 0.78, 0.45)
      : new THREE.Vector3(0.25, 1, 0.65),
  };
  const material = new THREE.ShaderMaterial({
    uniforms: { glass: { value: target.texture }, time, origin, metric, light },
    vertexShader,
    fragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
    forceSinglePass: true,
  });
  const shards = new THREE.Mesh(glass(), material);
  shards.frustumCulled = false;
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { time, origin, metric, light },
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
      varying vec2 st;
      void main(){
        st=position.xy;
        gl_Position=vec4(st,0.,1.);
      }
    `,
      fragmentShader: afterglow,
    }),
  );
  glow.renderOrder = -1;
  glow.frustumCulled = false;
  scene.add(shards, glow);
  return {
    target,
    draw(
      renderer: THREE.WebGLRenderer,
      seconds: number,
      vanishingPoint: THREE.Vector3,
    ) {
      const ratio = THREE.MathUtils.clamp(
        Math.sqrt(target.width / target.height),
        0.59,
        1.78,
      );
      metric.value.set(ratio, 1 / ratio);
      origin.value
        .set(vanishingPoint.x, vanishingPoint.y)
        .multiplyScalar(1 - THREE.MathUtils.smoothstep(seconds, 0.4, 1.23));
      time.value = seconds;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    dispose() {
      glow.material.dispose();
      glow.geometry.dispose();
      material.dispose();
      shards.geometry.dispose();
      target.dispose();
    },
  };
}
