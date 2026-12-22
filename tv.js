// TV do Brasil em Jogo: tabuleiro 3D, sala de espera e o controle de todos os celulares.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const R = window.REGRAS, Sessao = window.Sessao, $ = i => document.getElementById(i);
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CH = 'bj_estado';
let E = { et: 'sala', js: [], P: null, min: 45, vis: true }, T = null, saindo = false;

// ================================================================= cena 3D
const ren = new THREE.WebGLRenderer({ canvas: $('c3d'), antialias: true });
ren.setPixelRatio(Math.min(devicePixelRatio, 1.5)); ren.setSize(innerWidth, innerHeight);
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = .95;
const cena = new THREE.Scene();
cena.environment = new THREE.PMREMGenerator(ren).fromScene(new RoomEnvironment(), .04).texture; cena.environmentIntensity = .5;
cena.background = new THREE.Color('#bcdcf0'); cena.fog = new THREE.Fog('#bcdcf0', 160, 320);
const cam = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .5, 600);
cena.add(new THREE.HemisphereLight('#e6f3ff', '#6f8a52', .8));
const sol = new THREE.DirectionalLight('#fff1d8', 2.4); sol.position.set(-50, 90, 40); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0004;
Object.assign(sol.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 220 }); cena.add(sol);
addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); ren.setSize(innerWidth, innerHeight); });

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o });
function add(geo, mat, x, y, z, pai = cena) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; pai.add(m); return m; }
function tex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function linhas(g, txt, x, y, larg, tam, peso = 700) { g.font = `${peso} ${tam}px Outfit, system-ui, sans-serif`; const w = txt.split(' '), l = []; let a = ''; w.forEach(p => { const t = a ? a + ' ' + p : p; if (g.measureText(t).width > larg && a) { l.push(a); a = p; } else a = t; }); l.push(a); l.forEach((s, k) => g.fillText(s, x, y + (k - (l.length - 1) / 2) * tam * 1.08)); }

// mesa, gramado e centro do tabuleiro
add(new THREE.CircleGeometry(220, 64), M('#7fb35a'), 0, -.6, 0).rotation.x = -Math.PI / 2;
add(new RoundedBoxGeometry(96, 2, 96, 3, .8), M('#e9e2d0'), 0, -1, 0);
const centro = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#1e8a4c'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f6cd1a'; g.beginPath(); g.moveTo(w / 2, 120); g.lineTo(w - 120, h / 2); g.lineTo(w / 2, h - 120); g.lineTo(120, h / 2); g.fill();
  g.fillStyle = '#1f3f9a'; g.beginPath(); g.arc(w / 2, h / 2, 230, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '800 108px Outfit, system-ui'; g.fillText('BRASIL', w / 2, h / 2 - 10); g.font = '600 72px Outfit, system-ui'; g.fillText('EM JOGO', w / 2, h / 2 + 80);
});
add(new THREE.PlaneGeometry(68, 68), M('#fff', { map: centro, roughness: .6 }), 0, .02, 0).rotation.x = -Math.PI / 2;

// ---------- casas do tabuleiro
const S = 10;
function grade(i) { return i <= 8 ? [8 - i, 8] : i <= 16 ? [0, 8 - (i - 8)] : i <= 24 ? [i - 16, 0] : [8, i - 24]; }
function pos(i) { const [gx, gy] = grade(i); return new THREE.Vector3((gx - 4) * S, 0, (gy - 4) * S); }
function giro(i) { return i < 8 ? 0 : i < 16 ? -Math.PI / 2 : i < 24 ? Math.PI : Math.PI / 2; }   // a frente da casa aponta para fora
const CASA = [];                                         // grupo de cada casa (com placas, dono e construções)
const corGr = g => R.GRUPOS[g][1];
R.CASAS.forEach((c, i) => {
  const g = new THREE.Group(); g.position.copy(pos(i)); g.rotation.y = giro(i); cena.add(g); CASA[i] = g;
  const canto = c[1] === 'c';
  const t = tex(512, 512, (x, w, h) => {
    x.fillStyle = '#faf6ec'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d9d0bb'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8);
    if (c[1] === 'p') { x.fillStyle = corGr(c[2]); x.fillRect(0, 0, w, 110); }
    x.fillStyle = '#1d2433'; x.textAlign = 'center'; x.textBaseline = 'middle';
    linhas(x, c[0].toUpperCase(), w / 2, canto ? h / 2 + 120 : 330, 440, canto ? 58 : 50, 800);
    if (c[3] && c[1] !== 'i') { x.font = '600 44px Outfit, system-ui'; x.fillText('R$ ' + R.fmt(c[3]), w / 2, 450); }
    if (c[1] === 'i') { x.font = '600 44px Outfit, system-ui'; x.fillText('Pague R$ ' + R.fmt(c[3]), w / 2, 450); }
  });
  const topo = [M('#efe8d8'), M('#efe8d8'), M('#fff', { map: t, roughness: .7 }), M('#efe8d8'), M('#efe8d8'), M('#efe8d8')];
  add(new RoundedBoxGeometry(S - .3, .8, S - .3, 2, .15), topo, 0, .4, 0, g);
  decora(i, c, g);
});

