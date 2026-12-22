// Estúdio 3D caprichado: céu físico com hora do dia, reflexos do céu, sombras suaves, oclusão de ambiente (GTAO),
// brilho nas luzes (bloom), fachadas de vidro que refletem, árvores e carros detalhados, e a página (cartão, lista, mapa 2D).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { HorizontalTiltShiftShader } from 'three/addons/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/addons/shaders/VerticalTiltShiftShader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
const AQUI = new URL('.', import.meta.url).href;
import { lista, CASAS } from './modelos.js';
export { THREE, RoundedBoxGeometry, mergeGeometries };

const CSS = `*{box-sizing:border-box;margin:0}
html,body{height:100%;overflow:hidden;background:#9fc3df;font:400 15px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1d2433}
canvas{display:block}
.card{position:fixed;left:24px;top:24px;width:300px;background:rgba(255,255,255,.9);backdrop-filter:blur(8px);border-radius:16px;box-shadow:0 10px 30px rgba(20,40,60,.18);overflow:hidden}
.card .faixa{height:14px}.card .in{padding:14px 18px 18px}
.card small{color:#5b6576;letter-spacing:.04em;text-transform:uppercase;font-size:11px}
.card h1{font-size:22px;margin:2px 0 2px}.card p{color:#4a5466;font-size:14px}
.card .lin{display:flex;justify-content:space-between;margin-top:10px;font-size:14px;border-top:1px solid #e6e9ef;padding-top:8px}.card b{font-weight:600}
.bts{position:fixed;right:276px;top:24px;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;max-width:calc(100vw - 620px)}
button{border:0;border-radius:12px;padding:10px 14px;background:rgba(255,255,255,.92);font:600 14px system-ui,sans-serif;color:#1d2433;cursor:pointer;box-shadow:0 6px 18px rgba(20,40,60,.15)}
button.on{background:#1d2433;color:#fff}button:focus-visible{outline:3px solid #2f6fd6;outline-offset:2px}
.grupo{display:flex;background:rgba(255,255,255,.92);border-radius:12px;box-shadow:0 6px 18px rgba(20,40,60,.15);padding:3px}
.grupo button{box-shadow:none;background:transparent;padding:7px 11px;border-radius:9px}.grupo button.on{background:#1d2433}
#mapa{position:fixed;right:276px;top:76px;width:300px;height:300px;background:rgba(255,255,255,.94);border-radius:16px;box-shadow:0 10px 30px rgba(20,40,60,.18);padding:10px;display:none}
#mapa.on{display:block}
.dica{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:rgba(29,36,51,.75);color:#fff;padding:8px 14px;border-radius:20px;font-size:13px}`;

// ------------------------------------------------------------------ ruído (para texturas procedurais)
const P = new Uint8Array(512); { const p = [...Array(256).keys()]; let s = 1234; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
function ruido(x, y) { const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y); const f = t => t * t * (3 - 2 * t), u = f(x), v = f(y), h = (i, j) => P[P[X + i] + Y + j] / 255; return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v; }
export function fbm(x, y, o = 5) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += ruido(x * f, y * f) * a; a *= .5; f *= 2; } return s; }

