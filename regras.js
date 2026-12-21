// Regras do Brasil em Jogo (tabuleiro de 32 casas). Sem tela nem rede: a TV chama estas funções e desenha o resultado.
(function (G) {
  var R = {};
  // tipo: p = propriedade, a = aeroporto, s = serviço, n = notícia, i = imposto, x = surpresa, c = canto
  // [nome, tipo, grupo, preço]
  R.CASAS = [
    ['Partida', 'c'], ['Congonhas', 'p', 0, 600], ['Notícia', 'n'], ['Parque do Ibirapuera', 'p', 0, 800], ['Imposto de Renda', 'i', 0, 2000], ['Aeroporto de Guarulhos', 'a', 0, 2000],
    ['Território do Calçado', 'p', 1, 1000], ['Bauru Shopping', 'p', 1, 1000], ['Delegacia', 'c'], ['Parque Dom Pedro', 'p', 1, 1200], ['Cia. de Energia', 's', 0, 1500],
    ['Av. das Hortênsias', 'p', 2, 1400], ['Aeroporto de Viracopos', 'a', 0, 2000], ['Ponte Hercílio Luz', 'p', 2, 1400], ['Notícia', 'n'], ['Vila Germânica', 'p', 2, 1600],
    ['Feriado Nacional', 'c'], ['Largo da Ordem', 'p', 3, 1800], ['Casa surpresa', 'x'], ['Jardim Botânico', 'p', 3, 1800], ['Batel', 'p', 3, 2000],
    ['Aeroporto Afonso Pena', 'a', 0, 2000], ['Copacabana', 'p', 4, 2200], ['Cia. de Água', 's', 0, 1500], ['Vá para a Delegacia', 'c'], ['Ipanema', 'p', 4, 2200], ['Leblon', 'p', 4, 2400],
    ['Notícia', 'n'], ['Aeroporto Santos Dumont', 'a', 0, 2000], ['Pedágio', 'i', 0, 1000], ['Jardins', 'p', 5, 3000], ['Avenida Paulista', 'p', 5, 3500]
  ];
  R.GRUPOS = [['SP zona sul', '#8b7fe0', 500], ['Interior de SP', '#2fa38a', 500], ['Sul', '#e0784f', 1000], ['Curitiba', '#3a8f4b', 1000], ['Rio de Janeiro', '#3c7dc4', 1500], ['São Paulo', '#d9434e', 2000]];   // nome, cor, preço da casa
  R.CORES = [['Vermelho', '#e0473c'], ['Azul', '#2f6fd6'], ['Verde', '#2f9e55'], ['Amarelo', '#f2c230'], ['Roxo', '#8c4fd1'], ['Laranja', '#f07c22']];
  var INICIO = 15000, SALARIO = 2000, FIANCA = 500, MULT = [1, 5, 15, 35, 50, 70];
  R.NOTICIAS = [
    ['Carnaval! Seu bloco arrecadou R$ 1.500.', 'din', 1500], ['Greve dos caminhoneiros: o frete subiu. Pague R$ 1.000.', 'din', -1000],
    ['Acertou a quina da Mega da Virada: receba R$ 3.000.', 'din', 3000], ['Multa de radar na Marginal. Pague R$ 500.', 'din', -500],
    ['Pegou a estrada: vá até a Partida e receba o salário.', 'vai', 0], ['Feriado prolongado! Avance até o Feriado Nacional.', 'vai', 16],
    ['Foi parado numa blitz sem documento. Vá para a Delegacia.', 'preso', 0], ['Restituição do Imposto de Renda: receba R$ 1.200.', 'din', 1200],
    ['Copa do Mundo! Cada jogador te paga R$ 300 do bolão.', 'todos', 300], ['Caiu num buraco na estrada: conserto de R$ 800.', 'din', -800],
    ['Promoção na Vila Germânica: avance até lá.', 'vai', 15], ['Show na Praia de Copacabana: avance até lá.', 'vai', 22]
  ];
  R.SURPRESAS = [['Achou R$ 500 no bolso do casaco.', 500], ['Ganhou um sorteio do mercadinho: R$ 2.000!', 2000], ['Pix errado... perdeu R$ 700.', -700], ['Vendeu bolo no pote: R$ 900.', 900], ['O celular caiu na privada. Pague R$ 1.200.', -1200]];

  R.nova = function (js, minutos) {
    var P = { js: js.map(function (j) { return { u: j.u, nm: j.nm, cor: j.cor, din: INICIO, pos: 0, fora: false, preso: 0 }; }), dono: {}, casas: {}, vez: 0, f: 'rolar', dados: [1, 1], duplas: 0, msg: '', n: 1, ini: Date.now(), dur: (minutos || 45) * 60000, fim: null, ult: null };
    return P;
  };
  R.j = function (P, u) { return P.js.filter(function (j) { return j.u === u; })[0]; };
  R.atual = function (P) { return P.js[P.vez]; };
  R.resta = function (P, agora) { return Math.max(0, P.ini + P.dur - (agora || Date.now())); };
  R.reta = function (P, agora) { return R.resta(P, agora) < 10 * 60000; };      // últimos 10 minutos: aluguel em dobro
  function grupo(g) { var l = []; R.CASAS.forEach(function (c, i) { if (c[1] === 'p' && c[2] === g) l.push(i); }); return l; }
  R.completo = function (P, u, g) { return grupo(g).every(function (i) { return P.dono[i] === u; }); };
  R.aluguel = function (P, i, soma) {
    var c = R.CASAS[i], d = P.dono[i], v = 0; if (!d) return 0;
    if (c[1] === 'p') { var b = Math.round(c[3] / 10), h = P.casas[i] || 0; v = h ? b * MULT[h] : (R.completo(P, d, c[2]) ? b * 2 : b); }
    else if (c[1] === 'a') { var n = R.CASAS.filter(function (x, k) { return x[1] === 'a' && P.dono[k] === d; }).length; v = 250 * Math.pow(2, n - 1); }
    else if (c[1] === 's') { var m = R.CASAS.filter(function (x, k) { return x[1] === 's' && P.dono[k] === d; }).length; v = (soma || 7) * (m === 2 ? 100 : 40); }
    return R.reta(P) ? v * 2 : v;
  };
  R.patrimonio = function (P, j) {
    var t = j.din; R.CASAS.forEach(function (c, i) { if (P.dono[i] === j.u) t += c[3] + (P.casas[i] || 0) * R.GRUPOS[c[2]][2]; }); return t;
  };
  function paga(P, j, v, para) {                      // tira dinheiro; se faltar, vende casas pela metade; se ainda faltar, fale
    j.din -= v; if (para) para.din += v;
    if (j.din >= 0) return;
    R.CASAS.forEach(function (c, i) { while (j.din < 0 && P.dono[i] === j.u && P.casas[i]) { P.casas[i]--; j.din += R.GRUPOS[c[2]][2] / 2; } });
    R.CASAS.forEach(function (c, i) { if (j.din < 0 && P.dono[i] === j.u) { j.din += Math.round(c[3] / 2); delete P.dono[i]; } });
    if (j.din < 0) { if (para) para.din += j.din; j.din = 0; j.fora = true; R.CASAS.forEach(function (c, i) { if (P.dono[i] === j.u) { delete P.dono[i]; delete P.casas[i]; } }); P.msg += ' ' + j.nm + ' faliu e saiu do jogo.'; }
  }
  // jogar os dados: devolve a lista de casas pelas quais o peão passa (a TV anima e depois chama R.chega)
  R.rola = function (P, u, d1, d2) {
    var j = R.atual(P); if (P.f !== 'rolar' || j.u !== u) return null;
    d1 = d1 || 1 + Math.floor(Math.random() * 6); d2 = d2 || 1 + Math.floor(Math.random() * 6); P.dados = [d1, d2]; P.n++;
    var dupla = d1 === d2;
    if (j.preso) {                                       // preso: sai com dupla ou paga a fiança na terceira tentativa
      if (dupla) { j.preso = 0; P.msg = j.nm + ' tirou dupla e saiu da Delegacia.'; dupla = false; }
      else if (j.preso >= 3) { paga(P, j, FIANCA); j.preso = 0; P.msg = j.nm + ' pagou R$ ' + FIANCA + ' de fiança.'; }
      else { j.preso++; P.msg = j.nm + ' continua preso.'; P.f = 'fim'; return []; }
    }
    P.duplas = dupla ? P.duplas + 1 : 0;
    if (P.duplas >= 3) { prende(P, j); P.msg = 'Três duplas seguidas! ' + j.nm + ' foi para a Delegacia.'; return []; }
    var cam = []; for (var k = 1; k <= d1 + d2; k++) cam.push((j.pos + k) % 32);
    P.f = 'anda'; P.ult = { u: u, cam: cam }; return cam;
  };
  function prende(P, j) { j.pos = 8; j.preso = 1; P.duplas = 0; P.f = 'fim'; }
  function move(P, j, alvo) { if (alvo < j.pos) { j.din += SALARIO; P.msg += ' Passou pela Partida: + R$ ' + SALARIO + '.'; } j.pos = alvo; }
  // o peão chegou: aplica a casa
  R.chega = function (P) {
    var j = R.atual(P), cam = P.ult ? P.ult.cam : []; if (P.f !== 'anda') return;
    var de = j.pos; j.pos = cam.length ? cam[cam.length - 1] : j.pos; P.msg = '';
    if (cam.length && j.pos < de) { j.din += SALARIO; P.msg = 'Passou pela Partida: + R$ ' + SALARIO + '. '; }
    cai(P, j);
  };
  function cai(P, j) {
    var i = j.pos, c = R.CASAS[i], d = P.dono[i], soma = P.dados[0] + P.dados[1];
    P.f = 'fim'; P.oferta = null; P.carta = null;
    if (c[1] === 'p' || c[1] === 'a' || c[1] === 's') {
      if (!d) { if (j.din >= c[3]) { P.f = 'compra'; P.oferta = i; P.msg += c[0] + ' está à venda por R$ ' + fmt(c[3]) + '.'; } else P.msg += c[0] + ' está à venda, mas falta dinheiro.'; }
      else if (d !== j.u) { var dono = R.j(P, d), v = R.aluguel(P, i, soma); paga(P, j, v, dono); P.msg += j.nm + ' pagou R$ ' + fmt(v) + ' a ' + dono.nm + ' em ' + c[0] + '.'; }
      else P.msg += j.nm + ' está em casa: ' + c[0] + '.';
    } else if (c[1] === 'i') { paga(P, j, c[3]); P.msg += c[0] + ': pague R$ ' + fmt(c[3]) + '.'; }
    else if (c[1] === 'n') {
      var k = R.NOTICIAS[Math.floor(Math.random() * R.NOTICIAS.length)]; P.carta = k[0]; P.msg += 'Notícia: ' + k[0];
      if (k[1] === 'din') { if (k[2] > 0) j.din += k[2]; else paga(P, j, -k[2]); }
      else if (k[1] === 'todos') P.js.forEach(function (o) { if (o !== j && !o.fora) paga(P, o, k[2], j); });
      else if (k[1] === 'preso') prende(P, j);
      else if (k[1] === 'vai') { move(P, j, k[2]); if (k[2] !== 0 && k[2] !== 16) return cai(P, j); }
    } else if (c[1] === 'x') { var s = R.SURPRESAS[Math.floor(Math.random() * R.SURPRESAS.length)]; P.carta = s[0]; P.msg += 'Surpresa: ' + s[0]; if (s[1] > 0) j.din += s[1]; else paga(P, j, -s[1]); }
    else if (i === 24) { prende(P, j); P.msg += j.nm + ' foi para a Delegacia.'; }
    else if (i === 16) P.msg += 'Feriado Nacional: descanse um pouco.';
    if (j.fora) P.f = 'fim';
  }
  R.compra = function (P, u, sim) {
    var j = R.atual(P), i = P.oferta; if (P.f !== 'compra' || j.u !== u) return false;
    if (sim && j.din >= R.CASAS[i][3]) { j.din -= R.CASAS[i][3]; P.dono[i] = u; P.msg = j.nm + ' comprou ' + R.CASAS[i][0] + '!'; } else P.msg = j.nm + ' não comprou ' + R.CASAS[i][0] + '.';
    P.f = 'fim'; P.oferta = null; P.n++; return true;
  };
  R.podeConstruir = function (P, u, i) { var c = R.CASAS[i]; return c && c[1] === 'p' && P.dono[i] === u && R.completo(P, u, c[2]) && (P.casas[i] || 0) < 5 && R.j(P, u).din >= R.GRUPOS[c[2]][2]; };
  R.constroi = function (P, u, i) {
    if (R.atual(P).u !== u || (P.f !== 'rolar' && P.f !== 'fim') || !R.podeConstruir(P, u, i)) return false;
    var j = R.j(P, u), c = R.CASAS[i]; j.din -= R.GRUPOS[c[2]][2]; P.casas[i] = (P.casas[i] || 0) + 1; P.msg = j.nm + (P.casas[i] === 5 ? ' ergueu um hotel em ' : ' construiu em ') + c[0] + '.'; P.n++; return true;
  };
  // passa a vez (com dupla, joga de novo)
  R.passa = function (P, u) {
    var j = R.atual(P); if (P.f !== 'fim' || j.u !== u) return false;
    if (P.duplas && !j.preso && !j.fora) { P.f = 'rolar'; P.msg = j.nm + ' tirou dupla e joga de novo.'; P.n++; return true; }
    P.duplas = 0; var vivos = P.js.filter(function (x) { return !x.fora; });
    if (vivos.length < 2) return R.encerra(P), true;
    do { P.vez = (P.vez + 1) % P.js.length; } while (P.js[P.vez].fora);
    P.f = 'rolar'; P.msg = 'Vez de ' + P.js[P.vez].nm + '.'; P.n++; return true;
  };
  R.encerra = function (P) {
    var lista = P.js.map(function (j) { return { u: j.u, nm: j.nm, cor: j.cor, total: j.fora ? -1 : R.patrimonio(P, j) }; }).sort(function (a, b) { return b.total - a.total; });
    P.f = 'acabou'; P.fim = lista; P.msg = lista[0].nm + ' é o magnata do Brasil!'; P.n++;
  };
  function fmt(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  R.fmt = fmt;
  if (typeof module !== 'undefined') module.exports = R; else G.REGRAS = R;
})(typeof window !== 'undefined' ? window : this);