// ---------- decorações: miniaturas dos pontos já modelados e outdoor para os que faltam
function outdoor(g, nome, cor) {
  const t = tex(512, 256, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = cor || '#1d2433'; x.fillRect(0, 0, w, 40); x.fillStyle = '#1d2433'; x.textAlign = 'center'; x.textBaseline = 'middle'; linhas(x, nome, w / 2, 140, 470, 62, 800); x.fillStyle = '#7a8293'; x.font = '600 26px Outfit, system-ui'; x.fillText('EM BREVE', w / 2, 228); });
  for (const s of [-1.6, 1.6]) add(new THREE.CylinderGeometry(.12, .12, 3.4, 8), M('#5b6270', { metalness: .5 }), s, 2.5, -2.4, g);
  add(new THREE.BoxGeometry(6.2, 3.1, .25), [M('#ddd'), M('#ddd'), M('#ddd'), M('#ddd'), M('#fff', { map: t }), M('#ddd')], 0, 4.6, -2.4, g);
}
function predio(g, x, z, w, h, cor) { add(new THREE.BoxGeometry(w, h, w), M(cor, { roughness: .4, metalness: .2 }), x, .8 + h / 2, z, g); }
function aviaozinho(g, x, y, z, cor, ry = 0) {
  const a = new THREE.Group(); a.position.set(x, y, z); a.rotation.y = ry; g.add(a); const b = M('#f4f4f2', { roughness: .3 });
  add(new THREE.CapsuleGeometry(.32, 3.2, 4, 10), b, 0, 0, 0, a).rotation.z = Math.PI / 2; add(new THREE.BoxGeometry(1.1, .08, 4.4), b, .2, -.05, 0, a);
  add(new THREE.BoxGeometry(.8, .9, .08), M(cor), -1.7, .55, 0, a); add(new THREE.BoxGeometry(.6, .06, 1.6), b, -1.75, .1, 0, a); return a;
}
function aeroporto(g, letra) {
  add(new THREE.BoxGeometry(7.6, .1, 1.3), M('#3a3e44'), 0, .86, -.9, g);
  add(new THREE.BoxGeometry(5.2, 1.6, 1.6), M('#efece4'), -.6, 1.6, -3.3, g); add(new THREE.BoxGeometry(5, .6, 1.65), M('#2e4256', { roughness: .1, metalness: .5 }), -.6, 1.7, -3.3, g);
  add(new THREE.CylinderGeometry(.35, .45, 4, 10), M('#e8e4da'), 3, 2.8, -3.4, g); add(new THREE.CylinderGeometry(.8, .6, .7, 10), M('#4d7ea8', { roughness: .1 }), 3, 5, -3.4, g);
  aviaozinho(g, -.5, 1.4, -.9, letra);
}
function decora(i, c, g) {
  const nome = c[0];
  if (i === 0) { const t = add(new THREE.ConeGeometry(1.6, 3.2, 3), M('#d9434e'), 0, 1.6, -1.5, g); t.rotation.set(Math.PI / 2, 0, Math.PI / 2); return; }
  if (i === 8) { add(new THREE.BoxGeometry(5, 3, 3.6), M('#c9c4b8'), 0, 2.3, -2, g); for (let k = 0; k < 6; k++) add(new THREE.CylinderGeometry(.08, .08, 2.6, 6), M('#2a2f38', { metalness: .6 }), -1.9 + k * .76, 2.3, -.15, g); return; }
  if (i === 16) { add(new THREE.CylinderGeometry(.1, .1, 4, 8), M('#eee'), 0, 2.8, -1.5, g); const gu = add(new THREE.ConeGeometry(3, 1.2, 12), M('#f2c230'), 0, 4.8, -1.5, g); gu.scale.y = .6; add(new THREE.BoxGeometry(1.4, .2, 2.6), M('#2f6fd6'), 2, 1, 0, g); return; }
  if (i === 24) { add(new RoundedBoxGeometry(3.6, 1.2, 1.8, 2, .3), M('#f4f4f2'), 0, 1.5, -1.5, g); add(new THREE.BoxGeometry(1.2, .3, .4), M('#2f6fd6', { emissive: '#2f6fd6', emissiveIntensity: .6 }), -.4, 2.3, -1.5, g); add(new THREE.BoxGeometry(1.2, .3, .4), M('#d9434e', { emissive: '#d9434e', emissiveIntensity: .6 }), .8, 2.3, -1.5, g); return; }
  if (c[1] === 'n') { for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(3, .25, 2.2), M(k % 2 ? '#f2efe6' : '#e6e1d4'), 0, 1 + k * .25, -2, g).rotation.y = k * .12; return; }
  if (c[1] === 'x') { const b = add(new RoundedBoxGeometry(2.6, 2.6, 2.6, 2, .3), M('#8c4fd1'), 0, 2.2, -2, g); b.userData.gira = true; return; }
  if (i === 4) { add(new THREE.CylinderGeometry(1.4, 1.4, .5, 20), M('#e2b84a', { metalness: .7, roughness: .3 }), -1, 1.1, -2, g); add(new THREE.CylinderGeometry(1.4, 1.4, .5, 20), M('#e2b84a', { metalness: .7, roughness: .3 }), .6, 1.6, -2.3, g); return; }
  if (i === 29) { add(new THREE.BoxGeometry(1.2, 1.6, 1.2), M('#f2c230'), -2.4, 1.6, -1.5, g); const b = add(new THREE.BoxGeometry(5, .25, .25), M('#d9434e'), .4, 2.2, -1.5, g); return; }
  if (i === 10) { for (const s of [-1, 1]) add(new THREE.BoxGeometry(.18, 5.5, .18), M('#8a929c', { metalness: .6 }), s * .8, 3.5, -2, g); add(new THREE.BoxGeometry(3, .18, .18), M('#8a929c'), 0, 5.6, -2, g); add(new THREE.BoxGeometry(2.2, .18, .18), M('#8a929c'), 0, 4.4, -2, g); return; }
  if (i === 23) { add(new THREE.CylinderGeometry(1.5, 1.5, 2, 16), M('#4fa3d9'), 0, 4.4, -2, g); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.1, .1, 3.4, 6), M('#8a929c'), s, 2.3, -2, g); return; }
  if (i === 1 || i === 5 || i === 12 || i === 21) return aeroporto(g, i === 1 ? '#d02a2a' : '#1f4fa8');
  if (i === 28) { add(new THREE.CylinderGeometry(4.2, 4.2, .1, 24), M('#2b6f8e', { roughness: .15 }), 0, .86, -1.5, g); const p = add(new THREE.SphereGeometry(1.3, 16, 12), M('#8f877b'), -2.6, 1, -3, g); p.scale.y = 2.6; aviaozinho(g, .8, 1.3, -1, '#1f4fa8'); return; }
  if (i === 6) { add(new THREE.BoxGeometry(2, 2.4, 2), M('#c8231f'), -2.4, 2, -2.6, g); add(new THREE.BoxGeometry(5.6, 1.6, .2), M('#16181b'), 0, 4.2, -2.6, g); for (const s of [-1.8, 1.8]) add(new THREE.BoxGeometry(.25, 3.2, .25), M('#c8231f'), s, 2.4, -2.5, g); const z = add(new RoundedBoxGeometry(2.2, .7, 1, 2, .25), M('#c8231f'), 2.6, 1.3, -1.2, g); add(new RoundedBoxGeometry(1, 1, 1, 2, .3), M('#c8231f'), 2.1, 1.9, -1.2, g); return; }
  if (i === 19) { const v = M('#cfeaf2', { roughness: .05, transparent: true, opacity: .5 }); add(new THREE.BoxGeometry(2.4, 1.8, 2.4), v, 0, 1.7, -2, g); const d = add(new THREE.SphereGeometry(1.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), v, 0, 2.6, -2, g); d.scale.y = 1.3; for (const s of [-1, 1]) { add(new THREE.BoxGeometry(1.8, 1.2, 1.8), v, s * 2.1, 1.4, -2, g); } add(new THREE.ConeGeometry(.3, .6, 8), M('#fbfbf6'), 0, 4.6, -2, g); for (let k = 0; k < 4; k++) add(new THREE.SphereGeometry(.35, 8, 6), M(['#e8505b', '#f4c542', '#b867d9'][k % 3]), -2 + k * 1.3, 1, -.4, g); return; }
  if (i === 31) { [[-2.6, 6.5, '#9fb6c9'], [-1, 8.5, '#5e6a78'], [2.8, 7.2, '#b9c4cc']].forEach(([x, h, cor]) => predio(g, x, -2.8, 1.6, h, cor)); for (const s of [-1, 1]) add(new THREE.BoxGeometry(.25, 2.6, 1.6), M('#c8241f'), 1.2 + s * 1.5, 2.1, -.9, g); add(new THREE.BoxGeometry(3.2, 1, 1.8), M('#2d3238', { roughness: .2 }), 1.2, 2.6, -.9, g); return; }
  if (i === 3) return ibirapuera(g);
  if (i === 11) return hortensias(g);
  if (i === 17) return largoOrdem(g);
  outdoor(g, nome, c[1] === 'p' ? corGr(c[2]) : c[1] === 'a' ? '#6b7280' : null);
}
function arvore(g, x, z, h = 1, cor = '#3f8f3a') { add(new THREE.CylinderGeometry(.08 * h, .12 * h, .7 * h, 6), M('#6b4a2c'), x, .8 + .35 * h, z, g); add(new THREE.IcosahedronGeometry(.55 * h, 1), M(cor, { flatShading: true }), x, .8 + .95 * h, z, g); }
function telhado(g, x, z, w, d, h, cor, ry = 0) {             // telhado de duas águas (prisma)
  const sh = new THREE.Shape(); sh.moveTo(-w / 2 - .1, 0); sh.lineTo(0, h); sh.lineTo(w / 2 + .1, 0); sh.lineTo(-w / 2 - .1, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: d + .2, bevelEnabled: false }); geo.translate(0, 0, -(d + .2) / 2);
  const m = add(geo, M(cor), x, 0, z, g); m.rotation.y = ry; return m;
}
// Parque do Ibirapuera: lago, Oca, Marquise e o Obelisco
function ibirapuera(g) {
  const lago = add(new THREE.CylinderGeometry(1.6, 1.6, .06, 28), M('#3d8fc0', { roughness: .15, metalness: .1 }), -2.2, .84, -1.8, g); lago.scale.set(1.3, 1, .75);
  const oca = add(new THREE.SphereGeometry(1.25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('#f4f2ec', { roughness: .5 }), 2.2, .8, -2.7, g); oca.scale.y = .75;
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const j = add(new THREE.CircleGeometry(.16, 12), M('#2b3440'), 2.2 + Math.cos(a) * 1.05, 1.25, -2.7 + Math.sin(a) * 1.05, g); j.lookAt(g.localToWorld(new THREE.Vector3(2.2 + Math.cos(a) * 3, 1.25, -2.7 + Math.sin(a) * 3))); }
  const mq = new THREE.Shape(); mq.moveTo(-3.2, 0); mq.bezierCurveTo(-1.5, .7, -.5, -.5, 1, .1); mq.bezierCurveTo(2, .5, 2.6, -.2, 3.6, .2); mq.lineTo(3.6, -.5); mq.bezierCurveTo(2.6, -.9, 2, -.2, 1, -.6); mq.bezierCurveTo(-.5, -1.2, -1.5, 0, -3.2, -.7); mq.lineTo(-3.2, 0);
  const mg = new THREE.ExtrudeGeometry(mq, { depth: .1, bevelEnabled: false }); const marq = add(mg, M('#fbfaf6', { roughness: .4 }), .2, 1.85, -.75, g); marq.rotation.x = Math.PI / 2;
  [[-2.6, -1.1], [-1, -1.05], [.8, -1.0], [2.4, -1.1], [3.4, -1.0]].forEach(([x, z]) => add(new THREE.CylinderGeometry(.06, .06, 1.05, 6), M('#e9e6de'), x, 1.32, z, g));
  const ob = add(new THREE.CylinderGeometry(.12, .42, 5.2, 4), M('#efeae0', { roughness: .45 }), 4.1, 3.4, -3.9, g); ob.rotation.y = Math.PI / 4; add(new THREE.ConeGeometry(.17, .5, 4), M('#efeae0'), 4.1, 6.25, -3.9, g).rotation.y = Math.PI / 4;
  [[-4.1, -3.9], [-3.4, -4.3], [-.4, -3.9], [.3, -4.3], [-4.3, -.8], [4.2, -1.6], [-1.1, -2.9]].forEach(([x, z], k) => arvore(g, x, z, .9 + (k % 3) * .2, ['#3f8f3a', '#4ca246', '#2f7a34'][k % 3]));
}
// Av. das Hortênsias, Gramado: casas enxaimel, hortênsias e postes
function enxaimel(g, x, z, w, d, h, teto) {
  add(new THREE.BoxGeometry(w, h, d), M('#f6efe2'), x, .8 + h / 2, z, g);
  const v = M('#5a3a22'); const fr = z + d / 2 + .01;
  for (let k = 0; k <= 3; k++) add(new THREE.BoxGeometry(.09, h, .05), v, x - w / 2 + k * w / 3, .8 + h / 2, fr, g);
  add(new THREE.BoxGeometry(w, .09, .05), v, x, .8 + h / 2, fr, g); add(new THREE.BoxGeometry(w, .09, .05), v, x, .8 + h - .05, fr, g);
  const dg = add(new THREE.BoxGeometry(.07, Math.hypot(w / 3, h / 2), .05), v, x - w / 2 + w / 6, .8 + h * .75, fr, g); dg.rotation.z = Math.atan2(w / 3, h / 2);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(.32, .38, .04), M('#7fb2d6', { roughness: .1 }), x + s * w / 3, .8 + h * .3, fr + .01, g);
  telhado(g, x, z, w, d, h * .85, teto).position.y = .8 + h;
}
function hortensias(g) {
  add(new THREE.BoxGeometry(9.2, .04, 1.1), M('#6b6f76'), 0, .83, -1.05, g);      // avenida
  enxaimel(g, -3, -3.3, 2.4, 1.8, 1.6, '#8a2f24'); enxaimel(g, 0, -3.5, 2, 1.6, 2.1, '#3b2e2a'); enxaimel(g, 3, -3.3, 2.4, 1.8, 1.6, '#9c4a2a');
  const cores = ['#6d8fe0', '#b38be0', '#e48ab8', '#7aa6ee', '#c47fd6'];
  for (let k = 0; k < 14; k++) { const x = -4.4 + k * .68; const b = add(new THREE.IcosahedronGeometry(.3, 1), M(cores[k % 5], { flatShading: true }), x, 1.07, -1.85, g); add(new THREE.SphereGeometry(.22, 8, 6), M('#3e7d3a'), x + .15, .95, -1.9, g); }
  for (const x of [-4.2, 0, 4.2]) { add(new THREE.CylinderGeometry(.05, .06, 1.8, 6), M('#24282d', { metalness: .6 }), x, 1.7, -.4, g); add(new THREE.SphereGeometry(.17, 10, 8), M('#fff3c4', { emissive: '#ffd86b', emissiveIntensity: .5 }), x, 2.65, -.4, g); }
  arvore(g, -4.3, -4.5, .9, '#2f6b3a'); arvore(g, 4.3, -4.5, 1.1, '#2a5f34');
}
// Largo da Ordem, Curitiba: Igreja da Ordem, casario colonial, chafariz e calçamento
function largoOrdem(g) {
  add(new THREE.BoxGeometry(9.2, .04, 3.6), M('#a59a8a', { roughness: .95 }), 0, .83, -2.4, g);           // calçamento de pedra
  const p = M('#fbfaf5', { roughness: .6 }), azul = M('#2f5d93');
  add(new THREE.BoxGeometry(2.6, 2.2, 2.4), p, -1.6, 1.9, -3.4, g); telhado(g, -1.6, -3.4, 2.6, 2.4, .9, '#8b4a30', Math.PI / 2).position.y = 3;
  add(new THREE.BoxGeometry(1.1, 3.8, 1.1), p, -3.4, 2.7, -3, g); add(new THREE.ConeGeometry(.75, 1.1, 4), M('#8b4a30'), -3.4, 5.15, -3, g).rotation.y = Math.PI / 4;
  add(new THREE.BoxGeometry(.4, .55, .05), M('#2b2f36'), -3.4, 4, -2.43, g); add(new THREE.BoxGeometry(.6, 1, .05), azul, -1.6, 1.3, -2.18, g);
  const fr = add(new THREE.BoxGeometry(2.7, .7, .3), p, -1.6, 3.3, -2.25, g);
  const cores = ['#e7b84a', '#d9725a', '#6fa0c8']; [[1.4, '#e7b84a'], [2.9, '#d9725a'], [4.2, '#6fa0c8']].forEach(([x, cor], k) => { const h = 1.5 + (k % 2) * .5; add(new THREE.BoxGeometry(1.35, h, 1.8), M(cor), x, .8 + h / 2, -3.6, g); telhado(g, x, -3.6, 1.35, 1.8, .5, '#7a3b26').position.y = .8 + h; for (const s of [-1, 1]) add(new THREE.BoxGeometry(.28, .5, .04), M('#fff'), x + s * .35, .8 + h * .55, -2.69, g); });
  add(new THREE.CylinderGeometry(.75, .85, .35, 16), M('#c9c1b3'), 1.6, 1, -1.4, g); add(new THREE.CylinderGeometry(.6, .6, .05, 16), M('#4fa3d9', { roughness: .1 }), 1.6, 1.18, -1.4, g); add(new THREE.CylinderGeometry(.12, .18, .9, 8), M('#c9c1b3'), 1.6, 1.5, -1.4, g);
  for (const x of [-4.2, -.2]) { add(new THREE.CylinderGeometry(.05, .06, 1.6, 6), M('#24282d'), x, 1.6, -1, g); add(new THREE.BoxGeometry(.22, .3, .22), M('#fff3c4', { emissive: '#ffd86b', emissiveIntensity: .4 }), x, 2.5, -1, g); }
  arvore(g, -4.3, -1.8, .8);
}

