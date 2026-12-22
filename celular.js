// Celular do Brasil em Jogo: entrar com nome e cor, jogar os dados, comprar, construir e passar a vez.
(function () {
  var $ = function (i) { return document.getElementById(i); }, app = $('app'), par = new URLSearchParams(location.search), cod = String(par.get('sala') || '').toUpperCase(), R = window.REGRAS;
  if (!/^G[A-Z0-9]{4}$/.test(cod)) { location.replace('../entrar/'); return; }
  var v = null, tela = '', troca = false, era = '', cor = null;
  try { cor = localStorage.getItem('bj_cor'); } catch (e) { }
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }, rs = function (n) { return 'R$ ' + R.fmt(n); };
  var C = Rede.Celular({ view: function (x) { v = x; if (troca && v.e === 'sala') return; troca = false; cor = v.cor; mostra(); }, rede: function (t) { if ($('rede')) $('rede').textContent = t; }, fora: function (t) { entrada(t); } });
  C.banco().then(function (db) { Sessao.segue(db, cod); }, function () { });
  function vibra(x) { try { navigator.vibrate && navigator.vibrate(x); } catch (e) { } }
  function acorda() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () { }); } catch (e) { } } document.addEventListener('visibilitychange', function () { if (!document.hidden) acorda(); });

  function entrada(erro) {
    tela = ''; var ocup = v ? v.ocup || [] : []; if (!cor || ocup.indexOf(cor) >= 0) cor = R.CORES.map(function (c) { return c[1]; }).filter(function (c) { return ocup.indexOf(c) < 0; })[0];
    app.innerHTML = '<form id="f"><h1>Brasil em Jogo</h1><label for="nome">Seu nome</label><input id="nome" maxlength="14" autocomplete="off" value="' + esc(Sessao.nome()) + '"><p class="rot">Cor do seu peão</p><div class="cores">' + R.CORES.map(function (c) { return '<button type="button" data-cor="' + c[1] + '" aria-label="' + c[0] + '" aria-pressed="' + (c[1] === cor) + '" style="background:' + c[1] + '"' + (ocup.indexOf(c[1]) >= 0 ? ' disabled' : '') + '></button>'; }).join('') + '</div><button class="vai">Entrar</button><p class="er" role="alert">' + esc(erro || '') + '</p></form>';
    $('f').onclick = function (e) { var x = e.target.closest('[data-cor]'); if (!x) return; cor = x.dataset.cor; [].forEach.call(document.querySelectorAll('[data-cor]'), function (y) { y.setAttribute('aria-pressed', y === x); }); };
    $('f').onsubmit = function (e) {
      e.preventDefault(); var n = Sessao.limpaNome($('nome').value), bt = document.querySelector('.vai'), er = document.querySelector('.er'); if (!n) { er.textContent = 'Digite seu nome.'; return $('nome').focus(); }
      Sessao.nome(n); try { localStorage.setItem('bj_cor', cor); } catch (x) { } bt.disabled = true; er.textContent = ''; acorda(); troca = false;
      C.entra(cod, cor, n).then(function () { Sessao.lembra(cod); }, function (x) { if (er) { er.textContent = x.message; bt.disabled = false; } });
    };
  }
  function topo() { return '<div class="cart"><div class="topo"><i style="background:' + v.cor + '"></i><div><b>' + rs(v.din) + '</b><small>Patrimônio ' + rs(v.pat) + ' · faltam ' + Math.ceil((v.resta || 0) / 60000) + ' min</small></div></div><p class="status" role="status">' + esc(v.msg || '') + '</p><p id="rede" role="status"></p></div>'; }
  function mostra() {
    var h, chave = v.e + v.n + v.minha;
    if (chave !== era) { era = chave; if (v.minha && v.f === 'rolar') vibra([60, 60, 60]); }
    if (v.e === 'sala') {
      h = '<h1>' + (v.adm ? 'Você comanda a partida' : 'Você entrou!') + '</h1><div class="gente">' + v.js.map(function (j) { return '<span><i style="background:' + j.cor + '"></i>' + (j.bot ? '🤖 ' : '') + esc(j.nm) + '</span>'; }).join('') + '</div><p id="rede" role="status"></p>';
      h += '<p class="rot">Cor do seu peão</p><div class="cores">' + R.CORES.map(function (c) { return '<button type="button" data-a="cor" data-v="' + c[1] + '" aria-label="' + c[0] + '" aria-pressed="' + (c[1] === v.cor) + '" style="background:' + c[1] + '"' + (v.ocup.indexOf(c[1]) >= 0 ? ' disabled' : '') + '></button>'; }).join('') + '</div>';
      if (v.adm) h += '<p class="rot">Tempo da partida</p><div class="modos" role="group" aria-label="Tempo da partida">' + [30, 45, 60, 90].map(function (m) { return '<button data-a="min" data-v="' + m + '" aria-pressed="' + (v.min === m) + '">' + m + ' min</button>'; }).join('') + '</div><p class="rot">Robôs na mesa</p><div class="modos" style="grid-template-columns:1fr 1fr"><button data-a="bot" data-v="mais"' + (v.js.length >= 6 ? ' disabled' : '') + '>+ Robô</button><button data-a="bot" data-v="menos"' + (v.js.some(function (j) { return j.bot; }) ? '' : ' disabled') + '>− Robô</button></div><button class="leve" data-a="vis" aria-pressed="' + (v.vis ? 'true' : 'false') + '">Foto do lugar na TV: ' + (v.vis ? 'sim' : 'não') + '</button><button data-a="comeca"' + (v.js.length < 2 ? ' disabled' : '') + '>' + (v.js.length < 2 ? 'Precisa de 2 jogadores (ou ponha um robô)' : 'Começar a partida') + '</button><button class="leve" data-a="menu">Voltar ao menu na TV</button>';
      else h += '<p class="status">' + esc(v.quem) + ' começa a partida. Olhe para a TV.</p>';
      h += '<button class="leve" data-a="troca">Trocar nome</button>';
    } else if (v.e === 'fim' || v.fim) {
      h = '<h1>' + esc(v.fim ? v.fim[0].nm : '') + ' venceu!</h1><div class="cart"><ol class="lista rank">' + (v.fim || []).map(function (x, k) { return '<li>' + (k + 1) + 'º <i style="background:' + x.cor + '"></i><b>' + esc(x.nm) + '</b>' + (x.total < 0 ? 'faliu' : rs(x.total)) + '</li>'; }).join('') + '</ol></div>' + (v.adm ? '<button data-a="sala">Nova partida</button><button class="leve" data-a="menu">Voltar ao menu na TV</button>' : '');
    } else if (!v.joga) {
      h = '<h1>Partida em andamento</h1><p class="status">Você entra na próxima. Vez de ' + esc(v.vez) + '.</p>';
    } else {
      h = topo() + blocoTrocas();
      if (v.fora) h += '<div class="cart"><p class="vez">Você faliu e saiu desta partida.</p></div>';
      else if (!v.minha) h += '<div class="cart"><p class="vez">Vez de ' + esc(v.vez) + '</p><p class="status">Olhe para a TV.</p></div>';
      else if (v.f === 'rolar') h += '<button class="dado" data-a="rola">' + (v.preso ? 'Tentar sair da Delegacia' : v.duplas ? 'Jogar de novo (dupla!)' : 'Jogar os dados') + '</button>';
      else if (v.f === 'compra' && v.oferta) h += '<div class="cart oferta" style="--c:' + v.oferta.cor + '">' + (window.CARTAS && window.CARTAS[v.oferta.i] ? '<img class="fcarta" alt="" src="cartas/' + window.CARTAS[v.oferta.i] + '.webp">' : '') + '<h2>' + esc(v.oferta.nm) + '</h2><p>' + rs(v.oferta.preco) + '</p><button data-a="compra" data-v="sim">Comprar</button><button class="nao" data-a="compra" data-v="nao">Não comprar</button></div>';
      else if (v.f === 'fim') h += '<button data-a="passa">' + (v.duplas ? 'Jogar de novo' : 'Passar a vez') + '</button>';
      else h += '<div class="cart"><p class="vez">Andando…</p></div>';
      if (v.props && v.props.length) h += '<div class="rotl"><p class="rot">Seus lugares</p>' + seletorOrdem() + '</div><div class="cart"><ul class="lista">' + ordena(v.props.slice(), function (p) { return p.i; }).map(function (p) { return '<li><em style="background:' + p.cor + '"></em><span data-carta="' + p.i + '" role="button" tabindex="0">' + esc(p.nm) + '<small>' + (p.h === 5 ? 'hotel' : p.h ? p.h + (p.h > 1 ? ' casas' : ' casa') : 'sem construção') + ' · aluguel ' + rs(p.alug) + '</small></span>' + (p.pode && v.minha && (v.f === 'rolar' || v.f === 'fim') ? '<button data-a="constroi" data-v="' + p.i + '">Construir ' + rs(p.custo) + '</button>' : '') + '</li>'; }).join('') + '</ul></div>';
      else h += '<p class="status">Você ainda não tem lugares. Compre quando parar num que esteja à venda.</p>';
      h += '<button class="leve" data-cartas="1">Ver as cartas do tabuleiro</button><button class="leve" data-jogadores="1">Jogadores e negociação</button>';
      if (v.adm) h += '<button class="leve" data-a="vis">Foto do lugar na TV: ' + (v.vis ? 'ligada' : 'desligada') + '</button><button class="leve" data-a="encerra">Encerrar a partida agora</button>';
    }
    if (h !== tela) { var y = scrollY; tela = h; app.innerHTML = h; scrollTo(0, y); }
  }
  // ---------- ordenar por preço ou por grupo
  var ordem = 'preco';
  try { ordem = localStorage.getItem('bj_ordem') || 'preco'; } catch (e) { }
  function chave(i) { var c = R.CASAS[i], g = c[1] === 'p' ? c[2] : c[1] === 'a' ? 50 : 99; return ordem === 'grupo' ? [g, c[3] || 0, i] : [c[3] || 0, g, i]; }
  function ordena(L, f) { return L.sort(function (a, b) { var x = chave(f ? f(a) : a), y = chave(f ? f(b) : b); for (var k = 0; k < 3; k++) if (x[k] !== y[k]) return x[k] - y[k]; return 0; }); }
  function seletorOrdem() { return '<div class="ordem" role="group" aria-label="Ordenar"><button data-ordem="preco" aria-pressed="' + (ordem === 'preco') + '">Preço</button><button data-ordem="grupo" aria-pressed="' + (ordem === 'grupo') + '">Grupo</button></div>'; }
  function poeOrdem(o) { ordem = o; try { localStorage.setItem('bj_ordem', o); } catch (e) { } tela = ''; if (v) mostra(); var m = document.getElementById('modal'); if (m && m.refaz) m.refaz(); }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-ordem]'); if (b) poeOrdem(b.dataset.ordem); });
  function corCasa(i) { var c = R.CASAS[i]; return c[1] === 'p' ? R.GRUPOS[c[2]][1] : '#6b7280'; }
  function nomeJ(u) { var j = (v.jog || []).filter(function (x) { return x.u === u; })[0]; return j ? j.nm : '?'; }
  function descreve(L, d) { var p = L.map(function (i) { return R.CASAS[i][0]; }); if (d) p.push(rs(d)); return p.length ? p.join(' + ') : 'nada'; }
  // ---------- propostas de troca na tela principal
  function blocoTrocas() {
    var T = v.trocas || [], h = ''; if (v.avisoTroca) h += '<p class="av" role="alert">' + esc(v.avisoTroca) + '</p>';
    T.forEach(function (t) {
      if (t.para === v.eu) h += '<div class="cart troca"><p class="vez">Proposta de ' + esc(t.deNm) + '</p><p class="lin2"><span>Você recebe</span><b>' + esc(descreve(t.dP, t.dD)) + '</b></p><p class="lin2"><span>Você dá</span><b>' + esc(descreve(t.pP, t.pD)) + '</b></p><div class="dois"><button data-resp="' + t.id + '" data-sim="1">Aceitar</button><button class="nao" data-resp="' + t.id + '" data-sim="0">Recusar</button></div></div>';
      else h += '<div class="cart troca"><p class="status">Sua proposta para ' + esc(t.paraNm) + ': você dá ' + esc(descreve(t.dP, t.dD)) + ' e pede ' + esc(descreve(t.pP, t.pD)) + '. Aguardando resposta…</p><button class="leve" data-cancela="' + t.id + '">Cancelar proposta</button></div>';
    });
    return h;
  }
  document.addEventListener('click', function (e) {
    var r = e.target.closest('[data-resp]'); if (r) { r.disabled = true; C.pede({ a: 'resposta', id: r.dataset.resp, sim: r.dataset.sim === '1' }); return; }
    var c = e.target.closest('[data-cancela]'); if (c) { c.disabled = true; C.pede({ a: 'cancela', id: c.dataset.cancela }); return; }
    if (e.target.closest('[data-jogadores]')) abreJogadores();
  });
  // ---------- modal genérico que se redesenha (ordem, abas, seleção)
  function modal(rotulo, desenha) { fecha(); var m = document.createElement('div'); m.id = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', rotulo); m.refaz = function () { var y = m.firstChild ? m.firstChild.scrollTop : 0; m.innerHTML = desenha(); if (m.firstChild) m.firstChild.scrollTop = y; }; m.refaz(); document.body.appendChild(m); m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-fecha]')) fecha(); }); return m; }
  function mini(i, extra) { var c = R.CASAS[i], d = v && v.donos && v.donos[i], f = window.CARTAS && window.CARTAS[i]; return '<button class="mini' + (extra || '') + '" data-carta="' + i + '" style="--c:' + corCasa(i) + '">' + (f ? '<img alt="" loading="lazy" src="cartas/' + f + '.webp">' : '<span class="semfoto"></span>') + '<b>' + esc(c[0]) + '<small>' + rs(c[3]) + '</small></b>' + (d ? '<em style="background:' + d[1] + '"></em>' : '') + '</button>'; }
  function vendaveis() { return R.CASAS.map(function (c, i) { return c[3] && c[1] !== 'i' ? i : -1; }).filter(function (i) { return i >= 0; }); }
  // ---------- jogadores
  function abreJogadores() {
    modal('Jogadores', function () { return '<div class="todas"><h2>Jogadores</h2><ul class="lista jog">' + (v.jog || []).map(function (j) { var n = (v.donos || []).filter(function (d) { return d && d[4] === j.u; }).length; return '<li><i style="background:' + j.cor + '"></i><span>' + (j.bot ? '🤖 ' : '') + esc(j.nm) + (j.u === v.eu ? ' (você)' : '') + '<small>' + (j.fora ? 'faliu' : rs(j.din) + ' · ' + n + (n === 1 ? ' propriedade' : ' propriedades')) + '</small></span><button data-jog="' + j.u + '">Ver</button></li>'; }).join('') + '</ul><button data-fecha="1">Fechar</button></div>'; })
      .addEventListener('click', function (e) { var b = e.target.closest('[data-jog]'); if (b) abreJogador(b.dataset.jog); });
  }
  function abreJogador(u) {
    var m = modal('Propriedades', function () { var j = (v.jog || []).filter(function (x) { return x.u === u; })[0] || {}, L = ordena(vendaveis().filter(function (i) { var d = v.donos && v.donos[i]; return d && d[4] === u; }));
      return '<div class="todas"><h2><i class="bola" style="background:' + j.cor + '"></i>' + esc(j.nm || '') + '</h2><p class="status">' + rs(j.din || 0) + ' em dinheiro</p><div class="rotl"><p class="rot">' + L.length + (L.length === 1 ? ' propriedade' : ' propriedades') + '</p>' + seletorOrdem() + '</div><div class="grade">' + (L.map(function (i) { return mini(i); }).join('') || '<p class="status">Nenhuma ainda.</p>') + '</div>' + (u !== v.eu && !j.fora && v.joga && !v.fora && !v.fim ? '<button data-propor="' + u + '">Propor troca</button>' : '') + '<button class="leve" data-jogadores="1">Voltar</button><button data-fecha="1">Fechar</button></div>'; });
    m.addEventListener('click', function (e) { var k = e.target.closest('[data-carta]'); if (k) return abreCarta(+k.dataset.carta); var p = e.target.closest('[data-propor]'); if (p) abreTroca(p.dataset.propor); });
  }
  // ---------- montar a proposta: o que dou e o que peço (propriedades sem construção + dinheiro)
  function abreTroca(u) {
    var sel = { d: {}, p: {} }, din = { d: 0, p: 0 };
    function livres(dono) { return ordena(vendaveis().filter(function (i) { var d = v.donos && v.donos[i]; return d && d[4] === dono && !d[2]; })); }
    function chip(i, lado) { var c = R.CASAS[i]; return '<button class="chip" data-sel="' + lado + i + '" aria-pressed="' + !!sel[lado][i] + '" style="--c:' + corCasa(i) + '"><i></i>' + esc(c[0]) + '<small>' + rs(c[3]) + '</small></button>'; }
    var m = modal('Propor troca', function () { var outro = (v.jog || []).filter(function (x) { return x.u === u; })[0] || {}, eu = (v.jog || []).filter(function (x) { return x.u === v.eu; })[0] || {};
      var dL = livres(v.eu), pL = livres(u);
      return '<div class="todas troca"><h2>Troca com ' + esc(outro.nm || '') + '</h2><div class="rotl"><p class="rot">Ordenar</p>' + seletorOrdem() + '</div>' +
        '<p class="rot">Você dá</p><div class="chips">' + (dL.map(function (i) { return chip(i, 'd'); }).join('') || '<p class="status">Você não tem propriedades livres (sem construção).</p>') + '</div><label class="din">+ dinheiro (você tem ' + rs(eu.din || 0) + ')<input type="number" inputmode="numeric" min="0" step="100" max="' + (eu.din || 0) + '" data-din="d" value="' + (din.d || '') + '" placeholder="0"></label>' +
        '<p class="rot">Você pede</p><div class="chips">' + (pL.map(function (i) { return chip(i, 'p'); }).join('') || '<p class="status">' + esc(outro.nm || '') + ' não tem propriedades livres.</p>') + '</div><label class="din">+ dinheiro (' + esc(outro.nm || '') + ' tem ' + rs(outro.din || 0) + ')<input type="number" inputmode="numeric" min="0" step="100" max="' + (outro.din || 0) + '" data-din="p" value="' + (din.p || '') + '" placeholder="0"></label>' +
        '<p class="resumo">Você dá: <b>' + esc(descreve(Object.keys(sel.d).map(Number), din.d)) + '</b><br>Você recebe: <b>' + esc(descreve(Object.keys(sel.p).map(Number), din.p)) + '</b></p>' +
        '<button data-enviar="1"' + (Object.keys(sel.d).length + Object.keys(sel.p).length + din.d + din.p ? '' : ' disabled') + '>Enviar proposta</button><button class="leve" data-jog2="' + u + '">Voltar</button><button data-fecha="1">Fechar</button></div>'; });
    m.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sel]'); if (b) { var lado = b.dataset.sel[0], i = +b.dataset.sel.slice(1); if (sel[lado][i]) delete sel[lado][i]; else sel[lado][i] = 1; return m.refaz(); }
      if (e.target.closest('[data-jog2]')) return abreJogador(u);
      if (e.target.closest('[data-enviar]')) { C.pede({ a: 'troca', para: u, dP: Object.keys(sel.d).map(Number), pP: Object.keys(sel.p).map(Number), dD: din.d, pD: din.p }); fecha(); }
    });
    m.addEventListener('change', function (e) { var t = e.target.closest('[data-din]'); if (!t) return; din[t.dataset.din] = Math.max(0, Math.min(+t.max || 0, Math.round(+t.value || 0))); m.refaz(); });
  }
  // cartas: a foto do lugar em 3D, preço, dono e aluguel
  function fecha() { var m = document.getElementById('modal'); if (m) m.remove(); }
  function abreCarta(i) {
    fecha(); var c = R.CASAS[i], d = v && v.donos && v.donos[i], cor = c[1] === 'p' ? R.GRUPOS[c[2]][1] : '#6b7280', f = window.CARTAS && window.CARTAS[i];
    var m = document.createElement('div'); m.id = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', c[0]);
    m.innerHTML = '<div class="carta" style="--c:' + cor + '">' + (f ? '<img alt="' + esc(c[0]) + ' em 3D" src="cartas/' + f + '.webp">' : '<div class="semfoto"></div>') + '<div class="cin"><small>' + (c[1] === 'p' ? esc(R.GRUPOS[c[2]][0]) : c[1] === 'a' ? 'Aeroporto' : 'Casa especial') + '</small><h2>' + esc(c[0]) + '</h2>' + (c[3] ? '<p class="lin"><span>Preço</span><b>' + rs(c[3]) + '</b></p>' : '') + (c[1] === 'p' ? '<p class="lin"><span>Casa / hotel</span><b>' + rs(R.GRUPOS[c[2]][2]) + '</b></p>' : '') + '<p class="lin"><span>Dono</span><b>' + (d ? '<i style="background:' + d[1] + '"></i>' + esc(d[0]) : 'à venda') + '</b></p>' + (d ? '<p class="lin"><span>Aluguel agora</span><b>' + rs(d[3]) + '</b></p>' + (d[2] ? '<p class="lin"><span>Construções</span><b>' + (d[2] === 5 ? 'hotel' : d[2] + (d[2] > 1 ? ' casas' : ' casa')) + '</b></p>' : '') : '') + '<button data-fecha="1">Fechar</button></div></div>';
    document.body.appendChild(m); m.querySelector('[data-fecha]').focus();
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('[data-fecha]')) fecha(); });
  }
  var aba = 'venda';
  function abreTodas() {
    var m = modal('Cartas do tabuleiro', function () { var L = ordena(vendaveis().filter(function (i) { var d = v && v.donos && v.donos[i]; return aba === 'todas' ? true : aba === 'venda' ? !d : d && d[4] === v.eu; }));
      return '<div class="todas"><h2>Cartas do tabuleiro</h2><div class="abas" role="tablist">' + [['venda', 'À venda'], ['minhas', 'Minhas'], ['todas', 'Todas']].map(function (a) { return '<button role="tab" data-aba="' + a[0] + '" aria-selected="' + (aba === a[0]) + '">' + a[1] + '</button>'; }).join('') + '</div><div class="rotl"><p class="rot">' + L.length + ' cartas</p>' + seletorOrdem() + '</div><div class="grade">' + (L.map(function (i) { return mini(i); }).join('') || '<p class="status">Nenhuma carta aqui.</p>') + '</div><button data-fecha="1">Fechar</button></div>'; });
    m.addEventListener('click', function (e) { var a = e.target.closest('[data-aba]'); if (a) { aba = a.dataset.aba; return m.refaz(); } var k = e.target.closest('[data-carta]'); if (k) abreCarta(+k.dataset.carta); });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecha(); });
  app.addEventListener('click', function (e) {
    var k = e.target.closest('[data-carta]'); if (k) return abreCarta(+k.dataset.carta);
    if (e.target.closest('[data-cartas]')) return abreTodas();
    var a = e.target.closest('[data-a]'); if (!a || a.disabled) return; var t = a.dataset.a;
    if (t === 'troca') { troca = true; return entrada(); } if (t === 'encerra' && !confirm('Encerrar a partida agora? Ganha quem tiver mais patrimônio.')) return;
    if (t === 'rola' || t === 'compra' || t === 'passa' || t === 'constroi') a.disabled = true;
    C.pede({ a: t, v: a.dataset.v, n: v && v.n });
  });
  if (Sessao.conhece(cod) && cor) { C.entra(cod, cor, Sessao.nome()).then(function () { }, function (x) { entrada(x.message); }); app.innerHTML = '<h1>Entrando…</h1>'; } else entrada();
})();
