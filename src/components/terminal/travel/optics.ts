import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { fracture, fractureDuration } from "./fracture";
import { center, duration, leadIn } from "./tunnel";

const vertexShader = /* glsl */ `
  varying vec2 st;
  void main() {
    st = uv;
    gl_Position = vec4(position.xy,0.,1.);
  }
`;

// Gather the brightest filaments at reduced resolution. Keeping the halo
// separate preserves the thin, sharply focused strands underneath it.
const diffuse = /* glsl */ `
  uniform sampler2D source;
  uniform vec2 pitch;
  varying vec2 st;
  void main() {
    vec3 light = vec3(0.);
    for(int i=-4; i<=4; i++) {
      float k=float(i);
      vec3 c = texture2D(source, st+pitch*k).rgb;
      light += min(c,vec3(6.))*exp(-.17*k*k);
    }
    gl_FragColor = vec4(light*.234,1.);
  }
`;

const develop = /* glsl */ `
  uniform sampler2D image, depth, halo;
  uniform mat4 shutter;
  uniform vec2 viewport;
  uniform float elapsed;
  varying vec2 st;

  void main() {
    vec2 p = st-.5;
    float edge = dot(p,p);
    vec2 ray = p*viewport/min(viewport.x,viewport.y);
    vec2 uv = .5+p*(.98+.084*edge);

    // Reproject the depth of this pixel through the camera 1/100 second
    // earlier. Close fragments streak faster and bank with the actual lens.
    float z = texture2D(depth, uv).x;
    vec4 previous = shutter*vec4(vec3(uv,z)*2.-1.,1.);
    vec2 velocity = clamp((previous.xy/previous.w*.5+.5)-uv,vec2(-.018),vec2(.018));
    velocity *= mix(.19,.63,smoothstep(.0,.3,edge));
    vec2 dispersion = p*(.0008+.011*edge);
    vec3 scene = vec3(0.);
    for(int i=0; i<6; i++) {
      float k = float(i)/5.-.5;
      vec3 sampleColor = texture2D(image,uv+velocity*k+dispersion*k).rgb;
      scene += min(sampleColor,vec3(10.))*vec3(1.-k*1.35,1.,1.+k*1.35);
    }
    scene /= 6.;
    vec3 glow = texture2D(halo,uv).rgb;
    scene += .25*glow;
    // Light from the hottest knots catches the horizontal lens elements.
    vec3 flare = vec3(0.);
    for (int i=-4; i<=4; i++){
      float j = float(i);
      vec3 g = texture2D(halo,uv+vec2(.007*j*abs(j),0.)).rgb;
      flare += max(g-.82,0.)*exp(-.42*abs(j));
    }
    scene += flare*vec3(.057,.086,.128);
    scene *= 1.02-smoothstep(.045,.57,edge)*.87;

    // Coarse CRT rows shear apart under the initial pulse. The terminal
    // appears to stretch into the same scan lines as the tunnel beyond it.
    float alpha = 1.;
    if(elapsed<1.06){
      float stepIn=smoothstep(.03,.92,elapsed);
      float row=floor(ray.y*104.);
      float seed=fract(sin(dot(vec2(row,floor(elapsed*23.)),vec2(131.94,13.87)))*1874.);
      vec2 pos=abs(ray);
      float extent=length(viewport)/min(viewport.x,viewport.y);
      float span=extent*(.036*stepIn+.71*stepIn*stepIn);
      float gap=max(pos.x*.84-.038-(seed-.5)*.11,pos.y*1.23);
      float rim=gap-span;
      float live=smoothstep(.0,.22,elapsed)*(1.-smoothstep(.76,1.,elapsed));
      float sweep=exp(-abs(rim)*52.)*live;
      float phosphor=exp(-pos.y*107.)*exp(-pos.x*6.)*live*(1.-smoothstep(.25,.72,elapsed));
      float scan=.5+.5*cos(ray.y*1120.);
      alpha=1.-smoothstep(-.008,.014,rim);
      alpha=max(alpha,min(1.,sweep*.84+phosphor*3.));
      alpha*=smoothstep(0.,.12,elapsed);
      alpha=mix(alpha,1.,smoothstep(.76,.91,elapsed));
      scene*=1.-.42*scan*live;
      scene+=vec3(.085,2.4,.65)*(sweep*(seed*1.6+.2)+phosphor*4.);
    }

    vec3 color = 1.-exp(-scene);
    color = pow(max(vec3(0.),color),vec3(.561));
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+elapsed));
    gl_FragColor = vec4((color + .022*(grain-.5))*alpha, alpha);
  }
`;

export function optics(renderer: THREE.WebGLRenderer, forward: boolean) {
  const exit = fracture(forward);
  const vanishingPoint = new THREE.Vector3();
  const type = renderer.extensions.has("EXT_color_buffer_float")
    ? THREE.HalfFloatType
    : THREE.UnsignedByteType;
  const frame = new THREE.WebGLRenderTarget(1, 1, {
    type,
    depthTexture: new THREE.DepthTexture(1, 1),
  });
  const wide = new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false });
  const halo = wide.clone();
  const pitch = new THREE.Vector2();
  const blur = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: diffuse,
    uniforms: {
      source: { value: frame.texture },
      pitch: { value: pitch },
    },
  });
  const viewport = new THREE.Vector2();
  const shutter = new THREE.Matrix4();
  const elapsed = { value: 0 };
  const lens = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: develop,
    uniforms: {
      viewport: { value: viewport },
      shutter: { value: shutter },
      image: { value: frame.texture },
      depth: { value: frame.depthTexture },
      halo: { value: halo.texture },
      elapsed,
    },
  });
  const quad = new FullScreenQuad(blur);
  return {
    render(
      scene: THREE.Scene,
      camera: THREE.Camera,
      previous: THREE.Camera,
      time: number,
    ) {
      renderer.getDrawingBufferSize(viewport);
      const { x, y } = viewport;
      frame.setSize(x, y);
      wide.setSize(Math.ceil(x / 6), Math.ceil(y / 6));
      halo.setSize(wide.width, wide.height);
      renderer.setRenderTarget(frame);
      renderer.render(scene, camera);
      quad.material = blur;
      blur.uniforms.source!.value = frame.texture;
      pitch.set(1.48 / wide.width, 0);
      renderer.setRenderTarget(wide);
      quad.render(renderer);
      blur.uniforms.source!.value = wide.texture;
      pitch.set(0, 1.48 / wide.height);
      renderer.setRenderTarget(halo);
      quad.render(renderer);
      elapsed.value = time;
      shutter
        .copy(camera.projectionMatrix)
        .multiply(previous.matrixWorldInverse)
        .multiply(camera.matrixWorld)
        .multiply(camera.projectionMatrixInverse);
      const impact = time - (duration + leadIn - fractureDuration);
      if (impact > 0) exit.target.setSize(x, y);
      renderer.setRenderTarget(impact > 0 ? exit.target : null);
      quad.material = lens;
      quad.render(renderer);
      if (impact > 0) {
        center(
          -camera.position.z + (forward ? 11 : -11),
          vanishingPoint,
        ).project(camera);
        exit.draw(renderer, impact, vanishingPoint);
      }
    },
    dispose() {
      exit.dispose();
      frame.dispose();
      wide.dispose();
      halo.dispose();
      quad.dispose();
      blur.dispose();
      lens.dispose();
    },
  };
}