// ---------- dono e construções em cada casa
const DONO = [];
function marcaDono() {
  const P = E.P; R.CASAS.forEach((c, i) => {
    let d = DONO[i]; const u = P && P.dono[i], j = u && R.j(P, u), h = P ? P.casas[i] || 0 : 0, chave = (j ? j.cor : '') + '|' + h;
    if (d && d.chave === chave) return; if (d) CASA[i].remove(d.g); if (!u) { DONO[i] = null; return; }
    const g = new THREE.Group(); CASA[i].add(g); DONO[i] = { g, chave };
    add(new THREE.BoxGeometry(S - .6, .12, .9), M(j.cor), 0, .86, 4.2, g);                               // faixa do dono na frente
    add(new THREE.CylinderGeometry(.06, .06, 2.2, 6), M('#555'), 4, 1.9, 4.2, g); add(new THREE.BoxGeometry(.06, .7, 1.1), M(j.cor), 4, 2.6, 3.7, g);
    if (h === 5) add(new THREE.BoxGeometry(3.6, 1.5, 1.2), M('#d9434e'), 0, 1.6, 2.9, g);
    else for (let k = 0; k < h; k++) { const x = -3 + k * 2; add(new THREE.BoxGeometry(1.2, .8, 1), M('#2f9e55'), x, 1.25, 2.9, g); const tl = add(new THREE.ConeGeometry(.9, .6, 4), M('#1d6b3a'), x, 1.95, 2.9, g); tl.rotation.y = Math.PI / 4; }
  });
}

