import * as THREE from "three";

export const length = 120;
export const duration = 9.4;
export const leadIn = 2.3;
const viewDistance = 36;
const { sin, cos, PI } = Math;
const sweep = 3;
const slowdown = 2.85;
// Continue the spline past each endpoint at its tangent speed. Only the
// starting end of a given trip needs the extra geometry.
const entrySpeed = (length + 2 * PI * (sweep - 2 * slowdown)) / duration;
const runway = Math.ceil(entrySpeed * leadIn);
const radialSegments = 96;
const ringsPerUnit = 3;

// A single coordinate runs from the CRT to the laptop. Both trips use the
// same bends and landmarks, but the camera always looks into the next turn.
export function center(d: number, out: THREE.Vector3) {
  return out.set(
    4.7 * sin(0.123 * d - 1.6) + 1.42 * sin(0.224 * d),
    3.3 * sin(0.161 * d - 0.6) + 1.15 * cos(0.21 * d),
    -d,
  );
}

export function distanceAt(seconds: number) {
  if (seconds < 0) return seconds * entrySpeed;
  if (seconds > duration) return length + (seconds - duration) * entrySpeed;
  const t = seconds / duration;
  // Time dilates around the watch, then snaps back on the far side.
  return length * t + sweep * sin(2 * PI * t) - slowdown * sin(4 * PI * t);
}

const target = new THREE.Vector3();
export function pilot(
  camera: THREE.PerspectiveCamera,
  d: number,
  sign: number,
) {
  const drift = sin(0.19 * d);
  const bank = 0.3 * sin(0.15 * d + 1) + 0.15 * cos(0.245 * d);
  center(d, camera.position);
  camera.position.x += 0.61 * drift;
  camera.position.y += 0.46 * cos(0.26 * d);
  // Let the eye find the far bend through the phosphor before banking in.
  const fromEntrance = sign > 0 ? d : length - d;
  const lead = 1 - THREE.MathUtils.smoothstep(fromEntrance, -2, 24);
  center(d + (5.6 + 3.7 * lead) * sign, target);
  target.x += 0.34 * drift;
  camera.lookAt(target);
  camera.rotateZ(sign * bank);
  camera.updateMatrixWorld();
}

// Each cloud bank has its own silhouette and velocity. Angle is continuous
// across the cut in the UVs, so the turbulence can wrap all the way around.
function skin(radius: number, layer: number, forward: boolean) {
  const span = length + 2 * viewDistance + runway;
  const geometry = new THREE.PlaneGeometry(
    1,
    1,
    radialSegments,
    span * ringsPerUnit,
  );
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  const origin = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const d = uv.getY(i) * span - viewDistance - (forward ? runway : 0);
    const a = uv.getX(i) * 2 * PI;
    center(d, origin);
    const p = a + d * 0.115 + layer;
    const r =
      radius +
      0.31 * sin(3 * p + d * 0.19) +
      0.22 * cos(5 * p - d * 0.32) +
      0.56 * sin(d * 0.42 + 2 * p) +
      0.12 * sin(9 * p + d * 0.34);
    position.setXYZ(i, origin.x + cos(a) * r, origin.y + sin(a) * r, -d);
  }
  return geometry;
}

