// Ekran-twarz diwy AI: canvas z symbolami (rysowany co klatkę z czasu) + shader kineskopu
// (bursztynowy fosfor, wypukłe szkło, linie skanowania, wyłączanie: obraz zwija się w kreskę, potem w punkt).
const CW = 512;
const CH = 384;

export const SCREEN_MODES = {
  fala: 'fala (śpiew)',
  pytajnik: '?',
  wykrzyknik: '!',
  kropki: '. . .',
  ladowanie: 'ładowanie',
  e404: '404 HUMAN NOT FOUND',
  haha: 'HA HA HA',
  oczy: 'oczy z rzęsami',
  przewraca: 'przewraca oczami',
  wzrusza: '¯\\_(ツ)_/¯',
  micdrop: 'MIC DROP',
  tekst: 'tekst (z napisów)',
  grawlix: '#@$%! (cenzura)',
  clawd: 'Clawd (maskotka)',
};

const fr = (x) => x - Math.floor(x);
const pulse = (b, k = 5) => Math.exp(-fr(b) * k);


const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D tMap;
  uniform float uTime, uOff, uBright, uScan;
  uniform vec3 uTint;
  varying vec2 vUv;

  float rbox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    vec2 d = p * (1.0 + 0.09 * dot(p, p));            // wypukłe szkło
    // wyłączanie: 0–0.45 zwija w poziomą kreskę, 0.45–0.8 kreska w punkt, 0.8–1 punkt gaśnie
    float sy = 1.0 - 0.99 * smoothstep(0.0, 0.45, uOff);
    float sx = 1.0 - 0.99 * smoothstep(0.45, 0.8, uOff);
    vec2 q = vec2(d.x / sx, d.y / sy);
    float inside = step(abs(q.x), 1.0) * step(abs(q.y), 1.0);
    float lum = texture2D(tMap, q * 0.5 + 0.5).r * inside;
    float boost = 1.0 + 1.5 * smoothstep(0.0, 0.45, uOff);
    float on = 1.0 - smoothstep(0.4, 0.5, uOff);
    vec3 col = uTint * (lum * uBright * boost * on + 0.05 * inside * (1.0 - smoothstep(0.0, 0.3, uOff)));
    // kreska i punkt
    float line = exp(-abs(d.y) * 90.0) * step(abs(d.x), sx) * smoothstep(0.3, 0.45, uOff) * (1.0 - smoothstep(0.75, 0.85, uOff));
    float dotp = exp(-length(d) * 28.0) * smoothstep(0.7, 0.8, uOff) * (1.0 - smoothstep(0.85, 1.0, uOff));
    col += (uTint * 0.7 + 0.3) * (line + dotp) * uBright * 2.0;
    // linie skanowania i lekkie migotanie
    col *= 1.0 - uScan * (0.5 + 0.5 * sin(vUv.y * 3.14159 * 190.0));
    col *= 0.97 + 0.03 * sin(uTime * 113.0);
    // winieta kineskopu i zaokrąglone rogi
    col *= smoothstep(1.55, 0.55, length(d));
    float m = rbox(p, vec2(1.0), 0.28);
    col *= 1.0 - smoothstep(-0.03, 0.0, m);
    // ciemne szkło (zawsze trochę odbija)
    col += vec3(0.012, 0.011, 0.01) * (1.0 - smoothstep(-0.03, 0.0, m));
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createScreen(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = CW;
  canvas.height = CH;
  const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  const uniforms = {
    tMap: { value: tex },
    uTime: { value: 0 },
    uOff: { value: 0 },
    uBright: { value: 2.4 },
    uScan: { value: 0.22 },
    uTint: { value: new THREE.Color(0xffa733) },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader });

  const glow = (blur = 22) => {
    g.shadowColor = '#fff';
    g.shadowBlur = blur;
  };
  const text = (s, font, x, y, scale = 1, rot = 0, alpha = 1) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.scale(scale, scale);
    g.globalAlpha = alpha;
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(s, 0, 0);
    g.restore();
  };

  const eyes = ({ look = 0, lookY = 0, blink = 0, roll = -1, lids = 0 }) => {
    for (const s of [-1, 1]) {
      const cx = CW / 2 + s * 105;
      const cy = CH / 2 + 5;
      const ry = 82 * (1 - 0.92 * blink);
      g.save();
      g.beginPath();
      g.ellipse(cx, cy, 58, ry, 0, 0, Math.PI * 2);
      g.fill();
      g.clip();
      // źrenica (czarna dziura w świecącym oku)
      g.shadowBlur = 0;
      g.fillStyle = '#000';
      let px = cx + look * 26;
      let py = cy + lookY * 40 + 12;
      if (roll >= 0) {
        // przewracanie oczami: źrenica wędruje łukiem po górze oka
        const a = Math.PI * (1.15 - 1.3 * roll);
        px = cx + Math.cos(a) * 30;
        py = cy - Math.abs(Math.sin(a)) * 52;
      }
      g.beginPath();
      g.arc(px, py, 26, 0, Math.PI * 2);
      g.fill();
      if (lids > 0) g.fillRect(cx - 70, cy - 90, 140, 180 * lids * 0.5); // opuszczona powieka
      g.restore();
      // rzęsy – na zewnątrz, nad okiem
      g.lineWidth = 9;
      g.lineCap = 'round';
      const top = cy - ry - 2 + 180 * lids * 0.5 * (ry / 82);
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + s * (0.35 + i * 0.32);
        const x0 = cx + Math.cos(a) * 52;
        const y0 = Math.min(cy + Math.sin(a) * ry * 0.95, top + 25 * i);
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x0 + Math.cos(a) * 36 + s * 8, y0 + Math.sin(a) * 30 - 6);
        g.stroke();
      }
    }
  };

  /**
   * Rysuje zawartość ekranu. mode – klucz z SCREEN_MODES; u – beat od początku tego stanu; b – beat globalny;
   * t – sekundy; look – kierunek patrzenia (oczy) -1..1; amp – głośność śpiewu 0..1.
   */
  const draw = ({ mode, u = 0, b = 0, t = 0, look = 0, amp = 0, text: msg = '', t0 = 0 }) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.fillStyle = '#000';
    g.shadowBlur = 0;
    g.fillRect(0, 0, CW, CH);
    g.fillStyle = '#fff';
    g.strokeStyle = '#fff';
    glow();
    const p = pulse(b);
    const serif = (px) => `bold ${px}px Georgia, 'Times New Roman', serif`;
    const mono = (px) => `bold ${px}px 'Courier New', monospace`;

    switch (mode) {
      case 'fala': {
        // oscylogram: drga z wokalem; przy ciszy prawie płaska linia
        g.lineWidth = 9;
        g.lineJoin = 'round';
        g.beginPath();
        for (let x = 30; x <= CW - 30; x += 4) {
          const e = Math.sin(((x - 30) / (CW - 60)) * Math.PI);
          const y =
            CH / 2 +
            e * (amp * 125 * Math.sin(x * 0.052 + t * 17) * Math.sin(x * 0.013 - t * 4.1) + 3 * Math.sin(x * 0.4 + t * 40));
          x === 30 ? g.moveTo(x, y) : g.lineTo(x, y);
        }
        g.stroke();
        break;
      }
      case 'pytajnik':
        text('?', serif(330), CW / 2, CH / 2 + 18, 1 + 0.12 * p, 0.14 * Math.sin(Math.PI * b));
        break;
      case 'wykrzyknik':
        text('!', serif(330), CW / 2, CH / 2 + 18, 1 + 0.28 * p, 0.05 * Math.sin(Math.PI * b), 0.45 + 0.55 * p);
        break;
      case 'kropki': {
        const n = Math.min(3, Math.floor(fr(u / 4) * 4) + 1); // kropka na każdy beat, czwarty beat – trzy kropki migają
        const blinkAll = Math.floor(fr(u / 4) * 4) === 3 && fr(u * 2) > 0.5;
        for (let i = 0; i < 3; i++) {
          if (i >= n || blinkAll) continue;
          g.beginPath();
          g.arc(CW / 2 + (i - 1) * 110, CH / 2 + 10 - 18 * pulse(b, 8) * (i === n - 1 ? 1 : 0), 30, 0, Math.PI * 2);
          g.fill();
        }
        break;
      }
      case 'ladowanie': {
        text('THINKING', mono(52), CW / 2, CH / 2 - 70);
        const k = fr(u / 4);
        g.lineWidth = 7;
        g.strokeRect(70, CH / 2 + 10, CW - 140, 60);
        g.fillRect(84, CH / 2 + 24, (CW - 168) * Math.min(1, k * 1.15), 32);
        break;
      }
      case 'e404':
        text('404', mono(190), CW / 2, CH / 2 - 35, 1 + 0.06 * p);
        text('HUMAN NOT FOUND', mono(40), CW / 2, CH / 2 + 95, 1, 0, fr(t * 1.6) < 0.7 ? 1 : 0.25);
        break;
      case 'haha': {
        g.font = serif(150);
        g.textBaseline = 'middle';
        g.textAlign = 'left';
        const s = 'HA HA HA ';
        const w = g.measureText(s).width;
        const x0 = -fr(t * 0.9) * w;
        for (let i = 0; i < 3; i++) g.fillText(s, x0 + i * w, CH / 2 + 12 - 22 * p * (i % 2 ? -1 : 1));
        break;
      }
      case 'oczy': {
        const ph = fr(u / 4);
        const blink = ph > 0.9 ? Math.sin(((ph - 0.9) / 0.1) * Math.PI) : 0; // mrugnięcie pod koniec każdych 4 beatów
        eyes({ look, blink, lookY: -0.1 * p });
        break;
      }
      case 'przewraca': {
        const k = Math.min(1, fr(u / 4) * 1.6);
        eyes({ roll: k, lids: 0.55 });
        break;
      }
      case 'wzrusza':
        text('¯\\_(ツ)_/¯', `bold 86px 'Segoe UI Symbol', 'Yu Gothic', 'MS Gothic', sans-serif`, CW / 2, CH / 2 + 5 - 22 * p, 1, 0);
        break;
      case 'tekst': {
        // dowolny krótki tekst (np. z napisów): wskakuje z podbiciem, potem pulsuje na beat
        const k = Math.min(1, (t - t0) / 0.15);
        const sc = (1 + 0.6 * Math.pow(1 - k, 2)) * (1 + 0.08 * p);
        const px = msg.length <= 2 ? 300 : msg.length <= 4 ? 190 : Math.max(70, 900 / msg.length);
        g.font = serif(px);
        const fit = Math.min(1, (CW * 0.86) / g.measureText(msg).width);
        g.save();
        g.translate(CW / 2, CH / 2 + 15);
        g.scale(sc * fit, sc * fit);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(msg, 0, 0);
        g.restore();
        break;
      }
      case 'clawd': {
        // maskotka Clawd (pixel-art jak w logo Claude Code): tułów z oczami, łapki po bokach, 4 nóżki;
        // podskakuje na beat, nóżki przestępują co beat, mruga co 4 beaty
        const PW = 20; // piksel 1:2 (jak półbloki w terminalu)
        const PH = 40;
        const ox = CW / 2 - 9 * PW;
        const oy = CH / 2 - 2.5 * PH + 8 - 16 * pulse(b, 6);
        const px = (x, y, dy = 0) => g.fillRect(ox + x * PW - 0.5, oy + y * PH + dy - 0.5, PW + 1, PH + 1);
        for (let x = 3; x <= 14; x++) px(x, 0), px(x, 1), px(x, 3); // tułów
        for (let x = 1; x <= 16; x++) px(x, 2); // pas z łapkami
        const step = Math.floor(b) % 2;
        for (const [x, k] of [[4, 0], [6, 1], [11, 0], [13, 1]]) px(x, 4, k === step ? -10 * pulse(b, 4) : 0); // nóżki
        // oczy: pionowe szczeliny (czarne), mrugnięcie pod koniec co 4 beatów
        const ph = fr(b / 4);
        const blink = ph > 0.9 ? Math.sin(((ph - 0.9) / 0.1) * Math.PI) : 0;
        g.shadowBlur = 0;
        g.fillStyle = '#000';
        const eh = PH * (1 - 0.85 * blink);
        for (const x of [5, 12]) g.fillRect(ox + x * PW, oy + PH + (PH - eh) / 2, PW, eh);
        break;
      }
      case 'grawlix': {
        // cenzura: symbole tasują się 12 razy na sekundę i podskakują
        const sym = ['#', '@', '$', '%', '!', '&', '*', '?'];
        const n = 5;
        g.font = serif(150);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        for (let i = 0; i < n; i++) {
          const ch = sym[(i * 3 + Math.floor(t * 12)) % sym.length];
          const x = CW / 2 + (i - (n - 1) / 2) * 92;
          const y = CH / 2 + 15 + Math.sin(t * 25 + i * 1.7) * 14;
          g.save();
          g.translate(x, y);
          g.rotate(Math.sin(t * 17 + i) * 0.25);
          g.fillText(ch, 0, 0);
          g.restore();
        }
        break;
      }
      case 'micdrop': {
        const k = Math.min(1, fr(u / 4) * 4); // pieczątka: wpada z dużej skali
        const sc = 1 + 1.6 * Math.pow(1 - k, 3);
        text('MIC', serif(150), CW / 2, CH / 2 - 70, sc, -0.06, Math.min(1, k * 2));
        text('DROP', serif(150), CW / 2, CH / 2 + 80, sc, -0.06, Math.min(1, k * 2));
        break;
      }
    }
    tex.needsUpdate = true;
  };

  return {
    material,
    uniforms,
    draw,
    set off(v) {
      uniforms.uOff.value = v;
    },
    dispose() {
      tex.dispose();
      material.dispose();
    },
  };
}

/** wypukła płaszczyzna ekranu (lekki brzuszek kineskopu) */
export function screenGeometry(THREE, w, h, bulge = 0.012) {
  const geo = new THREE.PlaneGeometry(w, h, 24, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (w / 2);
    const y = pos.getY(i) / (h / 2);
    pos.setZ(i, bulge * (1 - x * x * 0.7) * (1 - y * y * 0.7));
  }
  geo.computeVertexNormals();
  return geo;
}