// ---------- peões
// ---------- pinos: peça clássica de plástico brilhante, anel branco na base, sombra macia, nome em cima e destaque de quem joga
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
const PEAO = {};
const perfilPino = [[0, 0], [1.5, 0], [1.55, .1], [1.55, .38], [1.42, .55], [1.0, .72], [.72, .95], [.62, 1.3], [.58, 2.1], [.66, 2.55], [1.02, 2.72], [1.06, 2.86], [.7, 3.0], [.5, 3.12], [.78, 3.42], [.98, 3.85], [1.02, 4.25], [.92, 4.68], [.66, 5.0], [.34, 5.17], [0, 5.22]].map(p => new THREE.Vector2(p[0] * .82, p[1] * .9));
const geoPino = new THREE.LatheGeometry(new THREE.SplineCurve(perfilPino).getPoints(80), 72);
const sombraT = tex(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(.6, 'rgba(0,0,0,.22)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
function rotulo(nm, cor) { const t = tex(512, 140, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = '800 64px Outfit, system-ui, sans-serif'; const tw = Math.min(w - 40, g.measureText(nm).width + 70), x = (w - tw) / 2; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.roundRect(x + 4, 22, tw, 96, 48); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, 16, tw, 96, 48); g.fill(); g.lineWidth = 10; g.strokeStyle = cor; g.stroke(); g.fillStyle = '#1d2433'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm, w / 2, 66, tw - 40); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true })); sp.scale.set(8.4, 2.3, 1); sp.renderOrder = 10; return sp; }
function peao(j) {
  let p = PEAO[j.u]; if (p) { if (p.cor !== j.cor || p.nm !== j.nm) { p.corpo.material.color.set(j.cor); p.g.remove(p.nome); p.nome = rotulo(j.nm, j.cor); p.nome.position.y = 7.4; p.g.add(p.nome); p.anel.material.color.set(j.cor); p.cor = j.cor; p.nm = j.nm; } return p; }
  const g = new THREE.Group(); g.position.y = .8; cena.add(g);
  const corpo = new THREE.Mesh(geoPino, new THREE.MeshPhysicalMaterial({ color: j.cor, roughness: .3, metalness: 0, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .6 }));
  corpo.castShadow = true; corpo.receiveShadow = true; g.add(corpo);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(1.27, .1, 10, 48), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .25, clearcoat: 1 })); aro.rotation.x = Math.PI / 2; aro.position.y = .32; g.add(aro);
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: sombraT, transparent: true, depthWrite: false })); sombra.rotation.x = -Math.PI / 2; sombra.position.y = .03; g.add(sombra);
  const anel = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.15, 48), new THREE.MeshBasicMaterial({ color: j.cor, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); anel.rotation.x = -Math.PI / 2; anel.position.y = .06; g.add(anel);
  const nome = rotulo(j.nm, j.cor); nome.position.y = 7.4; g.add(nome);
  const seta = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.1, 24), new THREE.MeshPhysicalMaterial({ color: '#ffd54a', emissive: '#ffb300', emissiveIntensity: .5, clearcoat: 1 })); seta.rotation.x = Math.PI; seta.position.y = 9.4; seta.visible = false; g.add(seta);
  p = PEAO[j.u] = { m: g, g, corpo, anel, nome, seta, sombra, cor: j.cor, nm: j.nm, casa: -1 }; return p;
}
function lugar(j, i) {                                    // vários pinos na mesma casa ficam em roda, sem se encostar
  const P = E.P, junto = P.js.filter(x => !x.fora && x.pos === i), k = junto.indexOf(j), n = junto.length, b = pos(i), a = giro(i);
  const loc = n <= 1 ? new THREE.Vector3(0, 0, 1.2) : new THREE.Vector3(Math.cos(k / n * Math.PI * 2 + .6) * 2.5, 0, 1 + Math.sin(k / n * Math.PI * 2 + .6) * 2.1);
  return b.add(loc.applyAxisAngle(new THREE.Vector3(0, 1, 0), a)).setY(.8);
}
// quem joga: anel pulsando, seta dourada quicando e o pino girando devagar
function animaPinos(t) {
  const P = E.P; if (!P) return; const at = E.et === 'jogo' ? R.atual(P) : null;
  P.js.forEach(j => { const p = PEAO[j.u]; if (!p) return; const vez = at && at.u === j.u && !P.fim; p.anel.material.opacity = vez ? .55 + Math.sin(t * 4) * .35 : 0; p.seta.visible = vez; p.seta.position.y = 9.4 + Math.abs(Math.sin(t * 3)) * .9; p.seta.rotation.y = t * 2;
    if (!anim || anim.j.u !== j.u) p.corpo.rotation.y = vez ? t * .8 : 0; p.nome.scale.set(vez ? 9.6 : 7.4, vez ? 2.65 : 2.05, 1); p.nome.material.opacity = vez ? 1 : .85; });
}

