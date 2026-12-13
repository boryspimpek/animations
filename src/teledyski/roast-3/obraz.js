// Łańcuch obrazu Roast: render → poświata (neony, rampa, LED-y) → raster komiksowy w ciemnych partiach → wyjście.
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const OBRAZ = {
  poswiata: 0.5,
  raster: 1, // siła rastra
  oczko: 5, // wielkość oczka rastra [px przy 1080p]
};

const HalftoneShader = {
  uniforms: { tDiffuse: { value: null }, res: { value: null }, amt: { value: 1 }, cell: { value: 6 } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; uniform vec2 res; uniform float amt; uniform float cell; varying vec2 vUv;
void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(0.299,0.587,0.114));
vec2 p = mat2(0.7071,-0.7071,0.7071,0.7071) * (vUv * res); vec2 g = fract(p / cell) - 0.5;
float r = 0.5 * sqrt(clamp(l * 5.0, 0.0, 1.0)); float dm = 1.0 - smoothstep(r - 0.07, r + 0.07, length(g));
float w = amt * (1.0 - smoothstep(0.08, 0.4, l)) * smoothstep(0.002, 0.015, l);
gl_FragColor = vec4(mix(c.rgb, c.rgb * (0.55 + 0.8 * dm), w), c.a); }`,
};

export function createPipeline(THREE, { renderer, scene, camera, P = OBRAZ }) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), P.poswiata, 0.45, 0.85);
  composer.addPass(bloom);
  const halftone = new ShaderPass({ ...HalftoneShader, uniforms: { ...HalftoneShader.uniforms, res: { value: new THREE.Vector2(1, 1) } } });
  composer.addPass(halftone);
  composer.addPass(new OutputPass());
  let h = 1080;
  return {
    resize(size) {
      const pr = renderer.getPixelRatio();
      composer.setPixelRatio(pr);
      composer.setSize(size.width, size.height);
      halftone.uniforms.res.value.set(size.width * pr, size.height * pr);
      h = size.height * pr;
    },
    render() {
      bloom.strength = P.poswiata;
      bloom.enabled = P.poswiata > 0;
      halftone.uniforms.amt.value = P.raster;
      halftone.enabled = P.raster > 0;
      halftone.uniforms.cell.value = (P.oczko * h) / 1080;
      composer.render();
    },
    dispose() {
      composer.dispose();
    },
  };
}
