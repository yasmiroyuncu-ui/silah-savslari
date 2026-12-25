(function () {
  var MAX_OYUNCU = 8;
  var PREFIX = 'blokstrike4v4-';
  var KOD_HARF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ];

  var peer = null;
  var hostConn = null;
  var clientConns = {};
  var mode = 'none';
  var roomCode = '';
  var localId = 'local';
  var pingTimer = null;
  var stateTimer = null;
  var currentPing = 0;
  var cb = {};

  function kodUret() {
    var out = '';
    for (var i = 0; i < 5; i++) out += KOD_HARF.charAt(Math.floor(Math.random() * KOD_HARF.length));
    return out;
  }

  function kopyala(metin, sonucCb) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(metin).then(function () {
        if (sonucCb) sonucCb(true);
      }).catch(function () { yedekKopyala(metin, sonucCb); });
    } else yedekKopyala(metin, sonucCb);
  }

  function yedekKopyala(metin, sonucCb) {
    try {
      var ta = document.createElement('textarea');
      ta.value = metin;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (sonucCb) sonucCb(ok);
    } catch (e) { if (sonucCb) sonucCb(false); }
  }

  function peerHataMesaji(err) {
    var t = err && err.type ? err.type : '';
    if (t === 'peer-unavailable') return 'Oda bulunamadı. Kodu kontrol et.';
    if (t === 'unavailable-id') return 'Bu oda kodu zaten kullanımda.';
    if (t === 'network' || t === 'server-error' || t === 'socket-error') {
      return 'PeerJS sunucusuna bağlanılamadı. İnterneti kontrol et.';
    }
    return 'Bağlantı hatası: ' + (err && err.message ? err.message : t || 'bilinmeyen');
  }

  function gonder(conn, veri) {
    if (conn && conn.open) { try { conn.send(veri); } catch (e) {} }
  }

  function herkeseGonder(veri, haricId) {
    var ids = Object.keys(clientConns);
    for (var i = 0; i < ids.length; i++) {
      if (ids[i] !== haricId) gonder(clientConns[ids[i]], veri);
    }
  }

  function kapat() {
    if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
    if (stateTimer) { clearInterval(stateTimer); stateTimer = null; }
    if (hostConn) { try { hostConn.close(); } catch (e) {} hostConn = null; }
    var ids = Object.keys(clientConns);
    for (var i = 0; i < ids.length; i++) { try { clientConns[ids[i]].close(); } catch (e) {} }
    clientConns = {};
    if (peer) { try { peer.destroy(); } catch (e) {} peer = null; }
    mode = 'none'; roomCode = ''; currentPing = 0;
  }

  function bagla(handlers) { cb = handlers || {}; }

  function soloBaslat(name, gameMode) {
    kapat();
    mode = 'solo'; localId = 'solo'; roomCode = ''; currentPing = 0;
    if (cb.onStartSolo) cb.onStartSolo(localId, name, gameMode);
  }

  function odaKur(name, deneme) {
    kapat();
    if (typeof Peer === 'undefined') {
      if (cb.onError) cb.onError('PeerJS yüklenemedi. İnternet bağlantısını kontrol et.');
      return;
    }
    var denemeSayisi = deneme || 0;
    var kod = kodUret();
    var p;
    try { p = new Peer(PREFIX + kod, { config: { iceServers: ICE_SERVERS } }); }
    catch (e) { if (cb.onError) cb.onError('Oda oluşturulamadı.'); return; }
    peer = p; mode = 'host'; roomCode = kod;

    p.on('open', function (id) {
      localId = id; currentPing = 0;
      if (cb.onHostReady) cb.onHostReady(id, kod, name);
      stateTimer = setInterval(function () {
        if (mode === 'host' && cb.getStateSnapshot) {
          var snap = cb.getStateSnapshot();
          if (snap) herkeseGonder(snap);
        }
      }, 50);
    });

    p.on('connection', function (conn) {
      conn.on('data', function (msg) {
        if (!msg || typeof msg !== 'object') return;
        hostMesajIsle(conn, msg);
      });
      var clean = function () {
        if (clientConns[conn.peer]) {
          delete clientConns[conn.peer];
          if (cb.onClientLeft) cb.onClientLeft(conn.peer);
          herkeseGonder({ t: 'pLeave', id: conn.peer });
        }
      };
      conn.on('close', clean);
      conn.on('error', clean);
    });

    p.on('error', function (err) {
      if (err && err.type === 'unavailable-id' && denemeSayisi < 2) { odaKur(name, denemeSayisi + 1); return; }
      if (mode === 'host' && cb.onError) cb.onError(peerHataMesaji(err));
    });
  }

  function hostMesajIsle(conn, msg) {
    var id = conn.peer;
    if (msg.t === 'join') {
      if (clientConns[id]) return;
      var mevcutSayi = cb.getPlayerCount ? cb.getPlayerCount() : 1;
      if (mevcutSayi >= MAX_OYUNCU) {
        gonder(conn, { t: 'full', msg: 'Oda dolu (8/8)' });
        setTimeout(function () { try { conn.close(); } catch (e) {} }, 150);
        return;
      }
      clientConns[id] = conn;
      var info = cb.onClientJoin ? cb.onClientJoin(id, msg.name) : null;
      if (!info) {
        delete clientConns[id];
        gonder(conn, { t: 'full', msg: 'Oda dolu (8/8)' });
        return;
      }
      gonder(conn, info);
      herkeseGonder({ t: 'pJoin', player: info.player }, id);
    } else if (msg.t === 'switchTeam') {
      if (cb.onClientSwitchTeam) cb.onClientSwitchTeam(id);
    } else if (msg.t === 'respawnReq') {
      if (cb.onClientRespawnReq) cb.onClientRespawnReq(id);
    } else if (msg.t === 'pos') {
      if (cb.onClientPos) cb.onClientPos(id, msg);
    } else if (msg.t === 'shot') {
      if (cb.onClientShot) cb.onClientShot(id, msg);
    } else if (msg.t === 'ping') {
      gonder(conn, { t: 'pong', ts: msg.ts });
    }
  }

  function odayaKatil(kodGiris, name) {
    kapat();
    if (typeof Peer === 'undefined') {
      if (cb.onError) cb.onError('PeerJS yüklenemedi. İnternet bağlantısını kontrol et.');
      return;
    }
    var kod = String(kodGiris || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (kod.length < 4) { if (cb.onError) cb.onError('Geçerli bir oda kodu gir.'); return; }

    var p;
    try { p = new Peer({ config: { iceServers: ICE_SERVERS } }); }
    catch (e) { if (cb.onError) cb.onError('Bağlantı başlatılamadı.'); return; }
    peer = p; mode = 'client'; roomCode = kod;

    var accepted = false;
    var timeout = setTimeout(function () {
      if (!accepted && mode === 'client') {
        kapat();
        if (cb.onError) cb.onError('Odaya bağlantı zaman aşımına uğradı.');
      }
    }, 9000);

    p.on('open', function (id) {
      localId = id;
      var conn = p.connect(PREFIX + kod, { reliable: true });
      hostConn = conn;
      conn.on('open', function () { gonder(conn, { t: 'join', name: name }); });
      conn.on('data', function (msg) {
        if (!msg || typeof msg !== 'object') return;
        if (msg.t === 'welcome') {
          accepted = true; clearTimeout(timeout);
          if (cb.onClientReady) cb.onClientReady(msg);
          pingTimer = setInterval(function () { gonder(hostConn, { t: 'ping', ts: performance.now() }); }, 2000);
          gonder(hostConn, { t: 'ping', ts: performance.now() });
        } else if (msg.t === 'full') {
          accepted = true; clearTimeout(timeout);
          var txt = msg.msg || 'Oda dolu (8/8)';
          kapat(); if (cb.onError) cb.onError(txt);
        } else if (msg.t === 'pong') {
          var rtt = Math.max(0, Math.round(performance.now() - msg.ts));
          currentPing = currentPing === 0 ? rtt : Math.round(currentPing * 0.6 + rtt * 0.4);
          if (cb.onPing) cb.onPing(currentPing);
        } else if (cb.onServerMsg) cb.onServerMsg(msg);
      });
      conn.on('close', function () {
        clearTimeout(timeout);
        if (accepted && mode === 'client') {
          kapat(); if (cb.onHostLost) cb.onHostLost('Oda kurucusu (Host) ayrıldı. Ana menüye dönülüyor.');
        } else if (!accepted && mode === 'client') {
          kapat(); if (cb.onError) cb.onError('Host ile bağlantı kesildi.');
        }
      });
      conn.on('error', function () {
        clearTimeout(timeout);
        if (mode === 'client') {
          kapat();
          if (cb.onHostLost && accepted) cb.onHostLost('Bağlantı koptu. Ana menüye dönülüyor.');
          else if (cb.onError) cb.onError('Odaya bağlanılamadı.');
        }
      });
    });

    p.on('error', function (err) {
      clearTimeout(timeout);
      if (mode === 'client') { kapat(); if (cb.onError) cb.onError(peerHataMesaji(err)); }
    });
  }

  function takimDegistirGonder() { if (mode === 'client') gonder(hostConn, { t: 'switchTeam' }); }
  function yenidenDogmaIste() { if (mode === 'client') gonder(hostConn, { t: 'respawnReq' }); }

  function konumGonder(x, y, z, yaw, pitch, crouch, weapon) {
    if (mode === 'client') {
      gonder(hostConn, {
        t: 'pos', x: x, y: y, z: z, yaw: yaw, pitch: pitch,
        c: crouch ? 1 : 0, w: weapon, ping: currentPing
      });
    }
  }

  function atesGonder(ox, oy, oz, dx, dy, dz, weapon) {
    if (mode === 'client') {
      gonder(hostConn, { t: 'shot', ox: ox, oy: oy, oz: oz, dx: dx, dy: dy, dz: dz, w: weapon });
    }
  }

  function hedefeGonder(id, veri) {
    if (mode === 'host' && clientConns[id]) gonder(clientConns[id], veri);
  }

  window.Ag = {
    MAX_OYUNCU: MAX_OYUNCU,
    bagla: bagla,
    soloBaslat: soloBaslat,
    odaKur: odaKur,
    odayaKatil: odayaKatil,
    kapat: kapat,
    kopyala: kopyala,
    takimDegistirGonder: takimDegistirGonder,
    yenidenDogmaIste: yenidenDogmaIste,
    konumGonder: konumGonder,
    atesGonder: atesGonder,
    herkeseGonder: herkeseGonder,
    hedefeGonder: hedefeGonder,
    getMode: function () { return mode; },
    getRoomCode: function () { return roomCode; },
    getLocalId: function () { return localId; },
    getPing: function () { return currentPing; }
  };
})();
