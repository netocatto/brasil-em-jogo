// Base comum das cenas novas: página (cartão, botões, mapa 2D, lista), céu, luz, câmera, casas do tabuleiro e peças reaproveitáveis.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { lista, CASAS } from './modelos.js';
export { THREE, RoundedBoxGeometry };

const CSS = `*{box-sizing:border-box;margin:0}
html,body{height:100%;overflow:hidden;background:#bcdcf0;font:400 15px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1d2433}
canvas{display:block}
.card{position:fixed;left:24px;top:24px;width:300px;background:rgba(255,255,255,.92);border-radius:16px;box-shadow:0 10px 30px rgba(20,40,60,.18);overflow:hidden}
.card .faixa{height:14px}.card .in{padding:14px 18px 18px}
.card small{color:#5b6576;letter-spacing:.04em;text-transform:uppercase;font-size:11px}
.card h1{font-size:22px;margin:2px 0 2px}.card p{color:#4a5466;font-size:14px}
.card .lin{display:flex;justify-content:space-between;margin-top:10px;font-size:14px;border-top:1px solid #e6e9ef;padding-top:8px}.card b{font-weight:600}
.bts{position:fixed;right:24px;top:24px;display:flex;gap:8px}
button{border:0;border-radius:12px;padding:10px 14px;background:rgba(255,255,255,.92);font:600 14px system-ui,sans-serif;color:#1d2433;cursor:pointer;box-shadow:0 6px 18px rgba(20,40,60,.15)}
button.on{background:#1d2433;color:#fff}button:focus-visible{outline:3px solid #2f6fd6;outline-offset:2px}
#mapa{position:fixed;right:24px;top:76px;width:300px;height:300px;background:rgba(255,255,255,.94);border-radius:16px;box-shadow:0 10px 30px rgba(20,40,60,.18);padding:10px;display:none}
#mapa.on{display:block}
.dica{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:rgba(29,36,51,.75);color:#fff;padding:8px 14px;border-radius:20px;font-size:13px}`;