// ---------- dados
const pip = v => tex(128, 128, (g) => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1d2433'; const P = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[30, 30], [98, 30], [64, 64], [30, 98], [98, 98]], 6: [[34, 28], [94, 28], [34, 64], [94, 64], [34, 100], [94, 100]] }[v]; P.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }); });
const faces = [1, 6, 2, 5, 3, 4].map(v => M('#fff', { map: pip(v), roughness: .4 }));
const DADO = [0, 1].map(k => add(new RoundedBoxGeometry(4, 4, 4, 3, .6), faces, k ? 4 : -4, 2, 22));
const ROT = { 1: [0, 0, Math.PI / 2], 2: [0, 0, 0], 3: [-Math.PI / 2, 0, 0], 4: [Math.PI / 2, 0, 0], 5: [Math.PI, 0, 0], 6: [0, 0, -Math.PI / 2] };
let rolando = 0;
function poeDados(a, b) { [a, b].forEach((v, k) => { const r = ROT[v]; DADO[k].rotation.set(r[0], r[1], r[2]); DADO[k].position.y = 2; }); }
poeDados(1, 1);

// ================================================================= câmera e animação
const visao = { alvo: new THREE.Vector3(0, 0, 4), olho: new THREE.Vector3(0, 92, 88) }, olhoV = new THREE.Vector3(0, 92, 88), alvoV = new THREE.Vector3(0, 0, 4);
cam.position.copy(olhoV); cam.lookAt(alvoV);
let anim = null, segue = null;                            // anim = peão andando; segue = câmera perto de uma casa
function olhaCasa(i) { const b = pos(i), out = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), giro(i)); segue = { alvo: b.clone().add(new THREE.Vector3(out.x * 1.5, 3, out.z * 1.5)), olho: b.clone().add(new THREE.Vector3(out.x * 30 + out.z * 9, 30, out.z * 30 - out.x * 9)) }; }
function andar(j, cam_) {
  const p = peao(j); anim = { j, cam: cam_, k: 0, t: 0, de: p.m.position.clone() };
}
const rel = new THREE.Clock();
ren.setAnimationLoop(() => {
  const dR = Math.min(.25, rel.getDelta()), dt = Math.min(.05, dR), t = rel.elapsedTime;
  if (rolando > 0) { rolando -= dR; DADO.forEach((d, k) => { d.rotation.x += dt * (9 + k * 3); d.rotation.z += dt * (7 - k * 2); d.position.y = 2 + Math.abs(Math.sin(t * 9 + k)) * 3; }); if (rolando <= 0) { poeDados(E.P.dados[0], E.P.dados[1]); depoisDados(); } }
  if (anim) {
    const a = anim, p = peao(a.j), alvo = pos(a.cam[a.k]).add(new THREE.Vector3(0, 0, 0)); a.t += dR / .3;
    const f = Math.min(1, a.t); alvo.copy(lugar(a.j, a.cam[a.k])); p.m.position.lerpVectors(a.de, alvo, f); p.m.position.y = .8 + Math.sin(f * Math.PI) * 3; p.corpo.rotation.y = f * Math.PI * 2;
    olhaCasa(a.cam[a.k]);
    if (f >= 1) { tique(); a.k++; a.t = 0; a.de = alvo.clone(); if (a.k >= a.cam.length) { anim = null; chegou(); } }
  }
  CASA.forEach(g => g.children.forEach(m => { if (m.userData.gira) m.rotation.y = t; })); animaPinos(t);
  const ideal = segue || visao; olhoV.lerp(ideal.olho, .07); alvoV.lerp(ideal.alvo, .09); cam.position.copy(olhoV); cam.lookAt(alvoV);
  ren.render(cena, cam);
});

// ---------- sons simples
let ac = null; function liga() { try { ac = ac || new AudioContext(); if (ac.state !== 'running') ac.resume(); } catch (e) { } }
function nota(f, d = .12, tipo = 'triangle', v = .14, at = 0) { if (!ac || ac.state !== 'running') return; const o = ac.createOscillator(), g = ac.createGain(), z = ac.currentTime + at; o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(v, z); g.gain.exponentialRampToValueAtTime(.001, z + d); o.connect(g); g.connect(ac.destination); o.start(z); o.stop(z + d + .02); }
const tique = () => nota(660, .06), caixa = () => [784, 988, 1319].forEach((f, k) => nota(f, .18, 'triangle', .13, k * .07)), dado = () => { for (let k = 0; k < 6; k++) nota(200 + Math.random() * 300, .05, 'square', .05, k * .08); };
addEventListener('pointerdown', liga); addEventListener('keydown', liga);