export function monta(cfg) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const casa = CASAS[cfg.i], corG = casa[2] || '#888', fmt = n => n.toLocaleString('pt-BR');
  document.body.insertAdjacentHTML('afterbegin', `<div class="card" role="region" aria-label="Casa atual"><div class="faixa" style="background:${corG}"></div><div class="in"><small>${cfg.local} · casa ${cfg.i + 1}</small><h1>${cfg.titulo || casa[0]}</h1><p>${cfg.desc}</p><div class="lin"><span>Preço</span><b>R$ ${fmt(cfg.preco)}</b></div><div class="lin"><span>Aluguel</span><b>R$ ${fmt(Math.round(cfg.preco * .08 / 10) * 10)}</b></div><div class="lin"><span>Dono</span><b>Sem dono</b></div></div></div>
<div class="bts"><div class="grupo" role="group" aria-label="Hora do dia"><button data-h="dia">Dia</button><button data-h="tarde">Pôr do sol</button><button data-h="noite">Noite</button></div><button id="bm" aria-pressed="true" class="on">Efeito maquete</button><button id="bq" aria-pressed="true" class="on">Qualidade alta</button><button id="b2d" aria-pressed="false">Tabuleiro 2D</button><button id="bgira" class="on" aria-pressed="true">Câmera girando</button></div>
<div id="mapa" aria-label="Tabuleiro 2D"><canvas id="m2d" width="560" height="560" style="width:280px;height:280px"></canvas></div><div class="dica">Arraste para girar · role para aproximar</div>`);
  lista(cfg.i);

  // ---------- renderizador, cena e câmera
  const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  const DPR = Math.min(devicePixelRatio, 1.5); R.setPixelRatio(DPR); R.setSize(innerWidth, innerHeight);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .55;
  document.body.prepend(R.domElement);
  const cena = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(cfg.fov || 38, innerWidth / innerHeight, .3, 3000);
  cam.position.set(...(cfg.cam || [30, 28, 52]));
  const ctl = new OrbitControls(cam, R.domElement); ctl.target.set(...(cfg.alvo || [0, 8, -30])); ctl.enableDamping = true; ctl.dampingFactor = .06; ctl.maxPolarAngle = 1.45; ctl.minDistance = 8; ctl.maxDistance = cfg.maxD || 130; ctl.autoRotate = true; ctl.autoRotateSpeed = .35;

  // ---------- céu físico + luz do sol + luz do céu; a hora do dia muda tudo
  const ceuFisico = new Sky();   // só para a luz ambiente de reserva
  // céu desenhado: degradê do zênite ao horizonte e o brilho em volta do sol (controle total das cores)
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(2500, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { zen: { value: new THREE.Color() }, meio: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, solC: { value: new THREE.Color() }, solD: { value: new THREE.Vector3(0, 1, 0) }, forca: { value: 1 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 zen, meio, hor, solC, solD; uniform float forca; varying vec3 vD; void main(){ float y = max(vD.y, 0.); vec3 c = mix(hor, meio, smoothstep(0., .18, y)); c = mix(c, zen, smoothstep(.18, .75, y)); float s = max(dot(normalize(vD), normalize(solD)), 0.); c += solC * (pow(s, 8.) * .35 + pow(s, 90.) * .9 + smoothstep(.9994, .9997, s) * 2.) * forca; if (vD.y < 0.) c = hor * .9; gl_FragColor = vec4(c, 1.); }' }));
  cena.add(ceu); const CEUS = { dia: ['#3f80c6', '#93bde3', '#d4e2ea', '#fff1d0'], tarde: ['#4a5c90', '#c9a49a', '#efc39a', '#ffcf9a'], noite: ['#04070f', '#0b1426', '#18243a', '#000000'] };
  const ceuEnv = new Sky(); ceuEnv.scale.setScalar(1000); const cenaEnv = new THREE.Scene(); cenaEnv.add(ceuEnv);
  const pm = new THREE.PMREMGenerator(R); let envRT = null;
  const sol = new THREE.DirectionalLight('#fff', 3); sol.castShadow = true; const SR = cfg.sombra || 90;
  sol.shadow.mapSize.set(4096, 4096); Object.assign(sol.shadow.camera, { left: -SR, right: SR, top: SR, bottom: -SR, near: 1, far: 600 }); sol.shadow.bias = -.0002; sol.shadow.normalBias = .04;
  sol.target.position.set(...(cfg.foco || [0, 0, -25])); cena.add(sol, sol.target);
  const hemi = new THREE.HemisphereLight('#cfe4ff', '#6b6350', .4); cena.add(hemi);
  cena.fog = new THREE.FogExp2('#c6d6e4', cfg.nevoa || .0022);
  const luzes = [];           // materiais que acendem à noite: [material, intensidade de dia, de noite]
  const janelasAcesas = [];   // materiais de fachada com emissiveMap
  const AZ = cfg.azimute ?? 215;        // direção de onde vem o sol (graus; 180 = de frente para a câmera padrão)
  const HORAS = {
    dia: { el: 48, turb: .9, ray: 3.4, exp: .55, sol: '#fff1dc', solI: 3.1, hemi: .3, nevoa: '#d0dee7', jan: 0, luz: 0, bloom: .16, env: .55, nuvem: '#ffffff', nuvA: .95 },
    tarde: { el: 7, turb: 6, ray: 2.6, exp: .6, sol: '#ffac66', solI: 2.7, hemi: .2, nevoa: '#e9c3a0', jan: .55, luz: .6, bloom: .32, env: .5, nuvem: '#ffc49a', nuvA: .9 },
    noite: { el: -9, turb: 1, ray: .4, exp: .85, sol: '#8fa8d8', solI: .35, hemi: .14, nevoa: '#18243a', jan: .55, luz: 1, bloom: .5, env: .3, nuvem: '#2a3550', nuvA: .5 }
  };
  // céus de verdade (HDRI) para a luz ambiente e os reflexos; a imagem é girada para o sol dela coincidir com o sol da cena
  const HDR = { dia: 'tex/quarry_01_1k.hdr', tarde: 'tex/spruit_sunrise_1k.hdr', noite: 'tex/moonless_golf_1k.hdr' }, hdrTex = {}, hdrEnv = {}, hdrP = {};
  function carregaHDR(h, solDir) {
    if (hdrP[h]) return hdrP[h];
    return hdrP[h] = new RGBELoader().loadAsync(AQUI + HDR[h]).then(t => {
      const { data, width: w, height: hh } = t.image, c = data.length / (w * hh), f = THREE.DataUtils.fromHalfFloat, meia = data instanceof Uint16Array;
      if (h !== 'noite') { let mx = -1, col = 0; for (let y = 0; y < hh / 2; y += 2) for (let x = 0; x < w; x += 2) { const i = (y * w + x) * c, l = meia ? f(data[i]) + f(data[i + 1]) : data[i] + data[i + 1]; if (l > mx) { mx = l; col = x; } }
        const alvo = (Math.atan2(solDir.z, solDir.x) / (Math.PI * 2) + .5) * w, sh = Math.round(alvo - col + w * 4) % w, cp = data.slice();
        for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const a = (y * w + x) * c, b = (y * w + (x + sh) % w) * c; for (let k = 0; k < c; k++) data[b + k] = cp[a + k]; } t.needsUpdate = true; }
      t.mapping = THREE.EquirectangularReflectionMapping; hdrTex[h] = t; hdrEnv[h] = pm.fromEquirectangular(t).texture; return t; }).catch(() => { });
  }
  // nuvens: cúpula com nuvens desenhadas por ruído, girando devagar
  const nuvT = (() => { const W2 = 512, H2 = 256, c = document.createElement('canvas'); c.width = W2; c.height = H2; const g = c.getContext('2d'), im = g.createImageData(W2, H2), V = new Float32Array(W2 * H2);
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const u = x / W2, v = y / H2; V[y * W2 + x] = fbm(u * 16 + Math.sin(v * 3) * .5, v * 8, 5) * .7 + fbm(u * 6 + 30, v * 3 + 7, 3) * .5; }
    const ord = Array.from(V.filter((_, k) => k % 7 === 0)).sort((a, b) => a - b), p0 = ord[Math.floor(ord.length * .58)], p1 = ord[Math.floor(ord.length * .93)];
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const v = y / H2, d = Math.min(1, Math.max(0, (V[y * W2 + x] - p0) / (p1 - p0))), alt = Math.sin(Math.min(1, v / .95) * Math.PI) ** .6, a = d * alt, i = (y * W2 + x) * 4, sh = 190 + 65 * d;
      im.data[i] = sh; im.data[i + 1] = sh; im.data[i + 2] = sh + 8; im.data[i + 3] = a * 240; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; })();
  const nuvens = new THREE.Mesh(new THREE.SphereGeometry(1700, 48, 12, 0, Math.PI * 2, Math.PI * .08, Math.PI * .42), new THREE.MeshBasicMaterial({ map: nuvT, transparent: true, depthWrite: false, fog: false, side: THREE.BackSide }));
  nuvens.position.y = -120; nuvens.renderOrder = -1; cena.add(nuvens);
  const estrelas = (() => { const n = 1400, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, y = Math.random() ** .7, r = Math.sqrt(1 - y * y); p.set([Math.cos(a) * r * 2200, y * 2200 + 40, Math.sin(a) * r * 2200], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: '#dfe8ff', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: .85 })); m.visible = false; cena.add(m); return m; })();
  let hora = cfg.hora || 'dia';
  function poeHora(h) {
    hora = h; const H = HORAS[h], th = THREE.MathUtils.degToRad(90 - Math.max(H.el, -2)), ph = THREE.MathUtils.degToRad(AZ), v = new THREE.Vector3().setFromSphericalCoords(1, th, ph);
    for (const s of [ceuEnv]) { const u = s.material.uniforms; u.turbidity.value = H.turb; u.rayleigh.value = H.ray; u.mieCoefficient.value = h === 'dia' ? .0018 : .005; u.mieDirectionalG.value = .8; u.sunPosition.value.copy(v); }
    { const k = CEUS[h], u = ceu.material.uniforms; u.zen.value.set(k[0]).convertSRGBToLinear(); u.meio.value.set(k[1]).convertSRGBToLinear(); u.hor.value.set(k[2]).convertSRGBToLinear(); u.solC.value.set(k[3]).convertSRGBToLinear(); u.solD.value.copy(v); }
    ceu.visible = true; cena.background = null; estrelas.visible = h === 'noite';
    if (hdrEnv[h]) cena.environment = hdrEnv[h]; else { if (envRT) envRT.dispose(); if (h === 'noite') { const e = new THREE.Scene(); e.background = new THREE.Color('#1b2740'); envRT = pm.fromScene(e, 0); } else envRT = pm.fromScene(cenaEnv, 0); cena.environment = envRT.texture; carregaHDR(h, v).then(() => { if (hora === h) poeHora(h); }); }
    cena.environmentIntensity = hdrEnv[h] ? H.env : H.env * 1.6;
    nuvens.material.color.set(H.nuvem); nuvens.material.opacity = H.nuvA;
    const sd = h === 'noite' ? new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(35), ph + 2.2) : v;   // à noite: luar
    sol.position.copy(sol.target.position).addScaledVector(sd, 300); sol.color.set(H.sol); sol.intensity = H.solI;
    hemi.intensity = H.hemi; hemi.color.set(h === 'noite' ? '#5a6f9a' : '#cfe4ff'); cena.fog.color.set(H.nevoa); R.toneMappingExposure = H.exp;
    luzes.forEach(([m, a, b]) => { m.emissiveIntensity = a + (b - a) * H.luz; });
    janelasAcesas.forEach(m => { m.emissiveIntensity = H.jan; });
    if (bloom) bloom.strength = H.bloom;
    document.querySelectorAll('[data-h]').forEach(b => { const on = b.dataset.h === h; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    ticksHora.forEach(f => f(h));
  }
  const ticksHora = [];

  // ---------- pós-processamento: oclusão de ambiente, bloom, antisserrilhado
  const W = () => innerWidth * DPR, Hh = () => innerHeight * DPR;
  const comp = new EffectComposer(R); comp.addPass(new RenderPass(cena, cam));
  const ao = new GTAOPass(cena, cam, W(), Hh()); ao.output = GTAOPass.OUTPUT.Default; ao.blendIntensity = .85;
  ao.updateGtaoMaterial({ radius: cfg.aoRaio || 2.2, distanceExponent: 1.6, thickness: 2, scale: 1.1, samples: 16 }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
  comp.addPass(ao);
  { const r0 = ao.render.bind(ao); ao.render = (...a) => { folhasM.forEach(m => m.visible = false); r0(...a); folhasM.forEach(m => m.visible = true); }; }
  const bloom = new UnrealBloomPass(new THREE.Vector2(W(), Hh()), .2, .4, 2.6); comp.addPass(bloom);
  comp.addPass(new OutputPass());
  // gradação de cor de cinema: contraste, saturação, calor e vinheta
  const grad = new ShaderPass({ uniforms: { tDiffuse: { value: null }, vin: { value: .32 }, sat: { value: 1.1 }, con: { value: 1.07 }, cal: { value: new THREE.Vector3(1.025, 1.0, .965) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D tDiffuse; uniform float vin, sat, con; uniform vec3 cal; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 k = c.rgb * cal; float l = dot(k, vec3(.2126,.7152,.0722)); k = mix(vec3(l), k, sat); k = (k - .5) * con + .5; vec2 d = vUv - .5; k *= 1.0 - vin * smoothstep(.25, .85, dot(d, d) * 2.2); gl_FragColor = vec4(clamp(k, 0., 1.), c.a); }' });
  comp.addPass(grad);
  // efeito maquete (tilt-shift): foco numa faixa do meio, desfoque suave em cima e embaixo — parece um tabuleiro de verdade
  const tH = new ShaderPass(HorizontalTiltShiftShader), tV = new ShaderPass(VerticalTiltShiftShader); const foco = cfg.focoTela ?? .5;
  tH.uniforms.h.value = 1.6 / W(); tH.uniforms.r.value = foco; tV.uniforms.v.value = 1.6 / Hh(); tV.uniforms.r.value = foco; comp.addPass(tH); comp.addPass(tV);
  let maquete = !/[?&]tv\b/.test(location.search) || true;
  function poeMaquete(q) { maquete = q; tH.enabled = tV.enabled = q; const b = document.getElementById('bm'); b.classList.toggle('on', q); b.setAttribute('aria-pressed', q); }
  const smaa = new SMAAPass(W(), Hh()); comp.addPass(smaa);
  let alta = !/[?&]leve/.test(location.search);
  function poeQualidade(q) { alta = q; ao.enabled = q; smaa.enabled = true; R.shadowMap.type = q ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; R.shadowMap.needsUpdate = true; const b = document.getElementById('bq'); b.classList.toggle('on', q); b.setAttribute('aria-pressed', q); b.textContent = q ? 'Qualidade alta' : 'Qualidade leve'; }

  // ---------- utilidades
  // "sujeira": variação de cor em escala de mundo, base mais escura e escorridos verticais — tira o aspecto liso de computador
  const GLSL_RUIDO = 'varying vec3 vMundo; uniform vec3 uSuj; float hS(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vR(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hS(i), hS(i + vec2(1, 0)), f.x), mix(hS(i + vec2(0, 1)), hS(i + vec2(1, 1)), f.x), f.y); }';
  function sujo(m, macro = .12, base = 0, riscos = 0) { m.userData.suj = [macro, base, riscos];
    m.onBeforeCompile = function (s) { const u = this.userData.suj || [.12, 0, 0]; s.uniforms.uSuj = { value: new THREE.Vector3(...u) };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_INSTANCING\n vMundo = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n#else\n vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;\n#endif');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_RUIDO).replace('#include <map_fragment>', '#include <map_fragment>\n { float n = vR(vMundo.xz * .045 + vMundo.y * .01) * .6 + vR(vMundo.xz * .21 + vMundo.y * .05) * .4; float mac = mix(1. - uSuj.x, 1. + uSuj.x * .4, n); float bas = 1. - uSuj.y * (1. - smoothstep(0., 3.5, vMundo.y)); float st = vR(vec2((vMundo.x + vMundo.z) * 1.3, vMundo.y * .05)) * .7 + vR(vec2((vMundo.x - vMundo.z) * 3.1, vMundo.y * .11)) * .3; float ris = 1. - uSuj.z * smoothstep(.5, .95, st); diffuseColor.rgb *= mac * bas * ris; }'); };
    return m; }
  const M = (c, o = {}) => sujo(new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o }));
  // vidro fino: reflexo do céu com Fresnel e transparência (sem o passe extra de transmissão, que pesa muito na TV)
  const vidroFino = (c = '#e6f2f2', o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .03, metalness: 0, ior: 1.5, specularIntensity: 1, transparent: true, opacity: .2, depthWrite: false, side: THREE.FrontSide, envMapIntensity: 1.1, ...o });
  const MF = (c, o = {}) => sujo(new THREE.MeshPhysicalMaterial({ color: c, roughness: .35, clearcoat: 1, clearcoatRoughness: .12, ...o }), .06);
  function add(geo, mat, x = 0, y = 0, z = 0, pai = cena) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; pai.add(m); return m; }
  function grupo(x = 0, y = 0, z = 0, ry = 0, pai = cena) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; pai.add(g); return g; }
  function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d', { willReadFrequently: true }), w, h); return c; }
  function tex(w, h, f, o = {}) { const t = new THREE.CanvasTexture(canvas(w, h, f)); t.colorSpace = o.dados ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.rep); } return t; }
  // mapa de normais a partir de um mapa de altura (cinza)
  function normalDe(cv, forca = 2, rep) { const w = cv.width, h = cv.height, src = cv.getContext('2d').getImageData(0, 0, w, h).data, out = document.createElement('canvas'); out.width = w; out.height = h; const g = out.getContext('2d'), im = g.createImageData(w, h), A = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (A(x - 1, y) - A(x + 1, y)) * forca, dy = (A(x, y - 1) - A(x, y + 1)) * forca, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4; im.data[i] = (dx / l * .5 + .5) * 255; im.data[i + 1] = (dy / l * .5 + .5) * 255; im.data[i + 2] = (1 / l * .5 + .5) * 255; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(out); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(...rep); t.anisotropy = 8; return t; }
  let sem = cfg.semente || 11; const rnd = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + (sem / 2147483647) * (b - a); }; const pick = a => a[Math.floor(rnd(0, a.length))];
  function emite(m, dia, noite) { luzes.push([m, dia, noite]); return m; }
  // UV em metros: cada face da caixa repete a textura conforme o tamanho (tile = metros por repetição)
  function uvMetros(geo, tx = 4, ty = 4) { geo.computeBoundingBox(); const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); let u, v; if (ay > .5) { u = p.getX(i) / tx; v = p.getZ(i) / tx; } else if (ax > .5) { u = p.getZ(i) / tx; v = p.getY(i) / ty; } else { u = p.getX(i) / tx; v = p.getY(i) / ty; } uv.setXY(i, u, v); } uv.needsUpdate = true; return geo; }
  function caixa(w, h, d, tx, ty) { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); return uvMetros(g, tx, ty); }

  // ---------- texturas procedurais
  const T = {};
  T.asfalto = (() => { const hc = canvas(512, 512, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm(x / 9, y / 9, 4) * .6 + Math.random() * .4, i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = n * 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
    const c = canvas(512, 512, (g, w, h) => { const im = g.createImageData(w, h), s = hc.getContext('2d').getImageData(0, 0, w, h).data; for (let i = 0; i < s.length; i += 4) { const v = 46 + s[i] * .16 + fbm(i / 4 % w / 120, Math.floor(i / 4 / w) / 120, 3) * 18; im.data[i] = v; im.data[i + 1] = v + 2; im.data[i + 2] = v + 5; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return { map: t, normalMap: normalDe(hc, 1.5), roughness: .92 }; })();
  T.concreto = (() => { const hc = canvas(256, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm(x / 22, y / 22, 5) * .8 + Math.random() * .2, i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = n * 255; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
    const t = new THREE.CanvasTexture(hc); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return { mancha: t, normalMap: normalDe(hc, .8) }; })();
  // material de concreto/pintura com variação sutil (mancha multiplica a cor)
  function concreto(cor, o = {}) { return sujo(M(cor, { roughness: .85, normalMap: T.concreto.normalMap, normalScale: new THREE.Vector2(.35, .35), ...o }), .18, .28, .12); }
  T.grama = (() => { const c = canvas(512, 512, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm(x / 40, y / 40, 5), m = Math.random(), i = (y * w + x) * 4; im.data[i] = 70 + n * 60 + m * 25; im.data[i + 1] = 105 + n * 70 + m * 30; im.data[i + 2] = 45 + n * 30 + m * 10; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
  T.calcada = (cor1 = '#c9c3b6', cor2 = '#b5ae9f', tam = 64) => { const hc = canvas(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#555'; for (let x = 0; x <= w; x += tam) { g.fillRect(x - 1, 0, 3, h); g.fillRect(0, x - 1, w, 3); } }); const c = canvas(256, 256, (g, w, h) => { for (let y = 0; y < h; y += tam) for (let x = 0; x < w; x += tam) { g.fillStyle = ((x + y) / tam) % 2 ? cor1 : cor2; g.fillRect(x, y, tam, tam); for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .06})`; g.fillRect(x + Math.random() * tam, y + Math.random() * tam, 2, 2); } } g.fillStyle = 'rgba(60,55,50,.6)'; for (let x = 0; x <= w; x += tam) { g.fillRect(x - 1, 0, 2, h); g.fillRect(0, x - 1, w, 2); } });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return { map: t, normalMap: normalDe(hc, 2.5) }; };

  // ---------- fachadas: vidro que reflete o céu, caixilhos, janelas que acendem à noite
  // estilos: vidro (pele de vidro), faixas (concreto + janelas em fita), grade (concreto com janelas recuadas), antigo (pastilha e janelas pequenas)
  const cacheF = {};
  function fachada(estilo = 'vidro', cor = '#5c7488', moldura = '#d9d6cf', semente = 1) {
    const k = estilo + cor + moldura + semente; if (cacheF[k]) return cacheF[k];
    const W = 256, H = 512, cols = estilo === 'antigo' ? 6 : estilo === 'faixas' ? 1 : 4, rows = 8;
    const cel = (x, y) => ({ x0: x * W / cols, y0: y * H / rows, w: W / cols, h: H / rows });
    const lay = []; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) lay.push([x, y, Math.random()]);
    const ehVidro = (g, c) => { if (estilo === 'vidro') return [c.x0 + 2, c.y0 + 2, c.w - 4, c.h - 4]; if (estilo === 'faixas') return [0, c.y0 + c.h * .3, W, c.h * .48]; if (estilo === 'grade') return [c.x0 + c.w * .14, c.y0 + c.h * .16, c.w * .72, c.h * .6]; return [c.x0 + c.w * .28, c.y0 + c.h * .2, c.w * .44, c.h * .55]; };
    const vid = new THREE.Color(cor);
    const map = canvas(W, H, (g) => { g.fillStyle = moldura; g.fillRect(0, 0, W, H); if (estilo === 'antigo') for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.05)`; g.fillRect(Math.random() * W, Math.random() * H, 3, 3); }
      lay.forEach(([x, y, r]) => { const c = cel(x, y), [a, b, w, h] = ehVidro(g, c), t = .85 + r * .3; g.fillStyle = `rgb(${vid.r * 255 * t | 0},${vid.g * 255 * t | 0},${vid.b * 255 * t | 0})`; g.fillRect(a, b, w, h); if (estilo === 'vidro' && x % 2 === 0) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(a, b, w, h); } if (estilo === 'antigo') { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(a, b + h, w, 3); } }); });
    // G = rugosidade, B = metal
    const rm = canvas(W, H, (g) => { g.fillStyle = 'rgb(0,220,0)'; g.fillRect(0, 0, W, H); lay.forEach(([x, y]) => { const [a, b, w, h] = ehVidro(g, cel(x, y)); g.fillStyle = 'rgb(0,18,235)'; g.fillRect(a, b, w, h); }); });
    const alt = canvas(W, H, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); lay.forEach(([x, y]) => { const [a, b, w, h] = ehVidro(g, cel(x, y)); g.fillStyle = estilo === 'vidro' ? '#d0d0d0' : '#404040'; g.fillRect(a, b, w, h); }); });
    const emi = canvas(W, H, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); lay.forEach(([x, y, r]) => { if (r > (estilo === 'vidro' ? .55 : .45)) return; const [a, b, w, h] = ehVidro(g, cel(x, y)); const q = .5 + Math.random() * .5; g.fillStyle = r < .1 ? `rgba(200,225,255,${q})` : `rgba(255,${200 + Math.random() * 40 | 0},${130 + Math.random() * 60 | 0},${q})`; if (estilo === 'faixas') for (let s = 0; s < 6; s++) { if (Math.random() < .5) g.fillRect(s * W / 6 + 2, b, W / 6 - 4, h); } else g.fillRect(a, b, w, h); }); });
    const tt = (c, cs) => { const t = new THREE.CanvasTexture(c); t.colorSpace = cs; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
    const m = new THREE.MeshStandardMaterial({ map: tt(map, THREE.SRGBColorSpace), roughnessMap: tt(rm, THREE.NoColorSpace), metalnessMap: tt(rm, THREE.NoColorSpace), roughness: 1, metalness: 1, normalMap: normalDe(alt, 3), normalScale: new THREE.Vector2(1, 1), emissive: '#ffffff', emissiveMap: tt(emi, THREE.SRGBColorSpace), emissiveIntensity: 0, envMapIntensity: .75 });
    sujo(m, .1, .15, .4); janelasAcesas.push(m); return cacheF[k] = m;
  }

  // ---------- prédio paulistano: corpo com fachada, embasamento com lojas, platibanda, caixa d'água, ar-condicionado e às vezes heliponto
  const matTeto = concreto('#a9a69e'), matTrim = concreto('#d8d4ca'), matLoja = new THREE.MeshStandardMaterial({ color: '#2b3540', roughness: .08, metalness: .8, emissive: '#ffd9a0', emissiveIntensity: 0 }); janelasAcesas.push(matLoja);
  const vermLuz = emite(new THREE.MeshStandardMaterial({ color: '#ff2a20', emissive: '#ff2a20', emissiveIntensity: 1 }), .8, 6);
  const helMat = new THREE.MeshStandardMaterial({ map: tex(256, 256, (g, w, h) => { g.fillStyle = '#4a4e55'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2c230'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, 100, 0, 7); g.stroke(); g.fillStyle = '#f4f1ea'; g.font = '800 130px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', w / 2, h / 2 + 6); }), roughness: .8 });
  const ESTILOS = [['vidro', '#3f5d72', '#8f969c'], ['vidro', '#2f4a44', '#6f7a7d'], ['vidro', '#5a7891', '#b8b6b0'], ['faixas', '#263746', '#c9c2b4'], ['grade', '#2e3e4e', '#b9b1a2'], ['antigo', '#33404c', '#b8ab95'], ['faixas', '#3a4652', '#9ea3a6'], ['grade', '#24313d', '#cfc8ba'], ['vidro', '#22323f', '#2f343a'], ['antigo', '#2f3a44', '#c9b9a0'], ['vidro', '#1f3a52', '#5d646b'], ['faixas', '#2a3a48', '#d6cfc0']];
  function predio(x, z, w, d, h, o = {}) {
    const g = grupo(x, 0, z, o.ry || 0), es = o.estilo ? ESTILOS.find(e => e[0] === o.estilo) : pick(ESTILOS), f = fachada(...(o.fachada || es), 1), base = o.base ?? 4;
    const corpo = add(caixa(w, h - base, d, 8, 12), f, 0, base, 0, g);
    add(caixa(w + .3, base, d + .3, 4, 4), matLoja, 0, 0, 0, g); add(caixa(w + 1.2, .5, d + 1.2), matTrim, 0, base - .1, 0, g);   // marquise
    add(caixa(w + .4, .8, d + .4), matTrim, 0, h, 0, g); add(caixa(w - .6, .1, d - .6), matTeto, 0, h + .02, 0, g);
    if (o.topo !== false) { if (h > 45 && rnd() < .45) { add(new THREE.CylinderGeometry(Math.min(w, d) * .38, Math.min(w, d) * .38, .5, 24), [matTrim, helMat, matTrim], 0, h + 1.1, 0, g); for (let k = 0; k < 4; k++) add(new THREE.SphereGeometry(.18, 8, 6), vermLuz, Math.cos(k * 1.57) * Math.min(w, d) * .38, h + 1.5, Math.sin(k * 1.57) * Math.min(w, d) * .38, g); }
      else { add(caixa(w * .4, 3.5, d * .35), matTrim, rnd(-w * .15, w * .15), h + .8, rnd(-d * .15, d * .15), g); add(new THREE.CylinderGeometry(1.1, 1.1, 2, 12), matTrim, w * .3, h + 1.8, -d * .25, g); for (let k = 0; k < 3; k++) add(caixa(1.2, .8, 1.2), concreto('#8e9196'), -w * .3 + k * 1.5, h + .8, d * .28, g); }
      if (h > 50) add(new THREE.SphereGeometry(.25, 8, 6), vermLuz, w * .45, h + 1, d * .45, g); }
    return g;
  }

  // ---------- árvores (geometria única, mesclada, com cor por vértice; instanciadas)
  function pinta(geo, c1, c2, h0, h1) { const p = geo.attributes.position, cs = [], a = new THREE.Color(c1), b = new THREE.Color(c2), t = new THREE.Color(); for (let i = 0; i < p.count; i++) { const u = THREE.MathUtils.clamp((p.getY(i) - h0) / (h1 - h0), 0, 1); t.copy(a).lerp(b, u).offsetHSL(0, 0, (Math.random() - .5) * .04); cs.push(t.r, t.g, t.b); } geo.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); return geo; }
  function bolota(r, det = 2) { const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = fbm(v.x * 1.3 + 5, v.z * 1.3 + v.y, 3); v.multiplyScalar(.78 + n * .5); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
  const geoArv = {};
  function modeloArvore(tipo, baixo) {
    const ch = tipo + (baixo ? '-' : ''); if (geoArv[ch]) return geoArv[ch]; const partes = [], D = baixo ? 1 : 2;
    const tronco = (h, r) => pinta(new THREE.CylinderGeometry(r * .6, r, h, 7).translate(0, h / 2, 0), '#4a3626', '#6b5038', 0, h);
    if (tipo === 'copa' || tipo === 'ipe' || tipo === 'flor') { partes.push(tronco(3.2, .35)); for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, r = k ? 1.3 : 0, b = bolota(k ? 1.05 : 1.4, D).translate(Math.cos(a) * r, 4.2 + (k ? Math.sin(k * 3) * .6 : 1.2), Math.sin(a) * r); partes.push(pinta(b, '#c4c4c4', '#ffffff', 2.4, 7)); }
      for (let k = 0; k < 3; k++) { const gal = new THREE.CylinderGeometry(.08, .16, 2.4, 5).translate(0, 1.2, 0).rotateZ(.7).rotateY(k * 2.1).translate(0, 2.6, 0); partes.push(pinta(gal, '#4a3626', '#5a4430', 0, 6)); } }
    if (tipo === 'palmeira') { let x = 0, y = 0; for (let k = 0; k < 8; k++) { const s = new THREE.CylinderGeometry(.24 - k * .01, .3 - k * .01, 1.6, 8).translate(0, .8, 0).rotateZ(-.03 * k).translate(x, y, 0); partes.push(pinta(s, '#8a7558', '#a8916e', 0, 14)); x += Math.sin(.03 * k) * 1.6; y += 1.58; }
      for (let k = 0; k < 11; k++) { const fo = new THREE.PlaneGeometry(.9, 5.2, 1, baixo ? 4 : 8); const p = fo.attributes.position; for (let i = 0; i < p.count; i++) { const yy = p.getY(i) + 2.6, wfac = Math.sin(yy / 5.2 * Math.PI) ; p.setXYZ(i, p.getX(i) * wfac, yy, -Math.pow(yy / 5.2, 2) * 2.2); } fo.rotateX(-.4 - (k % 2) * .3).rotateY(k / 11 * Math.PI * 2).translate(x, y, 0); fo.computeVertexNormals(); partes.push(pinta(fo, '#2f6b2a', '#5b9a3a', y, y + 3)); }
      partes.push(pinta(new THREE.SphereGeometry(.45, 8, 6).translate(x, y, 0), '#6f8f3a', '#6f8f3a', 0, 1)); }
    if (tipo === 'araucaria') { partes.push(tronco(15, .45)); for (let v = 0; v < 5; v++) { const y = 9.5 + v * 1.25, comp = 4.2 - v * .75, nb = 7 - (v > 2 ? 1 : 0);
        for (let b = 0; b < nb; b++) { const a = b / nb * Math.PI * 2 + v * .5; const gal = new THREE.CylinderGeometry(.06, .13, comp, baixo ? 3 : 5).translate(0, comp / 2, 0).rotateZ(-1.25).rotateY(a).translate(0, y, 0); partes.push(pinta(gal, '#5a4330', '#5a4330', 0, 1));
          const ex = Math.cos(a) * comp * .95, ez = -Math.sin(a) * comp * .95, tufo = bolota(.95, D - 1).scale(1.2, .55, 1.2).translate(ex, y + comp * .32 + .45, ez); partes.push(pinta(tufo, '#203f22', '#3a6a35', y, y + 1.4)); } }
      partes.push(pinta(bolota(1.4, 1).scale(1.4, .55, 1.4).translate(0, 15.4, 0), '#203f22', '#3a6a35', 15, 16)); }
    const geo = mergeGeometries(partes.map(p => { const q = p.index ? p.toNonIndexed() : p; ['uv'].forEach(a => q.deleteAttribute(a)); return q; })); geo.computeBoundingSphere(); return geoArv[ch] = geo;
  }
  // folhagem: cartões com textura de folhas (recorte por transparência) ao redor da copa, com normais apontando para fora — parece árvore de verdade
  const TROCA_COR = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n vColor.xyz = color.xyz * mix(vec3(1.0), instanceColor.xyz, step(0.12, color.r * color.g));\n#endif'); };
  const folhaT = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    for (let k = 0; k < 150; k++) { const x = 20 + Math.random() * 216, y = 20 + Math.random() * 216; if (Math.hypot(x - 128, y - 128) > 118) continue; const l = 150 + Math.random() * 105 | 0; g.save(); g.translate(x, y); g.rotate(Math.random() * 6.28); g.fillStyle = `rgb(${l * .92 | 0},${l},${l * .9 | 0})`; g.beginPath(); g.ellipse(0, 0, 11 + Math.random() * 6, 5 + Math.random() * 2, 0, 0, 7); g.fill(); g.strokeStyle = `rgba(0,0,0,.18)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-12, 0); g.lineTo(12, 0); g.stroke(); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  function modeloFolhas(baixo) {
    const ch = 'folhas' + (baixo ? '-' : ''); if (geoArv[ch]) return geoArv[ch]; const L = [], C = new THREE.Vector3(0, 4.7, 0), n = baixo ? 16 : 42;
    for (let k = 0; k < n; k++) { const d = new THREE.Vector3(rnd(-1, 1), rnd(-.7, 1), rnd(-1, 1)).normalize(), p = C.clone().add(new THREE.Vector3(d.x * 2.5, d.y * 1.8, d.z * 2.5).multiplyScalar(rnd(.75, 1.05)));
      const q = new THREE.PlaneGeometry(2.3, 2.3); q.rotateX(rnd(0, 3.14)); q.rotateY(rnd(0, 3.14)); q.rotateZ(rnd(0, 3.14)); q.translate(p.x, p.y, p.z);
      const nr = q.attributes.normal, ps = q.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < ps.count; i++) { v.fromBufferAttribute(ps, i).sub(C).normalize(); nr.setXYZ(i, v.x, v.y, v.z); } L.push(q.toNonIndexed()); }
    const g = mergeGeometries(L); g.computeBoundingSphere(); return geoArv[ch] = g;
  }
  const matFolha = new THREE.MeshStandardMaterial({ map: folhaT, alphaTest: .45, side: THREE.DoubleSide, roughness: .78 });
  matFolha.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'); };
  const folhasM = [];
  const CORES_A = { copa: ['#2f6b2e', '#3c7d35', '#2a5f2b', '#477f3a', '#356f33'], ipe: ['#e8c22a', '#f0cf3a', '#dcb21e'], flor: ['#e58bb8', '#d873a8', '#f0a0c8', '#c86aa0'], palmeira: ['#ffffff'], araucaria: ['#ffffff'] };
  const pedidos = {};
  function arvore(x, z, h = 7, tipo = 'copa') { (pedidos[tipo] = pedidos[tipo] || []).push([x, z, h]); }
  const palmeira = (x, z, h = 12) => arvore(x, z, h, 'palmeira'), araucaria = (x, z, h = 18) => arvore(x, z, h, 'araucaria');
  function plantaArvores() {
    // árvores perto do foco com geometria cheia; as de longe (que aparecem pequenas) com menos triângulos
    const F = new THREE.Vector3(...(cfg.foco || [0, 0, -25]));
    for (const tipo in pedidos) for (const baixo of [false, true]) {
      const L = pedidos[tipo].filter(([x, z]) => (Math.hypot(x - F.x, z - F.z) > 75) === baixo); if (!L.length) continue;
      const geo = modeloArvore(tipo, baixo), base = tipo === 'palmeira' ? 13 : tipo === 'araucaria' ? 17 : 7;
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, flatShading: tipo === 'araucaria' }), im = new THREE.InstancedMesh(geo, mat, L.length); im.castShadow = im.receiveShadow = true;
      const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
      L.forEach(([x, z, h], i) => { const s = h / base; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd(0, 6.28)); mx.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s * rnd(.9, 1.1), s, s * rnd(.9, 1.1))); im.setMatrixAt(i, mx); im.setColorAt(i, c.set(pick(CORES_A[tipo] || ['#ffffff']))); });
      if (CORES_A[tipo][0] !== '#ffffff') mat.onBeforeCompile = TROCA_COR;
      cena.add(im);
      if (tipo === 'copa' || tipo === 'ipe' || tipo === 'flor') { const f = new THREE.InstancedMesh(modeloFolhas(baixo), matFolha, L.length); f.castShadow = f.receiveShadow = true; for (let i = 0; i < L.length; i++) { im.getMatrixAt(i, mx); f.setMatrixAt(i, mx); im.getColorAt(i, c); f.setColorAt(i, c.offsetHSL(0, .04, .06)); } cena.add(f); folhasM.push(f); } }
  }
  // ---------- carros e ônibus (silhueta extrudada com chanfro, vidros, rodas, faróis e lanternas que acendem)
  const farol = emite(new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff3d0', emissiveIntensity: .3 }), .2, 5), lanterna = emite(new THREE.MeshStandardMaterial({ color: '#a8140e', emissive: '#ff2010', emissiveIntensity: .3 }), .3, 4);
  const vidroCarro = new THREE.MeshStandardMaterial({ color: '#141c24', roughness: .05, metalness: .9 }), pneu = M('#151515', { roughness: .9 }), roda = M('#b8bcc2', { metalness: .9, roughness: .25 });
  const perfilCarro = (() => { const s = new THREE.Shape(); s.moveTo(-2.2, .35); s.lineTo(2.15, .35); s.quadraticCurveTo(2.35, .4, 2.3, .8); s.lineTo(2.2, 1.0); s.lineTo(.9, 1.1); s.lineTo(.25, 1.62); s.lineTo(-1.3, 1.62); s.lineTo(-1.95, 1.12); s.lineTo(-2.25, 1.05); s.quadraticCurveTo(-2.35, .6, -2.2, .35); const g = new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -.85); g.computeVertexNormals(); return g; })();
  const perfilVidro = (() => { const s = new THREE.Shape(); s.moveTo(.82, 1.12); s.lineTo(.22, 1.56); s.lineTo(-1.25, 1.56); s.lineTo(-1.85, 1.14); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1.78, bevelEnabled: false }); g.translate(0, 0, -.89); return g; })();
  const geoRoda = new THREE.CylinderGeometry(.36, .36, .26, 18).rotateX(Math.PI / 2), geoCalota = new THREE.CylinderGeometry(.22, .22, .28, 12).rotateX(Math.PI / 2);
  const tintas = {}; const CORES_C = ['#e9e8e4', '#1d2026', '#9aa0a8', '#b3261e', '#22477a', '#d9d4c7', '#3f4a3c', '#f2f2f0', '#5b5f66'];
  function carro(x = 0, z = 0, ry = 0, cor, pai = cena) {
    const g = grupo(x, 0, z, ry, pai), c = cor || pick(CORES_C), m = tintas[c] || (tintas[c] = MF(c, { roughness: .3, metalness: .4 }));
    add(perfilCarro, m, 0, 0, 0, g); add(perfilVidro, vidroCarro, 0, 0, 0, g).castShadow = false;
    for (const [a, b] of [[-1.35, -.86], [1.4, -.86], [-1.35, .86], [1.4, .86]]) { add(geoRoda, pneu, a, .36, b, g); add(geoCalota, roda, a, .36, b * 1.01, g); }
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.06, .16, .38), farol, 2.38, .85, s * .58, g).castShadow = false; add(new THREE.BoxGeometry(.06, .18, .42), lanterna, -2.4, .9, s * .58, g).castShadow = false; }
    return g;
  }
  function onibus(x = 0, z = 0, ry = 0, cor = '#2f7d4a', pai = cena) {
    const g = grupo(x, 0, z, ry, pai), m = MF(cor, { roughness: .35 }); if (cor === '#ffffff') m.userData.pintura = true;
    add(new RoundedBoxGeometry(12, 3.1, 2.55, 3, .25), m, 0, 2.05, 0, g); add(new RoundedBoxGeometry(11.6, 1.15, 2.6, 2, .1), vidroCarro, -.1, 2.55, 0, g); add(new RoundedBoxGeometry(.3, 2, 2.3, 2, .1), vidroCarro, 5.95, 2.1, 0, g);
    add(new THREE.BoxGeometry(11.9, .35, 2.58), M('#f2f0ea'), 0, 1.25, 0, g);
    for (const [a, b] of [[-3.8, -1.2], [3.6, -1.2], [-3.8, 1.2], [3.6, 1.2]]) add(geoRoda.clone().scale(1.4, 1.4, 1.2), pneu, a, .5, b, g);
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(.06, .2, .4), farol, 6.02, .9, s * .9, g); add(new THREE.BoxGeometry(.06, .3, .3), lanterna, -6.02, 1, s * 1, g); }
    add(new THREE.BoxGeometry(.05, .5, 1.8), emite(new THREE.MeshStandardMaterial({ color: '#111', emissive: '#ffb020', emissiveIntensity: 1 }), .8, 3), 6.05, 3.25, 0, g);
    return g;
  }
  const andando = [];
  // frota instanciada: todos os carros (e ônibus) em movimento são desenhados de uma vez, uma chamada por peça
  const frotas = {};
  function geoLimpa(m, mx) { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), cor = m.material && m.material.vertexColors; for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].concat(cor ? ['color'] : []).includes(n)) g.deleteAttribute(n); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.clearGroups(); g.applyMatrix4(mx); return g; }
  function frota(chave, fazer) {
    if (frotas[chave]) return frotas[chave];
    const tmp = new THREE.Group(), modelo = fazer(tmp); tmp.updateMatrixWorld(true); const por = new Map();
    modelo.traverse(m => { if (!m.isMesh) return; const k = m.material.uuid; if (!por.has(k)) por.set(k, { mat: m.material, geos: [], sombra: m.castShadow }); por.get(k).geos.push(geoLimpa(m, m.matrixWorld)); });
    return frotas[chave] = { partes: [...por.values()].map(p => ({ mat: p.mat, geo: mergeGeometries(p.geos), sombra: p.sombra, pinta: p.mat.userData.pintura })), lista: [] };
  }
  function montaFrotas() { const c = new THREE.Color(); for (const k in frotas) { const F = frotas[k]; if (!F.lista.length) continue; F.im = F.partes.map(p => { const im = new THREE.InstancedMesh(p.geo, p.mat, F.lista.length); im.castShadow = p.sombra; im.receiveShadow = true; im.frustumCulled = false; if (p.pinta) F.lista.forEach((it, i) => im.setColorAt(i, c.set(it.cor))); cena.add(im); return im; }); } }
  function moveFrotas() { for (const k in frotas) { const F = frotas[k]; if (!F.im) continue; F.lista.forEach((it, i) => { it.o.updateMatrixWorld(); F.im.forEach(im => im.setMatrixAt(i, it.o.matrixWorld)); }); F.im.forEach(im => { im.instanceMatrix.needsUpdate = true; }); } }
  // trânsito: faixas = [[z, sentido]], xr = metade do trecho
  function transito(faixas, n = 20, xr = 120, o = {}) {
    const piv = grupo(o.x || 0, 0, o.z || 0, o.ry || 0);
    const Fc = frota('carro', t => { const g = carro(0, 0, 0, '#ffffff', t); tintas['#ffffff'].userData.pintura = true; return g; });
    const Fb = o.onibus ? frota('onibus', t => onibus(0, 0, 0, '#ffffff', t)) : null;
    for (let k = 0; k < n; k++) { const [z, s] = faixas[k % faixas.length], bus = o.onibus && k % 6 === 0; const c = grupo(0, 0, z, s > 0 ? 0 : Math.PI, piv); (bus ? Fb : Fc).lista.push({ o: c, cor: bus ? pick(o.onibus) : pick(CORES_C) }); c.userData = { v: s * rnd(7, 12) * (bus ? .7 : 1), x: rnd(-xr, xr), xr }; andando.push(c); } }

  // ---------- gente (instanciada) andando pelas calçadas
  // gente: tronco e braços (cor da roupa), pernas (calça) com sapatos, cabeça (pele) com cabelo
  const pintaG = (g, cor) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(cor), a = []; for (let i = 0; i < g.attributes.position.count; i++) a.push(c.r, c.g, c.b); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  const geoCorpo = mergeGeometries([pintaG(new THREE.CapsuleGeometry(.2, .42, 4, 10).scale(1, 1, .72).translate(0, 1.12, 0), '#fff'), pintaG(new THREE.CapsuleGeometry(.065, .46, 3, 6).rotateZ(.12).translate(-.27, 1.06, 0), '#fff'), pintaG(new THREE.CapsuleGeometry(.065, .46, 3, 6).rotateZ(-.12).translate(.27, 1.06, 0), '#fff'), pintaG(new THREE.SphereGeometry(.06, 6, 4).translate(-.3, .76, 0), '#c99a74'), pintaG(new THREE.SphereGeometry(.06, 6, 4).translate(.3, .76, 0), '#c99a74')]);
  const geoPernas = mergeGeometries([pintaG(new THREE.CapsuleGeometry(.085, .5, 3, 6).translate(-.1, .4, 0), '#fff'), pintaG(new THREE.CapsuleGeometry(.085, .5, 3, 6).translate(.1, .4, 0), '#fff'), pintaG(new THREE.BoxGeometry(.13, .08, .26).translate(-.1, .05, .04), '#222'), pintaG(new THREE.BoxGeometry(.13, .08, .26).translate(.1, .05, .04), '#222')]);
  const geoCab = mergeGeometries([pintaG(new THREE.SphereGeometry(.14, 12, 10).scale(.95, 1.08, 1).translate(0, 1.56, 0), '#fff'), pintaG(new THREE.SphereGeometry(.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * .55).translate(0, 1.6, -.015), '#2a1d14'), pintaG(new THREE.CylinderGeometry(.06, .07, .1, 8).translate(0, 1.42, 0), '#fff')]);
  const genteL = [];
  function pessoa(x, z, o = {}) { genteL.push({ x, z, ry: o.ry ?? rnd(0, 6.28), cor: o.cor || pick(['#2c3e66', '#e0a33a', '#7a3f8c', '#2f8a5a', '#b3261e', '#f2f0ea', '#1d2433', '#e87aa0', '#5d6b7a', '#c76d3a']), anda: o.anda, v: o.v || rnd(.9, 1.5), y: o.y || 0 }); }
  let gI, cI, pI; function poeGente() { if (!genteL.length) return; const mk = g => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }); m.onBeforeCompile = TROCA_COR; const im = new THREE.InstancedMesh(g, m, genteL.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; cena.add(im); return im; };
    gI = mk(geoCorpo); pI = mk(geoPernas); cI = mk(geoCab); const c = new THREE.Color(); genteL.forEach((p, i) => { gI.setColorAt(i, c.set(p.cor)); pI.setColorAt(i, c.set(pick(['#2b3a55', '#3b3b3b', '#5b4a3a', '#1d2433', '#6a7d8f', '#e9e4da', '#4a5a3a']))); cI.setColorAt(i, c.set(pick(['#e7c3a0', '#a8714d', '#6b4630', '#f0d2b4', '#c99a74']))); }); movGente(0, 0); }
  const mxg = new THREE.Matrix4(), qg = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  function movGente(t, dt) { if (!gI) return; genteL.forEach((p, i) => { if (p.anda) { p.x += p.anda[0] * p.v * dt; p.z += p.anda[1] * p.v * dt; const L = p.anda[2] || 100; if (p.x > L) p.x = -L; if (p.x < -L) p.x = L; p.ry = Math.atan2(p.anda[0], p.anda[1]); } qg.setFromAxisAngle(up, p.ry); mxg.compose(new THREE.Vector3(p.x, p.y + (p.anda ? Math.abs(Math.sin(t * 7 + i)) * .05 : 0), p.z), qg, new THREE.Vector3(1, 1, 1)); gI.setMatrixAt(i, mxg); cI.setMatrixAt(i, mxg); pI.setMatrixAt(i, mxg); }); gI.instanceMatrix.needsUpdate = cI.instanceMatrix.needsUpdate = pI.instanceMatrix.needsUpdate = true; }

  // ---------- postes de luz modernos (acendem à noite)
  const lampMat = emite(new THREE.MeshStandardMaterial({ color: '#fff7e0', emissive: '#ffd9a0', emissiveIntensity: .1 }), .05, 4), metalEsc = M('#2a2f36', { metalness: .7, roughness: .4 });
  function poste(x, z, h = 8, ry = 0, pai = cena) { const g = grupo(x, 0, z, ry, pai); add(new THREE.CylinderGeometry(.1, .16, h, 10).translate(0, h / 2, 0), metalEsc, 0, 0, 0, g); const br = add(new THREE.CylinderGeometry(.06, .06, 2.2, 6), metalEsc, .9, h - .1, 0, g); br.rotation.z = Math.PI / 2 - .2; add(new RoundedBoxGeometry(1, .22, .45, 2, .08), metalEsc, 1.9, h + .1, 0, g); add(new THREE.BoxGeometry(.8, .05, .3), lampMat, 1.9, h - .02, 0, g).castShadow = false; return g; }

  const pontos = [];
  function luzRua(x, y, z, cor = '#ffcf8a', forca = 60, alcance = 26) { const l = new THREE.PointLight(cor, 0, alcance, 1.6); l.position.set(x, y, z); l.userData.f = forca; cena.add(l); pontos.push(l); return l; }
  ticksHora.push(h => pontos.forEach(l => l.intensity = h === 'noite' ? l.userData.f : h === 'tarde' ? l.userData.f * .15 : 0));
  // ---------- letreiros
  function placa(txt, o = {}) { return tex(o.w || 1024, o.h || 256, (g, w, h) => { if (o.fundo) { g.fillStyle = o.fundo; g.fillRect(0, 0, w, h); } else g.clearRect(0, 0, w, h); g.fillStyle = o.cor || '#1d2433'; g.textAlign = 'center'; g.textBaseline = 'middle'; const tam = o.tam || h * .5; g.font = (o.peso || 800) + ' ' + tam + 'px ' + (o.fonte || 'system-ui, Arial'); const l = txt.split('\n'); l.forEach((s, k) => g.fillText(s, w / 2, h / 2 + (k - (l.length - 1) / 2) * tam * 1.1)); }); }
  function telhado(x, y, z, w, d, h, mat, ry = 0, pai = cena) { const s = new THREE.Shape(); s.moveTo(-w / 2 - .3, 0); s.lineTo(0, h); s.lineTo(w / 2 + .3, 0); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: d + .6, bevelEnabled: false }); geo.translate(0, 0, -(d + .6) / 2); const m = add(geo, mat, x, y, z, pai); m.rotation.y = ry; return m; }

  // ---------- chão base, cidade ao longe
  if (cfg.chao !== false) { const gt = new THREE.TextureLoader().load(AQUI + 'tex/grama.jpg'); gt.colorSpace = THREE.SRGBColorSpace; gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.anisotropy = 8; gt.repeat.set(140, 140); add(new THREE.CircleGeometry(900, 64), M('#ffffff', { map: gt, roughness: .95 }), 0, -.05, 0).rotation.x = -Math.PI / 2; }
  function cidadeLonge(n = 60, r0 = 140, r1 = 260, ang = [0, Math.PI * 2], hMax = 70) { for (let k = 0; k < n; k++) { const a = rnd(...ang), r = rnd(r0, r1); predio(Math.cos(a) * r, -Math.sin(a) * r, rnd(10, 18), rnd(10, 18), rnd(15, hMax), { topo: rnd() < .5 }); } }

  // ---------- casas do tabuleiro em frente (madeira laqueada), peão de vidro brilhante
  const madeira = (() => { const c = canvas(512, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = fbm(x / 90, y / 18, 4), r = Math.sin((y + n * 55) / 4.2) * .5 + .5, f = fbm(x / 6, y / 2, 2) * .25, v = .72 + r * .2 + f, i = (y * w + x) * 4; im.data[i] = 196 * v; im.data[i + 1] = 150 * v; im.data[i + 2] = 102 * v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); for (let k = 1; k < 4; k++) { g.fillStyle = 'rgba(60,35,15,.35)'; g.fillRect(0, k * 64 - 1, w, 2); } }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const matMad = MF('#ffffff', { map: madeira, roughness: .45, clearcoatRoughness: .25 });
  const viz = [-3, -2, -1, 0, 1, 2, 3].map(d => (cfg.i + d + 32) % 32);
  viz.forEach((j, k) => {
    const atual = j === cfg.i, c = CASAS[j];
    const t = tex(512, 512, (g, w, h) => { g.fillStyle = atual ? '#fffdf3' : '#f6f1e4'; g.fillRect(0, 0, w, h); if (c[2]) { g.fillStyle = c[2]; g.fillRect(0, 0, w, 108); } g.fillStyle = '#2a3140'; g.font = '700 58px system-ui'; g.textAlign = 'center'; const p = c[0].split(' '), m = Math.ceil(p.length / 2), l1 = p.slice(0, m).join(' '), l2 = p.slice(m).join(' '); g.fillText(l1, w / 2, l2 ? 270 : 300); if (l2) g.fillText(l2, w / 2, 345); });
    add(new RoundedBoxGeometry(6, .6, 6, 3, .14), [matMad, matMad, MF('#ffffff', { map: t, roughness: .5, clearcoatRoughness: .3 }), matMad, matMad, matMad], (k - 3) * 6.4, .3, 24.5);
  });
  const brilho = add(new THREE.RingGeometry(2.6, 3, 64), new THREE.MeshBasicMaterial({ color: '#ffd54a', transparent: true, opacity: .9, toneMapped: false }), 0, .62, 25.1); brilho.rotation.x = -Math.PI / 2; brilho.castShadow = false;
  const perfil = [[0, 0], [1.25, 0], [1.25, .25], [1.05, .45], [.6, .7], [.42, 1.6], [.55, 2.1], [.3, 2.35], [.62, 2.75], [.66, 3.2], [.45, 3.7], [0, 3.85]].map(p => new THREE.Vector2(p[0], p[1]));
  const peao = add(new THREE.LatheGeometry(perfil, 48), new THREE.MeshPhysicalMaterial({ color: '#d63b32', roughness: .12, clearcoat: 1, clearcoatRoughness: .05, sheen: .3 }), 0, .6, 25.1);

  // ---------- mapa 2D e botões
  (function () {
    const cv = document.getElementById('m2d'), g = cv.getContext('2d'), S = 560 / 9, pos = i => i <= 8 ? [8 - i, 8] : i <= 16 ? [0, 8 - (i - 8)] : i <= 24 ? [i - 16, 0] : [8, i - 24];
    CASAS.forEach((c, i) => { const [x, y] = pos(i), px = x * S, py = y * S, at = i === cfg.i; g.fillStyle = at ? '#fff6cc' : '#f7f4ec'; g.fillRect(px + 2, py + 2, S - 4, S - 4); if (c[2]) { g.fillStyle = c[2]; g.fillRect(px + 2, py + 2, S - 4, 10); } g.strokeStyle = at ? '#e0a400' : '#d7d2c4'; g.lineWidth = at ? 5 : 1.5; g.strokeRect(px + 2, py + 2, S - 4, S - 4); g.fillStyle = '#2a3140'; g.font = '600 12px system-ui'; g.textAlign = 'center'; const w = c[0].split(' '), m = Math.ceil(w.length / 2), l1 = w.slice(0, m).join(' '), l2 = w.slice(m).join(' '); g.fillText(l1, px + S / 2, py + S / 2 + (l2 ? 2 : 8)); if (l2) g.fillText(l2, px + S / 2, py + S / 2 + 18); });
    const [x, y] = pos(cfg.i); g.fillStyle = '#d63b32'; g.beginPath(); g.arc(x * S + S - 14, y * S + S - 14, 8, 0, 7); g.fill();
    g.fillStyle = '#2a3140'; g.font = '700 26px system-ui'; g.fillText('Brasil em jogo', 280, 270); g.font = '400 16px system-ui'; g.fillText('você está aqui: ' + casa[0], 280, 300);
  })();
  const b2d = document.getElementById('b2d'), bg = document.getElementById('bgira');
  b2d.onclick = () => { const on = !b2d.classList.contains('on'); b2d.classList.toggle('on', on); b2d.setAttribute('aria-pressed', on); document.getElementById('mapa').classList.toggle('on', on); };
  bg.onclick = () => { ctl.autoRotate = !ctl.autoRotate; bg.classList.toggle('on', ctl.autoRotate); bg.setAttribute('aria-pressed', ctl.autoRotate); };
  document.getElementById('bq').onclick = () => poeQualidade(!alta);
  document.getElementById('bm').onclick = () => poeMaquete(!maquete);
  document.querySelectorAll('[data-h]').forEach(b => b.onclick = () => poeHora(b.dataset.h));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { ctl.autoRotate = false; bg.classList.remove('on'); bg.setAttribute('aria-pressed', false); }
  addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); R.setSize(innerWidth, innerHeight); comp.setSize(innerWidth, innerHeight); });

  // ---------- otimização sem perder qualidade
  // 1) tudo o que não se mexe é fundido em poucas malhas (por material e por pedaço do mapa): milhares de chamadas de desenho viram dezenas
  const fotos = new Map(), vv = new THREE.Vector3();
  function fotografa() { cena.updateMatrixWorld(true); cena.traverse(m => { if (m.isMesh && !m.isInstancedMesh) fotos.set(m, m.matrixWorld.clone()); }); }
  function visivel(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
  const vivos = new Set(); // materiais que mudam (acendem, piscam): nunca são trocados por outro igual
  function assinatura(m) { if (vivos.has(m)) return m.uuid; const c = x => x ? (x.isColor ? x.getHexString() : x.uuid) : '';
    return [m.type, c(m.color), m.roughness, m.metalness, c(m.map), c(m.normalMap), c(m.roughnessMap), c(m.metalnessMap), c(m.emissive), m.emissiveIntensity, c(m.emissiveMap), m.transparent, m.opacity, m.side, m.transmission || 0, m.clearcoat || 0, m.vertexColors, m.alphaTest, m.depthWrite, m.flatShading, m.envMapIntensity, m.toneMapped, JSON.stringify(m.userData.suj || ''), !!m.onBeforeCompile.toString().includes('instance')].join('|'); }
  function pedacos(m) { // malha com vários materiais vira um pedaço por material
    if (!Array.isArray(m.material)) return [[m.geometry, m.material]];
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, out = [];
    g.groups.forEach(gr => { const mat = m.material[gr.materialIndex]; if (!mat) return; const sub = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) { const a = g.attributes[n]; if (!a) continue; sub.setAttribute(n, new THREE.BufferAttribute(a.array.slice(gr.start * a.itemSize, (gr.start + gr.count) * a.itemSize), a.itemSize)); } out.push([sub, mat]); });
    return out;
  }
  function juntar() {
    cena.updateMatrixWorld(true); const grupos = new Map(), mortos = [];
    luzes.forEach(([m]) => vivos.add(m)); janelasAcesas.forEach(m => vivos.add(m));
    cena.traverse(m => { if (!m.isMesh || m.isInstancedMesh || m.userData.vivo || !m.geometry.attributes.normal) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material]; if (!mats.every(x => x && x.isMeshStandardMaterial)) return;
      const a = fotos.get(m); if (!a || !a.equals(m.matrixWorld) || !visivel(m) || m.matrixWorld.determinant() < 0) return;
      m.getWorldPosition(vv); const ch = Math.floor(vv.x / 140) + ',' + Math.floor(vv.z / 140);
      pedacos(m).forEach(([geo, mat]) => { const k = assinatura(mat) + '|' + m.castShadow + m.receiveShadow + '|' + ch; (grupos.get(k) || grupos.set(k, []).get(k)).push({ geo, mat, mx: m.matrixWorld, m }); });
      mortos.push(m); });
    let antes = mortos.length, depois = 0;
    grupos.forEach(L => { depois++;
      const geos = L.map(it => geoLimpa({ geometry: it.geo, material: it.mat }, it.mx));
      const geo = geos.length > 1 ? mergeGeometries(geos) : geos[0]; if (geos.length > 1) geos.forEach(g => g.dispose());
      const nm = new THREE.Mesh(geo, L[0].mat); nm.castShadow = L[0].m.castShadow; nm.receiveShadow = L[0].m.receiveShadow; nm.matrixAutoUpdate = false; cena.add(nm); });
    mortos.forEach(m => m.parent && m.parent.remove(m));
    fotos.clear(); R.shadowMap.needsUpdate = true; window.__juntou = { antes, depois };
  }
  // 2) a sombra é recalculada a cada dois quadros (os carros andam devagar; não dá para ver a diferença)
  R.shadowMap.autoUpdate = false;
  // 3) qualidade automática: mede o fps e, só se a TV não der conta, alivia aos poucos (oclusão em meia resolução, depois resolução 1x, depois sombra menor)
  let nivel = 0, auto = true, amostra = [], fixoAte = 0;
  const NIVEIS = [() => { ao.enabled = alta; R.setPixelRatio(DPR); }, () => { ao.setSize(W() / 2, Hh() / 2); }, () => { R.setPixelRatio(1); comp.setPixelRatio(1); }, () => { ao.enabled = false; }, () => { sol.shadow.mapSize.set(2048, 2048); sol.shadow.map?.dispose(); sol.shadow.map = null; }];
  function governa(t, dt) { if (!auto || t < fixoAte) return; amostra.push(dt); if (amostra.length < 90) return; const fps = amostra.length / amostra.reduce((a, b) => a + b, 0); amostra = []; if (fps < 32 && nivel < NIVEIS.length - 1) { nivel++; NIVEIS[nivel](); fixoAte = t + 2; R.shadowMap.needsUpdate = true; window.__nivel = nivel; } }
  const ticks = [], rel = new THREE.Clock(); let ult = 0, rodando = false, nq = 0;
  function quadro() {
    const t = rel.getElapsedTime(), dt = Math.min(.05, t - ult); ult = t;
    peao.position.y = .6 + Math.abs(Math.sin(t * 2.2)) * .6; peao.rotation.y = t * .6; brilho.material.opacity = .6 + Math.sin(t * 3) * .3;
    andando.forEach(c => { const u = c.userData; u.x += u.v * dt; if (u.x > u.xr) u.x = -u.xr; if (u.x < -u.xr) u.x = u.xr; c.position.x = u.x; }); moveFrotas();
    movGente(t, dt); ticks.forEach(f => f(t, dt)); ctl.update();
    nq++; window.__nq = nq; if (nq % 2 === 0) R.shadowMap.needsUpdate = true; if (nq === 2) fotografa(); if (nq === 6) juntar(); if (nq > 30) governa(t, dt);
    comp.render();
  }
  // termina a montagem: instancia árvores e gente, acerta a hora e começa
  function pronto() { plantaArvores(); poeGente(); montaFrotas(); poeQualidade(alta); poeHora(new URLSearchParams(location.search).get('hora') || hora); if (!rodando) { rodando = true; R.setAnimationLoop(quadro); } }
  window.__cena = { cam, ctl, R, cena, poeHora, poeQualidade, comp };
  return { vidroFino, THREE, cena, cam, ctl, sol, R, add, grupo, M, MF, tex, canvas, normalDe, rnd, pick, T, concreto, fachada, caixa, uvMetros, predio, arvore, palmeira, araucaria, carro, onibus, transito, pessoa, poste, placa, telhado, emite, luzRua, cidadeLonge, bolota, pinta, RoundedBoxGeometry, fbm, cada: f => ticks.push(f), naHora: f => ticksHora.push(f), pronto, hora: () => hora };
}
