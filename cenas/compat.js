// Ponte de compatibilidade: as cenas feitas na primeira versão (base.js) passam a usar o motor caprichado (premium.js)
// sem reescrever cada cena — mesmas funções, mesmas assinaturas, mas com céu, sombras, folhagem, gente e pós-processamento novos.
import { monta as montaP } from './premium.js';
export function monta(cfg) {
  const az = cfg.solP ? THREE_DEG(Math.atan2(cfg.solP[0], cfg.solP[2])) : 325;
  const P = montaP({ ...cfg, azimute: az, hora: cfg.hora || (cfg.solP && cfg.solP[1] < 30 ? 'tarde' : undefined), nevoa: undefined, chao: cfg.chao === false ? false : cfg.chao });
  const { THREE, cena, add, grupo, M, tex, rnd, cada } = P;
  const ticks = { push: f => cada(f) };
  const andando = [];
  const mundo = (x, z, pai) => { if (!pai || pai === cena) return [x, z]; pai.updateMatrixWorld(true); const v = new THREE.Vector3(x, 0, z).applyMatrix4(pai.matrixWorld); return [v.x, v.z]; };
  const tipoCor = c => !c ? 'copa' : /^#(e|f)[0-9a-f]{1}[b-d]/i.test(c) || /f2c230|e9d45a|e4c22b|f4c542|e8c22a/i.test(c) ? 'ipe' : /e58bb8|f08bb4|e87aa0|d873a8/i.test(c) ? 'flor' : 'copa';
  const arvore = (x, z, h = 6, cor, pai) => { const [a, b] = mundo(x, z, pai); P.arvore(a, b, h, tipoCor(cor)); };
  const palmeira = (x, z, h = 10, pai) => { const [a, b] = mundo(x, z, pai); P.palmeira(a, b, h); };
  const araucaria = (x, z, h = 14, pai) => { const [a, b] = mundo(x, z, pai); P.araucaria(a, b, h); };
  const pessoa = (x, z, cor, pai) => { const [a, b] = mundo(x, z, pai); P.pessoa(a, b, cor ? { cor } : {}); const fake = new THREE.Group(); fake.position.set(a, 0, b); return fake; };
  const predio = (x, z, w, d, h, o = {}) => P.predio(x, z, w, d, h, { ry: o.ry || 0 });
  const carro = (x, z, ry = 0, cor, pai = cena) => P.carro(x, z, ry, cor, pai);
  const poste = (x, z, h = 6, pai = cena) => P.poste(x, z, h, 0, pai);
  const placa = P.placa;
  // trânsito no formato antigo: n carros nas faixas zs (sinal da faixa = sentido), girado por ry
  function transito(n, zs, xr = 110, ry = 0) { P.transito(zs.map(z => [z, z >= 0 ? 1 : -1]), n, xr, { ry }); }
  function telhado(x, y, z, w, d, h, cor, ry = 0, pai = cena) { const s = new THREE.Shape(); s.moveTo(-w / 2 - .25, 0); s.lineTo(0, h); s.lineTo(w / 2 + .25, 0); s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: d + .5, bevelEnabled: false }); geo.translate(0, 0, -(d + .5) / 2); const m = add(geo, typeof cor === 'string' ? M(cor, { roughness: .7 }) : cor, x, y, z, pai); m.rotation.y = ry; return m; }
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
  function mar(x, z, w, d, cor = '#2f7fa8') { const geo = new THREE.PlaneGeometry(w, d, Math.min(120, w / 2 | 0), Math.min(80, d / 2 | 0)); geo.rotateX(-Math.PI / 2); const m = add(geo, new THREE.MeshPhysicalMaterial({ color: cor, roughness: .12, metalness: .1, clearcoat: 1, transparent: true, opacity: .93 }), x, .05, z); m.castShadow = false; m.userData.base = geo.attributes.position.array.slice(); m.userData.vivo = true; mares.push(m); return m; }
  function ondas(t) { mares.forEach(m => { const p = m.geometry.attributes.position, b = m.userData.base; for (let k = 0; k < p.count; k++) { const X = b[k * 3], Z = b[k * 3 + 2]; p.array[k * 3 + 1] = Math.sin(X * .35 + t * 1.3) * .12 + Math.sin(Z * .5 + X * .1 + t * 1.8) * .1; } p.needsUpdate = true; m.geometry.computeVertexNormals(); }); }
  function guardasol(x, z, cor, pai = cena) { add(new THREE.CylinderGeometry(.05, .05, 2.6, 6), M('#ddd'), x, 1.3, z, pai); const c = add(new THREE.ConeGeometry(1.4, .6, 10, 1, true), M(cor, { side: THREE.DoubleSide }), x, 2.6, z, pai); }

  // praia do Rio: avenida, calçadão desenhado, areia, mar com espuma; a orla corre em x, o mar fica para -z
  function praia(o = {}) {
    const G = grupo(o.x || 0, 0, o.z || 0, o.ry || 0), zA = o.zAvenida ?? 8, zC = zA - 11, zAreia = zC - 25, zMar = zC - 46, L = o.L || 300;
    const ad = (geo, mat, x, y, z) => add(geo, mat, x, y, z, G);
    ad(new THREE.BoxGeometry(L, .1, 14), M('#3d4046'), 0, .03, zA); ad(new THREE.BoxGeometry(L, .3, 6), M('#ddd6c8'), 0, .15, zA + 10); ad(new THREE.BoxGeometry(L, .4, 2), M('#9fb07f'), 0, .2, zA);
    { const off = new THREE.Vector3(0, 0, zA).applyAxisAngle(new THREE.Vector3(0, 1, 0), G.rotation.y).add(G.position); P.transito([[3, 1], [-3, -1]], o.carros ?? 16, L / 2 - 10, { x: off.x, z: off.z, ry: G.rotation.y }); }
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
  cada(t => { if (mares.length) ondas(t); });
  setTimeout(() => P.pronto(), 0);
  return { ...P, arvore, palmeira, araucaria, pessoa, predio, carro, poste, placa, transito, telhado, enxaimel, morro, mar, guardasol, praia };
}
function THREE_DEG(r) { return r * 180 / Math.PI; }