// ================================================================= jogo
function acha(u) { return E.js.find(j => j.u === u); }
function ativos() { return E.js.filter(j => j.on); }
function adm() { return ativos().filter(j => !j.bot)[0] || null; }
function guarda() { try { sessionStorage.setItem(CH, JSON.stringify({ ...E, cod: T && T.cod, em: Date.now() })); } catch (e) { } }
function mudou() { guarda(); desenha(); manda(); }
function manda() { E.js.forEach(j => { if (j.on && !j.bot) T.envia(j.u, visaoDe(j)); }); }
function visaoDe(j) {
  const P = E.P, a = adm() === j, v = { req: j.req, e: E.et, adm: a ? 1 : 0, quem: adm() ? adm().nm : '', cor: j.cor, min: E.min, vis: E.vis ? 1 : 0, ocup: E.js.filter(x => x.u !== j.u).map(x => x.cor), js: E.js.filter(x => x.on).map(x => ({ nm: x.nm, cor: x.cor, bot: x.bot ? 1 : 0 })) };
  if (!P || E.et === 'sala') return v;
  const eu = R.j(P, j.u), at = R.atual(P);
  v.n = P.n; v.f = P.f; v.msg = P.msg; v.vez = at.nm; v.minha = at.u === j.u && !anim && rolando <= 0 ? 1 : 0; v.joga = eu ? 1 : 0; v.resta = R.resta(P); v.dados = P.dados; v.duplas = P.duplas;
  if (eu) { v.din = eu.din; v.pat = R.patrimonio(P, eu); v.fora = eu.fora ? 1 : 0; v.preso = eu.preso;
    v.props = R.CASAS.map((c, i) => P.dono[i] === j.u ? { i, nm: c[0], cor: c[1] === 'p' ? corGr(c[2]) : '#6b7280', h: P.casas[i] || 0, pode: R.podeConstruir(P, j.u, i) ? 1 : 0, custo: c[1] === 'p' ? R.GRUPOS[c[2]][2] : 0, alug: R.aluguel(P, i) } : null).filter(Boolean); }
  if (P.f === 'compra' && P.oferta != null) { const c = R.CASAS[P.oferta]; v.oferta = { i: P.oferta, nm: c[0], preco: c[3], cor: c[1] === 'p' ? corGr(c[2]) : '#6b7280', tipo: c[1] }; }
  v.donos = R.CASAS.map((c, i) => { const u = P.dono[i], d = u && R.j(P, u); return d ? [d.nm, d.cor, P.casas[i] || 0, R.aluguel(P, i), d.u] : 0; });
  v.eu = j.u; v.jog = P.js.map(x => ({ u: x.u, nm: x.nm, cor: x.cor, din: x.din, fora: x.fora ? 1 : 0, bot: acha(x.u) && acha(x.u).bot ? 1 : 0 }));
  v.trocas = (E.trocas || []).filter(t => t.de === j.u || t.para === j.u).map(t => ({ ...t, deNm: R.j(P, t.de).nm, paraNm: R.j(P, t.para).nm }));
  v.rank = P.js.map(x => ({ nm: x.nm, cor: x.cor, din: x.din, pat: R.patrimonio(P, x), fora: x.fora ? 1 : 0 }));
  if (P.fim) v.fim = P.fim;
  return v;
}
function entra(u, b) {
  let j = acha(u); const nm = Sessao.limpaNome(b.nm) || 'Jogador', outros = E.js.filter(x => x.u !== u); let erro = '';
  if (!j && E.js.length >= 6) erro = 'A sala já tem 6 pessoas.'; else if (outros.some(x => x.nm.toLowerCase() === nm.toLowerCase())) erro = 'Já tem alguém com o nome ' + nm + '.';
  if (erro) return T.envia(u, { req: b.req, erro }, true);
  const livre = c => !outros.some(o => o.cor === c), cores = R.CORES.map(c => c[1]); let cor = b.b; if (!livre(cor) || cores.indexOf(cor) < 0) cor = cores.filter(livre)[0];
  if (!j) { j = { u }; E.js.push(j); } j.nm = nm; j.cor = cor; j.req = b.req; j.on = true; Sessao.ordem(u); E.js.sort((a, c) => Sessao.ordem(a.u) - Sessao.ordem(c.u));
  if (E.P) { const pj = R.j(E.P, u); if (pj) { pj.nm = nm; } }
  mudou();
}
function msg(u, b) {
  if (b.a === 'entra') return entra(u, b);
  const j = acha(u), P = E.P, a = j && adm() === j; if (!j) return;
  if (b.a === 'cor' && E.et === 'sala') { if (!E.js.some(x => x.u !== u && x.cor === b.v)) j.cor = b.v; return mudou(); }
  if (a && b.a === 'min' && E.et !== 'jogo') { E.min = [30, 45, 60, 90].includes(+b.v) ? +b.v : 45; return mudou(); }
  if (a && b.a === 'comeca' && E.et !== 'jogo') return comeca();
  if (a && b.a === 'bot' && E.et !== 'jogo') { if (b.v === 'mais') poeBot(); else tiraBot(); return mudou(); }
  if (a && b.a === 'vis') { E.vis = !E.vis; if (!E.vis) fechaVisita(); return mudou(); }
  if (a && b.a === 'menu') return menu();
  if (a && b.a === 'sala') { E.et = 'sala'; E.P = null; return mudou(); }
  if (a && b.a === 'encerra' && P && E.et === 'jogo') { R.encerra(P); E.et = 'fim'; return mudou(); }
  if (P && E.et === 'jogo' && (b.a === 'troca' || b.a === 'resposta' || b.a === 'cancela')) return negocia(u, b);
  if (!P || E.et !== 'jogo' || b.n !== P.n || anim || rolando > 0) return;
  acao(u, b.a, b.v);
}
function acao(u, a, v) {
  const P = E.P;
  if (a === 'rola') { const c = R.rola(P, u); if (c === null) return; dado(); rolando = 1; mudou(); }
  else if (a === 'compra') { if (R.compra(P, u, v === 'sim') && v === 'sim') caixa(); mudou(); }
  else if (a === 'constroi') { if (R.constroi(P, u, +v)) { caixa(); olhaCasa(+v); } mudou(); }
  else if (a === 'passa') { if (R.passa(P, u)) { segue = null; fechaVisita(); if (P.f === 'acabou') E.et = 'fim'; } mudou(); }
}
function depoisDados() { const P = E.P; if (P.f === 'anda' && P.ult) andar(R.atual(P), P.ult.cam); else mudou(); }
function chegou() { const P = E.P; R.chega(P); if (P.carta) caixa(); visita(R.atual(P).pos); mudou(); }
function comeca() { carregaFotos(); E.trocas = []; E.js = ativos(); if (E.js.length < 2) return; E.P = R.nova(E.js.map(j => ({ u: j.u, nm: j.nm, cor: j.cor })), E.min); E.et = 'jogo'; Object.values(PEAO).forEach(p => cena.remove(p.m)); for (const k in PEAO) delete PEAO[k]; E.P.js.forEach(j => { const p = peao(j); p.m.position.copy(lugar(j, 0)); }); segue = null; mudou(); }
function menu() { if (saindo) return; saindo = true; try { sessionStorage.removeItem(CH); } catch (e) { } T.fecha().then(() => { location.href = '../'; }); }