export function monta(cfg) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const casa = CASAS[cfg.i], cor = casa[2] || '#888', fmt = n => n.toLocaleString('pt-BR');
  document.body.insertAdjacentHTML('afterbegin', `<div class="card" role="region" aria-label="Casa atual"><div class="faixa" style="background:${cor}"></div><div class="in"><small>${cfg.local} · casa ${cfg.i + 1}</small><h1>${casa[0]}</h1><p>${cfg.desc}</p><div class="lin"><span>Preço</span><b>R$ ${fmt(cfg.preco)}</b></div><div class="lin"><span>Aluguel</span><b>R$ ${fmt(Math.round(cfg.preco * .08 / 10) * 10)}</b></div><div class="lin"><span>Dono</span><b>Sem dono</b></div></div></div>
<div class="bts"><button id="b2d" aria-pressed="false">Tabuleiro 2D</button><button id="bgira" class="on" aria-pressed="true">Câmera girando</button></div>
<div id="mapa" aria-label="Tabuleiro 2D"><canvas id="m2d" width="560" height="560" style="width:280px;height:280px"></canvas></div><div class="dica">Arraste para girar · role para aproximar</div>`);
  lista(cfg.i);

  const R = new THREE.WebGLRenderer({ antialias: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(innerWidth, innerHeight);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = cfg.exposicao || .92;
  document.body.prepend(R.domElement);
  const cena = new THREE.Scene();
  cena.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; cena.environmentIntensity = .6;
  const ceu = cfg.ceu || ['#5d9fd6', '#e9f2f4']; cena.fog = new THREE.Fog(cfg.nevoa || ceu[1], cfg.nevoaD?.[0] || 90, cfg.nevoaD?.[1] || 230);
  cena.add(new THREE.Mesh(new THREE.SphereGeometry(260, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(ceu[0]) }, b: { value: new THREE.Color(ceu[1]) }, c: { value: new THREE.Color(ceu[2] || ceu[1]) } },
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 a; uniform vec3 b; uniform vec3 c; varying float h; void main(){ vec3 k = h < 0.08 ? mix(c,b,smoothstep(-.05,.08,h)) : mix(b,a,smoothstep(.08,.6,h)); gl_FragColor = vec4(k,1.); }' })));
  const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .1, 600);
  cam.position.set(...(cfg.cam || [24, 26, 46]));
  const ctl = new OrbitControls(cam, R.domElement); ctl.target.set(...(cfg.alvo || [0, 6, -30])); ctl.enableDamping = true; ctl.maxPolarAngle = 1.42; ctl.minDistance = 12; ctl.maxDistance = cfg.maxD || 90; ctl.autoRotate = true; ctl.autoRotateSpeed = .45;
  cena.add(new THREE.HemisphereLight(cfg.hemi?.[0] || '#dff0ff', cfg.hemi?.[1] || '#5d7a3a', cfg.hemiI || .7));
  const sol = new THREE.DirectionalLight(cfg.sol || '#fff0d6', cfg.solI || 2.6); sol.position.set(...(cfg.solP || [-40, 60, 35])); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; Object.assign(sol.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, far: 240 }); cena.add(sol);

  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
  function add(geo, mat, x = 0, y = 0, z = 0, pai = cena) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; pai.add(m); return m; }
  function grupo(x = 0, y = 0, z = 0, ry = 0, pai = cena) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; pai.add(g); return g; }
  function tex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  let sem = cfg.semente || 7; const rnd = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + (sem / 2147483647) * (b - a); };
  const verdes = ['#2f7a3a', '#3e8f45', '#246b33', '#4a9a4f'];
  if (cfg.chao !== false) add(new THREE.CircleGeometry(240, 48), M(cfg.chao || '#8a9a7a'), 0, -.03, 0).rotation.x = -Math.PI / 2;

  // ---------- peças
  function arvore(x, z, h = 6, cor, pai = cena) { const g = grupo(x, 0, z, rnd(0, 6), pai); add(new THREE.CylinderGeometry(.18 * h / 6, .3 * h / 6, h * .5, 7), M('#5a4130'), 0, h * .25, 0, g); const c = cor || verdes[Math.floor(rnd(0, 4))]; for (let k = 0; k < 3; k++) add(new THREE.IcosahedronGeometry(h * (.32 - k * .05), 1), M(c, { flatShading: true }), rnd(-.4, .4) * h / 6, h * (.62 + k * .17), rnd(-.4, .4) * h / 6, g); return g; }
  function palmeira(x, z, h = 10, pai = cena) { const g = grupo(x, 0, z, rnd(0, 6), pai); const inc = rnd(-.12, .12); const tr = add(new THREE.CylinderGeometry(.2, .32, h, 8), M('#a8916e', { roughness: .95 }), 0, h / 2, 0, g); tr.rotation.z = inc; const tx = -Math.sin(inc) * h; for (let k = 0; k < 8; k++) { const f = add(new THREE.ConeGeometry(.45, 4.6, 4), M(verdes[k % 4]), tx, h, 0, g); f.rotation.set(Math.PI / 2 - .55 - (k % 2) * .35, k / 8 * Math.PI * 2, 0, 'YXZ'); f.translateY(2.2); } return g; }
  function araucaria(x, z, h = 14, pai = cena) { const g = grupo(x, 0, z, rnd(0, 6), pai); add(new THREE.CylinderGeometry(.22, .4, h, 7), M('#6b5540'), 0, h / 2, 0, g); for (let k = 0; k < 5; k++) { const r = 1.6 + k * .55; const t = add(new THREE.CylinderGeometry(r, r * .7, .55, 10), M('#2a5b34', { flatShading: true }), 0, h - k * .7, 0, g); t.scale.y = 1 - k * .1; } return g; }
  function janelas(cor, vidro, acesas = .08) { return tex(128, 256, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 16) for (let x = 4; x < w; x += 16) { g.fillStyle = Math.random() < acesas ? '#ffe7a8' : vidro; g.fillRect(x, y, 10, 10); } }); }
  const tipos = [['#d8d2c6', '#6f8aa3'], ['#5e6a78', '#8fb3d1'], ['#b9c4cc', '#4d6c87'], ['#efe9dd', '#7a95ad'], ['#2f3a48', '#6d9cc4'], ['#e9dccb', '#5d7891']].map(t => janelas(...t));
  function predio(x, z, w, d, h, o = {}) {
    const t = (o.tipo != null ? tipos[o.tipo] : tipos[Math.floor(rnd(0, tipos.length))]).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(h / 10)));
    const g = grupo(x, 0, z, o.ry || 0); add(new THREE.BoxGeometry(w, h, d), M('#ffffff', { map: t, roughness: .35, metalness: .2 }), 0, h / 2, 0, g);
    add(new THREE.BoxGeometry(w + .4, .6, d + .4), M('#8b8f96'), 0, h + .3, 0, g); if (o.terreo !== false) add(new THREE.BoxGeometry(w + .15, 3, d + .15), M(o.terreo || '#3a3f47', { roughness: .4 }), 0, 1.5, 0, g);
    if (rnd() < .4) add(new THREE.BoxGeometry(w * .35, rnd(1.5, 3), d * .35), M('#9aa0a8'), 0, h + 1.5, 0, g); return g;
  }
  const coresP = ['#3c5a9a', '#e0a33a', '#7a3f8c', '#2f8a5a', '#c8231f', '#f2f0ea', '#1d2433', '#e87aa0'];
  function pessoa(x, z, cor, pai = cena) { const g = grupo(x, 0, z, rnd(0, 6), pai); add(new THREE.CapsuleGeometry(.24, .75, 4, 8), M(cor || coresP[Math.floor(rnd(0, 8))]), 0, .65, 0, g); add(new THREE.SphereGeometry(.2, 10, 8), M(['#e7c3a0', '#a8714d', '#6b4630', '#f0d2b4'][Math.floor(rnd(0, 4))]), 0, 1.38, 0, g); return g; }
  const coresC = ['#e8e6e1', '#1f2329', '#b7bcc2', '#c4302b', '#2c5aa0', '#f2c230'];
  function carro(x, z, ry = 0, cor, pai = cena) { const g = grupo(x, 0, z, ry, pai); const c = new THREE.MeshPhysicalMaterial({ color: cor || coresC[Math.floor(rnd(0, 6))], roughness: .3, clearcoat: 1 }); add(new RoundedBoxGeometry(4.2, 1.1, 2, 2, .3), c, 0, .9, 0, g); add(new RoundedBoxGeometry(2.4, .8, 1.8, 2, .3), M('#1d2a33', { roughness: .1, metalness: .5 }), -.2, 1.7, 0, g); for (const [a, b] of [[-1.3, -1], [1.3, -1], [-1.3, 1], [1.3, 1]]) add(new THREE.CylinderGeometry(.42, .42, .3, 12), M('#151515'), a, .42, b, g).rotation.x = Math.PI / 2; return g; }
  const andando = [];
  function transito(n, zs, xr = 110, ry = 0) { for (let k = 0; k < n; k++) { const s = k % 2 ? 1 : -1, z = zs[k % zs.length] * (zs.length === 1 ? 1 : 1); const c = carro(0, z, s > 0 ? 0 : Math.PI); const piv = grupo(0, 0, 0, ry); piv.add(c); c.userData = { v: s * rnd(6, 11), x: rnd(-xr, xr), xr }; c.position.z = s > 0 ? Math.abs(z) : -Math.abs(z); andando.push(c); } }
  function poste(x, z, h = 6, pai = cena) { add(new THREE.CylinderGeometry(.1, .14, h, 8), M('#2a2f38', { metalness: .6, roughness: .4 }), x, h / 2, z, pai); add(new THREE.SphereGeometry(.3, 12, 8), M('#fff6d8', { emissive: '#ffd98a', emissiveIntensity: .5 }), x, h + .1, z, pai); }
  function placa(txt, o = {}) { return tex(o.w || 1024, o.h || 256, (g, w, h) => { g.fillStyle = o.fundo || '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = o.cor || '#1d2433'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = (o.peso || 800) + ' ' + (o.tam || h * .5) + 'px ' + (o.fonte || 'system-ui, Arial'); const l = txt.split('\n'); l.forEach((s, k) => g.fillText(s, w / 2, h / 2 + (k - (l.length - 1) / 2) * (o.tam || h * .5) * 1.1)); }); }
  function telhado(x, y, z, w, d, h, cor, ry = 0, pai = cena) { const s = new THREE.Shape(); s.moveTo(-w / 2 - .25, 0); s.lineTo(0, h); s.lineTo(w / 2 + .25, 0); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: d + .5, bevelEnabled: false }); geo.translate(0, 0, -(d + .5) / 2); const m = add(geo, M(cor, { roughness: .7 }), x, y, z, pai); m.rotation.y = ry; return m; }
  // casa enxaimel (Gramado, Blumenau): frente para +z do grupo
  function enxaimel(x, z, w, d, h, o = {}) {
    const g = grupo(x, 0, z, o.ry || 0), v = M(o.viga || '#5a3422'), fr = d / 2 + .03, pared = M(o.parede || '#f6efe2');
    add(new THREE.BoxGeometry(w, h, d), pared, 0, h / 2, 0, g);
    const nv = o.andares || 2, ah = h / nv;
    for (let a = 0; a <= nv; a++) for (const lado of [1, -1]) add(new THREE.BoxGeometry(w + .05, .22, .1), v, 0, Math.min(h - .11, a * ah + .11), lado * fr, g);
    const col = Math.max(3, Math.round(w / 1.6));
    for (let k = 0; k <= col; k++) for (const lado of [1, -1]) add(new THREE.BoxGeometry(.2, h, .1), v, -w / 2 + k * w / col, h / 2, lado * fr, g);
    for (let a = 0; a < nv; a++) for (let k = 0; k < col; k++) { const cx = -w / 2 + (k + .5) * w / col, cy = a * ah + ah / 2;
      if ((k + a) % 2) { const dg = add(new THREE.BoxGeometry(.16, Math.hypot(w / col, ah) * .95, .1), v, cx, cy, fr, g); dg.rotation.z = Math.atan2(w / col, ah) * (k % 2 ? 1 : -1); }
      else { add(new THREE.BoxGeometry(w / col * .45, ah * .45, .06), M('#6f9cc4', { roughness: .1, metalness: .3 }), cx, cy + .1, fr + .02, g); add(new THREE.BoxGeometry(w / col * .55, .1, .3), M(o.flor || '#c8231f'), cx, cy - ah * .2, fr + .12, g); } }
    if (o.porta !== false) add(new THREE.BoxGeometry(1.2, 2.2, .1), M('#6b4026'), 0, 1.1, fr + .04, g);
    const th = o.telhado || h * .75, emp = add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(0, th), new THREE.Vector2(w / 2, 0)]), { depth: d, bevelEnabled: false }), pared, 0, h, -d / 2, g);   // oitão na cor da parede
    for (const lado of [-1, 1]) { const ang = Math.atan2(th, w / 2), comp = Math.hypot(w / 2, th) + .7; const ag = add(new THREE.BoxGeometry(comp, .28, d + 1.2), M(o.teto || '#8a2f24', { roughness: .7 }), lado * (w / 4 + .17), h + th / 2 + .05, 0, g); ag.rotation.z = -lado * ang; }
    add(new THREE.BoxGeometry(.18, th * .7, .1), v, 0, h + th * .35, fr, g); add(new THREE.BoxGeometry(w * .5, .18, .1), v, 0, h + th * .3, fr, g);
    return g;
  }
  // morro com relevo (rocha e mata)
  function morro(x, z, rx, rz, h, o = {}) {
    const geo = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), p = geo.attributes.position, cores = [];
    const rocha = new THREE.Color(o.rocha || '#8f877b'), mata = new THREE.Color(o.mata || '#3f6e3a'), tmp = new THREE.Color(), sd = o.semente || 1;
    for (let k = 0; k < p.count; k++) { let X = p.getX(k), Y = p.getY(k), Z = p.getZ(k); const n = Math.sin(X * 5.1 + sd) * Math.cos(Z * 4.3 + sd * 2) * .08 + Math.sin(X * 11 + Z * 9 + sd) * .03;
      const yy = Math.pow(Y, o.forma || 1) * (1 + n); p.setXYZ(k, X * rx * (1 + n), yy * h, Z * rz * (1 + n)); const ing = Y > (o.rochaAcima ?? .55) + Math.sin(X * 6 + sd) * .06; tmp.copy(ing ? rocha : mata).offsetHSL(0, 0, (Math.sin(X * 23 + Z * 17) * .04)); cores.push(tmp.r, tmp.g, tmp.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3)); geo.computeVertexNormals();
    return add(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true }), x, 0, z);
  }
  // mar com ondinhas animadas
  const mares = [];
  function mar(x, z, w, d, cor = '#2f7fa8') { const geo = new THREE.PlaneGeometry(w, d, Math.min(120, w / 2 | 0), Math.min(80, d / 2 | 0)); geo.rotateX(-Math.PI / 2); const m = add(geo, new THREE.MeshPhysicalMaterial({ color: cor, roughness: .12, metalness: .1, clearcoat: 1, transparent: true, opacity: .93 }), x, .05, z); m.castShadow = false; m.userData.base = geo.attributes.position.array.slice(); mares.push(m); return m; }
  function ondas(t) { mares.forEach(m => { const p = m.geometry.attributes.position, b = m.userData.base; for (let k = 0; k < p.count; k++) { const X = b[k * 3], Z = b[k * 3 + 2]; p.array[k * 3 + 1] = Math.sin(X * .35 + t * 1.3) * .12 + Math.sin(Z * .5 + X * .1 + t * 1.8) * .1; } p.needsUpdate = true; m.geometry.computeVertexNormals(); }); }
  function guardasol(x, z, cor, pai = cena) { add(new THREE.CylinderGeometry(.05, .05, 2.6, 6), M('#ddd'), x, 1.3, z, pai); const c = add(new THREE.ConeGeometry(1.4, .6, 10, 1, true), M(cor, { side: THREE.DoubleSide }), x, 2.6, z, pai); }

  // praia do Rio: avenida, calçadão desenhado, areia, mar com espuma; a orla corre em x, o mar fica para -z
  function praia(o = {}) {
    const G = grupo(o.x || 0, 0, o.z || 0, o.ry || 0), zA = o.zAvenida ?? 8, zC = zA - 11, zAreia = zC - 25, zMar = zC - 46, L = o.L || 300;
    const ad = (geo, mat, x, y, z) => add(geo, mat, x, y, z, G);
    ad(new THREE.BoxGeometry(L, .1, 14), M('#3d4046'), 0, .03, zA); ad(new THREE.BoxGeometry(L, .3, 6), M('#ddd6c8'), 0, .15, zA + 10); ad(new THREE.BoxGeometry(L, .4, 2), M('#9fb07f'), 0, .2, zA);
    const ruas = grupo(0, 0, zA, 0, G); const n0 = andando.length; transito(o.carros ?? 16, [3, -3], L / 2 - 10); andando.slice(n0).forEach(c => ruas.add(c.parent));
    const cal = tex(1024, 256, (g, w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#26272b';
      if (o.desenho === 'reta') { for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 32, h); }
      else { for (let y = -40; y < h + 40; y += 64) { g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, y + Math.sin(x / w * Math.PI * 8) * 18); for (let x = w; x >= 0; x -= 4) g.lineTo(x, y + 30 + Math.sin(x / w * Math.PI * 8) * 18); g.fill(); } } });
    cal.wrapS = THREE.RepeatWrapping; cal.repeat.set(L / 30, 1);
    ad(new THREE.BoxGeometry(L, .3, 8), M('#fff', { map: cal, roughness: .8 }), 0, .15, zC);
    const areia = tex(256, 256, (g, w, h) => { g.fillStyle = '#ead9b0'; g.fillRect(0, 0, w, h); for (let k = 0; k < 4000; k++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '160,130,80'},.12)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
    areia.wrapS = areia.wrapT = THREE.RepeatWrapping; areia.repeat.set(L / 10, 4);
    ad(new THREE.BoxGeometry(L, .2, 42), M('#fff', { map: areia, roughness: 1 }), 0, 0, zC - 25);
    const mm = mar(0, 0, L + 100, 200, o.corMar || '#2b84b0'); G.add(mm); mm.position.set(0, .35, zMar - 100);
    const espuma = []; for (let k = 0; k < 3; k++) { const e = ad(new THREE.BoxGeometry(L, .1, 1.2), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .8 }), 0, .62, zMar + 14 - k * 5); e.castShadow = false; espuma.push(e); }
    ticks.push(t => espuma.forEach((e, k) => { const u = (t * .25 + k / 3) % 1; e.position.z = zMar + 2 - u * 14; e.material.opacity = .9 * (1 - u); }));
    for (let k = 0; k < (o.quiosques ?? 6); k++) { const x = -L / 3 + k * (L / 1.5) / Math.max(1, (o.quiosques ?? 6) - 1); const q = grupo(x, 0, zC - 7, 0, G); add(new THREE.CylinderGeometry(2.2, 2.2, 3, 8), M('#f4f1ea'), 0, 1.5, 0, q); add(new THREE.ConeGeometry(4, 1.4, 8), M(o.corQuiosque || '#2c7fb8'), 0, 3.7, 0, q); for (let j = 0; j < 4; j++) { const a = j / 4 * Math.PI * 2; add(new THREE.CylinderGeometry(.8, .8, .1, 12), M('#f4f1ea'), Math.cos(a) * 4.5, 1, Math.sin(a) * 4.5, q); guardasol(Math.cos(a) * 4.5, Math.sin(a) * 4.5, '#f4f1ea', q); } }
    const cs = ['#e8505b', '#f4c542', '#2c7fb8', '#2f9e55', '#f08bb4', '#ff8a3d'];
    for (let k = 0; k < (o.guardasois ?? 60); k++) { const x = rnd(-L / 2 + 10, L / 2 - 10), z = rnd(zAreia - 15, zAreia + 12); guardasol(x, z, cs[k % 6], G); if (k % 2) pessoa(x + 1.2, z + .8, null, G); ad(new THREE.BoxGeometry(1.8, .05, .9), M(cs[(k + 2) % 6]), x - 1, .15, z + 1); }
    for (let k = 0; k < 40; k++) pessoa(rnd(-L / 2, L / 2), zC + rnd(-3, 3), null, G);
    for (let x = -L / 2 + 10; x <= L / 2 - 10; x += 16) poste(x, zC + 4.5, 8, G);
    return { G, zA, zC, zAreia, zMar };
  }
  // orla de prédios do outro lado da avenida (perto do tabuleiro, de costas para a câmera ficaria estranho: ficam atrás da câmera e nas laterais)
  // ---------- casas do tabuleiro em frente, com o nome; a atual brilha e tem o peão
  const viz = [-3, -2, -1, 0, 1, 2, 3].map(d => (cfg.i + d + 32) % 32);
  viz.forEach((j, k) => {
    const atual = j === cfg.i, c = CASAS[j];
    const t = tex(256, 256, (g, w, h) => { g.fillStyle = atual ? '#fffdf3' : '#f3eee2'; g.fillRect(0, 0, w, h); if (c[2]) { g.fillStyle = c[2]; g.fillRect(0, 0, w, 54); } g.fillStyle = '#2a3140'; g.font = '700 30px system-ui'; g.textAlign = 'center'; const p = c[0].split(' '), m = Math.ceil(p.length / 2), l1 = p.slice(0, m).join(' '), l2 = p.slice(m).join(' '); g.fillText(l1, w / 2, l2 ? 135 : 150); if (l2) g.fillText(l2, w / 2, 172); });
    add(new RoundedBoxGeometry(6, .6, 6, 2, .12), [M('#e8e1d0'), M('#e8e1d0'), M('#ffffff', { map: t }), M('#e8e1d0'), M('#e8e1d0'), M('#e8e1d0')], (k - 3) * 6.4, .3, 24.5);
  });
  const brilho = add(new THREE.RingGeometry(2.6, 3, 48), new THREE.MeshBasicMaterial({ color: '#ffd54a', transparent: true, opacity: .9 }), 0, .62, 25.1); brilho.rotation.x = -Math.PI / 2;
  const perfil = [[0, 0], [1.25, 0], [1.25, .25], [1.05, .45], [.6, .7], [.42, 1.6], [.55, 2.1], [.3, 2.35], [.62, 2.75], [.66, 3.2], [.45, 3.7], [0, 3.85]].map(p => new THREE.Vector2(p[0], p[1]));
  const peao = add(new THREE.LatheGeometry(perfil, 40), new THREE.MeshPhysicalMaterial({ color: '#d63b32', roughness: .25, clearcoat: 1, clearcoatRoughness: .15 }), 0, .6, 25.1);

  // ---------- mapa 2D
  (function () {
    const cv = document.getElementById('m2d'), g = cv.getContext('2d'), S = 560 / 9, pos = i => i <= 8 ? [8 - i, 8] : i <= 16 ? [0, 8 - (i - 8)] : i <= 24 ? [i - 16, 0] : [8, i - 24];
    CASAS.forEach((c, i) => { const [x, y] = pos(i), px = x * S, py = y * S, at = i === cfg.i; g.fillStyle = at ? '#fff6cc' : '#f7f4ec'; g.fillRect(px + 2, py + 2, S - 4, S - 4); if (c[2]) { g.fillStyle = c[2]; g.fillRect(px + 2, py + 2, S - 4, 10); } g.strokeStyle = at ? '#e0a400' : '#d7d2c4'; g.lineWidth = at ? 5 : 1.5; g.strokeRect(px + 2, py + 2, S - 4, S - 4); g.fillStyle = '#2a3140'; g.font = '600 12px system-ui'; g.textAlign = 'center'; const w = c[0].split(' '), m = Math.ceil(w.length / 2), l1 = w.slice(0, m).join(' '), l2 = w.slice(m).join(' '); g.fillText(l1, px + S / 2, py + S / 2 + (l2 ? 2 : 8)); if (l2) g.fillText(l2, px + S / 2, py + S / 2 + 18); });
    const [x, y] = pos(cfg.i); g.fillStyle = '#d63b32'; g.beginPath(); g.arc(x * S + S - 14, y * S + S - 14, 8, 0, 7); g.fill();
    g.fillStyle = '#2a3140'; g.font = '700 26px system-ui'; g.fillText('Brasil em jogo', 280, 270); g.font = '400 16px system-ui'; g.fillText('você está aqui: ' + casa[0], 280, 300);
  })();
  const b2d = document.getElementById('b2d'), bg = document.getElementById('bgira');
  b2d.onclick = () => { const on = !b2d.classList.contains('on'); b2d.classList.toggle('on', on); b2d.setAttribute('aria-pressed', on); document.getElementById('mapa').classList.toggle('on', on); };
  bg.onclick = () => { ctl.autoRotate = !ctl.autoRotate; bg.classList.toggle('on', ctl.autoRotate); bg.setAttribute('aria-pressed', ctl.autoRotate); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { ctl.autoRotate = false; bg.classList.remove('on'); bg.setAttribute('aria-pressed', false); }
  addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); R.setSize(innerWidth, innerHeight); });

  const ticks = [], rel = new THREE.Clock(); let ult = 0;
  R.setAnimationLoop(() => {
    const t = rel.getElapsedTime(), dt = Math.min(.05, t - ult); ult = t;
    peao.position.y = .6 + Math.abs(Math.sin(t * 2.2)) * .6; peao.rotation.y = t * .6; brilho.material.opacity = .6 + Math.sin(t * 3) * .3;
    andando.forEach(c => { const u = c.userData; u.x += u.v * dt; if (u.x > u.xr) u.x = -u.xr; if (u.x < -u.xr) u.x = u.xr; c.position.x = u.x; });
    if (mares.length) ondas(t); ticks.forEach(f => f(t, dt)); ctl.update(); R.render(cena, cam);
  });
  window.__cena = { cam, ctl, R, cena };
  return { THREE, cena, cam, ctl, sol, add, grupo, M, tex, rnd, verdes, arvore, palmeira, araucaria, predio, pessoa, carro, transito, poste, placa, telhado, enxaimel, morro, mar, guardasol, praia, RoundedBoxGeometry, cada: f => ticks.push(f) };
}

export function pagina(titulo) { document.title = 'Conceito: ' + titulo + ' no tabuleiro'; }
