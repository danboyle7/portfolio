import * as THREE from "three";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// Cache contact shading between camera changes. The two continuously moving
// surfaces (wax and vapor) are translucent or luminous and excluded from AO.
export function contactLighting(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
) {
  if (!renderer.extensions.has("EXT_color_buffer_float")) return;
  const pass = new GTAOPass(scene, camera);
  pass.output = GTAOPass.OUTPUT.Off;
  pass.updateGtaoMaterial({
    radius: 0.42,
    thickness: 0.68,
    scale: 1.65,
    samples: 16,
  });
  pass.updatePdMaterial({ radius: 4, rings: 2, samples: 10 });
  const multiply = new THREE.ShaderMaterial({
    uniforms: { light: { value: pass.gtaoMap } },
    vertexShader: `
      varying vec2 st;
      void main() {st=uv; gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader: `
      uniform sampler2D light;
      varying vec2 st;
      void main() {
        float ao=texture2D(light,st).r;
        gl_FragColor=vec4(vec3(mix(.28,1.,ao)),1.);
      }
    `,
    blending: THREE.MultiplyBlending,
    premultipliedAlpha: true,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const quad = new FullScreenQuad(multiply);
  const omit: THREE.Object3D[] = [];
  scene.traverse((obj) => {
    if (
      obj instanceof THREE.Sprite ||
      (obj instanceof THREE.Mesh &&
        obj.material instanceof THREE.Material &&
        (obj.material.transparent ||
          obj.material instanceof THREE.ShaderMaterial))
    )
      omit.push(obj);
  });
  const lastView = new THREE.Matrix4();
  let needsUpdate = true;
  return {
    resize(width: number, height: number) {
      const scale = Math.min(1, 1440 / width, 900 / height);
      pass.setSize(Math.ceil(width * scale), Math.ceil(height * scale));
      needsUpdate = true;
    },
    render(geometryMoved: boolean) {
      if (
        needsUpdate ||
        geometryMoved ||
        !lastView.equals(camera.matrixWorld)
      ) {
        lastView.copy(camera.matrixWorld);
        needsUpdate = false;
        const hidden = omit.filter((obj) => obj.visible);
        for (const obj of hidden) obj.visible = false;
        // OUTPUT.Off leaves the filtered texture available without copying
        // color. The main render retains its native resolution and MSAA.
        pass.render(
          renderer,
          pass.gtaoRenderTarget,
          pass.pdRenderTarget,
          0,
          false,
        );
        renderer.setRenderTarget(null);
        for (const obj of hidden) obj.visible = true;
      }
      renderer.autoClear = false;
      quad.render(renderer);
      renderer.autoClear = true;
    },
    dispose() {
      pass.dispose();
      pass.gtaoMaterial.dispose();
      pass.blendMaterial.dispose();
      quad.dispose();
      multiply.dispose();
    },
  };
}