// ================================================================= negociação entre jogadores
// proposta: quem propõe dá propriedades + dinheiro e pede propriedades + dinheiro; o outro aceita ou recusa
let nTroca = 0;
const livreTroca = (P, i, u) => P.dono[i] === u && !(P.casas[i] > 0);
function validaTroca(P, t) {
  const A = R.j(P, t.de), B = R.j(P, t.para); if (!A || !B || A.fora || B.fora || A === B) return 'jogador inválido';
  if (!t.dP.length && !t.pP.length && !t.dD && !t.pD) return 'proposta vazia';
  if (t.dP.some(i => !livreTroca(P, i, t.de)) || t.pP.some(i => !livreTroca(P, i, t.para))) return 'alguma propriedade mudou de dono ou tem construção';
  if (A.din < t.dD) return A.nm + ' não tem esse dinheiro'; if (B.din < t.pD) return B.nm + ' não tem esse dinheiro';
  return '';
}
function negocia(u, b) {
  const P = E.P; E.trocas = E.trocas || [];
  if (b.a === 'troca') {
    const num = x => Math.max(0, Math.min(1e6, Math.round(+x || 0))), lista = x => (Array.isArray(x) ? x : []).map(Number).filter(i => i >= 0 && i < R.CASAS.length);
    const t = { id: ++nTroca + '_' + Date.now().toString(36), de: u, para: String(b.para || ''), dP: lista(b.dP), pP: lista(b.pP), dD: num(b.dD), pD: num(b.pD), em: Date.now() };
    const erro = validaTroca(P, t); if (erro) { const j = acha(u); if (j) T.envia(u, { ...visaoDe(j), avisoTroca: 'Não deu: ' + erro }); return; }
    E.trocas = E.trocas.filter(x => !(x.de === u && x.para === t.para)); E.trocas.push(t);
    P.msg = R.j(P, u).nm + ' fez uma proposta de troca para ' + R.j(P, t.para).nm + '.'; nota(523, .12); nota(784, .16, 'triangle', .12, .1);
    const alvo = acha(t.para); if (alvo && alvo.bot) setTimeout(() => respostaBot(t), 2500);
    return mudou();
  }
  const t = E.trocas.find(x => x.id === b.id); if (!t) return mudou();
  if (b.a === 'cancela' && t.de === u) { E.trocas = E.trocas.filter(x => x !== t); P.msg = R.j(P, u).nm + ' cancelou a proposta.'; return mudou(); }
  if (b.a === 'resposta' && t.para === u) fechaTroca(t, !!b.sim);
}
function fechaTroca(t, sim) {
  const P = E.P; E.trocas = (E.trocas || []).filter(x => x !== t); const A = R.j(P, t.de), B = R.j(P, t.para); if (!A || !B) return mudou();
  if (sim) { const erro = validaTroca(P, t); if (erro) { P.msg = 'A troca não aconteceu: ' + erro + '.'; return mudou(); }
    t.dP.forEach(i => { P.dono[i] = t.para; }); t.pP.forEach(i => { P.dono[i] = t.de; }); A.din += t.pD - t.dD; B.din += t.dD - t.pD;
    const nomes = l => l.map(i => R.CASAS[i][0]).join(', ');
    P.msg = 'Negócio fechado! ' + A.nm + ' deu ' + [nomes(t.dP), t.dD ? 'R$ ' + R.fmt(t.dD) : ''].filter(Boolean).join(' + ') + (t.dP.length || t.dD ? '' : 'nada') + ' e recebeu ' + [nomes(t.pP), t.pD ? 'R$ ' + R.fmt(t.pD) : ''].filter(Boolean).join(' + ') + '.'; caixa();
  } else P.msg = B.nm + ' recusou a proposta de ' + A.nm + '.';
  mudou();
}
// robô avalia: o que recebe vale mais do que o que entrega? (grupo completo pesa muito)
function valorPara(P, u, i, ganha) { const c = R.CASAS[i], base = c[3] || 0; if (c[1] !== 'p') return base * 1.1; const g = c[2], doGrupo = R.CASAS.map((x, k) => x[1] === 'p' && x[2] === g ? k : -1).filter(k => k >= 0), meus = doGrupo.filter(k => P.dono[k] === u || (ganha && k === i)).length; return base * (meus === doGrupo.length ? (ganha ? 2 : 3) : meus >= doGrupo.length - 1 ? 1.4 : 1); }
function respostaBot(t) { const P = E.P; if (!P || !(E.trocas || []).includes(t)) return; const recebe = t.dP.reduce((s, i) => s + valorPara(P, t.para, i, true), 0) + t.dD, entrega = t.pP.reduce((s, i) => s + valorPara(P, t.para, i, false), 0) + t.pD; fechaTroca(t, recebe >= entrega * 1.1 && validaTroca(P, t) === ''); }

// ================================================================= robôs (para jogar sozinho ou completar a mesa)
const NOMES_BOT = ['Zé Robô', 'Bia Robô', 'Tião Robô', 'Lia Robô', 'Dudu Robô'];
function poeBot() { if (E.js.filter(j => j.on).length >= 6) return; const nm = NOMES_BOT.find(n => !E.js.some(j => j.nm === n)); const cor = R.CORES.map(c => c[1]).find(c => !E.js.some(j => j.on && j.cor === c)); if (!nm || !cor) return; E.js.push({ u: 'robo_' + Date.now().toString(36), nm, cor, on: true, bot: true }); }
function tiraBot() { for (let k = E.js.length - 1; k >= 0; k--) if (E.js[k].bot) { E.js.splice(k, 1); return; } }
let botEspera = 0;
function custoCasa(i) { const c = R.CASAS[i]; return c[1] === 'p' ? R.GRUPOS[c[2]][2] : 1e9; }
function botConstroi(P, u) { const eu = R.j(P, u); for (let i = 0; i < R.CASAS.length; i++) if (P.dono[i] === u && R.podeConstruir(P, u, i) && eu.din - custoCasa(i) > 2500) { acao(u, 'constroi', i); return true; } return false; }
setInterval(() => {
  const P = E.P; if (!P || E.et !== 'jogo' || anim || rolando > 0 || P.fim) return;
  const at = R.atual(P), j = acha(at.u); if (!j || !j.bot) { botEspera = 0; return; }
  if (!botEspera) { botEspera = Date.now() + (VIS.aberta ? 4500 : 900); return; } if (Date.now() < botEspera) return; botEspera = 0;
  const eu = R.j(P, at.u);
  if (P.f === 'rolar') { if (!botConstroi(P, at.u)) acao(at.u, 'rola'); }
  else if (P.f === 'compra' && P.oferta != null) acao(at.u, 'compra', eu.din - R.CASAS[P.oferta][3] >= 1200 + Math.random() * 1500 ? 'sim' : 'nao');
  else if (P.f === 'fim') { if (!botConstroi(P, at.u)) acao(at.u, 'passa'); }
}, 400);

// ================================================================= visita: quando o peão para num lugar com cena 3D, a TV mostra o lugar
const VIS = { aberta: false, el: null, i: -1 }, CARTAS = window.CARTAS || {};
const foto = i => 'cartas/' + CARTAS[i] + '.webp';
let fotosCarregadas = false;
function carregaFotos() { if (fotosCarregadas) return; fotosCarregadas = true; Object.keys(CARTAS).forEach(i => { const im = new Image(); im.src = foto(i); }); }
function visita(i) {
  if (!E.vis || !CARTAS[i]) return; fechaVisita();
  const P = E.P, c = R.CASAS[i], dono = P.dono[i] && R.j(P, P.dono[i]), cor = c[1] === 'p' ? corGr(c[2]) : '#6b7280';
  const el = document.createElement('div'); el.id = 'visita';
  el.innerHTML = '<figure style="--c:' + cor + '"><div class="vimg"><img alt="' + esc(c[0]) + '" src="' + foto(i) + '"></div><figcaption><i></i><b>' + esc(c[0]) + '</b><span>' + (dono ? 'de ' + esc(dono.nm) + ' · aluguel R$ ' + R.fmt(R.aluguel(P, i)) : c[3] ? 'à venda por R$ ' + R.fmt(c[3]) : '') + '</span></figcaption></figure>';
  document.body.appendChild(el); VIS.aberta = true; VIS.el = el; VIS.i = i;
  const img = el.querySelector('img'), mostra = () => requestAnimationFrame(() => el.classList.add('pronta'));
  if (img.complete) mostra(); else { img.onload = mostra; img.onerror = () => fechaVisita(); }
  VIS.ate = setTimeout(fechaVisita, 15000);
}
function fechaVisita() { if (!VIS.el) return; clearTimeout(VIS.ate); const el = VIS.el; VIS.el = null; VIS.aberta = false; el.classList.remove('pronta'); el.classList.add('sai'); setTimeout(() => el.remove(), 500); }