export function tunnel(
  scene: THREE.Scene,
  plasma: THREE.Texture,
  circuit: THREE.Texture,
  forward: boolean,
) {
  const time = { value: 0 };
  const layers: THREE.BufferGeometry[] = [];
  for (const [index, radius] of [5.55, 4.13, 3.03].entries()) {
    const material = new THREE.ShaderMaterial({
      side: THREE.FrontSide,
      transparent: index > 0,
      depthWrite: index === 0,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        field: { value: plasma },
        wiring: { value: circuit },
        direction: { value: forward ? 1 : -1 },
        layer: { value: index },
        time,
      },
      vertexShader: /* glsl */ `
        varying vec2 flow;
        varying vec3 view;
        uniform float layer, time;
        void main() {
          float a = uv.x * 6.2831853;
          float d = -position.z;
          float phase = a + .155*d + .32*sin(d*.41+time*.37) + layer*2.7;
          vec3 p = position;
          p.xy += vec2(cos(a), sin(a)) * (.12*sin(phase*4.+time)+.086*sin(7.*phase-d*.47-time));
          flow = vec2(uv.x, d);
          vec4 eye = modelViewMatrix * vec4(p, 1.);
          view = eye.xyz;
          gl_Position = projectionMatrix * eye;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D field, wiring;
        uniform float direction;
        uniform float time, layer;
        varying vec2 flow;
        varying vec3 view;
        void main() {
          float d = flow.y;
          float dist = length(view);
          float a = flow.x*6.2831853;
          float twist = .024*d + .054*sin(.28*d + time*.41) + .014*time;
          float phase = a + 6.2831853*twist + 1.8*layer;
          vec2 st = vec2(d*.026 - time*.023, flow.x + twist) + layer*vec2(.39,.341);
          st.y += .044*sin(phase*2. - d*.29 + time*.73);
          float swirl = texture2D(field, vec2(st.x*.71, st.y - time*.027), 3.).r;
          st += vec2(.024,.032)*(swirl-.2);
          float gas = texture2D(field, st).r;
          float fine = texture2D(field, st*vec2(1.55,3.) + vec2(.028*time,time*.019)).r;
          float veins = texture2D(field, vec2(st.x*.58 + time*.052, st.y*2. + .1*sin(d*.32) - .064*time)).r;
          // Alternating folds of light and absorbing dust. A few of the
          // thinner filaments ionize as a pulse runs down the tube.
          float ridge = .5+.5*sin(phase*3.+.43*d + 2.7*swirl + time*.61);
          float pulse = pow(.5+.5*cos(.74*d-4.*time+2.*sin(phase)), 5.);
          float density = gas*(.64 + .73*fine) + .32*veins;
          float arc = pow(max(0., veins-.33), 3.) * (1. + pulse*6.);
          float light = density*density*(.27 + ridge*1.44) + arc;
          float energy = light*light;
          vec3 n = normalize(cross(dFdx(view), dFdy(view)));
          float grazing = pow(max(0.,1.-abs(dot(n,normalize(view)))), 2.);
          float corona = grazing*(.11 + 1.9*fine + .36*gas);
          // A cold entrance, a hot tidal stream at the waist, and violet
          // shadows on the far side. The two temperatures mix in eddies.
          float warmth = smoothstep(-.1,.77, .85*cos((d-60.)*.081) + .62*sin(phase+1.4*swirl) + .18*ridge);
          float violet = .5+.5*cos(phase*2.+.12*d);
          vec3 cold = mix(vec3(.008,.55,1.84),vec3(.13,.019,1.23),violet);
          vec3 tint = mix(cold, vec3(1.46,.128,.007), warmth);
          vec3 hot = mix(vec3(.24,1.17,1.52),vec3(1.52,.95,.23),warmth);
          vec3 emission = tint*light*.36 + hot*energy*1.36 + vec3(.69)*energy*energy;
          emission += tint*(.07*corona+.24*corona*corona);
          emission *= .054+smoothstep(.0,.63,density+.25*ridge);
          // The thinnest fibers shear into ribbons along the direction of flow.
          float wisp = texture2D(field, vec2(st.x*1.3-time*.05,st.y*7.+swirl*.24+time*.09)).r;
          emission += hot*pow(wisp,4.)*(.04+.89*energy)*(.26+.74*ridge);
          float fog = smoothstep(7.,23.,dist);
          vec3 haze = mix(vec3(.026,.22,.56),vec3(.64,.136,.038),warmth);
          // Both materials live in the same surface coordinates. Change
          // the material along the path so the far side of each bend
          // turns to gas first. The camera never switches or stops.
          float station=direction>0.?d:${length.toFixed(1)}-d;
          float vapor=smoothstep(-6.,31.,station+5.*(swirl-.35)+1.4*sin(phase));
          if(vapor<1.){
            // The traces progressively shear into the very same eddies
            // that carry the fine strands of the plasma field.
            vec2 track=vec2(d*.031,flow.x+.011*d)+layer*vec2(.357,.21);
            track.y+=.028*sin(.24*d+1.12*time)+.013*sin(phase*3.-time*.37);
            track+=vec2(.017,.043)*(swirl-.26)*(.12+vapor);
            vec3 bit=texture2D(wiring,track).rgb;
            float packet=pow(.5+.5*cos(.97*d-6.7*time+4.*phase),9.);
            float grid=bit.r*(.46+2.4*packet)+bit.g*(.44+1.48*pulse);
            grid+=bit.b*(.074+.35*pulse+1.67*density);
            vec3 emerald=vec3(.008,1.,.185);
            vec3 teal=vec3(.009,.78,1.36);
            vec3 beam=mix(emerald,teal,smoothstep(.0,.78,vapor+.16*ridge));
            float signal=grid*(.33+2.12*light+.64*ridge);
            float hazeLight=dot(emission,vec3(.29,.55,.16));
            vec3 code=beam*(.002+signal+fog*.037+hazeLight*(.23+vapor*.91));
            code+=vec3(.37,1.,.69)*signal*signal*.34;
            code+=vec3(.23,1.,.62)*(1.2*grazing*energy+.11*corona);
            emission=mix(code,emission,vapor*vapor);
            haze=mix(beam*.19,haze,vapor);
            tint=mix(beam,tint,vapor);
          }
          if(layer < .5) {
            vec3 base = vec3(.0006,.0007,.004) + .003*tint;
            emission += base + haze*fog*.092;
            emission *= 1.-smoothstep(18.,36.,dist)*.97;
            gl_FragColor = vec4(emission,1.);
          } else {
            float w = layer < 1.5 ? .83 : .42;
            w *= (1.-smoothstep(.35,1.,grazing))*smoothstep(1.2,3.,dist)*(1.-smoothstep(13.,28.,dist));
            float absorption = smoothstep(.04,.61,swirl+.42*gas)*w;
            gl_FragColor = vec4(emission*w, absorption*.82);
          }
        }
      `,
    });
    const geometry = skin(radius, index, forward);
    layers.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = index;
    scene.add(mesh);
  }
  return (seconds: number, d: number) => {
    time.value = seconds;
    // PlaneGeometry orders the rings from the far end back to the CRT.
    // Only submit the length of tube within the camera's far plane.
    const row = radialSegments * 6;
    const end = length + (forward ? 0 : runway);
    const start = Math.floor((end - d) * ringsPerUnit);
    for (const geometry of layers)
      geometry.setDrawRange(
        start * row,
        (2 * viewDistance * ringsPerUnit + 1) * row,
      );
  };
}
