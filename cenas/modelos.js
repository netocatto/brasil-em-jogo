// Peças reaproveitadas por todas as cenas: o avião (para todos os aeroportos) e a lista lateral das casas do tabuleiro.
import * as THREE from 'three';

// ---------------------------------------------------------------- avião comercial (nariz para +x)
const cache = {};
function janelas() {                                     // faixa de janelinhas para o corpo
  if (cache.jan) return cache.jan;
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 64);
  g.fillStyle = '#1c2733'; for (let x = 70; x < 440; x += 11) { g.beginPath(); g.roundRect(x, 24, 6, 9, 3); g.fill(); }
  g.beginPath(); g.roundRect(452, 20, 22, 12, 3); g.fill();                         // cabine
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return cache.jan = t;
}
function asaGeo(raiz, ponta, env, flecha, esp) {         // asa em flecha, extrudada
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(flecha, env); s.lineTo(flecha - ponta, env); s.lineTo(-raiz, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: esp, bevelEnabled: true, bevelThickness: esp * .4, bevelSize: esp * .4, bevelSegments: 2 });
  g.translate(0, 0, -esp / 2); return g;
}
export function aviao(cor = '#1f4fa8', detalhe = '#e2a51b') {
  const g = new THREE.Group(), add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const branco = new THREE.MeshPhysicalMaterial({ color: '#f5f6f4', roughness: .28, clearcoat: 1, clearcoatRoughness: .2, side: THREE.DoubleSide });
  const pintura = new THREE.MeshPhysicalMaterial({ color: cor, roughness: .35, clearcoat: 1, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ color: '#c3c8ce', metalness: .7, roughness: .3 });
  const escuro = new THREE.MeshStandardMaterial({ color: '#20262d', roughness: .5 });
  // fuselagem torneada: nariz arredondado, corpo reto e cauda afinando
  const p = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; p.push(new THREE.Vector2(Math.sin(a) * 1.2, -9 + (1 - Math.cos(a)) * 2.4)); }
  p.push(new THREE.Vector2(1.2, 4), new THREE.Vector2(1.12, 5.6), new THREE.Vector2(.85, 7.2), new THREE.Vector2(.45, 8.6), new THREE.Vector2(.12, 9.2), new THREE.Vector2(0, 9.25));
  const corpo = add(new THREE.LatheGeometry(p, 40), branco); corpo.rotation.z = Math.PI / 2;      // nariz em +x
  const jan = new THREE.MeshStandardMaterial({ color: '#1c2733', roughness: .2, metalness: .3 }), janG = new THREE.CapsuleGeometry(.11, .14, 3, 8);
  for (const s of [-1, 1]) {
    for (let x = -5.6; x <= 4.6; x += .62) { const w = add(janG, jan, x, .32, s * 1.16); w.scale.set(1, 1, .35); w.castShadow = false; }
    add(new THREE.BoxGeometry(13.6, .2, .05), pintura, -.6, -.12, s * 1.19).castShadow = false;               // faixa colorida
    const cab = add(new THREE.BoxGeometry(.75, .3, .12), jan, 7.6, .55, s * .86); cab.rotation.y = s * -.75; cab.rotation.z = -.35;
  }
  const porta = add(new THREE.BoxGeometry(.6, 1.1, .05), new THREE.MeshStandardMaterial({ color: '#d9dde2' }), 5.6, .1, 1.18);
  // asas com diedro, winglets e motores
  for (const s of [-1, 1]) {
    const a = add(asaGeo(3.2, 1.1, 8.5, -3.2, .22), branco, .9, -.55, 0); a.rotation.set(-Math.PI / 2 - .07, 0, 0); a.scale.set(1, s, 1);   // s = lado; leve diedro
    const w = add(new THREE.BoxGeometry(.9, 1.3, .12), pintura, -2.7, .1, s * 9.3); w.rotation.z = .35;
    const mot = new THREE.Group(); mot.position.set(1.6, -1.25, s * 3.6); g.add(mot);
    const nac = new THREE.Mesh(new THREE.CylinderGeometry(.62, .5, 2.6, 24, 1, true), pintura); nac.rotation.z = Math.PI / 2; nac.castShadow = true; mot.add(nac);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(.6, .07, 8, 24), metal); aro.rotation.y = Math.PI / 2; aro.position.x = 1.3; mot.add(aro);
    const boca = new THREE.Mesh(new THREE.CircleGeometry(.6, 24), escuro); boca.rotation.y = Math.PI / 2; boca.position.x = 1.3; mot.add(boca);
    const pil = new THREE.Mesh(new THREE.BoxGeometry(1.6, .5, .18), branco); pil.position.set(-.2, .55, 0); mot.add(pil);
    const rodas = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .3, 14), escuro); rodas.rotation.x = Math.PI / 2; rodas.position.set(-.6, -1.5, s * 1.4); g.add(rodas);
  }
  // cauda: deriva pintada e estabilizadores
  const der = add(asaGeo(2.8, 1.1, 3.8, -2.6, .16), pintura, -6.6, .7, 0);
  const listra = add(new THREE.BoxGeometry(1.6, .35, .2), new THREE.MeshStandardMaterial({ color: detalhe, roughness: .4 }), -8.4, 3.2, 0); listra.rotation.z = .55;
  for (const s of [-1, 1]) { const e = add(asaGeo(1.7, .7, 3.4, -1.6, .14), branco, -6.9, .35, 0); e.rotation.set(-Math.PI / 2, 0, 0); e.scale.set(1, s, 1); }
  const trem = add(new THREE.CylinderGeometry(.26, .26, .26, 12), escuro, 6.6, -1.35, 0); trem.rotation.x = Math.PI / 2;
  return g;
}