// quem sumiu na vez dele: depois de 20 s a TV joga por ele (rola, não compra e passa)
const sumiu = {};
function presenca(u, on) { const j = acha(u); if (!j) return; j.on = on; sumiu[u] = on ? 0 : Date.now(); if (!on && E.et === 'sala') { E.js = E.js.filter(x => x !== j); } mudou(); }
setInterval(() => {
  const P = E.P; if (!P || E.et !== 'jogo') return;
  if (R.resta(P) <= 0 && P.f !== 'acabou' && !anim && rolando <= 0) { R.encerra(P); E.et = 'fim'; return mudou(); }
  const at = R.atual(P), j = acha(at.u); if (anim || rolando > 0 || !j || j.on || Date.now() - (sumiu[at.u] || 0) < 20000) return;
  if (P.f === 'rolar') acao(at.u, 'rola'); else if (P.f === 'compra') acao(at.u, 'compra', 'nao'); else if (P.f === 'fim') acao(at.u, 'passa');
}, 1500);

// ================================================================= telas
function fmtT(ms) { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
let vistoN = -1;
function desenha() {
  const P = E.P, jogo = E.et === 'jogo', fim = E.et === 'fim';
  document.body.classList.toggle('lobby', !jogo);
  $('entra').hidden = jogo || fim; $('gente').hidden = !P || E.et === 'sala'; $('relogio').hidden = !jogo; $('aviso').hidden = !jogo || !P.msg; $('canto').hidden = !jogo; $('final').hidden = !fim;
  if (!P || E.et === 'sala') {
    const a = adm(); $('txt').textContent = ativos().length ? (ativos().length < 2 ? 'Esperando mais alguém entrar (de 2 a 6 pessoas).' : a.nm + ' começa a partida pelo celular. Partida de ' + E.min + ' minutos.') : 'Aponte a câmera do celular para o código.';
    $('turma').innerHTML = ativos().map(j => '<span><i style="background:' + j.cor + '"></i>' + (j.bot ? '🤖 ' : '') + esc(j.nm) + '</span>').join('');
    return;
  }
  marcaDono();
  P.js.forEach(j => { const p = peao(j); p.m.visible = !j.fora; if (!anim || anim.j.u !== j.u) { if (p.casa !== j.pos || p.n !== P.n) { p.m.position.copy(lugar(j, j.pos)); p.casa = j.pos; p.n = P.n; } } });
  const at = R.atual(P);
  $('gente').innerHTML = P.js.map(j => '<div class="j' + (j === at && !P.fim ? ' vez' : '') + (j.fora ? ' fora' : '') + '"><i style="background:' + j.cor + '"></i><b>' + esc(j.nm) + '<small>' + (j.preso ? 'na Delegacia' : 'patrimônio R$ ' + R.fmt(R.patrimonio(P, j))) + '</small></b><span>R$ ' + R.fmt(j.din) + '</span></div>').join('');
  $('aviso').textContent = P.f === 'rolar' && !P.msg.startsWith('Vez') ? 'Vez de ' + at.nm + '. ' + P.msg : P.msg;
  $('carta').hidden = !P.carta || !jogo || P.f === 'rolar'; if (P.carta) { $('carta_t').textContent = P.msg.startsWith('Surpresa') || P.msg.includes('Surpresa:') ? 'Casa surpresa' : 'Notícia'; $('carta_p').textContent = P.carta; }
  if (P.n !== vistoN) { vistoN = P.n; if (P.f === 'rolar' && !anim) setTimeout(() => { if (E.P && E.P.f === 'rolar' && !anim) segue = null; }, 2600); }
  if (fim) { segue = null; fechaVisita(); }
  if (fim) $('final').innerHTML = '<h1>' + esc(P.fim[0].nm) + ' venceu!</h1><p>Patrimônio final: dinheiro, imóveis e construções.</p><ol>' + P.fim.map((x, k) => '<li><span>' + (k + 1) + 'º</span><i style="background:' + x.cor + '"></i><b>' + esc(x.nm) + '</b><span>' + (x.total < 0 ? 'faliu' : 'R$ ' + R.fmt(x.total)) + '</span></li>').join('') + '</ol>';
}
setInterval(() => { const P = E.P; if (!P || E.et !== 'jogo') return; const r = R.resta(P); $('relogio').className = 'caixa' + (R.reta(P) ? ' dobro' : ''); $('relogio').innerHTML = fmtT(r) + (R.reta(P) ? '<small>aluguel em dobro</small>' : ''); }, 500);
setInterval(() => { if (E.et === 'jogo') manda(); }, 5000);                   // relógio dos celulares

// ================================================================= rede e botões
T = Rede.TV({ msg, presenca, sala: c => {
  const u = new URL('celular.html?sala=' + c, location.href).href, q = qrcode(0, 'M'); q.addData(u); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); $('cod').textContent = $('cod2').textContent = Sessao.curto(c);
  let v = null; try { v = JSON.parse(sessionStorage.getItem(CH)); } catch (e) { }
  if (v && v.cod === c && Date.now() - v.em < 3 * 3600e3) { E = { et: v.et, js: v.js, P: v.P, min: v.min }; E.js.forEach(j => { if (j.bot) return; j.on = false; sumiu[j.u] = Date.now(); }); if (E.P) E.P.js.forEach(j => { const p = peao(j); p.m.position.copy(lugar(j, j.pos)); }); }
  desenha();
} });
T.abre().catch(e => { $('txt').textContent = e.message || 'Não consegui abrir a sala.'; });
$('menu').onclick = menu;
(function () { let d = document; try { if (window.top !== window && window.top.document) d = window.top.document; } catch (e) { } const r = d.documentElement, b = $('cheia'), pede = r.requestFullscreen || r.webkitRequestFullscreen; if (!pede) return; b.hidden = false; b.onclick = () => { if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else pede.call(r); }; })();
window.__bj = { E: () => E, acao, R, olha: olhaCasa, perto(i) { const b = pos(i), o = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), giro(i)); segue = { alvo: b.clone().add(o.clone().multiplyScalar(-2)).setY(1.5), olho: b.clone().add(new THREE.Vector3(o.x * 11 + o.z * 4, 8, o.z * 11 - o.x * 4)) }; olhoV.copy(segue.olho); alvoV.copy(segue.alvo); } };
