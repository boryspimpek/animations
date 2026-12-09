// Efekty przejścia stylu (ścieżka „styl” na osi czasu, klip.js) – fx: cut (cięcie), flicker, page; czas trwania FX_DUR:
//  - mrugnięcie: styl przeskakuje kilka razy w nierównym rytmie jak zepsuty neon – flickerOn(p);
//  - przewrócenie strony: przez kadr przechodzi zagięcie kartki; przed zagięciem stary styl, za nim nowy,
//    na wierzchu odwrót przewracanej kartki (papier z prześwitującym, odbitym obrazem) i cień na nowej stronie.
//    Scena renderuje się wtedy dwa razy: stary styl do bufora, nowy na ekran, na wierzch nakładka z maską.

export const FX = { cut: 'cięcie', flicker: 'mrugnięcie', page: 'strona' };
export const FX_DUR = { cut: 0, flicker: 0.3, page: 0.6 };

/** mrugnięcie: [chwila 0…1, nowy styl?] – nierówny rytm, kończy na nowym */
const FLICKER = [[0, 1], [0.14, 0], [0.26, 1], [0.36, 0], [0.47, 1], [0.6, 0], [0.68, 1]];
export function flickerOn(p) {
  let v = 1;
  for (const [t, on] of FLICKER) if (p >= t) v = on;
  return v === 1;
}

export function createPageFlip(THREE, renderer) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const size = new THREE.Vector2();
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uOld: { value: rt.texture },
      uFold: { value: 0 }, // położenie zagięcia wzdłuż kierunku przewracania (0 = prawa krawędź, 1 = lewa)
      uAspect: { value: 16 / 9 },
      uPaper: { value: new THREE.Color(0xf1ede2) },
      uInk: { value: new THREE.Color(0x0b1a33) },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uOld; uniform float uFold, uAspect; uniform vec3 uPaper, uInk; varying vec2 vUv;
      void main() {
        // układ z proporcjami kadru; kierunek przewracania: z prawej w lewo, lekko w górę (skośne zagięcie)
        vec2 q = vec2(vUv.x * uAspect, vUv.y);
        vec2 dir = normalize(vec2(-1.0, 0.32));
        float span = dot(vec2(0.0, 1.0), dir) - dot(vec2(uAspect, 0.0), dir); // od prawego dolnego do lewego górnego rogu
        float s0 = dot(vec2(uAspect, 0.0), dir);
        float fold = s0 + uFold * span * 1.15 - 0.05;  // zagięcie (z zapasem, żeby zaczynało i kończyło poza kadrem)
        float d = dot(q, dir) - fold;                  // > 0: jeszcze nieprzewrócone (stary styl), < 0: nowa strona
        float back = fold - s0 + 0.05;                 // szerokość przewróconej części = jak daleko zaszło zagięcie
        vec4 col;
        if (d < 0.0) {
          // nowa strona: przezroczysto, tylko cień przy zagięciu
          float sh = exp(d / 0.035) * 0.45;
          col = vec4(0.0, 0.0, 0.0, sh);
        } else {
          // odwrót przewracanej kartki = odbicie przewróconej części kadru względem zagięcia
          vec2 m = q - 2.0 * d * dir;
          float edge = min(min(m.x, uAspect - m.x), min(m.y, 1.0 - m.y));
          if (edge >= 0.0) {
            vec3 ghost = texture2D(uOld, vec2(m.x / uAspect, m.y)).rgb;
            float lum = dot(ghost, vec3(0.299, 0.587, 0.114));
            vec3 paper = mix(uPaper, uInk, 0.14 * lum);    // prześwitujący, odbity stary obraz
            paper *= 0.72 + 0.28 * smoothstep(0.0, 0.35, d / 0.6); // zwój przy zagięciu ciemniejszy
            col = vec4(paper, 1.0);
            if (edge < 0.004) col.rgb = uInk;                // krawędź kartki
          } else {
            col = vec4(texture2D(uOld, vUv).rgb, 1.0);      // jeszcze nieprzewrócona część
          }
        }
        gl_FragColor = col;
        #include <colorspace_fragment>
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const overlay = new THREE.Scene();
  overlay.add(quad);
  const ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  return {
    /**
     * drawOld() – rysuje klatkę w starym stylu (do bufora), drawNew() – w nowym (na ekran); p = 0…1 postęp;
     * paper / ink – kolory odwrotu kartki.
     */
    render({ drawOld, drawNew, p, paper, ink }) {
      renderer.getDrawingBufferSize(size);
      if (rt.width !== size.x || rt.height !== size.y) rt.setSize(size.x, size.y);
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(rt);
      renderer.clear();
      drawOld();
      renderer.setRenderTarget(prev);
      drawNew();
      const e = p * p * (3 - 2 * p);
      mat.uniforms.uFold.value = e;
      mat.uniforms.uAspect.value = size.x / Math.max(1, size.y);
      if (paper != null) mat.uniforms.uPaper.value.set(paper);
      if (ink != null) mat.uniforms.uInk.value.set(ink);
      const ac = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(overlay, ocam);
      renderer.autoClear = ac;
    },
    dispose() {
      rt.dispose();
      mat.dispose();
      quad.geometry.dispose();
    },
  };
}
