import * as THREE from "three";
import {
  paint,
  place,
  randomSequence,
  surface,
  turned,
  wire,
} from "./materials";

function brew() {
  const random = randomSequence(81);
  const map = paint(512, 512, (ctx) => {
    const liquid = ctx.createRadialGradient(230, 217, 0, 256, 256, 255);
    liquid.addColorStop(0, "#1b0a05");
    liquid.addColorStop(0.82, "#2d1005");
    liquid.addColorStop(0.97, "#5c2308");
    liquid.addColorStop(1, "#30110b");
    ctx.fillStyle = liquid;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 670; i++) {
      const a = random() * Math.PI * 2;
      const r = 249 - random() ** 3 * (Math.sin(3 * a) * 13 + 18);
      const x = 256 + Math.cos(a) * r,
        y = 256 + Math.sin(a) * r;
      const radius = 0.75 + random() ** 4 * 4;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#512308";
      ctx.fill();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = "#d2904bca";
      ctx.stroke();
      ctx.fillStyle = "#fff5d3";
      ctx.fillRect(x - 1, y - radius, 1.7, 1.7);
    }
  });
  const liquid = new THREE.Mesh(
    new THREE.CircleGeometry(0.435, 96, 0, 2 * Math.PI),
    new THREE.MeshPhongMaterial({ map, shininess: 92, specular: 0x211309 }),
  );
  liquid.receiveShadow = true;
  liquid.rotation.x = -Math.PI / 2;
  return liquid;
}

// Several overlapping columns of vapor widen, curl in the same draft and
// diffuse as they rise. They share a single camera-facing transparent mesh.
function vapor() {
  const steam = new THREE.Mesh(
    new THREE.PlaneGeometry(0.98, 1.22),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { seconds: { value: 0 } },
      vertexShader: `
      varying vec2 st;
      void main() {
        st = uv;
        vec4 origin=modelViewMatrix * vec4(0.,0.,0.,1.);
        gl_Position=projectionMatrix*(origin+vec4(position.xy,0.,0.));
      }`,
      fragmentShader: `
      uniform float seconds;
      varying vec2 st;
      void main(){
        float y=st.y;
        float flow=5.*y-1.46*seconds;
        float draft = .085*sin(flow+seconds*.24)+.049*sin(flow*2.7);
        float density=0.;
        for(int i=0;i<4;i++) {
          float n=float(i);
          float center=.31+.113*n + draft*y+.069*sin(flow*1.36+n*2.) + .034*sin(2.8*flow+n);
          float w=.018+.088*y+.013*cos(flow+n*2.);
          float d=(st.x-center)/w;
          density+=exp(-d*d)*(.42+.29*sin(1.68*flow+n));
        }
        float fade=smoothstep(.015,.16,y)*(1.-smoothstep(.24,.94,y));
        gl_FragColor=vec4(1.,.91,.82,.32*density*fade);
      }`,
    }),
  );
  steam.raycast = () => undefined;
  steam.renderOrder = 5;
  return steam;
}

export function pourCoffee(scene: THREE.Scene) {
  const cup = place(scene, new THREE.Group(), [3.63, 0.006, 1.52]);
  const cream = surface("#f6e5ca", 0.18);
  const glaze = paint(768, 384, (ctx) => {
    const random = randomSequence(9);
    ctx.fillStyle = "#fffcf4";
    ctx.fillRect(0, 0, 768, 384);
    for (let i = 0; i < 950; i++) {
      ctx.fillStyle = random() < 0.98 ? "#92674939" : "#774d2d90";
      ctx.fillRect(
        random() * 768,
        random() * 384,
        random() * 1.5,
        random() * 1.5,
      );
    }
    const hues = ["#683322", "#bb4920", "#e68a2b", "#ffc460"];
    hues.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 138 - i * 12, 768, 11);
    });
  });
  const ceramic = turned(
    cup,
    [
      [0.344, 0.003],
      [0.39, 0.009],
      [0.394, 0.033],
      [0.432, 0.042],
      [0.464, 0.077],
      [0.486, 0.124],
      [0.493, 0.184],
      [0.495, 0.36],
      [0.499, 0.929],
      [0.5, 1.02],
      [0.497, 1.038],
      [0.487, 1.051],
      [0.471, 1.055],
      [0.455, 1.051],
      [0.445, 1.037],
      [0.442, 1.018],
      [0.434, 0.853],
      [0.417, 0.14],
      [0, 0.11],
    ],
    [0, 0, 0],
    new THREE.MeshStandardMaterial({
      map: glaze,
      roughness: 0.17,
      envMapIntensity: 0.46,
    }),
  );
  const uv = ceramic.geometry.getAttribute("uv");
  const profile = ceramic.geometry.getAttribute("position");
  for (let i = 0; i < uv.count; i++) {
    const y = profile.getY(i);
    uv.setY(
      i,
      Math.hypot(profile.getX(i), profile.getZ(i)) > 0.463 ? y / 1.06 : 0.98,
    );
  }
  wire(
    cup,
    [
      [0.433, 0.853, 0],
      [0.718, 0.88, 0],
      [0.846, 0.726, 0],
      [0.848, 0.534, 0],
      [0.708, 0.309, 0],
      [0.435, 0.231, 0],
    ],
    0.079,
    cream,
  );
  cup.rotation.y = -0.24;
  place(cup, brew(), [0, 0.958, 0]);
  turned(
    cup,
    [
      [0.442, 0.999],
      [0.434, 0.966],
      [0.418, 0.958],
      [0.405, 0.957],
    ],
    [0, 0, 0],
    surface("#50230e", 0.092),
  );
  const steam = place(cup, vapor(), [0, 1.569, 0]);
  return { cup, steam };
}