// ---------------------------------------------------------------- lista lateral das casas do tabuleiro
export const CASAS = [
  ['Partida'], ['Congonhas', 'congonhas.html', '#8b7fe0'], ['Notícia'], ['Parque do Ibirapuera', 'ibirapuera.html', '#8b7fe0'], ['Imposto de Renda'], ['Aeroporto de Guarulhos', 'guarulhos.html', '#6b7280'],
  ['Território do Calçado', 'territorio.html', '#2fa38a'], ['Bauru Shopping', 'bauru-shopping.html', '#2fa38a'], ['Delegacia'], ['Parque Dom Pedro', 'parque-dom-pedro.html', '#2fa38a'], ['Cia. de Energia'],
  ['Av. das Hortênsias', 'hortensias.html', '#e0784f'], ['Aeroporto de Viracopos', 'viracopos.html', '#6b7280'], ['Ponte Hercílio Luz', 'ponte-hercilio-luz.html', '#e0784f'], ['Notícia'], ['Vila Germânica', 'vila-germanica.html', '#e0784f'],
  ['Feriado Nacional'], ['Largo da Ordem', 'largo-da-ordem.html', '#3a8f4b'], ['Casa surpresa'], ['Jardim Botânico', 'index.html', '#3a8f4b'], ['Batel', 'batel.html', '#3a8f4b'],
  ['Aeroporto Afonso Pena', 'afonso-pena.html', '#6b7280'], ['Copacabana', 'copacabana.html', '#3c7dc4'], ['Cia. de Água'], ['Vá para a Delegacia'], ['Ipanema', 'ipanema.html', '#3c7dc4'], ['Leblon', 'leblon.html', '#3c7dc4'],
  ['Notícia'], ['Aeroporto Santos Dumont', 'santos-dumont.html', '#6b7280'], ['Pedágio'], ['Jardins', 'jardins.html', '#d9434e'], ['Avenida Paulista', 'paulista.html', '#d9434e']
];
export function lista(atual) {
  if (/[?&]tv\b/.test(location.search)) { const st = document.createElement('style'); st.textContent = '#lista,.card,.bts,#mapa,.dica{display:none!important}'; document.head.appendChild(st); return; }   // dentro do jogo, na TV: só a cena
  const css = document.createElement('style');
  css.textContent = `#lista{position:fixed;right:24px;top:76px;bottom:24px;width:240px;background:rgba(255,255,255,.94);border-radius:16px;box-shadow:0 10px 30px rgba(20,40,60,.18);display:flex;flex-direction:column;overflow:hidden}
#lista h2{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#5b6576;padding:12px 14px 8px;font-weight:600}
#lista ol{list-style:none;margin:0;padding:0 6px 8px;overflow:auto}
#lista li a,#lista li span{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:9px;font-size:13.5px;color:#1d2433;text-decoration:none}
#lista li a:hover{background:#eef1f6}#lista li.at a{background:#1d2433;color:#fff}
#lista li span{color:#9aa1ad}#lista i{width:10px;height:10px;border-radius:3px;flex:none;background:#d7d2c4}#lista b{font-weight:500;color:#9aa1ad;font-size:11px;width:18px;text-align:right;flex:none}
#lista li a b{color:inherit;opacity:.6}#lista small{margin-left:auto;font-size:10.5px;color:#3a8f4b;font-weight:600}#lista li.at small{color:#9be3a9}
#mapa{right:276px!important}.bts{right:276px!important}`;
  document.head.appendChild(css);
  const nav = document.createElement('nav'); nav.id = 'lista'; nav.setAttribute('aria-label', 'Casas do tabuleiro');
  nav.innerHTML = '<h2>Casas do tabuleiro</h2><ol>' + CASAS.map((c, i) => {
    const cor = '<i style="background:' + (c[2] || '#d7d2c4') + '"></i>', n = '<b>' + (i + 1) + '</b>';
    return '<li' + (i === atual ? ' class="at"' : '') + '>' + (c[1] ? '<a href="' + c[1] + '"' + (i === atual ? ' aria-current="page"' : '') + '>' + n + cor + c[0] + '<small>3D</small></a>' : '<span>' + n + cor + c[0] + '</span>') + '</li>';
  }).join('') + '</ol>';
  document.body.appendChild(nav);
  const a = nav.querySelector('.at'); if (a) a.scrollIntoView({ block: 'center' });
}
