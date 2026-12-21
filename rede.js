// Ligação pelo Firebase (o mesmo dos outros jogos). Os celulares escrevem em inbox; a TV escreve em views/<quem> só o que aquela pessoa pode ver.
(function (G) {
  var aba = new URLSearchParams(location.search).has('aba');
  function banco() {
    if (G.__bancoTeste) return G.__bancoTeste(); var fb = G.firebase; if (!fb) return Promise.reject(new Error('Sem internet para abrir a sala.'));
    var app = fb.initializeApp(G.FIREBASE_CONFIG, aba ? 'aba' : '[DEFAULT]'), auth = fb.auth(app), db = fb.database(app), P = fb.auth.Auth.Persistence;
    return auth.setPersistence(aba ? P.SESSION : P.LOCAL).catch(function () { }).then(function () { return new Promise(function (r) { var u = auth.onAuthStateChanged(function (x) { u(); r(x); }); }); })
      .then(function (u) { return u || auth.signInAnonymously().then(function (c) { return c.user; }); }).then(function (u) {
        var ref = function (p) { return db.ref(p); }, ouve = function (ev, f) { return function (p, cb) { var r = ref(p), h = r.on(ev, function (s) { f(cb, s); }, function (e) { console.warn('[sala]', p, e && e.message); }); return function () { r.off(ev, h); }; }; };
        return { uid: u.uid, TS: fb.database.ServerValue.TIMESTAMP, set: function (p, v) { return ref(p).set(v); }, update: function (p, v) { return ref(p).update(v); }, push: function (p, v) { return ref(p).push(v); }, remove: function (p) { return ref(p).remove(); }, get: function (p) { return ref(p).get().then(function (s) { return s.val(); }); },
          onValue: ouve('value', function (cb, s) { cb(s.val()); }), onChildAdded: ouve('child_added', function (cb, s) { cb(s.key, s.val()); }), onChildRemoved: ouve('child_removed', function (cb, s) { cb(s.key); }),
          onDisconnectRemove: function (p) { return ref(p).onDisconnect().remove(); }, onDisconnectUpdate: function (p, v) { return ref(p).onDisconnect().update(v); }, onConnected: function (cb) { return ouve('value', function (c, s) { c(s.val() === true); })('.info/connected', cb); } };
      });
  }
  function le(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  // f = { sala(cod), msg(uid, corpo), presenca(uid, sim) }
  function TV(f) {
    var T = { cod: null }, db, base, ult = {};
    T.envia = function (uid, v, forca) { var s = JSON.stringify(v); if (!forca && ult[uid] === s) return; ult[uid] = s; var o = {}; o[uid + '/s'] = s; Promise.resolve(db.update(base + '/views', o)).catch(function () { ult[uid] = ''; }); };
    T.fecha = function () { G.Sessao.fecha(); if (!base) return Promise.resolve(); return Promise.race([Promise.resolve(db.remove(base)).catch(function () { }), new Promise(function (ok) { setTimeout(ok, 900); })]); };
    T.abre = function () {
      return banco().then(function (x) { db = x; return G.Sessao.abre(db, 'G'); }).then(function (c) {
        T.cod = c; base = 'salas/' + c; f.sala(c);
        db.onChildAdded(base + '/inbox', function (k, m) { db.remove(base + '/inbox/' + k); var b = m && m.uid && le(m.corpo); if (b && b.jogo === 'brasil') f.msg(m.uid, b); });
        db.onChildAdded(base + '/presenca', function (u) { f.presenca(u, true); }); db.onChildRemoved(base + '/presenca', function (u) { f.presenca(u, false); });
        db.onConnected(function (on) { if (on) { db.onDisconnectUpdate(base + '/host', { online: false }); db.update(base + '/host', { online: true }); } });
      });
    };
    return T;
  }
  // f = { view(v), rede(texto), fora(texto) }
  function Celular(f) {
    var C = {}, db, cod, eu = null, pronto = null, ok, nao, criado, dentro = false;
    function pede(tipo, b) { b.jogo = 'brasil'; var m = { uid: db.uid, tipo: tipo, corpo: JSON.stringify(b) }; if (tipo === 'join') m.req = b.req; return Promise.resolve(db.push('salas/' + cod + '/inbox', m)).catch(function () { f.rede('Sem internet'); }); }
    function chama() { eu.req = Math.random().toString(36).slice(2, 10); return pede('join', { a: 'entra', b: eu.b, nm: eu.nm, req: eu.req }); }
    C.banco = function () { return pronto = pronto || banco().then(function (x) { return db = x; }, function (e) { pronto = null; throw e; }); };
    C.pede = function (b) { return pede('action', b); };
    C.entra = function (c, b, nm) {
      return C.banco().then(function () { return Promise.resolve(db.get('salas/' + c + '/host')).catch(function () { return null; }); }).then(function (h) {
        if (!h || h.online === false) throw new Error('Sala ' + c.slice(1) + ' não encontrada. Confira o código na TV.');
        var liga = !eu; cod = c; eu = { b: b, nm: nm }; criado = h.criado;
        return new Promise(function (a, r) {
          var t = setTimeout(function () { r(new Error('A TV não respondeu. A página está aberta nela?')); }, 12000); ok = function () { clearTimeout(t); dentro = true; a(); }; nao = function (m) { clearTimeout(t); r(new Error(m)); };
          if (liga) {
            db.onValue('salas/' + cod + '/views/' + db.uid + '/s', function (s) { var v = le(s); if (!v || v.req !== eu.req) return; if (v.erro) { if (dentro) { dentro = false; f.fora(v.erro); } else nao(v.erro); return; } ok(); f.view(v); });
            db.onValue('salas/' + cod + '/host', function (h) { if (!h || !dentro) return; f.rede(h.online === false ? 'A TV está desconectada' : ''); if (h.criado !== criado && h.online !== false) { criado = h.criado; chama(); } });
            db.onConnected(function (on) { if (on) { var p = 'salas/' + cod + '/presenca/' + db.uid; db.onDisconnectRemove(p); db.set(p, true); f.rede(''); if (dentro) chama(); } else f.rede('Sem internet. Tentando voltar…'); });
          }
          chama();
        });
      });
    };
    return C;
  }
  G.Rede = { TV: TV, Celular: Celular };
})(window);
