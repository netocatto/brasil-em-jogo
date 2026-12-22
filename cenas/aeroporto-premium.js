// Aeroporto (Congonhas, Guarulhos, Viracopos e Afonso Pena usam o mesmo prédio; muda o letreiro e as cores dos aviões)
import { monta } from './premium.js';
import { aviao } from './modelos.js';
export function aeroporto(o) {
  const C = monta({ i: o.i, local: o.local, preco: o.preco || 2000, titulo: o.titulo, desc: o.desc, cam: [44, 40, 42], alvo: [0, 3, -58], azimute: 320, sombra: 120, foco: [0, 0, -40], maxD: 150 });
  const { luzRua, THREE, add, grupo, M, MF, tex, canvas, rnd, pick, T, concreto, caixa, predio, arvore, palmeira, transito, pessoa, poste, placa, emite, cidadeLonge, cada, naHora, RoundedBoxGeometry, cena, fbm } = C;
  // ---------- avenida na frente
  const asf = T.asfalto.map.clone(), asfN = T.asfalto.normalMap.clone(); [asf, asfN].forEach(t => { t.needsUpdate = true; t.repeat.set(40, 3); });
  const faixasT = tex(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(240,238,230,.9)'; for (const y of [h / 3, h * 2 / 3]) for (let x = 0; x < w; x += 128) g.fillRect(x, y - 3, 70, 6); }, { rep: [12, 1] });
  for (const z of [-6.5, 6.5]) { add(new THREE.PlaneGeometry(300, 11), M('#fff', { map: asf, normalMap: asfN, roughness: .9 }), 0, .02, z).rotation.x = -Math.PI / 2; const f = add(new THREE.PlaneGeometry(300, 11), new THREE.MeshStandardMaterial({ map: faixasT, transparent: true, depthWrite: false }), 0, .035, z); f.rotation.x = -Math.PI / 2; f.castShadow = false; }
  add(caixa(300, .3, 2), concreto('#cfcac0'), 0, 0, 0);
  const calc = T.calcada('#c9c4b8', '#b9b2a3', 64); [calc.map, calc.normalMap].forEach(t => t.repeat.set(80, 2));
  for (const z of [-15, 15]) add(new THREE.BoxGeometry(300, .3, 8), M('#fff', { map: calc.map, normalMap: calc.normalMap, roughness: .85 }), 0, .15, z);
  transito([[-2.8, -1], [-6.4, -1], [-10, -1], [2.8, 1], [6.4, 1], [10, 1]], 28, 140, { onibus: ['#1f6fb2', '#2f7d4a', '#7a3f8c'] });
  // ---------- terreno do aeroporto: grama, pista com marcas de verdade, taxiway, pátio de concreto
  const gr = T.grama.clone(); gr.needsUpdate = true; gr.repeat.set(30, 12);
  add(new THREE.BoxGeometry(280, .1, 110), M('#fff', { map: gr, roughness: 1, color: '#d8e8c8' }), 0, .05, -80);
  const pistaT = tex(4096, 256, (g, w, h) => { g.fillStyle = '#2e3236'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .04})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${.15 + Math.random() * .2})`; g.fillRect(400 + Math.random() * 600, h / 2 - 30 + Math.random() * 40, 200 + Math.random() * 300, 6); g.fillRect(3000 + Math.random() * 600, h / 2 - 30 + Math.random() * 40, 200 + Math.random() * 300, 6); }
    g.fillStyle = '#f2f0ea'; for (let x = 360; x < w - 360; x += 120) g.fillRect(x, h / 2 - 4, 70, 8); g.fillRect(0, 10, w, 6); g.fillRect(0, h - 16, w, 6);
    for (const x0 of [40, w - 200]) for (let k = 0; k < 8; k++) g.fillRect(x0, 30 + k * 26, 150, 12);
    g.font = '900 110px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(260, h / 2); g.rotate(Math.PI / 2); g.fillText('17R', 0, 0); g.restore(); g.save(); g.translate(w - 260, h / 2); g.rotate(-Math.PI / 2); g.fillText('35L', 0, 0); g.restore();
    for (const x0 of [520, w - 720]) for (const y of [50, h - 90]) g.fillRect(x0, y, 200, 40); });
  add(new THREE.BoxGeometry(240, .14, 14), M('#fff', { map: pistaT, roughness: .85 }), 0, .1, -100);
  const taxi = tex(2048, 64, (g, w, h) => { g.fillStyle = '#3a3e43'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c230'; g.fillRect(0, h / 2 - 2, w, 4); });
  add(new THREE.BoxGeometry(220, .12, 6), M('#fff', { map: taxi, roughness: .9 }), 0, .09, -86);
  for (const x of [-80, -30, 30, 80]) add(new THREE.BoxGeometry(6, .12, 14), M('#3a3e43', { roughness: .9 }), x, .09, -93);
  const patio = T.calcada('#9b9a96', '#8e8d89', 128); [patio.map, patio.normalMap].forEach(t => t.repeat.set(12, 3));
  add(new THREE.BoxGeometry(130, .14, 28), M('#fff', { map: patio.map, normalMap: patio.normalMap, roughness: .8 }), 0, .1, -68);
  const lin = tex(1024, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(242,194,48,.95)'; g.lineWidth = 6; for (let k = 0; k < 5; k++) { const x = 102 + k * 205; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * .7); g.quadraticCurveTo(x, h, x + 80, h); g.stroke(); } });
  const lp = add(new THREE.PlaneGeometry(130, 28), new THREE.MeshStandardMaterial({ map: lin, transparent: true, depthWrite: false }), 0, .18, -68); lp.rotation.x = -Math.PI / 2; lp.castShadow = false;
  // luzes de pista e de taxiway (brilham ao entardecer e à noite)
  const luzB = emite(new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff1c4', emissiveIntensity: .2, toneMapped: false }), .2, 4), luzA = emite(new THREE.MeshStandardMaterial({ color: '#6ab0ff', emissive: '#4f9dff', emissiveIntensity: .2, toneMapped: false }), .2, 3);
  const gL = new THREE.SphereGeometry(.18, 8, 6), im = new THREE.InstancedMesh(gL, luzB, 160), im2 = new THREE.InstancedMesh(gL, luzA, 120), mx = new THREE.Matrix4(); let a = 0, b = 0;
  for (let x = -118; x <= 118; x += 3) for (const z of [-107.2, -92.8]) im.setMatrixAt(a++, mx.makeTranslation(x, .3, z));
  for (let x = -108; x <= 108; x += 3.6) for (const z of [-89, -83]) im2.setMatrixAt(b++, mx.makeTranslation(x, .3, z));
  im.count = a; im2.count = b; cena.add(im, im2);
  // ---------- terminal modernista: bloco branco com brises, faixa de vidro, laje grande, marquise e o letreiro
  const branco = concreto('#efece4'), laje = concreto('#d9d5cc'), vidroT = new THREE.MeshStandardMaterial({ color: '#1f3346', roughness: .05, metalness: .85, emissive: '#ffe2b0', emissiveIntensity: 0 }); emite(vidroT, 0, .8);
  const term = grupo(0, 0, -42);
  add(caixa(72, 10, 14, 4, 4), branco, 0, 0, 0, term);
  add(new THREE.BoxGeometry(70, 4.2, 14.2), vidroT, 0, 5.6, 0, term);
  for (let i = 0; i <= 35; i++) add(new THREE.BoxGeometry(.35, 4.6, .9), branco, -35 + i * 2, 5.6, 7.3, term);      // brises verticais
  add(caixa(76, .8, 16), laje, 0, 10, 4, term);
  add(caixa(40, .5, 7), laje, 0, 3.6, 10.5, term);
  for (const x of [-18, -9, 0, 9, 18]) add(new THREE.CylinderGeometry(.25, .25, 3.6, 12), laje, x, 1.8, 13.6, term);
  add(new THREE.BoxGeometry(36, 3.2, .2), C.vidroFino('#d9eaf0', { opacity: .18 }), 0, 1.7, 7.2, term).castShadow = false;
  const letreiro = tex(2048, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = o.corLetra || '#1d3b6e'; g.font = '800 180px system-ui, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.letreiro, w / 2, h / 2 + 8); });
  const lm = new THREE.MeshStandardMaterial({ map: letreiro, transparent: true, alphaTest: .1, emissive: o.corLetra || '#1d3b6e', emissiveMap: letreiro, emissiveIntensity: 0, roughness: .3, metalness: .4 }); emite(lm, 0, 2.5);
  const lt = add(new THREE.PlaneGeometry(34, 4.25), lm, 0, 12.6, 14.05, term); lt.castShadow = false;
  add(caixa(36, .5, .6), laje, 0, 10.3, 14, term);
  // praça da frente com a faixa de embarque e desembarque
  const praca = T.calcada('#d6d1c6', '#c8c2b5', 128); [praca.map, praca.normalMap].forEach(t => t.repeat.set(20, 3));
  add(new THREE.BoxGeometry(140, .1, 8), M('#fff', { map: praca.map, normalMap: praca.normalMap, roughness: .85 }), 0, .12, -23);
  const a3 = T.asfalto.map.clone(); a3.needsUpdate = true; a3.repeat.set(20, 1); add(new THREE.BoxGeometry(110, .1, 7), M('#fff', { map: a3, roughness: .9 }), 0, .1, -30.5);
  for (let k = 0; k < 6; k++) C.carro(-40 + k * 15 + rnd(-3, 3), -31, Math.PI, null);
  for (let k = 0; k < 8; k++) arvore(-60 + k * 17, -21, rnd(6, 8), k % 3 ? 'copa' : 'ipe');
  // pontes de embarque (fingers) até os aviões
  for (const x of [-27, -9, 9, 27]) { const f = grupo(x, 0, -49.5); add(new RoundedBoxGeometry(2.6, 2.8, 9, 2, .2), concreto('#dcdad4'), 0, 5.2, -4.5, f); add(new THREE.CylinderGeometry(.3, .4, 4, 10), M('#8a8f96', { metalness: .6 }), 0, 2, -7.5, f); add(new RoundedBoxGeometry(2.8, 3, 2, 2, .3), M('#3a3f46'), 0, 5.2, -10, f); }
  // ---------- torre de controle
  const torre = grupo(46, 0, -46), corT = concreto('#e8e4da');
  add(new THREE.CylinderGeometry(1.8, 2.6, 26, 24), corT, 0, 13, 0, torre);
  for (let y = 3; y < 24; y += 3) add(new THREE.CylinderGeometry(1.86 + (26 - y) / 26 * .8, 1.86 + (26 - y) / 26 * .8, .12, 24), M('#9da3aa'), 0, y, 0, torre);
  add(new THREE.CylinderGeometry(5.2, 4, 1.2, 16), corT, 0, 26.4, 0, torre);
  add(new THREE.CylinderGeometry(5, 4.4, 3.6, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#2a4f70', roughness: .04, metalness: .9, emissive: '#8fd0ff', emissiveIntensity: 0, side: THREE.DoubleSide }), 0, 28.8, 0, torre);
  emite(torre.children[torre.children.length - 1].material, 0, .6);
  add(new THREE.CylinderGeometry(5.6, 5.6, .7, 16), corT, 0, 31, 0, torre); add(new THREE.CylinderGeometry(.1, .1, 5, 6), M('#555'), 0, 33.8, 0, torre);
  const luzT = add(new THREE.SphereGeometry(.4, 12, 8), new THREE.MeshStandardMaterial({ color: '#ff2a20', emissive: '#ff2a20', emissiveIntensity: 2, toneMapped: false }), 0, 36.4, 0, torre);
  cada(t => { luzT.material.emissiveIntensity = Math.sin(t * 3) > 0 ? 5 : .3; });
  // radar girando
  const radar = grupo(-60, 0, -58); add(new THREE.CylinderGeometry(.5, .8, 8, 10), corT, 0, 4, 0, radar); const ant = grupo(0, 8.5, 0, 0, radar); add(new THREE.BoxGeometry(6, 1.6, .3), M('#e9e7e1', { metalness: .5 }), 0, 0, 0, ant); cada(t => { ant.rotation.y = t * 1.2; });
  // ---------- aviões: no pátio, um taxiando e um pousando / decolando
  const cores = o.cores || ['#d02a2a', '#1f4fa8', '#e2a51b', '#d02a2a'];
  const av = (c) => { const p = aviao(c, c === '#e2a51b' ? '#1f4fa8' : '#e2a51b'); p.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); cena.add(p); return p; };
  [[-27, -64], [-9, -64], [9, -64], [27, -64]].forEach(([x, z], i) => { const p = av(cores[i]); p.position.set(x, 1.95, z); p.rotation.y = -Math.PI / 2; });
  const taxiando = av(cores[1]), voando = av(cores[0]);
  cada(t => { const u = (t * .03) % 1; taxiando.position.set(-110 + u * 220, 1.95, -86); taxiando.rotation.y = 0;
    const v = (t * .05) % 1, x = -150 + v * 320; voando.position.set(x, 1.95 + Math.max(0, x - 0) * Math.max(0, x - 0) * .0016, -100); voando.rotation.set(0, 0, Math.max(0, x) * .0016 > 0 ? Math.min(.18, x * .002) : 0); });
  // carrinhos de bagagem e caminhão de combustível no pátio
  for (let k = 0; k < 6; k++) { const g = grupo(-40 + k * 14, 0, -56, Math.PI / 2); add(new RoundedBoxGeometry(2, 1.2, 1.4, 2, .15), MF('#f2c230', { roughness: .4 }), 0, .9, 0, g); for (let j = 1; j < 4; j++) add(new RoundedBoxGeometry(1.6, 1, 1.2, 2, .1), M('#8a8f96', { metalness: .5 }), 0, .8, -j * 2, g); }
  // ---------- estacionamento, palmeiras, postes, prédios da cidade em volta (o aeroporto fica dentro da cidade)
  for (let k = 0; k < 6; k++) { palmeira(-46 - k * 9, -22, rnd(9, 13)); palmeira(46 + k * 9, -22, rnd(9, 13)); }
  for (let x = -130; x <= 130; x += 16) { poste(x, -11.6, 9, Math.PI / 2); poste(x + 8, 11.6, 9, -Math.PI / 2); }
  for (let k = 0; k < 30; k++) pessoa(rnd(-18, 18), rnd(-30, -24));
  for (let k = 0; k < 40; k++) { const s = k % 2 ? 1 : -1; pessoa(rnd(-130, 130), s * rnd(12, 18), { anda: [s, 0, 135] }); }
  for (let x = -140; x < 140;) { const w = rnd(12, 18); if (x > -60 && x < 56) { x = 56; continue; } predio(x + w / 2, 30 + rnd(0, 6), w, rnd(14, 20), rnd(25, 70), { ry: Math.PI }); x += w + rnd(1.5, 4); }
  for (let x = -150; x < 150;) { const w = rnd(12, 18); if (x > -80 && x < 70) { x = 70; continue; } predio(x + w / 2, -28 - rnd(0, 6), w, rnd(14, 20), rnd(20, 50)); x += w + rnd(1.5, 4); }
  cidadeLonge(90, 170, 320, [0, Math.PI * 2], 90);
  for (const x of [-20, 0, 20]) luzRua(x, 9, -30, '#ffd8a0', 70, 28);
  for (const x of [-30, 0, 30]) luzRua(x, 12, -64, '#fff2d8', 90, 34);
  for (let x = -110; x <= 110; x += 33) luzRua(x, 8, 0, '#ffcf8a', 60, 26);
  C.pronto(); return C;
}
