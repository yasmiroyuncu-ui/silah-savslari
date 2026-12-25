(function () {
  var MAX_HP = 100;
  var TEAM_ROUND_TIME = 120;
  var FFA_MATCH_TIME = 300;
  var COUNTDOWN_TIME = 3;
  var ROUND_END_TIME = 4;
  var SPAWN_PROT_TIME = 2.0;
  var FFA_RESPAWN_WAIT = 2.0;
  var BASE_FOV = 75;
  var SPRINT_FOV = 82;
  var BASE_SPEED = 7.8;
  var GRAVITY = 23;
  var JUMP_VEL = 8.6;
  var PLAYER_RADIUS = 0.42;
  var STAND_HEIGHT = 1.78;
  var CROUCH_HEIGHT = 1.18;
  var STAND_EYE = 1.56;
  var CROUCH_EYE = 1.00;

  var WEAPONS = {
    rifle: {
      ad: 'Taarruz Tüfeği', kisa: 'TÜFEK', slot: 'primary',
      mag: 30, fireInterval: 0.11, reloadTime: 1.65, auto: true,
      dmgBody: 19, dmgHead: 38, spreadBase: 0.011, spreadAds: 0.0022,
      adsFov: 56, moveMult: 1.0, recoilKick: 0.05, recoilPitch: 0.0085,
      hip: [0.23, -0.2, -0.44], ads: [0.0, -0.083, -0.34]
    },
    smg: {
      ad: 'SMG', kisa: 'SMG', slot: 'primary',
      mag: 30, fireInterval: 0.074, reloadTime: 1.35, auto: true,
      dmgBody: 12, dmgHead: 24, spreadBase: 0.018, spreadAds: 0.005,
      adsFov: 60, moveMult: 1.14, recoilKick: 0.036, recoilPitch: 0.006,
      hip: [0.21, -0.19, -0.38], ads: [0.0, -0.076, -0.34]
    },
    sniper: {
      ad: 'Keskin Nişancı', kisa: 'NİŞANCI', slot: 'primary',
      mag: 2, fireInterval: 1.15, reloadTime: 2.5, auto: false,
      dmgBody: 60, dmgHead: 120, spreadBase: 0.038, spreadAds: 0.0005,
      adsFov: 26, moveMult: 0.86, recoilKick: 0.13, recoilPitch: 0.028,
      hip: [0.24, -0.21, -0.46], ads: [0.0, -0.09, -0.36], scope: true
    },
    pistol: {
      ad: 'Standart Tabanca', kisa: 'TABANCA', slot: 'secondary',
      mag: 12, fireInterval: 0.18, reloadTime: 1.1, auto: false,
      dmgBody: 17, dmgHead: 34, spreadBase: 0.014, spreadAds: 0.0038,
      adsFov: 64, moveMult: 1.1, recoilKick: 0.04, recoilPitch: 0.01,
      hip: [0.2, -0.18, -0.38], ads: [0.0, -0.056, -0.38]
    },
    heavy: {
      ad: 'Ağır Tabanca', kisa: 'AĞIR TAB.', slot: 'secondary',
      mag: 6, fireInterval: 0.36, reloadTime: 1.45, auto: false,
      dmgBody: 32, dmgHead: 64, spreadBase: 0.016, spreadAds: 0.003,
      adsFov: 62, moveMult: 1.04, recoilKick: 0.082, recoilPitch: 0.022,
      hip: [0.2, -0.185, -0.4], ads: [0.0, -0.062, -0.4]
    }
  };

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('game-canvas');
  var menuScreen = $('menu-screen');
  var menuAlert = $('menu-alert');
  var lobbyScreen = $('lobby-screen');
  var hud = $('hud');
  var pauseOverlay = $('pause-overlay');
  var scoreboard = $('scoreboard');
  var wpPanel = $('weapon-picker');
  var quickWpOverlay = $('quick-weapon-overlay');
  var ffaDeathScreen = $('ffa-death-screen');

  if (typeof THREE === 'undefined') {
    $('cdn-warning').classList.remove('hidden');
    $('cdn-warning-text').textContent = 'Three.js CDN üzerinden yüklenemedi. İnternet bağlantısını kontrol edip sayfayı yenile.';
    $('btn-retry-cdn').onclick = function () { location.reload(); };
    return;
  }
  if (typeof Peer === 'undefined') {
    menuAlert.textContent = 'PeerJS yüklenemedi: çevrimiçi mod kapalı, Tek Başına kullanılabilir.';
    menuAlert.classList.remove('hidden');
    $('btn-host').disabled = true;
    $('btn-join').disabled = true;
  }

  // Son silah secimini hatirla
  var selPrimary = 'rifle';
  var selSecondary = 'pistol';
  try {
    var sp = localStorage.getItem('bs_pri');
    var ss = localStorage.getItem('bs_sec');
    if (sp && WEAPONS[sp] && WEAPONS[sp].slot === 'primary') selPrimary = sp;
    if (ss && WEAPONS[ss] && WEAPONS[ss].slot === 'secondary') selSecondary = ss;
  } catch (e) {}

  // Ses (Web Audio API)
  var audioCtx = null;
  function sesAc() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') { try { audioCtx.resume(); } catch (e) {} }
  }

  function sesCal(tip) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    try {
      var now = audioCtx.currentTime;
      if (WEAPONS[tip]) {
        var dur = tip === 'sniper' ? 0.19 : (tip === 'heavy' ? 0.13 : (tip === 'smg' ? 0.05 : 0.085));
        var freq = tip === 'sniper' ? 750 : (tip === 'heavy' ? 980 : (tip === 'smg' ? 2100 : (tip === 'pistol' ? 1800 : 1450)));
        var vol = tip === 'sniper' ? 0.28 : (tip === 'heavy' ? 0.22 : (tip === 'smg' ? 0.13 : 0.18));
        var buf = audioCtx.createBuffer(1, audioCtx.sampleRate * dur, audioCtx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 1.3);
        var src = audioCtx.createBufferSource(); src.buffer = buf;
        var flt = audioCtx.createBiquadFilter(); flt.type = 'lowpass';
        flt.frequency.setValueAtTime(freq, now);
        flt.frequency.exponentialRampToValueAtTime(140, now + dur);
        var g = audioCtx.createGain();
        g.gain.setValueAtTime(vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(flt); flt.connect(g); g.connect(audioCtx.destination);
        src.start(now);
      } else {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.connect(gain); gain.connect(audioCtx.destination);
        if (tip === 'isabet') {
          osc.type = 'triangle'; osc.frequency.setValueAtTime(840, now);
          gain.gain.setValueAtTime(0.12, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
          osc.start(now); osc.stop(now + 0.06);
        } else if (tip === 'kafa') {
          osc.type = 'sine'; osc.frequency.setValueAtTime(1520, now);
          osc.frequency.setValueAtTime(1880, now + 0.025);
          gain.gain.setValueAtTime(0.16, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
          osc.start(now); osc.stop(now + 0.09);
        } else if (tip === 'kalkan') {
          osc.type = 'sine'; osc.frequency.setValueAtTime(520, now);
          osc.frequency.setValueAtTime(420, now + 0.04);
          gain.gain.setValueAtTime(0.09, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          osc.start(now); osc.stop(now + 0.1);
        } else if (tip === 'oldur') {
          osc.type = 'sine'; osc.frequency.setValueAtTime(660, now);
          osc.frequency.setValueAtTime(990, now + 0.05);
          gain.gain.setValueAtTime(0.15, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.start(now); osc.stop(now + 0.17);
        } else if (tip === 'sarjor') {
          osc.type = 'square'; osc.frequency.setValueAtTime(300, now);
          osc.frequency.setValueAtTime(480, now + 0.06);
          gain.gain.setValueAtTime(0.038, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.start(now); osc.stop(now + 0.13);
        } else if (tip === 'hasar') {
          osc.type = 'sawtooth'; osc.frequency.setValueAtTime(155, now);
          osc.frequency.exponentialRampToValueAtTime(58, now + 0.13);
          gain.gain.setValueAtTime(0.12, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          osc.start(now); osc.stop(now + 0.15);
        } else if (tip === 'bos') {
          osc.type = 'square'; osc.frequency.setValueAtTime(210, now);
          gain.gain.setValueAtTime(0.035, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
          osc.start(now); osc.stop(now + 0.04);
        } else if (tip === 'zipla') {
          osc.type = 'sine'; osc.frequency.setValueAtTime(140, now);
          osc.frequency.exponentialRampToValueAtTime(240, now + 0.07);
          gain.gain.setValueAtTime(0.06, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          osc.start(now); osc.stop(now + 0.085);
        } else if (tip === 'inis') {
          osc.type = 'triangle'; osc.frequency.setValueAtTime(115, now);
          osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
          gain.gain.setValueAtTime(0.09, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
          osc.start(now); osc.stop(now + 0.105);
        } else if (tip === 'adim' || tip === 'adimKisik') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(95 + Math.random() * 25, now);
          osc.frequency.exponentialRampToValueAtTime(45, now + 0.045);
          gain.gain.setValueAtTime(tip === 'adimKisik' ? 0.014 : 0.042, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
          osc.start(now); osc.stop(now + 0.055);
        }
      }
    } catch (e) {}
  }

  // Three.js renderer + dunya sahnesi + AYRI viewmodel sahnesi (silah duvara girmez!)
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = false;
  renderer.autoClear = false;

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc2b6a1);
  scene.fog = new THREE.Fog(0xc9bca6, 75, 290);

  var camera = new THREE.PerspectiveCamera(BASE_FOV, window.innerWidth / window.innerHeight, 0.1, 550);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  scene.add(new THREE.HemisphereLight(0xeef4fb, 0x625747, 0.78));
  var sun = new THREE.DirectionalLight(0xffe6bd, 0.92);
  sun.position.set(34, 62, 26);
  scene.add(sun);
  var muzzleLight = new THREE.PointLight(0xffb84d, 0, 9);
  scene.add(muzzleLight);

  var vmScene = new THREE.Scene();
  var vmCamera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.04, 6);
  vmScene.add(new THREE.HemisphereLight(0xf3f7fc, 0x5c5346, 0.92));
  var vmSun = new THREE.DirectionalLight(0xffe9c7, 0.85);
  vmSun.position.set(2, 4, 3);
  vmScene.add(vmSun);

  var mats = Dokular.olustur();
  var harita = Harita.olustur(scene, mats, 'takim');

  function haritaKur(tip) {
    var target = tip === 'ffa' ? 'ffa' : 'takim';
    if (harita && harita.tip === target) return;
    if (harita) Harita.temizle(scene, harita);
    harita = Harita.olustur(scene, mats, target);
  }

  // Paylasilan uzak oyuncu geometrileri
  var pGeo = {
    govde: new THREE.BoxGeometry(0.62, 0.74, 0.34),
    kafa: new THREE.BoxGeometry(0.38, 0.38, 0.38),
    vizor: new THREE.BoxGeometry(0.32, 0.11, 0.04),
    bacak: new THREE.BoxGeometry(0.22, 0.62, 0.24),
    kol: new THREE.BoxGeometry(0.18, 0.5, 0.18),
    uzunSilah: new THREE.BoxGeometry(0.1, 0.13, 0.72),
    kisaSilah: new THREE.BoxGeometry(0.08, 0.11, 0.34),
    kalkan: new THREE.CylinderGeometry(0.62, 0.62, 1.95, 12),
    kivilcim: new THREE.BoxGeometry(0.12, 0.12, 0.12)
  };

  // 5 ayri dusuk poligonlu viewmodel (vmScene icinde!)
  var weaponRoot = new THREE.Group();
  vmScene.add(weaponRoot);
  var vmModels = {};
  var vmSleeves = [];
  var vmMags = {};
  var vmFlashes = {};

  function kutu(w, h, d, mat, x, y, z, rx, ry) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    return m;
  }

  function silindir(rt, rb, h, mat, x, y, z) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 8), mat);
    m.rotation.x = Math.PI / 2;
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }

  function kolParca(ox, oz) {
    var s = kutu(0.072, 0.072, 0.24, mats.oyuncuMavi, ox, -0.135, oz + 0.05, 0.14, -0.15);
    var h = kutu(0.062, 0.062, 0.08, mats.oyuncuKafa, 0, -0.115, oz - 0.08);
    vmSleeves.push(s);
    return [s, h];
  }

  function viewmodelYap() {
    // 1. Taarruz Tufegi
    var g1 = new THREE.Group();
    var sl1 = kolParca(0.08, 0.24);
    var mag1 = kutu(0.046, 0.17, 0.08, mats.silahTutamac, 0, -0.11, -0.05, 0.22);
    var fl1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mats.namluAlev);
    fl1.position.set(0, 0.02, -0.66); fl1.visible = false;
    g1.add(sl1[0], sl1[1],
      kutu(0.074, 0.094, 0.34, mats.silahGovde, 0, 0, 0),
      kutu(0.066, 0.074, 0.24, mats.silahKoyu, 0, 0.005, -0.27),
      silindir(0.013, 0.015, 0.26, mats.silahMetal, 0, 0.02, -0.48),
      silindir(0.02, 0.02, 0.05, mats.silahTutamac, 0, 0.02, -0.61),
      kutu(0.052, 0.092, 0.19, mats.silahKoyu, 0, -0.015, 0.24),
      kutu(0.046, 0.12, 0.07, mats.silahTutamac, 0, -0.095, 0.11, 0.3),
      kutu(0.04, 0.085, 0.045, mats.silahTutamac, 0, -0.068, -0.24),
      kutu(0.044, 0.015, 0.22, mats.silahMetal, 0, 0.055, -0.05),
      kutu(0.008, 0.036, 0.05, mats.silahTutamac, -0.021, 0.08, -0.04),
      kutu(0.008, 0.036, 0.05, mats.silahTutamac, 0.021, 0.08, -0.04),
      kutu(0.05, 0.008, 0.05, mats.silahTutamac, 0, 0.1, -0.04),
      kutu(0.009, 0.009, 0.009, mats.kirmiziNokta, 0, 0.083, -0.04),
      mag1, fl1
    );
    vmModels.rifle = g1; vmMags.rifle = mag1; vmFlashes.rifle = fl1;

    // 2. SMG
    var g2 = new THREE.Group();
    var sl2 = kolParca(0.075, 0.2);
    var mag2 = kutu(0.038, 0.19, 0.052, mats.silahTutamac, 0, -0.12, -0.04, 0.06);
    var fl2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), mats.namluAlev);
    fl2.position.set(0, 0.02, -0.42); fl2.visible = false;
    g2.add(sl2[0], sl2[1],
      kutu(0.068, 0.09, 0.26, mats.silahGovde, 0, 0, -0.02),
      kutu(0.058, 0.068, 0.13, mats.silahKoyu, 0, 0.005, -0.2),
      silindir(0.015, 0.015, 0.15, mats.silahMetal, 0, 0.02, -0.32),
      kutu(0.044, 0.04, 0.14, mats.silahKoyu, 0, 0.01, 0.17),
      kutu(0.042, 0.11, 0.062, mats.silahTutamac, 0, -0.085, 0.08, 0.25),
      kutu(0.042, 0.014, 0.12, mats.silahMetal, 0, 0.052, -0.02),
      kutu(0.007, 0.03, 0.035, mats.silahTutamac, -0.018, 0.073, -0.02),
      kutu(0.007, 0.03, 0.035, mats.silahTutamac, 0.018, 0.073, -0.02),
      kutu(0.008, 0.008, 0.008, mats.tabancaNokta, 0, 0.075, -0.02),
      mag2, fl2
    );
    vmModels.smg = g2; vmMags.smg = mag2; vmFlashes.smg = fl2;

    // 3. Keskin Nisanci
    var g3 = new THREE.Group();
    var sl3 = kolParca(0.085, 0.25);
    var mag3 = kutu(0.044, 0.1, 0.085, mats.silahTutamac, 0, -0.085, -0.02);
    var fl3 = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mats.namluAlev);
    fl3.position.set(0, 0.025, -0.84); fl3.visible = false;
    g3.add(sl3[0], sl3[1],
      kutu(0.072, 0.09, 0.44, mats.silahAhcap, 0, -0.01, -0.04),
      kutu(0.056, 0.09, 0.24, mats.silahAhcap, 0, -0.025, 0.27),
      silindir(0.015, 0.019, 0.56, mats.silahMetal, 0, 0.024, -0.52),
      silindir(0.024, 0.024, 0.06, mats.silahTutamac, 0, 0.024, -0.78),
      silindir(0.028, 0.025, 0.26, mats.silahTutamac, 0, 0.088, -0.08),
      kutu(0.026, 0.032, 0.026, mats.silahMetal, 0, 0.055, -0.14),
      kutu(0.026, 0.032, 0.026, mats.silahMetal, 0, 0.055, -0.02),
      mag3, fl3
    );
    vmModels.sniper = g3; vmMags.sniper = mag3; vmFlashes.sniper = fl3;

    // 4. Standart Tabanca (detayli surgu, tetik korkulugu ve kabza)
    var g4 = new THREE.Group();
    var sl4 = kolParca(0.06, 0.21);
    var mag4 = kutu(0.036, 0.1, 0.052, mats.silahTutamac, 0, -0.095, 0.06, 0.28);
    var fl4 = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), mats.namluAlev);
    fl4.position.set(0, 0.022, -0.23); fl4.visible = false;
    g4.add(sl4[0], sl4[1],
      kutu(0.052, 0.052, 0.26, mats.silahMetal, 0, 0.022, -0.04),
      kutu(0.055, 0.014, 0.055, mats.silahKoyu, 0.002, 0.042, -0.04), // kovan penceresi
      silindir(0.009, 0.009, 0.04, mats.silahTutamac, 0, 0.018, -0.18), // namlu ucu
      kutu(0.046, 0.034, 0.22, mats.silahTutamac, 0, -0.018, -0.02),
      kutu(0.016, 0.028, 0.055, mats.silahTutamac, 0, -0.042, -0.04), // tetik korkulugu
      kutu(0.046, 0.135, 0.072, mats.silahKoyu, 0, -0.09, 0.06, 0.28),
      kutu(0.009, 0.011, 0.012, mats.tabancaNokta, 0, 0.053, -0.15),
      kutu(0.009, 0.013, 0.012, mats.silahTutamac, -0.015, 0.053, 0.07),
      kutu(0.009, 0.013, 0.012, mats.silahTutamac, 0.015, 0.053, 0.07),
      mag4, fl4
    );
    vmModels.pistol = g4; vmMags.pistol = mag4; vmFlashes.pistol = fl4;

    // 5. Agir Tabanca (uzun namlu, havalandirmali ust ray, kontrast kabza)
    var g5 = new THREE.Group();
    var sl5 = kolParca(0.065, 0.22);
    var mag5 = kutu(0.042, 0.11, 0.064, mats.silahTutamac, 0, -0.1, 0.07, 0.26);
    var fl5 = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), mats.namluAlev);
    fl5.position.set(0, 0.025, -0.29); fl5.visible = false;
    g5.add(sl5[0], sl5[1],
      kutu(0.064, 0.062, 0.31, mats.silahGovde, 0, 0.024, -0.06),
      kutu(0.066, 0.015, 0.06, mats.silahMetal, 0.002, 0.046, -0.05),
      silindir(0.012, 0.012, 0.05, mats.silahTutamac, 0, 0.024, -0.23),
      kutu(0.052, 0.038, 0.26, mats.silahMetal, 0, -0.02, -0.04),
      kutu(0.018, 0.032, 0.06, mats.silahTutamac, 0, -0.048, -0.04),
      kutu(0.054, 0.145, 0.084, mats.silahKoyu, 0, -0.095, 0.07, 0.26),
      kutu(0.012, 0.013, 0.016, mats.kirmiziNokta, 0, 0.06, -0.195),
      kutu(0.01, 0.014, 0.014, mats.silahTutamac, -0.019, 0.06, 0.075),
      kutu(0.01, 0.014, 0.014, mats.silahTutamac, 0.019, 0.06, 0.075),
      mag5, fl5
    );
    vmModels.heavy = g5; vmMags.heavy = mag5; vmFlashes.heavy = fl5;

    Object.keys(vmModels).forEach(function (k) {
      vmModels[k].visible = false;
      weaponRoot.add(vmModels[k]);
    });
  }
  viewmodelYap();

  // Oyun durumu
  var gameMode = 'team'; // 'team' | 'ffa'
  var phase = 'menu'; // 'menu' | 'lobby' | 'countdown' | 'playing' | 'free' | 'roundEnd' | 'matchEnd'
  var pointerLocked = false;
  var localId = 'solo';
  var myTeam = 'blue';
  var myName = 'Oyuncu';
  var players = {};
  var remoteMeshes = {};
  var scores = { blue: 0, red: 0 };
  var targetGoal = 5;
  var roundNum = 1;
  var roundTimer = TEAM_ROUND_TIME;
  var phaseTimer = 0;
  var lastWinner = '';
  var spawnIdx = { blue: 0, red: 0 };
  var hostLastShot = {};

  var pos = { x: 0, y: 0, z: -57 };
  var vel = { x: 0, y: 0, z: 0 };
  var yaw = Math.PI;
  var pitch = 0;
  var onGround = true;

  var hp = MAX_HP;
  var alive = true;
  var crouching = false;
  var curHeight = STAND_HEIGHT;
  var curEye = STAND_EYE;
  var sprinting = false;
  var ads = false;
  var adsBlend = 0;
  var reloadBlend = 0;
  var activeSlot = 'primary';
  var curWeapon = selPrimary;
  var switchTimer = 0;
  var ammoMap = {};
  var reloading = false;
  var reloadTimer = 0;
  var fireCooldown = 0;
  var mouseDown = false;
  var semiLocked = false;
  var keys = {};
  var ffaRespawnLeft = 0;
  var myProtLeft = 0;
  var wpOverlayOpen = false;

  var specTargetId = null;
  var lastKillerId = null;
  var specCamPos = { x: 0, y: 14, z: 28 };
  var specPos = { x: 0, y: 14, z: 28 };
  var recoil = 0;
  var muzzleTimer = 0;
  var hitmarkerTimer = 0;
  var shieldTxtTimer = 0;
  var damageFlash = 0;
  var flinch = 0;
  var dmgDirTimer = 0;
  var dmgSrcX = 0;
  var dmgSrcZ = 0;
  var swayX = 0;
  var swayY = 0;
  var landDip = 0;
  var wasOnGround = true;
  var prevVelY = 0;
  var stepTimer = 0;
  var netSendAccum = 0;
  var toastTimer = null;
  var effects = [];
  var decals = [];
  var decalGeo = new THREE.PlaneGeometry(0.14, 0.14);
  var radarBlips = {};
  var minimapCtx = $('minimap').getContext('2d');
  var fpsFrames = 0;
  var fpsAccum = 0;

  var raycaster = new THREE.Raycaster();
  var tmpVecA = new THREE.Vector3();
  var tmpDir = new THREE.Vector3();

  function ammoDoldur() {
    Object.keys(WEAPONS).forEach(function (k) { ammoMap[k] = WEAPONS[k].mag; });
  }
  ammoDoldur();

  function inArena() {
    return phase === 'countdown' || phase === 'playing' || phase === 'free' || phase === 'roundEnd' || phase === 'matchEnd';
  }

  function mesajGoster(txt, bilgi) {
    if (!txt) { menuAlert.classList.add('hidden'); return; }
    menuAlert.textContent = txt;
    menuAlert.classList.remove('hidden');
    menuAlert.classList.toggle('info', !!bilgi);
  }

  function toast(txt) {
    var el = $('hud-toast');
    el.textContent = txt; el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 2200);
  }

  function isimTemizle(raw) {
    var s = String(raw || '').trim().slice(0, 14);
    return s || ('Oyuncu' + Math.floor(10 + Math.random() * 89));
  }

  function sureFormat(sn) {
    var s = Math.max(0, Math.ceil(sn));
    return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
  }

  // Guvenli dogus noktasi secici (FFA icin en uzak nokta)
  function dogusSec(team, excludeId) {
    if (gameMode === 'ffa') {
      var list = harita.dogus.ffa || [{ x: 0, y: 0, z: 0, yaw: 0 }];
      var ids = Object.keys(players);
      var adaylar = [];
      for (var i = 0; i < list.length; i++) {
        var sp = list[i];
        var minD2 = 999999;
        for (var j = 0; j < ids.length; j++) {
          var p = players[ids[j]];
          if (!p || !p.alive || p.id === excludeId) continue;
          var dx = p.x - sp.x, dz = p.z - sp.z;
          var d2 = dx * dx + dz * dz;
          if (d2 < minD2) minD2 = d2;
        }
        adaylar.push({ sp: sp, d2: minD2 });
      }
      adaylar.sort(function (a, b) { return b.d2 - a.d2; });
      var pick = adaylar[Math.floor(Math.random() * Math.min(3, adaylar.length))].sp;
      return { x: pick.x, y: pick.y, z: pick.z, yaw: pick.yaw };
    }
    var tlist = harita.dogus[team] || harita.dogus.blue;
    var tsp = tlist[spawnIdx[team] % tlist.length];
    spawnIdx[team]++;
    return { x: tsp.x, y: tsp.y, z: tsp.z, yaw: tsp.yaw };
  }

  function takimSayilari() {
    var b = 0, r = 0, ba = 0, ra = 0, totalAlive = 0;
    var ids = Object.keys(players);
    for (var i = 0; i < ids.length; i++) {
      var p = players[ids[i]];
      if (p.alive) totalAlive++;
      if (p.team === 'blue') { b++; if (p.alive) ba++; }
      else { r++; if (p.alive) ra++; }
    }
    return { blue: b, red: r, blueAlive: ba, redAlive: ra, total: ids.length, alive: totalAlive };
  }

  function dengeliTakimSec() {
    if (gameMode === 'ffa') return 'ffa';
    var c = takimSayilari();
    return c.blue <= c.red ? 'blue' : 'red';
  }

  function silahKolRengiGuncelle() {
    var m = gameMode === 'ffa' ? mats.oyuncuFfa : (myTeam === 'blue' ? mats.oyuncuMavi : mats.oyuncuKirmizi);
    for (var i = 0; i < vmSleeves.length; i++) vmSleeves[i].material = m;
  }

  function silahPaneliTasi(hedefId) {
    var slot = $(hedefId);
    if (!slot) return;
    slot.appendChild(wpPanel);
    wpPanel.classList.remove('hidden');
    var btns = wpPanel.querySelectorAll('.wp-btn');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var w = b.getAttribute('data-w');
      b.classList.toggle('active', w === selPrimary || w === selSecondary);
    }
  }

  function silahSecimiUygula(wKey) {
    var w = WEAPONS[wKey];
    if (!w) return;
    if (w.slot === 'primary') {
      selPrimary = wKey;
      try { localStorage.setItem('bs_pri', wKey); } catch (e) {}
    } else {
      selSecondary = wKey;
      try { localStorage.setItem('bs_sec', wKey); } catch (e) {}
    }
    var btns = wpPanel.querySelectorAll('.wp-btn');
    for (var i = 0; i < btns.length; i++) {
      var wk = btns[i].getAttribute('data-w');
      btns[i].classList.toggle('active', wk === selPrimary || wk === selSecondary);
    }
    // Lobi, geri sayim veya serbest testte hemen aktif et
    if (phase === 'free' || phase === 'countdown') {
      ammoMap[wKey] = WEAPONS[wKey].mag;
      if (activeSlot === w.slot) silahSlotGec(w.slot);
    }
    hudGuncelle();
  }

  function silahSlotGec(slot) {
    activeSlot = slot === 'secondary' ? 'secondary' : 'primary';
    var wKey = activeSlot === 'primary' ? selPrimary : selSecondary;
    curWeapon = wKey;
    Object.keys(vmModels).forEach(function (k) { vmModels[k].visible = (k === curWeapon); });
    Object.keys(vmFlashes).forEach(function (k) { vmFlashes[k].visible = false; });
    reloading = false; reloadTimer = 0; ads = false; switchTimer = 0.22;
    $('slot-primary').textContent = '1 ' + WEAPONS[selPrimary].kisa;
    $('slot-secondary').textContent = '2 ' + WEAPONS[selSecondary].kisa;
    $('slot-primary').classList.toggle('active', activeSlot === 'primary');
    $('slot-secondary').classList.toggle('active', activeSlot === 'secondary');
    hudGuncelle();
  }

  function etiketCiz(ctx, name, team, hpVal) {
    ctx.clearRect(0, 0, 256, 56);
    ctx.fillStyle = 'rgba(15,23,42,0.78)';
    ctx.fillRect(8, 4, 240, 48);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 21px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 128, 22);
    // Can bari
    var ratio = Math.max(0, Math.min(1, (hpVal !== undefined ? hpVal : MAX_HP) / MAX_HP));
    ctx.fillStyle = 'rgba(2,6,23,0.9)';
    ctx.fillRect(20, 39, 216, 8);
    ctx.fillStyle = ratio > 0.5 ? (team === 'ffa' ? '#fbbf24' : (team === 'blue' ? '#38bdf8' : '#4ade80')) : (ratio > 0.25 ? '#facc15' : '#f87171');
    ctx.fillRect(20, 39, Math.round(216 * ratio), 8);
  }

  function etiketOlustur(name, team, hpVal) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 56;
    var ctx = c.getContext('2d');
    etiketCiz(ctx, name, team, hpVal);
    var tex = new THREE.CanvasTexture(c);
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true, depthWrite: false });
    var spr = new THREE.Sprite(mat);
    spr.scale.set(1.4, 0.31, 1); spr.position.set(0, 2.08, 0);
    return { spr: spr, tex: tex, mat: mat, canvas: c, ctx: ctx };
  }

  function uzakSilahYap(uzun) {
    var wg = new THREE.Group();
    if (uzun) {
      wg.add(
        kutu(0.085, 0.11, 0.36, mats.silahGovde, 0, 0, -0.05),
        kutu(0.045, 0.045, 0.32, mats.silahMetal, 0, 0.015, -0.34),
        kutu(0.055, 0.085, 0.18, mats.silahKoyu, 0, -0.01, 0.18),
        kutu(0.05, 0.12, 0.075, mats.silahTutamac, 0, -0.08, -0.08, 0.2)
      );
    } else {
      wg.add(
        kutu(0.068, 0.072, 0.26, mats.silahMetal, 0, 0.01, -0.06),
        kutu(0.06, 0.11, 0.07, mats.silahTutamac, 0, -0.055, 0.02, 0.25)
      );
    }
    return wg;
  }

  function oyuncuModeliEkle(p) {
    if (p.id === localId || remoteMeshes[p.id]) return;
    var g = new THREE.Group();
    var bodyPivot = new THREE.Group();
    var teamMat = p.team === 'ffa' ? mats.oyuncuFfa : (p.team === 'blue' ? mats.oyuncuMavi : mats.oyuncuKirmizi);

    var legL = new THREE.Mesh(pGeo.bacak, mats.oyuncuKoyu); legL.position.set(-0.15, 0.31, 0);
    var legR = new THREE.Mesh(pGeo.bacak, mats.oyuncuKoyu); legR.position.set(0.15, 0.31, 0);
    var torso = new THREE.Mesh(pGeo.govde, teamMat); torso.position.set(0, 1.0, 0);
    var head = new THREE.Mesh(pGeo.kafa, mats.oyuncuKafa); head.position.set(0, 1.56, 0);
    var visor = new THREE.Mesh(pGeo.vizor, mats.oyuncuVizor); visor.position.set(0, 1.58, -0.19);
    var armL = new THREE.Mesh(pGeo.kol, teamMat); armL.position.set(-0.34, 1.06, -0.14); armL.rotation.set(0.95, 0, -0.25);
    var armR = new THREE.Mesh(pGeo.kol, teamMat); armR.position.set(0.38, 1.05, -0.12); armR.rotation.x = 1.25;
    var wLong = uzakSilahYap(true); wLong.position.set(0.36, 1.07, -0.34);
    var wShort = uzakSilahYap(false); wShort.position.set(0.36, 1.07, -0.28);
    var shield = new THREE.Mesh(pGeo.kalkan, mats.kalkan); shield.position.set(0, 0.98, 0); shield.visible = (p.prot || 0) > 0;

    var tag = etiketOlustur(p.name, p.team, p.hp);
    bodyPivot.add(torso, head, visor, armL, armR, wLong, wShort, tag.spr);
    g.add(legL, legR, bodyPivot, shield);
    g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw || 0; g.visible = p.alive !== false;
    scene.add(g);

    remoteMeshes[p.id] = {
      group: g, bodyPivot: bodyPivot, legL: legL, legR: legR,
      wLong: wLong, wShort: wShort, shield: shield, team: p.team,
      tagSpr: tag.spr, tagTex: tag.tex, tagMat: tag.mat, tagCtx: tag.ctx,
      lastHp: p.hp !== undefined ? p.hp : MAX_HP,
      walkPhase: 0, crouchBlend: 0
    };
  }

  function oyuncuModeliSil(id) {
    var rm = remoteMeshes[id];
    if (!rm) return;
    scene.remove(rm.group);
    rm.tagTex.dispose(); rm.tagMat.dispose();
    delete remoteMeshes[id];
  }

  function oyuncuModeliYenile(p) {
    if (p.id === localId) return;
    if (remoteMeshes[p.id] && remoteMeshes[p.id].team !== p.team) oyuncuModeliSil(p.id);
    if (!remoteMeshes[p.id]) oyuncuModeliEkle(p);
  }

  function tumUzakModelleriSil() {
    Object.keys(remoteMeshes).forEach(oyuncuModeliSil);
  }

  function namluUcuDunya(outVec) {
    var fl = vmFlashes[curWeapon];
    if (fl && weaponRoot.visible) {
      vmScene.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      fl.getWorldPosition(outVec);
      outVec.applyMatrix4(camera.matrixWorld);
      return outVec;
    }
    camera.getWorldPosition(outVec);
    outVec.y -= 0.14;
    return outVec;
  }

  function efektEkle(ox, oy, oz, hx, hy, hz, hitType, normal) {
    var dx = hx - ox, dy = hy - oy, dz = hz - oz;
    if (dx * dx + dy * dy + dz * dz > 0.36) {
      var geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(ox, oy, oz), new THREE.Vector3(hx, hy, hz)]);
      var line = new THREE.Line(geo, mats.iz);
      scene.add(line);
      effects.push({ mesh: line, life: 0.06, disposeGeo: true });
    }
    if (hitType === 'wall' || hitType === 'player' || hitType === 'shield') {
      var mat = hitType === 'player' || hitType === 'shield' ? mats.kivilcimOyuncu : mats.kivilcimDuvar;
      var spark = new THREE.Mesh(pGeo.kivilcim, mat);
      spark.position.set(hx, hy, hz);
      scene.add(spark);
      effects.push({ mesh: spark, life: 0.14, disposeGeo: false });
    }
    if (hitType === 'wall' && normal) {
      var dMesh = new THREE.Mesh(decalGeo, mats.mermiIzi);
      dMesh.position.set(hx + normal.x * 0.015, hy + normal.y * 0.015, hz + normal.z * 0.015);
      dMesh.lookAt(hx + normal.x, hy + normal.y, hz + normal.z);
      scene.add(dMesh);
      decals.push(dMesh);
      if (decals.length > 40) {
        var old = decals.shift();
        scene.remove(old);
      }
    }
  }

  function efektleriTemizle() {
    for (var i = 0; i < effects.length; i++) {
      scene.remove(effects[i].mesh);
      if (effects[i].disposeGeo) effects[i].mesh.geometry.dispose();
    }
    effects = [];
    for (var d = 0; d < decals.length; d++) scene.remove(decals[d]);
    decals = [];
  }

  function killFeedEkle(data) {
    var kf = $('hud-killfeed');
    var div = document.createElement('div'); div.className = 'kf-item';
    var kc = data.killerTeam === 'ffa' ? 't-ffa' : (data.killerTeam === 'blue' ? 't-blue' : 't-red');
    var vc = data.victimTeam === 'ffa' ? 't-ffa' : (data.victimTeam === 'blue' ? 't-blue' : 't-red');
    var wName = WEAPONS[data.weapon] ? WEAPONS[data.weapon].kisa : '';
    var sK = document.createElement('span'); sK.className = kc; sK.textContent = data.killerName;
    var sM = document.createElement('span'); sM.className = data.head ? 'kf-head' : 'kf-wpn';
    sM.textContent = data.head ? ('[KAFA·' + wName + ']') : ('[' + wName + ']');
    var sV = document.createElement('span'); sV.className = vc; sV.textContent = data.victimName;
    div.appendChild(sK); div.appendChild(sM); div.appendChild(sV);
    kf.appendChild(div);
    while (kf.children.length > 5) kf.removeChild(kf.firstChild);
    setTimeout(function () { if (div.parentNode) div.parentNode.removeChild(div); }, 5500);
  }

  // Lobi Arayuzu
  function lobiGuncelle() {
    var isHost = Ag.getMode() === 'host';
    var isFfa = gameMode === 'ffa';
    $('lobby-code').textContent = Ag.getRoomCode() || '-----';
    $('lobby-map-name').textContent = isFfa ? 'Açık Meydan (FFA)' : 'Takım Arenası (4v4)';
    $('btn-mode-team').classList.toggle('active', !isFfa);
    $('btn-mode-ffa').classList.toggle('active', isFfa);
    $('btn-mode-team').disabled = !isHost;
    $('btn-mode-ffa').disabled = !isHost;

    $('lobby-teams-wrap').classList.toggle('hidden', isFfa);
    $('lobby-ffa-wrap').classList.toggle('hidden', !isFfa);
    $('btn-switch-team').classList.toggle('hidden', isFfa);

    var opts = isFfa ? [15, 25] : [5, 7];
    $('lobby-target-label').textContent = isFfa ? 'Hedef Öldürme:' : 'Hedef Tur:';
    $('btn-target-a').textContent = opts[0];
    $('btn-target-b').textContent = opts[1];
    $('btn-target-a').classList.toggle('active', targetGoal === opts[0]);
    $('btn-target-b').classList.toggle('active', targetGoal === opts[1]);
    $('btn-target-a').disabled = !isHost;
    $('btn-target-b').disabled = !isHost;

    var c = takimSayilari();
    $('lobby-count').textContent = c.total + '/' + Ag.MAX_OYUNCU;
    $('lobby-blue-count').textContent = c.blue + '/4';
    $('lobby-red-count').textContent = c.red + '/4';
    $('lobby-ffa-count').textContent = c.total + '/8';

    var bList = $('lobby-blue-list'), rList = $('lobby-red-list'), fList = $('lobby-ffa-list');
    bList.innerHTML = ''; rList.innerHTML = ''; fList.innerHTML = '';

    Object.keys(players).forEach(function (id) {
      var p = players[id];
      var li = document.createElement('li');
      li.className = 'lt-item' + (p.id === localId ? ' me' : '');
      var nm = document.createElement('span'); nm.textContent = p.name; li.appendChild(nm);
      if (p.isHost) {
        var tg = document.createElement('span'); tg.className = 'lt-tag'; tg.textContent = 'HOST'; li.appendChild(tg);
      }
      if (isFfa) fList.appendChild(li);
      else if (p.team === 'blue') bList.appendChild(li);
      else rList.appendChild(li);
    });
    if (!bList.children.length) bList.innerHTML = '<li class="lt-empty">Oyuncu yok</li>';
    if (!rList.children.length) rList.innerHTML = '<li class="lt-empty">Oyuncu yok</li>';

    $('btn-start-match').classList.toggle('hidden', !isHost);
    $('lobby-wait-msg').classList.toggle('hidden', isHost);
  }

  function lobiEkraniniAc() {
    phase = 'lobby';
    mouseDown = false; ads = false; wpOverlayOpen = false; keys = {};
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
    menuScreen.classList.add('hidden');
    hud.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    quickWpOverlay.classList.add('hidden');
    ffaDeathScreen.classList.add('hidden');
    scoreboard.classList.add('hidden');
    scoreboard.classList.remove('interactive');
    lobbyScreen.classList.remove('hidden');
    haritaKur(gameMode === 'ffa' ? 'ffa' : 'takim');
    silahPaneliTasi('lobby-weapon-slot');
    lobiGuncelle();
  }

  function hudGuncelle() {
    var c = takimSayilari();
    var isFfa = gameMode === 'ffa';
    $('val-count').textContent = c.total + '/' + Ag.MAX_OYUNCU;
    $('sb-count').textContent = c.total + '/' + Ag.MAX_OYUNCU;
    $('hud-scores').classList.toggle('hidden', isFfa);
    $('hud-ffa-bar').classList.toggle('hidden', !isFfa);

    if (isFfa) {
      var list = Object.keys(players).map(function (id) { return players[id]; });
      list.sort(function (a, b) { return (b.k - a.k) || (a.d - b.d); });
      var ldr = list[0];
      $('val-ffa-leader').textContent = ldr ? (ldr.name + ' (' + (ldr.k || 0) + ')') : '-';
      $('val-ffa-my').textContent = players[localId] ? (players[localId].k || 0) : 0;
      $('val-ffa-target').textContent = targetGoal;
      $('val-round').textContent = phase === 'free' ? 'SERBEST / FFA TEST' : 'HERKES TEK';
      $('val-timer').textContent = phase === 'free' ? '∞' : sureFormat(roundTimer);
    } else {
      $('val-score-blue').textContent = scores.blue;
      $('val-score-red').textContent = scores.red;
      $('sb-blue-score').textContent = scores.blue;
      $('sb-red-score').textContent = scores.red;
      $('val-alive-blue').textContent = c.blueAlive;
      $('val-alive-red').textContent = c.redAlive;
      if (phase === 'free') {
        $('val-round').textContent = 'SERBEST / TEST'; $('val-timer').textContent = '∞';
      } else {
        $('val-round').textContent = 'TUR ' + roundNum + ' (İlk ' + targetGoal + ')';
        $('val-timer').textContent = sureFormat(roundTimer);
      }
    }

    $('val-ping').textContent = Ag.getPing();
    $('val-hp').textContent = Math.max(0, Math.round(hp));
    var hpFill = $('hp-fill');
    hpFill.style.width = Math.max(0, (hp / MAX_HP) * 100) + '%';
    hpFill.style.background = hp > 50 ? '#4ade80' : (hp > 25 ? '#facc15' : '#f87171');

    var w = WEAPONS[curWeapon];
    $('val-ammo').textContent = ammoMap[curWeapon];
    $('val-mag').textContent = '/ ' + w.mag;
    $('val-reload').classList.toggle('hidden', !reloading);

    var tag = $('hud-team-tag');
    tag.textContent = isFfa ? 'FFA' : (myTeam === 'blue' ? 'MAVİ' : 'KIRMIZI');
    tag.className = 'team-badge ' + (isFfa ? 'ffa' : myTeam);
    $('hud-stance').textContent = crouching ? 'EĞİLİK' : (sprinting ? 'KOŞU' : (ads ? 'NİŞAN' : 'AYAKTA'));

    $('hud-shield').classList.toggle('hidden', !(alive && myProtLeft > 0));
    if (alive && myProtLeft > 0) $('val-shield').textContent = myProtLeft.toFixed(1);

    $('hud-countdown').classList.toggle('hidden', phase !== 'countdown');
    if (phase === 'countdown') $('val-countdown').textContent = Math.max(1, Math.ceil(phaseTimer));

    var banner = $('hud-banner');
    if (phase === 'roundEnd' || phase === 'matchEnd') {
      banner.classList.remove('hidden', 'blue', 'red');
      if (!isFfa && (lastWinner === 'blue' || lastWinner === 'red')) banner.classList.add(lastWinner);
      if (phase === 'matchEnd') {
        if (isFfa) {
          $('banner-title').textContent = lastWinner + ' MAÇI KAZANDI';
          $('banner-sub').textContent = 'Hedef öldürmeye ulaşıldı!';
        } else {
          $('banner-title').textContent = lastWinner === 'blue' ? 'MAVİ TAKIM MAÇI KAZANDI' : 'KIRMIZI TAKIM MAÇI KAZANDI';
          $('banner-sub').textContent = 'Final Skoru: ' + scores.blue + ' - ' + scores.red;
        }
      } else {
        $('banner-title').textContent = lastWinner === 'blue' ? 'MAVİ TAKIM TURU KAZANDI' :
          (lastWinner === 'red' ? 'KIRMIZI TAKIM TURU KAZANDI' : 'TUR BERABERE');
        $('banner-sub').textContent = 'Yeni tur ' + Math.max(1, Math.ceil(phaseTimer)) + ' sn sonra...';
      }
    } else banner.classList.add('hidden');

    var showSpec = !isFfa && !alive && phase !== 'roundEnd' && phase !== 'matchEnd';
    $('hud-spectator').classList.toggle('hidden', !showSpec);
    if (showSpec && specTargetId && players[specTargetId]) {
      var tp = players[specTargetId];
      $('spec-target').textContent = 'İZLENİYOR: ' + tp.name + ' • ' + Math.max(0, Math.round(tp.hp)) + ' HP • Sol/Sağ Tık: Değiştir';
    }
  }

  function skorTablosuGuncelle() {
    if (scoreboard.classList.contains('hidden')) return;
    var isFfa = gameMode === 'ffa';
    $('sb-team-wrap').classList.toggle('hidden', isFfa);
    $('sb-ffa-wrap').classList.toggle('hidden', !isFfa);

    var list = Object.keys(players).map(function (id) { return players[id]; });
    list.sort(function (a, b) { return (b.k - a.k) || (a.d - b.d); });

    if (isFfa) {
      var fb = $('sb-ffa-body'); fb.innerHTML = '';
      for (var fi = 0; fi < list.length; fi++) {
        var fp = list[fi];
        var tr = document.createElement('tr');
        if (fp.id === localId) tr.className = 'me';
        [fi + 1, fp.name, fp.k || 0, fp.d || 0, (fp.id === localId ? Ag.getPing() : (fp.ping || 0)) + 'ms'].forEach(function (v) {
          var td = document.createElement('td'); td.textContent = v; tr.appendChild(td);
        });
        fb.appendChild(tr);
      }
    } else {
      var bBody = $('sb-blue-body'), rBody = $('sb-red-body');
      bBody.innerHTML = ''; rBody.innerHTML = '';
      for (var i = 0; i < list.length; i++) {
        var p = list[i];
        var rtr = document.createElement('tr');
        if (p.id === localId) rtr.className = 'me';
        var tdN = document.createElement('td'); tdN.textContent = p.name;
        var tdK = document.createElement('td'); tdK.textContent = p.k || 0;
        var tdD = document.createElement('td'); tdD.textContent = p.d || 0;
        var tdS = document.createElement('td');
        tdS.textContent = p.alive ? 'Yaşıyor' : 'Elendi';
        tdS.className = p.alive ? 'st-alive' : 'st-dead';
        var tdP = document.createElement('td');
        tdP.textContent = (p.id === localId ? Ag.getPing() : (p.ping || 0)) + 'ms';
        rtr.appendChild(tdN); rtr.appendChild(tdK); rtr.appendChild(tdD); rtr.appendChild(tdS); rtr.appendChild(tdP);
        if (p.team === 'blue') bBody.appendChild(rtr); else rBody.appendChild(rtr);
      }
    }

    var isMatchEnd = phase === 'matchEnd';
    var isHost = Ag.getMode() === 'host' || Ag.getMode() === 'solo';
    $('sb-title').textContent = isMatchEnd ? 'MAÇ SONU SKOR TABLOSU' : (phase === 'roundEnd' ? 'TUR SONU' : 'SKOR TABLOSU');
    $('sb-match-actions').classList.toggle('hidden', !isMatchEnd);
    $('btn-rematch').classList.toggle('hidden', !isMatchEnd || !isHost);
    $('btn-match-lobby').classList.toggle('hidden', !isMatchEnd || Ag.getMode() !== 'host');
    $('sb-wait-host').classList.toggle('hidden', !isMatchEnd || isHost);
  }

  function skorAc(acik, etkilesimli) {
    scoreboard.classList.toggle('hidden', !acik);
    scoreboard.classList.toggle('interactive', !!etkilesimli);
    if (acik) skorTablosuGuncelle();
  }

  function kilitle() {
    sesAc();
    if (!inArena() || phase === 'matchEnd' || wpOverlayOpen) return;
    if (gameMode === 'ffa' && !alive) return;
    if (canvas.requestPointerLock) { try { canvas.requestPointerLock(); } catch (e) {} }
  }

  function arenaGoster() {
    menuScreen.classList.add('hidden');
    lobbyScreen.classList.add('hidden');
    ffaDeathScreen.classList.add('hidden');
    quickWpOverlay.classList.add('hidden');
    hud.classList.remove('hidden');
    skorAc(false, false);

    var odaKodu = Ag.getRoomCode();
    if (odaKodu) {
      $('hud-room').classList.remove('hidden');
      $('val-room-code').textContent = odaKodu;
      $('pause-room-info').classList.remove('hidden');
      $('pause-code').textContent = odaKodu;
      $('btn-copy-pause').classList.remove('hidden');
      $('btn-back-lobby-pause').classList.toggle('hidden', Ag.getMode() !== 'host');
    } else {
      $('hud-room').classList.add('hidden');
      $('pause-room-info').classList.add('hidden');
      $('btn-copy-pause').classList.add('hidden');
      $('btn-back-lobby-pause').classList.add('hidden');
    }

    silahKolRengiGuncelle();
    silahSlotGec('primary');
    hudGuncelle();
    pauseOverlay.classList.add('hidden');
    kilitle();
  }

  function dogusUygula(sp) {
    pos.x = sp.x; pos.y = Math.max(0, sp.y || 0); pos.z = sp.z;
    yaw = sp.yaw; pitch = 0;
    vel.x = vel.y = vel.z = 0;
    hp = MAX_HP; alive = true;
    crouching = false; curHeight = STAND_HEIGHT; curEye = STAND_EYE;
    ads = false; adsBlend = 0; sprinting = false;
    ammoDoldur(); reloading = false; reloadTimer = 0;
    myProtLeft = SPAWN_PROT_TIME;
    specTargetId = null; lastKillerId = null; ffaRespawnLeft = 0;
    $('spec-weapon-slot').classList.add('hidden');
    ffaDeathScreen.classList.add('hidden');
    silahSlotGec('primary');
    if (players[localId]) {
      var me = players[localId];
      me.x = pos.x; me.y = pos.y; me.z = pos.z; me.yaw = yaw;
      me.hp = MAX_HP; me.alive = true; me.c = 0; me.prot = SPAWN_PROT_TIME;
    }
    hudGuncelle();
  }

  function oyundanCik(uyariMetni) {
    phase = 'menu'; mouseDown = false; ads = false; crouching = false;
    sprinting = false; wpOverlayOpen = false; keys = {};
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
    hostLastShot = {}; Ag.kapat(); tumUzakModelleriSil(); efektleriTemizle();
    players = {}; scores = { blue: 0, red: 0 };
    hud.classList.add('hidden'); lobbyScreen.classList.add('hidden');
    pauseOverlay.classList.add('hidden'); ffaDeathScreen.classList.add('hidden');
    quickWpOverlay.classList.add('hidden'); $('sniper-scope').classList.add('hidden');
    skorAc(false, false); menuScreen.classList.remove('hidden');
    mesajGoster(uyariMetni || '');
  }

  function oyuncularDizi() {
    return Object.keys(players).map(function (id) {
      var p = players[id];
      return {
        id: p.id, name: p.name, team: p.team, isHost: !!p.isHost,
        x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2),
        yaw: +p.yaw.toFixed(2), pitch: +p.pitch.toFixed(2),
        c: p.c ? 1 : 0, w: p.w || 'rifle',
        prot: p.prot > 0 ? +p.prot.toFixed(1) : 0,
        hp: p.hp, alive: p.alive, k: p.k || 0, d: p.d || 0, ping: p.ping || 0
      };
    });
  }

  function herkesiDogur() {
    spawnIdx.blue = 0; spawnIdx.red = 0;
    Object.keys(players).forEach(function (id) {
      var p = players[id];
      var sp = dogusSec(p.team, id);
      p.x = sp.x; p.y = sp.y; p.z = sp.z; p.yaw = sp.yaw; p.pitch = 0;
      p.hp = MAX_HP; p.alive = true; p.c = 0; p.prot = SPAWN_PROT_TIME;
      if (p.id === localId) dogusUygula(sp);
      else if (remoteMeshes[p.id]) {
        remoteMeshes[p.id].group.position.set(sp.x, sp.y, sp.z);
        remoteMeshes[p.id].group.visible = true;
      }
    });
  }

  function hostMacBaslat(sifirla) {
    haritaKur(gameMode === 'ffa' ? 'ffa' : 'takim');
    if (sifirla) {
      scores = { blue: 0, red: 0 }; roundNum = 1;
      Object.keys(players).forEach(function (id) {
        players[id].k = 0; players[id].d = 0;
        players[id].team = gameMode === 'ffa' ? 'ffa' : players[id].team;
      });
    }
    var c = takimSayilari();
    herkesiDogur();
    lastWinner = '';
    if (gameMode === 'ffa') {
      roundTimer = FFA_MATCH_TIME;
      phase = c.total < 2 ? 'free' : 'playing';
      phaseTimer = 0;
    } else if (c.blue === 0 || c.red === 0) {
      roundTimer = TEAM_ROUND_TIME; phase = 'free'; phaseTimer = 0;
    } else {
      roundTimer = TEAM_ROUND_TIME; phase = 'countdown'; phaseTimer = COUNTDOWN_TIME;
    }
    $('hud-killfeed').innerHTML = '';
    arenaGoster();
    Ag.herkeseGonder({
      t: 'matchStart', gameMode: gameMode, players: oyuncularDizi(),
      scores: scores, phase: phase, targetGoal: targetGoal,
      roundNum: roundNum, roundTimer: roundTimer
    });
  }

  function hostYeniTur() {
    var c = takimSayilari();
    if (c.blue === 0 || c.red === 0) {
      phase = 'free'; herkesiDogur(); skorAc(false, false); hudGuncelle();
      Ag.herkeseGonder({ t: 'roundStart', players: oyuncularDizi(), scores: scores, phase: phase, roundNum: roundNum, roundTimer: roundTimer });
      return;
    }
    roundNum++; herkesiDogur();
    phase = 'countdown'; phaseTimer = COUNTDOWN_TIME; roundTimer = TEAM_ROUND_TIME;
    skorAc(false, false); hudGuncelle();
    Ag.herkeseGonder({ t: 'roundStart', players: oyuncularDizi(), scores: scores, phase: phase, roundNum: roundNum, roundTimer: roundTimer });
  }

  function hostMacBitir(winner) {
    lastWinner = winner; phase = 'matchEnd'; phaseTimer = 0;
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
    skorAc(true, true); hudGuncelle();
    Ag.herkeseGonder({ t: 'matchEnd', winner: winner, scores: scores, roundNum: roundNum, phase: phase, players: oyuncularDizi() });
  }

  function hostTurBitir(winner) {
    if (phase !== 'playing' || gameMode === 'ffa') return;
    lastWinner = winner;
    if (winner === 'blue') scores.blue++;
    else if (winner === 'red') scores.red++;
    if (scores.blue >= targetGoal || scores.red >= targetGoal) hostMacBitir(winner);
    else {
      phase = 'roundEnd'; phaseTimer = ROUND_END_TIME;
      skorAc(true, false); hudGuncelle();
      Ag.herkeseGonder({ t: 'roundEnd', winner: winner, scores: scores, roundNum: roundNum, phase: phase, players: oyuncularDizi() });
    }
  }

  function hostTurKontrol() {
    if (phase !== 'playing' || gameMode === 'ffa') return;
    var c = takimSayilari();
    if (c.blue === 0 || c.red === 0) { phase = 'free'; hudGuncelle(); return; }
    if (c.blueAlive === 0 && c.redAlive === 0) hostTurBitir('draw');
    else if (c.blueAlive === 0) hostTurBitir('red');
    else if (c.redAlive === 0) hostTurBitir('blue');
  }

  function hostLobiyeDon() {
    scores = { blue: 0, red: 0 }; roundNum = 1;
    Object.keys(players).forEach(function (id) {
      var p = players[id]; p.k = 0; p.d = 0; p.alive = true; p.hp = MAX_HP; p.prot = 0;
      if (gameMode !== 'ffa' && p.team === 'ffa') p.team = dengeliTakimSec();
    });
    lobiEkraniniAc();
    Ag.herkeseGonder({ t: 'lobby', gameMode: gameMode, players: oyuncularDizi(), targetGoal: targetGoal, phase: 'lobby' });
  }

  function ffaYenidenDogurOyuncu(id) {
    var p = players[id];
    if (!p || gameMode !== 'ffa') return;
    var sp = dogusSec('ffa', id);
    p.x = sp.x; p.y = sp.y; p.z = sp.z; p.yaw = sp.yaw; p.pitch = 0;
    p.hp = MAX_HP; p.alive = true; p.c = 0; p.prot = SPAWN_PROT_TIME;
    if (id === localId) { dogusUygula(sp); kilitle(); }
    else {
      if (remoteMeshes[id]) { remoteMeshes[id].group.position.set(sp.x, sp.y, sp.z); remoteMeshes[id].group.visible = true; }
      Ag.hedefeGonder(id, { t: 'respawnMe', x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw });
    }
  }

  // Isin kesisimleri
  function isinKure(ox, oy, oz, dx, dy, dz, cx, cy, cz, r, maxDist) {
    var lx = cx - ox, ly = cy - oy, lz = cz - oz;
    var tca = lx * dx + ly * dy + lz * dz;
    if (tca < 0) return -1;
    var d2 = lx * lx + ly * ly + lz * lz - tca * tca;
    if (d2 > r * r) return -1;
    var thc = Math.sqrt(r * r - d2);
    var t = tca - thc; if (t < 0) t = tca + thc;
    return (t >= 0 && t < maxDist) ? t : -1;
  }

  function isinKutu(ox, oy, oz, dx, dy, dz, mnX, mxX, mnY, mxY, mnZ, mxZ, maxDist) {
    var tmin = 0, tmax = maxDist;
    var pairs = [[ox, dx, mnX, mxX], [oy, dy, mnY, mxY], [oz, dz, mnZ, mxZ]];
    for (var i = 0; i < 3; i++) {
      var o = pairs[i][0], d = pairs[i][1], mn = pairs[i][2], mx = pairs[i][3];
      if (Math.abs(d) < 1e-6) { if (o < mn || o > mx) return -1; }
      else {
        var inv = 1 / d, t1 = (mn - o) * inv, t2 = (mx - o) * inv;
        if (t1 > t2) { var tmp = t1; t1 = t2; t2 = tmp; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return -1;
      }
    }
    return tmin >= 0 && tmin < maxDist ? tmin : -1;
  }

  function atesDogrulaVeUygula(shooterId, ox, oy, oz, dx, dy, dz, weaponName) {
    var shooter = players[shooterId];
    if (!shooter || !shooter.alive || (phase !== 'playing' && phase !== 'free')) return;
    // Ates eden kisinin dogus korumasi aninda biter
    shooter.prot = 0;
    if (shooterId === localId) myProtLeft = 0;

    var wKey = WEAPONS[weaponName] ? weaponName : 'rifle';
    var w = WEAPONS[wKey];
    var now = performance.now();
    if (hostLastShot[shooterId] && now - hostLastShot[shooterId] < w.fireInterval * 680) return;
    hostLastShot[shooterId] = now;

    var len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    dx /= len; dy /= len; dz /= len;

    tmpVecA.set(ox, oy, oz); tmpDir.set(dx, dy, dz);
    raycaster.set(tmpVecA, tmpDir); raycaster.near = 0.05; raycaster.far = 210;
    var wallHits = raycaster.intersectObjects(harita.carpismaMeshes, false);
    var hitDist = wallHits.length > 0 ? wallHits[0].distance : 210;
    var hitType = wallHits.length > 0 ? 'wall' : 'none';
    var targetId = null, isHead = false;

    var ids = Object.keys(players);
    for (var i = 0; i < ids.length; i++) {
      var tid = ids[i];
      if (tid === shooterId) continue;
      var tp = players[tid];
      if (!tp || !tp.alive) continue;
      if (gameMode !== 'ffa' && tp.team === shooter.team) continue;

      var headY = tp.c ? tp.y + 1.0 : tp.y + 1.56;
      var bodyH = tp.c ? 0.86 : 1.38;
      var th = isinKure(ox, oy, oz, dx, dy, dz, tp.x, headY, tp.z, 0.31, hitDist);
      if (th >= 0) { hitDist = th; targetId = tid; isHead = true; hitType = 'player'; continue; }
      var tb = isinKutu(ox, oy, oz, dx, dy, dz, tp.x - 0.45, tp.x + 0.45, tp.y, tp.y + bodyH, tp.z - 0.45, tp.z + 0.45, hitDist);
      if (tb >= 0) { hitDist = tb; targetId = tid; isHead = false; hitType = 'player'; }
    }

    var hx = ox + dx * hitDist, hy = oy + dy * hitDist, hz = oz + dz * hitDist;
    var wallNorm = null;
    if (hitType === 'wall' && wallHits.length > 0 && wallHits[0].face) {
      wallNorm = wallHits[0].face.normal.clone().transformDirection(wallHits[0].object.matrixWorld);
    }
    if (targetId && players[targetId] && players[targetId].prot > 0) hitType = 'shield';
    if (shooterId !== localId) {
      radarBlips[shooterId] = performance.now() + 1500;
      efektEkle(ox, oy - 0.14, oz, hx, hy, hz, hitType, wallNorm);
    } else {
      var mv = new THREE.Vector3();
      namluUcuDunya(mv);
      efektEkle(mv.x, mv.y, mv.z, hx, hy, hz, hitType, wallNorm);
    }

    Ag.herkeseGonder({ t: 'fxShot', id: shooterId, ox: ox, oy: oy - 0.14, oz: oz, hx: hx, hy: hy, hz: hz, hitType: hitType }, shooterId);

    if (targetId && players[targetId]) {
      var victim = players[targetId];
      if (victim.prot > 0) {
        if (shooterId === localId) { hitmarkerGoster(false, false, true); sesCal('kalkan'); }
        else Ag.hedefeGonder(shooterId, { t: 'protected' });
        return;
      }

      victim.hp = Math.max(0, victim.hp - (isHead ? w.dmgHead : w.dmgBody));
      var killed = victim.hp <= 0;
      if (shooterId === localId) { hitmarkerGoster(isHead, killed, false); sesCal(killed ? 'oldur' : (isHead ? 'kafa' : 'isabet')); }
      else Ag.hedefeGonder(shooterId, { t: 'hitOk', head: isHead, kill: killed });

      if (targetId === localId) { hp = victim.hp; hasarEfekti(shooter.x, shooter.z); }
      else Ag.hedefeGonder(targetId, { t: 'dmg', hp: victim.hp, sx: shooter.x, sz: shooter.z });

      if (killed) {
        victim.alive = false; victim.d = (victim.d || 0) + 1; shooter.k = (shooter.k || 0) + 1;
        var killMsg = {
          t: 'kill', killerId: shooterId, killerName: shooter.name, killerTeam: shooter.team,
          victimId: targetId, victimName: victim.name, victimTeam: victim.team,
          head: isHead, weapon: wKey
        };
        killFeedEkle(killMsg); Ag.herkeseGonder(killMsg);

        if (targetId === localId) { alive = false; olumEkraniAc(killMsg); }
        else if (remoteMeshes[targetId]) remoteMeshes[targetId].group.visible = false;

        if (gameMode === 'ffa') {
          if (phase === 'playing' && shooter.k >= targetGoal) hostMacBitir(shooter.name);
        } else {
          hostTurKontrol();
        }
      }
      hudGuncelle();
    }
  }

  function hitmarkerGoster(head, kill, shield) {
    hitmarkerTimer = kill ? 0.24 : 0.18;
    var el = $('hitmarker');
    el.classList.toggle('head', !!head);
    el.classList.toggle('kill', !!kill);
    el.classList.toggle('shield', !!shield);
    el.style.opacity = '1';
    if (shield) {
      shieldTxtTimer = 0.45;
      $('hm-shield-txt').classList.remove('hidden');
    }
  }

  function hasarEfekti(sx, sz) {
    damageFlash = 0.62;
    flinch = 0.045;
    if (typeof sx === 'number' && typeof sz === 'number') {
      dmgSrcX = sx; dmgSrcZ = sz; dmgDirTimer = 0.7;
      $('dmg-dir-wrap').classList.remove('hidden');
    }
    sesCal('hasar');
  }

  function olumEkraniAc(killMsg) {
    ads = false; crouching = false; sprinting = false; reloading = false; mouseDown = false;
    lastKillerId = killMsg.killerId || null;
    pauseOverlay.classList.add('hidden');
    if (gameMode === 'ffa') {
      if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
      ffaRespawnLeft = FFA_RESPAWN_WAIT;
      var wName = WEAPONS[killMsg.weapon] ? WEAPONS[killMsg.weapon].ad : 'Silah';
      $('ffa-death-info').textContent = killMsg.killerName + ' seni ' + wName + ' ile eledi';
      $('btn-ffa-respawn').disabled = true;
      $('btn-ffa-respawn').textContent = 'Tekrar Doğ (2)';
      silahPaneliTasi('ffa-weapon-slot');
      ffaDeathScreen.classList.remove('hidden');
    } else {
      specPos.x = pos.x; specPos.y = Math.max(2.5, pos.y + 3); specPos.z = pos.z;
      specCamPos.x = pos.x; specCamPos.y = pos.y + 2.2; specCamPos.z = pos.z;
      $('spec-weapon-slot').classList.add('hidden');
      izleyiciHedefSec(true);
    }
  }

  function gorusAcik(ax, ay, az, bx, by, bz) {
    var dx = bx - ax, dy = by - ay, dz = bz - az;
    var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist < 0.2) return true;
    dx /= dist; dy /= dist; dz /= dist;
    var boxes = harita.kutular;
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      if (isinKutu(ax, ay, az, dx, dy, dz, b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ, dist - 0.1) >= 0) {
        return false;
      }
    }
    return true;
  }

  function canliTakimArkadaslari() {
    var out = [];
    Object.keys(players).forEach(function (id) {
      var p = players[id];
      if (p.id !== localId && p.team === myTeam && p.alive) out.push(p.id);
    });
    return out;
  }

  function izleyiciHedefSec(reset, step) {
    var list = canliTakimArkadaslari();
    if (!list.length) {
      specTargetId = null;
      $('spec-target').textContent = 'Serbest Kamera · WASD / Space / C';
      return;
    }
    if (reset || !specTargetId || list.indexOf(specTargetId) === -1) specTargetId = list[0];
    else {
      var idx = list.indexOf(specTargetId);
      specTargetId = list[(idx + (step || 1) + list.length) % list.length];
    }
    var tp = players[specTargetId];
    $('spec-target').textContent = 'İZLENİYOR: ' + (tp ? tp.name : '') + ' • ' + (tp ? Math.max(0, Math.round(tp.hp)) : 100) + ' HP • Sol/Sağ Tık: Değiştir';
  }

  function atesEt() {
    if (!inArena() || !pointerLocked || !alive || reloading || fireCooldown > 0 || switchTimer > 0 || wpOverlayOpen) return;
    if (phase === 'countdown' || phase === 'roundEnd' || phase === 'matchEnd') return;
    var w = WEAPONS[curWeapon];
    if (!w.auto && semiLocked) return;
    if (ammoMap[curWeapon] <= 0) { sarjorYenile(); sesCal('bos'); return; }
    if (!w.auto) semiLocked = true;

    sprinting = false; myProtLeft = 0;
    ammoMap[curWeapon]--;
    fireCooldown = w.fireInterval;
    recoil = Math.min(0.16, recoil + w.recoilKick);
    pitch = Math.min(1.46, pitch + w.recoilPitch * (ads ? 0.55 : 1) * (crouching ? 0.72 : 1));
    muzzleTimer = 0.045;
    muzzleLight.intensity = 2.2;
    vmFlashes[curWeapon].visible = true;
    sesCal(curWeapon);

    var speed = Math.sqrt(vel.x * vel.x + vel.z * vel.z);
    var spread = ads ? w.spreadAds : w.spreadBase;
    if (crouching) spread *= 0.62;
    if (speed > 1.5) spread *= 1 + Math.min(1.6, speed / BASE_SPEED);
    if (!onGround) spread *= 2.4;

    camera.getWorldPosition(tmpVecA);
    camera.getWorldDirection(tmpDir);
    tmpDir.x += (Math.random() - 0.5) * 2 * spread;
    tmpDir.y += (Math.random() - 0.5) * 2 * spread;
    tmpDir.z += (Math.random() - 0.5) * 2 * spread;
    tmpDir.normalize();

    var m = Ag.getMode();
    if (m === 'solo' || m === 'host') atesDogrulaVeUygula(localId, tmpVecA.x, tmpVecA.y, tmpVecA.z, tmpDir.x, tmpDir.y, tmpDir.z, curWeapon);
    else if (m === 'client') {
      raycaster.set(tmpVecA, tmpDir); raycaster.near = 0.05; raycaster.far = 210;
      var wh = raycaster.intersectObjects(harita.carpismaMeshes, false);
      var md = wh.length > 0 ? wh[0].distance : 210;
      var wallNorm = (wh.length > 0 && wh[0].face) ? wh[0].face.normal.clone().transformDirection(wh[0].object.matrixWorld) : null;
      var mv = new THREE.Vector3();
      namluUcuDunya(mv);
      efektEkle(mv.x, mv.y, mv.z,
        tmpVecA.x + tmpDir.x * md, tmpVecA.y + tmpDir.y * md, tmpVecA.z + tmpDir.z * md, wh.length > 0 ? 'wall' : 'none', wallNorm);
      Ag.atesGonder(tmpVecA.x, tmpVecA.y, tmpVecA.z, tmpDir.x, tmpDir.y, tmpDir.z, curWeapon);
    }

    if (ammoMap[curWeapon] === 0) sarjorYenile();
    hudGuncelle();
  }

  function sarjorYenile() {
    var w = WEAPONS[curWeapon];
    if (!inArena() || !alive || reloading || ammoMap[curWeapon] >= w.mag) return;
    reloading = true; ads = false; reloadTimer = w.reloadTime;
    sesCal('sarjor'); hudGuncelle();
  }

  // Ag geri cagrilari
  Ag.bagla({
    onStartSolo: function (id, name, gMode) {
      gameMode = gMode === 'ffa' ? 'ffa' : 'team';
      targetGoal = gameMode === 'ffa' ? 15 : 5;
      haritaKur(gameMode === 'ffa' ? 'ffa' : 'takim');
      localId = id; myName = name; myTeam = gameMode === 'ffa' ? 'ffa' : 'blue';
      scores = { blue: 0, red: 0 }; roundNum = 1; players = {};
      var sp = dogusSec(myTeam, id);
      players[id] = { id: id, name: name, team: myTeam, isHost: true, x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw, pitch: 0, c: 0, w: selPrimary, prot: SPAWN_PROT_TIME, hp: MAX_HP, alive: true, k: 0, d: 0, ping: 0 };
      phase = 'free'; roundTimer = gameMode === 'ffa' ? FFA_MATCH_TIME : TEAM_ROUND_TIME;
      dogusUygula(sp); arenaGoster();
    },
    onHostReady: function (id, kod, name) {
      gameMode = 'team'; targetGoal = 5;
      localId = id; myName = name; myTeam = 'blue';
      scores = { blue: 0, red: 0 }; roundNum = 1; players = {};
      var sp = dogusSec('blue', id);
      players[id] = { id: id, name: name, team: 'blue', isHost: true, x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw, pitch: 0, c: 0, w: selPrimary, prot: 0, hp: MAX_HP, alive: true, k: 0, d: 0, ping: 0 };
      lobiEkraniniAc();
    },
    getPlayerCount: function () { return Object.keys(players).length; },
    onClientJoin: function (id, rawName) {
      if (Object.keys(players).length >= Ag.MAX_OYUNCU) return null;
      var team = dengeliTakimSec();
      var sp = dogusSec(team, id);
      var spawnAlive = (phase === 'lobby' || phase === 'free' || phase === 'countdown' || gameMode === 'ffa');
      var p = {
        id: id, name: isimTemizle(rawName), team: team, isHost: false,
        x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw, pitch: 0,
        c: 0, w: 'rifle', prot: spawnAlive ? SPAWN_PROT_TIME : 0,
        hp: MAX_HP, alive: spawnAlive, k: 0, d: 0, ping: 0
      };
      players[id] = p; oyuncuModeliEkle(p);
      if (phase === 'lobby') lobiGuncelle();
      else {
        toast(p.name + ' odaya katıldı');
        if (phase === 'free') {
          var c = takimSayilari();
          if ((gameMode === 'ffa' && c.total >= 2) || (gameMode === 'team' && c.blue > 0 && c.red > 0)) hostMacBaslat(true);
        }
        hudGuncelle();
      }
      return {
        t: 'welcome', id: id, code: Ag.getRoomCode(), gameMode: gameMode,
        team: p.team, spawn: sp, player: p, players: oyuncularDizi(),
        scores: scores, phase: phase, targetGoal: targetGoal,
        roundNum: roundNum, roundTimer: roundTimer, winner: lastWinner
      };
    },
    onClientSwitchTeam: function (id) {
      var p = players[id];
      if (!p || phase !== 'lobby' || gameMode === 'ffa') return;
      var hedef = p.team === 'blue' ? 'red' : 'blue';
      if (takimSayilari()[hedef] >= 4) return;
      p.team = hedef; oyuncuModeliYenile(p); lobiGuncelle();
      Ag.herkeseGonder({ t: 'lobby', gameMode: gameMode, players: oyuncularDizi(), targetGoal: targetGoal, phase: 'lobby' });
    },
    onClientRespawnReq: function (id) { ffaYenidenDogurOyuncu(id); },
    onClientLeft: function (id) {
      var p = players[id];
      if (p && inArena()) toast(p.name + ' ayrıldı');
      delete players[id]; delete hostLastShot[id]; oyuncuModeliSil(id);
      if (phase === 'lobby') lobiGuncelle();
      else { hostTurKontrol(); hudGuncelle(); }
    },
    onClientPos: function (id, msg) {
      var p = players[id];
      if (!p || !p.alive) return;
      p.x = Math.max(-harita.sinirX, Math.min(harita.sinirX, Number(msg.x) || p.x));
      p.y = Math.max(0, Math.min(8, Number(msg.y) || 0));
      p.z = Math.max(-harita.sinirZ, Math.min(harita.sinirZ, Number(msg.z) || p.z));
      p.yaw = Number(msg.yaw) || 0; p.pitch = Number(msg.pitch) || 0;
      p.c = msg.c ? 1 : 0; p.w = WEAPONS[msg.w] ? msg.w : 'rifle';
      if (typeof msg.ping === 'number') p.ping = Math.max(0, Math.min(999, Math.round(msg.ping)));
    },
    onClientShot: function (id, msg) {
      atesDogrulaVeUygula(id, Number(msg.ox) || 0, Number(msg.oy) || 0, Number(msg.oz) || 0, Number(msg.dx) || 0, Number(msg.dy) || 0, Number(msg.dz) || -1, msg.w);
    },
    getStateSnapshot: function () {
      if (phase === 'lobby') return null;
      return { t: 'state', gameMode: gameMode, players: oyuncularDizi(), scores: scores, phase: phase, roundNum: roundNum, roundTimer: roundTimer, targetGoal: targetGoal };
    },
    onClientReady: function (msg) {
      gameMode = msg.gameMode === 'ffa' ? 'ffa' : 'team';
      haritaKur(gameMode === 'ffa' ? 'ffa' : 'takim');
      localId = msg.id; myTeam = msg.team;
      scores = msg.scores || { blue: 0, red: 0 };
      targetGoal = msg.targetGoal || (gameMode === 'ffa' ? 15 : 5);
      roundNum = msg.roundNum || 1; roundTimer = msg.roundTimer || TEAM_ROUND_TIME;
      lastWinner = msg.winner || ''; players = {}; tumUzakModelleriSil();
      msg.players.forEach(function (p) { players[p.id] = p; if (p.id !== localId) oyuncuModeliEkle(p); });
      if (msg.phase === 'lobby') lobiEkraniniAc();
      else {
        phase = msg.phase; dogusUygula(msg.spawn);
        if (players[localId] && !players[localId].alive) { alive = false; olumEkraniAc({ killerName: 'Rakip', weapon: 'rifle' }); }
        arenaGoster();
      }
    },
    onServerMsg: function (msg) {
      if (msg.t === 'lobby') {
        gameMode = msg.gameMode === 'ffa' ? 'ffa' : 'team';
        targetGoal = msg.targetGoal || targetGoal;
        var seen = {};
        msg.players.forEach(function (np) {
          seen[np.id] = true; players[np.id] = np;
          if (np.id === localId) myTeam = np.team; else oyuncuModeliYenile(np);
        });
        Object.keys(players).forEach(function (eid) { if (!seen[eid]) { delete players[eid]; oyuncuModeliSil(eid); } });
        if (phase !== 'lobby') lobiEkraniniAc(); else { haritaKur(gameMode === 'ffa' ? 'ffa' : 'takim'); lobiGuncelle(); }
      } else if (msg.t === 'matchStart' || msg.t === 'roundStart') {
        if (msg.gameMode) gameMode = msg.gameMode;
        haritaKur(gameMode === 'ffa' ? 'ffa' : 'takim');
        scores = msg.scores || scores; targetGoal = msg.targetGoal || targetGoal;
        roundNum = msg.roundNum || roundNum; roundTimer = msg.roundTimer || TEAM_ROUND_TIME;
        phase = msg.phase; phaseTimer = phase === 'countdown' ? COUNTDOWN_TIME : 0; lastWinner = '';
        if (msg.t === 'matchStart') $('hud-killfeed').innerHTML = '';
        msg.players.forEach(function (rp) {
          players[rp.id] = rp;
          if (rp.id === localId) { myTeam = rp.team; dogusUygula({ x: rp.x, y: rp.y, z: rp.z, yaw: rp.yaw }); }
          else { oyuncuModeliYenile(rp); if (remoteMeshes[rp.id]) { remoteMeshes[rp.id].group.position.set(rp.x, rp.y, rp.z); remoteMeshes[rp.id].group.visible = rp.alive !== false; } }
        });
        if (lobbyScreen.classList.contains('hidden')) { skorAc(false, false); silahKolRengiGuncelle(); hudGuncelle(); }
        else arenaGoster();
      } else if (msg.t === 'respawnMe') {
        dogusUygula({ x: msg.x, y: msg.y, z: msg.z, yaw: msg.yaw }); kilitle();
      } else if (msg.t === 'roundEnd' || msg.t === 'matchEnd') {
        scores = msg.scores || scores; roundNum = msg.roundNum || roundNum;
        lastWinner = msg.winner || ''; phase = msg.phase; phaseTimer = phase === 'roundEnd' ? ROUND_END_TIME : 0;
        if (msg.players) msg.players.forEach(function (p) { players[p.id] = p; });
        if (phase === 'matchEnd') { if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} } skorAc(true, true); }
        else skorAc(true, false);
        hudGuncelle();
      } else if (msg.t === 'state') {
        scores = msg.scores || scores; roundNum = msg.roundNum || roundNum;
        roundTimer = msg.roundTimer !== undefined ? msg.roundTimer : roundTimer;
        targetGoal = msg.targetGoal || targetGoal;
        if (msg.phase && phase !== 'lobby') phase = msg.phase;
        var seenS = {};
        msg.players.forEach(function (sp) {
          seenS[sp.id] = true;
          if (!players[sp.id]) { players[sp.id] = sp; if (sp.id !== localId) oyuncuModeliEkle(sp); }
          else {
            var op = players[sp.id];
            op.hp = sp.hp; op.alive = sp.alive; op.k = sp.k; op.d = sp.d; op.ping = sp.ping; op.team = sp.team; op.prot = sp.prot;
            if (sp.id !== localId) { op.x = sp.x; op.y = sp.y; op.z = sp.z; op.yaw = sp.yaw; op.pitch = sp.pitch; op.c = sp.c; op.w = sp.w; }
          }
          if (remoteMeshes[sp.id]) {
            remoteMeshes[sp.id].group.visible = sp.alive !== false;
            remoteMeshes[sp.id].shield.visible = (sp.prot || 0) > 0;
          }
        });
        Object.keys(players).forEach(function (eid) { if (!seenS[eid]) { delete players[eid]; oyuncuModeliSil(eid); } });
        hudGuncelle();
      } else if (msg.t === 'pJoin') {
        if (!players[msg.player.id]) {
          players[msg.player.id] = msg.player;
          if (msg.player.id !== localId) oyuncuModeliEkle(msg.player);
          if (phase === 'lobby') lobiGuncelle(); else { toast(msg.player.name + ' odaya katıldı'); hudGuncelle(); }
        }
      } else if (msg.t === 'pLeave') {
        if (players[msg.id] && inArena()) toast(players[msg.id].name + ' ayrıldı');
        delete players[msg.id]; oyuncuModeliSil(msg.id);
        if (phase === 'lobby') lobiGuncelle(); else hudGuncelle();
      } else if (msg.t === 'fxShot') {
        if (msg.id !== localId) {
          radarBlips[msg.id] = performance.now() + 1500;
          efektEkle(msg.ox, msg.oy, msg.oz, msg.hx, msg.hy, msg.hz, msg.hitType);
        }
      } else if (msg.t === 'hitOk') {
        hitmarkerGoster(msg.head, msg.kill, false); sesCal(msg.kill ? 'oldur' : (msg.head ? 'kafa' : 'isabet'));
      } else if (msg.t === 'protected') {
        hitmarkerGoster(false, false, true); sesCal('kalkan');
      } else if (msg.t === 'dmg') {
        hp = msg.hp; hasarEfekti(msg.sx, msg.sz); hudGuncelle();
      } else if (msg.t === 'kill') {
        killFeedEkle(msg);
        if (msg.victimId === localId) { alive = false; olumEkraniAc(msg); }
        else if (remoteMeshes[msg.victimId]) remoteMeshes[msg.victimId].group.visible = false;
        hudGuncelle();
      }
    },
    onPing: function (ms) { $('val-ping').textContent = ms; },
    onHostLost: function (txt) { oyundanCik(txt); },
    onError: function (txt) { mesajGoster(txt); }
  });

  // Guvenli ayrilmis X/Z ve Y AABB carpisma cozumu
  function kutuBul(nx, ny, nz, h) {
    var r = PLAYER_RADIUS, boxes = harita.kutular;
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      if (nx + r > b.minX && nx - r < b.maxX &&
          nz + r > b.minZ && nz - r < b.maxZ &&
          ny + h > b.minY && ny < b.maxY) return b;
    }
    return null;
  }

  function yatayIt(b) {
    var r = PLAYER_RADIUS;
    var left = Math.abs((pos.x + r) - b.minX);
    var right = Math.abs(b.maxX - (pos.x - r));
    var front = Math.abs((pos.z + r) - b.minZ);
    var back = Math.abs(b.maxZ - (pos.z - r));
    var m = Math.min(left, right, front, back);
    if (m === left) pos.x = b.minX - r - 0.002;
    else if (m === right) pos.x = b.maxX + r + 0.002;
    else if (m === front) pos.z = b.minZ - r - 0.002;
    else pos.z = b.maxZ + r + 0.002;
  }

  function destekY(x, z, curY) {
    var gy = 0;
    var ry = Harita.rampaYukseklik(harita.rampalar, x, z);
    if (ry >= 0 && ry <= curY + 0.85) gy = Math.max(gy, ry);
    var r = PLAYER_RADIUS, boxes = harita.kutular;
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      if (b.noStand) continue;
      if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) {
        if (b.maxY <= curY + 0.45 && b.maxY > gy) gy = b.maxY;
      }
    }
    return gy;
  }

  function rampaYanCarpti(nx, nz, curY, stepLift) {
    var r = PLAYER_RADIUS * 0.72;
    var rampalar = harita.rampalar;
    for (var i = 0; i < rampalar.length; i++) {
      var rm = rampalar[i];
      var minX = rm.x - rm.w / 2, maxX = rm.x + rm.w / 2;
      var minZ = rm.z - rm.d / 2, maxZ = rm.z + rm.d / 2;
      if (nx + r > minX && nx - r < maxX && nz + r > minZ && nz - r < maxZ) {
        var h = Harita.rampaYukseklik([rm], Math.max(minX, Math.min(maxX, nx)), Math.max(minZ, Math.min(maxZ, nz)));
        if (h > curY + stepLift + 0.28) return true;
      }
    }
    return false;
  }

  function fizikGuncelle(dt) {
    if (!alive) {
      if (gameMode === 'ffa') {
        if (ffaRespawnLeft > 0) {
          ffaRespawnLeft = Math.max(0, ffaRespawnLeft - dt);
          var btn = $('btn-ffa-respawn');
          if (ffaRespawnLeft > 0) btn.textContent = 'Tekrar Doğ (' + Math.ceil(ffaRespawnLeft) + ')';
          else { btn.disabled = false; btn.textContent = 'Tekrar Doğ (Space)'; }
        }
      } else if (!specTargetId && pointerLocked) {
        var ss = 16 * dt, sy = Math.sin(yaw), cy = Math.cos(yaw);
        if (keys.KeyW) { specPos.x -= sy * ss; specPos.z -= cy * ss; }
        if (keys.KeyS) { specPos.x += sy * ss; specPos.z += cy * ss; }
        if (keys.KeyA) { specPos.x -= cy * ss; specPos.z += sy * ss; }
        if (keys.KeyD) { specPos.x += cy * ss; specPos.z -= sy * ss; }
        if (keys.Space) specPos.y += ss * 0.7;
        if (keys.KeyC) specPos.y = Math.max(1.2, specPos.y - ss * 0.7);
        specPos.x = Math.max(-harita.sinirX, Math.min(harita.sinirX, specPos.x));
        specPos.z = Math.max(-harita.sinirZ, Math.min(harita.sinirZ, specPos.z));
      }
      return;
    }

    var wantCrouch = !!(pointerLocked && keys.KeyC && !wpOverlayOpen);
    if (!wantCrouch && crouching && kutuBul(pos.x, pos.y + 0.08, pos.z, STAND_HEIGHT - 0.08)) wantCrouch = true;
    crouching = wantCrouch;
    curHeight += ((crouching ? CROUCH_HEIGHT : STAND_HEIGHT) - curHeight) * Math.min(1, dt * 14);
    curEye += ((crouching ? CROUCH_EYE : STAND_EYE) - curEye) * Math.min(1, dt * 14);

    var lockedMove = (phase === 'countdown' || phase === 'roundEnd' || phase === 'matchEnd' || wpOverlayOpen);
    var fx = 0, fz = 0;
    if (pointerLocked && !lockedMove) {
      if (keys.KeyW) fz += 1;
      if (keys.KeyS) fz -= 1;
      if (keys.KeyA) fx -= 1;
      if (keys.KeyD) fx += 1;
    }

    sprinting = pointerLocked && !lockedMove && (keys.ShiftLeft || keys.ShiftRight) && fz > 0 && !crouching && !ads && !mouseDown;
    var sinY = Math.sin(yaw), cosY = Math.cos(yaw);
    var mx = -sinY * fz + cosY * fx, mz = -cosY * fz - sinY * fx;
    var mlen = Math.sqrt(mx * mx + mz * mz);
    if (mlen > 0) { mx /= mlen; mz /= mlen; }

    var hiz = BASE_SPEED * WEAPONS[curWeapon].moveMult;
    if (sprinting) hiz *= 1.38;
    if (crouching) hiz *= 0.56;
    if (ads) hiz *= 0.7;

    vel.x += (mx * hiz - vel.x) * Math.min(1, dt * 14);
    vel.z += (mz * hiz - vel.z) * Math.min(1, dt * 14);

    if (pointerLocked && !lockedMove && keys.Space && onGround) { vel.y = JUMP_VEL; onGround = false; sesCal('zipla'); }
    prevVelY = vel.y;
    vel.y -= GRAVITY * dt;

    // 1) Yatay hareket (X sonra Z) - ASLA -Y itmez (rampa yan duvarlari dahil)
    var stepLift = 0.42;
    var tx = pos.x + vel.x * dt;
    if (!kutuBul(tx, pos.y + stepLift, pos.z, curHeight - stepLift) && !rampaYanCarpti(tx, pos.z, pos.y, stepLift)) pos.x = tx;
    else vel.x = 0;

    var tz = pos.z + vel.z * dt;
    if (!kutuBul(pos.x, pos.y + stepLift, tz, curHeight - stepLift) && !rampaYanCarpti(pos.x, tz, pos.y, stepLift)) pos.z = tz;
    else vel.z = 0;

    // 2) Dikey hareket (Y) + rampa ve zemin siniri
    var floorY = destekY(pos.x, pos.z, pos.y);
    var ty = pos.y + vel.y * dt;
    onGround = false;

    if (ty <= floorY) {
      pos.y = floorY; vel.y = 0; onGround = true;
    } else {
      var ceil = kutuBul(pos.x, ty, pos.z, curHeight);
      if (ceil) {
        if (vel.y < 0 && pos.y >= ceil.maxY - 0.5) {
          pos.y = ceil.maxY; vel.y = 0; onGround = true;
        } else if (vel.y > 0 && pos.y + curHeight <= ceil.minY + 0.35) {
          pos.y = Math.max(floorY, ceil.minY - curHeight); vel.y = 0;
        } else {
          pos.y = Math.max(floorY, ty);
        }
      } else {
        pos.y = ty;
      }
    }

    // 3) Sikisma kurtarma ve sert zemin/sinir korumasi
    var stuck = kutuBul(pos.x, pos.y + stepLift, pos.z, curHeight - stepLift);
    if (stuck) yatayIt(stuck);
    pos.x = Math.max(-harita.sinirX, Math.min(harita.sinirX, pos.x));
    pos.z = Math.max(-harita.sinirZ, Math.min(harita.sinirZ, pos.z));
    if (pos.y < 0) { pos.y = 0; vel.y = 0; onGround = true; }

    if (!wasOnGround && onGround && prevVelY < -3.5) {
      landDip = Math.min(0.14, -prevVelY * 0.011);
      sesCal('inis');
    }
    wasOnGround = onGround;

    var moveSpd = Math.sqrt(vel.x * vel.x + vel.z * vel.z);
    if (onGround && moveSpd > 1.3 && !lockedMove) {
      stepTimer -= dt;
      if (stepTimer <= 0) {
        sesCal(crouching ? 'adimKisik' : 'adim');
        stepTimer = sprinting ? 0.27 : (crouching ? 0.52 : 0.39);
      }
    } else {
      stepTimer = 0.08;
    }

    if (players[localId]) {
      var me = players[localId];
      me.x = pos.x; me.y = pos.y; me.z = pos.z;
      me.yaw = yaw; me.pitch = pitch;
      me.c = crouching ? 1 : 0; me.w = curWeapon;
    }
  }

  // Ana dongu
  var prevTime = performance.now();
  function dongu(now) {
    requestAnimationFrame(dongu);
    var dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;

    fpsFrames++; fpsAccum += dt;
    if (fpsAccum >= 0.5) {
      $('val-fps').textContent = Math.round(fpsFrames / fpsAccum);
      fpsFrames = 0; fpsAccum = 0;
      if (inArena()) { hudGuncelle(); skorTablosuGuncelle(); }
    }

    if (!inArena()) {
      var t = now * 0.00012;
      camera.fov = BASE_FOV; camera.updateProjectionMatrix();
      var rad = harita.tip === 'ffa' ? 46 : 38;
      camera.position.set(Math.sin(t) * rad, 22, Math.cos(t) * rad);
      camera.lookAt(0, 2, 0);
      renderer.clear();
      renderer.render(scene, camera);
      return;
    }

    // Dogus korumasi geri sayimi (sadece tur aktifken azalir; 3-2-1 kilidinde donar!)
    if (phase === 'playing' || phase === 'free') {
      if (myProtLeft > 0) myProtLeft = Math.max(0, myProtLeft - dt);
      if (Ag.getMode() === 'host' || Ag.getMode() === 'solo') {
        Object.keys(players).forEach(function (id) {
          if (players[id].prot > 0) players[id].prot = Math.max(0, players[id].prot - dt);
        });
      }
    }

    // Tur / mac zamanlayicisi
    if (Ag.getMode() === 'host') {
      if (phase === 'countdown') {
        phaseTimer -= dt;
        $('val-countdown').textContent = Math.max(1, Math.ceil(phaseTimer));
        if (phaseTimer <= 0) { phase = 'playing'; hudGuncelle(); }
      } else if (phase === 'playing') {
        roundTimer -= dt;
        if (roundTimer <= 0) {
          roundTimer = 0;
          if (gameMode === 'ffa') {
            var sorted = Object.keys(players).map(function (i) { return players[i]; });
            sorted.sort(function (a, b) { return (b.k - a.k) || (a.d - b.d); });
            hostMacBitir(sorted[0] ? sorted[0].name : 'Kimse');
          } else {
            var tc = takimSayilari();
            if (tc.blueAlive > tc.redAlive) hostTurBitir('blue');
            else if (tc.redAlive > tc.blueAlive) hostTurBitir('red');
            else hostTurBitir('draw');
          }
        }
      } else if (phase === 'roundEnd') {
        phaseTimer -= dt;
        if (phaseTimer <= 0) hostYeniTur();
      }
    } else if (Ag.getMode() === 'client') {
      if (phase === 'countdown' || phase === 'roundEnd') phaseTimer = Math.max(0, phaseTimer - dt);
      else if (phase === 'playing') roundTimer = Math.max(0, roundTimer - dt);
    }

    fizikGuncelle(dt);

    // Kamera (sert zemin alt siniri, flinch, landing dip + izleyici / kill-cam)
    landDip = Math.max(0, landDip - dt * 0.85);
    flinch = Math.max(0, flinch - dt * 0.3);
    if (alive) {
      camera.position.set(pos.x, Math.max(0.35, pos.y + curEye - landDip), pos.z);
      camera.rotation.y = yaw;
      camera.rotation.x = Math.max(-1.46, Math.min(1.46, pitch + recoil * 0.24 - flinch));
      camera.rotation.z = flinch * 0.65;
    } else if (gameMode === 'ffa') {
      camera.position.set(pos.x, Math.max(1.2, pos.y + 1.8), pos.z);
      var killer = lastKillerId ? players[lastKillerId] : null;
      if (killer && killer.alive) {
        camera.lookAt(killer.x, killer.y + 1.4, killer.z);
      } else {
        camera.rotation.y = yaw; camera.rotation.x = pitch; camera.rotation.z = 0;
      }
    } else {
      var target = specTargetId ? players[specTargetId] : null;
      if (target && target.alive) {
        var back = 3.2, sy = Math.sin(target.yaw || 0), cy = Math.cos(target.yaw || 0);
        var gx = target.x + sy * back, gy = Math.max(0.8, target.y + (target.c ? 1.85 : 2.35)), gz = target.z + cy * back;
        var sk = 1 - Math.exp(-10 * dt);
        specCamPos.x += (gx - specCamPos.x) * sk;
        specCamPos.y += (gy - specCamPos.y) * sk;
        specCamPos.z += (gz - specCamPos.z) * sk;
        camera.position.set(specCamPos.x, specCamPos.y, specCamPos.z);
        camera.lookAt(target.x, target.y + (target.c ? 1.0 : 1.45), target.z);
      } else {
        if (specTargetId) izleyiciHedefSec(true);
        camera.position.set(specPos.x, Math.max(0.8, specPos.y), specPos.z);
        camera.rotation.y = yaw; camera.rotation.x = pitch; camera.rotation.z = 0;
      }
    }

    // Silah animasyonu, ADS & sniper durbunu
    var wInfo = WEAPONS[curWeapon];
    var targetFov = ads && alive && !wpOverlayOpen ? wInfo.adsFov : (sprinting && alive ? SPRINT_FOV : BASE_FOV);
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 13);
    camera.updateProjectionMatrix();

    if (fireCooldown > 0) fireCooldown -= dt;
    if (switchTimer > 0) switchTimer = Math.max(0, switchTimer - dt);
    if (mouseDown && pointerLocked && alive && !reloading) atesEt();
    if (reloading) {
      reloadTimer -= dt;
      if (reloadTimer <= 0) { reloading = false; ammoMap[curWeapon] = wInfo.mag; hudGuncelle(); }
    }

    var isAdsNow = ads && alive && !reloading && switchTimer <= 0 && !wpOverlayOpen;
    adsBlend += ((isAdsNow ? 1 : 0) - adsBlend) * Math.min(1, dt * 15);
    reloadBlend += ((reloading && alive ? 1 : 0) - reloadBlend) * Math.min(1, dt * 12);
    recoil = Math.max(0, recoil - dt * 0.36);

    var showScope = !!(wInfo.scope && adsBlend > 0.72 && alive);
    $('sniper-scope').classList.toggle('hidden', !showScope);
    $('crosshair').style.opacity = (alive && phase !== 'matchEnd' && !showScope && adsBlend < 0.35) ? '1' : '0';

    var speed = Math.sqrt(vel.x * vel.x + vel.z * vel.z);
    var bobAmp = (sprinting ? 0.02 : 0.01) * (1 - adsBlend * 0.85);
    var bobFreq = sprinting ? 0.016 : 0.011;
    var bobX = onGround && alive ? Math.cos(now * bobFreq * 0.5) * Math.min(1, speed / BASE_SPEED) * bobAmp : 0;
    var bobY = onGround && alive ? Math.sin(now * bobFreq) * Math.min(1, speed / BASE_SPEED) * bobAmp : 0;

    swayX += (0 - swayX) * Math.min(1, dt * 11);
    swayY += (0 - swayY) * Math.min(1, dt * 11);
    var swMult = 1 - adsBlend * 0.72;

    weaponRoot.visible = alive && phase !== 'matchEnd' && !showScope;
    weaponRoot.position.set(
      wInfo.hip[0] + (wInfo.ads[0] - wInfo.hip[0]) * adsBlend + bobX + swayX * swMult + (sprinting ? -0.05 : 0),
      wInfo.hip[1] + (wInfo.ads[1] - wInfo.hip[1]) * adsBlend + bobY + swayY * swMult - landDip * 0.45 - reloadBlend * 0.065 - (switchTimer / 0.22) * 0.16,
      wInfo.hip[2] + (wInfo.ads[2] - wInfo.hip[2]) * adsBlend + recoil * 0.44
    );
    weaponRoot.rotation.set(
      recoil * 1.05 - reloadBlend * 0.28 + swayY * 1.4 * swMult,
      (sprinting ? 0.42 : 0) + swayX * 1.6 * swMult,
      sprinting ? -0.22 : reloadBlend * 0.16
    );
    if (muzzleLight.intensity > 0) {
      muzzleLight.position.set(camera.position.x, camera.position.y - 0.1, camera.position.z);
      muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 42);
    }
    if (dmgDirTimer > 0) {
      dmgDirTimer -= dt;
      if (dmgDirTimer <= 0) $('dmg-dir-wrap').classList.add('hidden');
      else {
        var ang = Math.atan2(dmgSrcX - pos.x, dmgSrcZ - pos.z) + yaw + Math.PI;
        $('dmg-dir-wrap').style.transform = 'rotate(' + (-ang) + 'rad)';
      }
    }
    if (vmFlashes[curWeapon]) {
      vmFlashes[curWeapon].scale.setScalar(adsBlend > 0.45 ? 0.34 : 1.0);
    }
    if (vmMags[curWeapon]) {
      var baseMagY = curWeapon === 'smg' ? -0.12 : (curWeapon === 'pistol' ? -0.095 : (curWeapon === 'heavy' ? -0.1 : (curWeapon === 'sniper' ? -0.085 : -0.11)));
      vmMags[curWeapon].position.y = baseMagY - reloadBlend * 0.1;
    }

    if (muzzleTimer > 0) {
      muzzleTimer -= dt;
      if (muzzleTimer <= 0) Object.keys(vmFlashes).forEach(function (k) { vmFlashes[k].visible = false; });
    }
    if (hitmarkerTimer > 0) {
      hitmarkerTimer -= dt;
      if (hitmarkerTimer <= 0) $('hitmarker').style.opacity = '0';
    }
    if (shieldTxtTimer > 0) {
      shieldTxtTimer -= dt;
      if (shieldTxtTimer <= 0) $('hm-shield-txt').classList.add('hidden');
    }
    if (damageFlash > 0) {
      damageFlash = Math.max(0, damageFlash - dt * 2.2);
      $('hud-damage').style.opacity = damageFlash.toFixed(2);
    }

    var gap = 5 + Math.min(10, speed * (sprinting ? 1.2 : 0.7)) + (onGround ? 0 : 12) + (crouching ? -2 : 0) + recoil * 48;
    $('crosshair').style.setProperty('--gap', Math.max(2, gap).toFixed(1) + 'px');

    // Uzak oyuncu interpolasyonu + egilme + kalkan + silah
    var lerpK = 1 - Math.exp(-15 * dt);
    Object.keys(remoteMeshes).forEach(function (id) {
      var p = players[id], rm = remoteMeshes[id];
      if (!p) return;
      var dx = p.x - rm.group.position.x, dz = p.z - rm.group.position.z;
      var d2 = dx * dx + dz * dz;
      if (d2 > 64) rm.group.position.set(p.x, p.y, p.z);
      else {
        rm.group.position.x += dx * lerpK;
        rm.group.position.y += (p.y - rm.group.position.y) * lerpK;
        rm.group.position.z += dz * lerpK;
      }
      var diffYaw = ((p.yaw - rm.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      rm.group.rotation.y += diffYaw * lerpK;
      rm.crouchBlend += ((p.c ? 1 : 0) - rm.crouchBlend) * lerpK;
      rm.bodyPivot.position.y = -0.46 * rm.crouchBlend;
      rm.legL.scale.y = 1 - 0.35 * rm.crouchBlend;
      rm.legR.scale.y = 1 - 0.35 * rm.crouchBlend;
      var isShort = p.w === 'pistol' || p.w === 'heavy';
      rm.wLong.visible = !isShort; rm.wShort.visible = isShort;
      rm.shield.visible = (p.prot || 0) > 0;

      // Duvar arkasinda ve FFA'da uzak mesafede isim/can etiketini gizle + yakinda olcek sinirla
      if (rm.tagSpr) {
        if (p.hp !== rm.lastHp) {
          rm.lastHp = p.hp;
          etiketCiz(rm.tagCtx, p.name, p.team, p.hp);
          rm.tagTex.needsUpdate = true;
        }
        var cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
        var tx = rm.group.position.x, ty = rm.group.position.y + (p.c ? 1.15 : 1.65), tz = rm.group.position.z;
        var cdx = tx - cx, cdy = ty - cy, cdz = tz - cz;
        var camDist2 = cdx * cdx + cdy * cdy + cdz * cdz;
        var farBlocked = (gameMode === 'ffa' && camDist2 > 3025);
        var visibleTag = !farBlocked && gorusAcik(cx, cy, cz, tx, ty, tz);
        rm.tagSpr.visible = visibleTag;
        if (visibleTag) {
          var dist = Math.sqrt(camDist2);
          var swScale = dist < 10 ? Math.max(0.45, dist * 0.13) : Math.min(2.1, Math.max(1.3, dist * 0.095));
          rm.tagSpr.scale.set(swScale, swScale * 0.22, 1);
        }
      }
      if (d2 > 0.002) {
        rm.walkPhase += dt * 11;
        var sw = Math.sin(rm.walkPhase) * 0.45;
        rm.legL.rotation.x = sw; rm.legR.rotation.x = -sw;
      } else { rm.legL.rotation.x *= 0.85; rm.legR.rotation.x *= 0.85; }
    });

    for (var e = effects.length - 1; e >= 0; e--) {
      effects[e].life -= dt;
      if (effects[e].life <= 0) {
        scene.remove(effects[e].mesh);
        if (effects[e].disposeGeo) effects[e].mesh.geometry.dispose();
        effects.splice(e, 1);
      }
    }

    if (Ag.getMode() === 'client' && alive) {
      netSendAccum += dt;
      if (netSendAccum >= 0.05) {
        netSendAccum = 0;
        Ag.konumGonder(+pos.x.toFixed(2), +pos.y.toFixed(2), +pos.z.toFixed(2), +yaw.toFixed(2), +pitch.toFixed(2), crouching, curWeapon);
      }
    }

    // 2D Mini Radar cizimi
    if (minimapCtx) {
      var ms = 140, mr = ms / 2, scale = 1.15;
      minimapCtx.clearRect(0, 0, ms, ms);
      minimapCtx.save();
      minimapCtx.beginPath(); minimapCtx.arc(mr, mr, mr - 1, 0, Math.PI * 2); minimapCtx.clip();
      minimapCtx.translate(mr, mr);
      minimapCtx.rotate(yaw);
      minimapCtx.fillStyle = 'rgba(148,163,184,0.34)';
      var kList = harita.kutular;
      for (var ki = 0; ki < kList.length; ki++) {
        var kb = kList[ki];
        if (kb.maxY < 1.25) continue;
        var rx = (kb.minX - pos.x) * scale, rz = (kb.minZ - pos.z) * scale;
        var rw = (kb.maxX - kb.minX) * scale, rd = (kb.maxZ - kb.minZ) * scale;
        if (rx + rw < -mr || rx > mr || rz + rd < -mr || rz > mr) continue;
        minimapCtx.fillRect(rx, rz, rw, rd);
      }
      var nowMs = performance.now();
      Object.keys(players).forEach(function (pid) {
        if (pid === localId) return;
        var pp = players[pid];
        if (!pp || !pp.alive) return;
        var isMate = (gameMode !== 'ffa' && pp.team === myTeam);
        var isBlip = (radarBlips[pid] && radarBlips[pid] > nowMs);
        if (!isMate && !isBlip) return;
        var px = (pp.x - pos.x) * scale, pz = (pp.z - pos.z) * scale;
        if (px * px + pz * pz > (mr - 5) * (mr - 5)) return;
        minimapCtx.fillStyle = isMate ? (myTeam === 'blue' ? '#38bdf8' : '#f87171') : '#ef4444';
        minimapCtx.beginPath(); minimapCtx.arc(px, pz, 3.5, 0, Math.PI * 2); minimapCtx.fill();
      });
      minimapCtx.restore();
      // Merkez oyuncu oku
      minimapCtx.fillStyle = '#fef08a';
      minimapCtx.beginPath();
      minimapCtx.moveTo(mr, mr - 6); minimapCtx.lineTo(mr - 4.5, mr + 5); minimapCtx.lineTo(mr + 4.5, mr + 5);
      minimapCtx.closePath(); minimapCtx.fill();
    }

    // 2 asamali cizim: once dunya, sonra derinlik temizleyip viewmodel (duvara girme 0!)
    renderer.clear();
    renderer.render(scene, camera);
    if (weaponRoot.visible) {
      renderer.clearDepth();
      renderer.render(vmScene, vmCamera);
    }
  }

  // Olay dinleyicileri
  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    vmCamera.aspect = window.innerWidth / window.innerHeight;
    vmCamera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  window.addEventListener('contextmenu', function (e) { if (inArena()) e.preventDefault(); });

  document.addEventListener('pointerlockchange', function () {
    pointerLocked = document.pointerLockElement === canvas;
    var canPause = alive && !wpOverlayOpen &&
      (phase === 'playing' || phase === 'free' || phase === 'countdown') &&
      lobbyScreen.classList.contains('hidden') &&
      ffaDeathScreen.classList.contains('hidden');
    if (!canPause) {
      pauseOverlay.classList.add('hidden');
      if (!pointerLocked) { mouseDown = false; ads = false; keys = {}; }
      return;
    }
    pauseOverlay.classList.toggle('hidden', pointerLocked);
    if (!pointerLocked) { mouseDown = false; ads = false; keys = {}; }
  });

  document.addEventListener('mousemove', function (e) {
    if (!inArena() || !pointerLocked) return;
    var sens = ads ? (WEAPONS[curWeapon].scope ? 0.00065 : 0.0014) : 0.0022;
    yaw -= e.movementX * sens;
    pitch = Math.max(-1.46, Math.min(1.46, pitch - e.movementY * sens));
    swayX = Math.max(-0.022, Math.min(0.022, swayX - e.movementX * 0.00018));
    swayY = Math.max(-0.022, Math.min(0.022, swayY + e.movementY * 0.00018));
  });

  document.addEventListener('mousedown', function (e) {
    if (!inArena() || phase === 'matchEnd' || wpOverlayOpen) return;
    if (gameMode === 'ffa' && !alive) return;
    if (e.target === canvas && !pointerLocked) { kilitle(); return; }
    if (!pointerLocked) return;
    if (e.button === 0) {
      sesAc();
      if (!alive) { izleyiciHedefSec(false, 1); return; }
      mouseDown = true; atesEt();
    } else if (e.button === 2) {
      if (!alive) { izleyiciHedefSec(false, -1); return; }
      ads = true; sprinting = false;
    }
  });

  document.addEventListener('mouseup', function (e) {
    if (e.button === 0) { mouseDown = false; semiLocked = false; }
    else if (e.button === 2) ads = false;
  });

  document.addEventListener('wheel', function (e) {
    if (!inArena() || !pointerLocked || !alive || wpOverlayOpen) return;
    if (Math.abs(e.deltaY) > 4) silahSlotGec(activeSlot === 'primary' ? 'secondary' : 'primary');
  }, { passive: true });

  function hizliSilahToggle() {
    if (!inArena() || (phase !== 'countdown' && phase !== 'free')) return;
    wpOverlayOpen = !wpOverlayOpen;
    if (wpOverlayOpen) {
      mouseDown = false; ads = false; keys = {};
      if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) {} }
      silahPaneliTasi('quick-weapon-slot');
      pauseOverlay.classList.add('hidden');
      quickWpOverlay.classList.remove('hidden');
    } else {
      quickWpOverlay.classList.add('hidden');
      kilitle();
    }
  }

  document.addEventListener('keydown', function (e) {
    if (!inArena()) return;
    if (e.code === 'Tab') { e.preventDefault(); if (phase !== 'matchEnd') skorAc(true, false); return; }
    if (e.code === 'Space' && gameMode === 'ffa' && !alive && ffaRespawnLeft <= 0) {
      e.preventDefault();
      if (Ag.getMode() === 'solo' || Ag.getMode() === 'host') ffaYenidenDogurOyuncu(localId);
      else Ag.yenidenDogmaIste();
      return;
    }
    if (e.code === 'KeyB' && !alive && gameMode === 'team') {
      var sws = $('spec-weapon-slot');
      var willOpen = sws.classList.contains('hidden');
      sws.classList.toggle('hidden', !willOpen);
      if (willOpen) {
        silahPaneliTasi('spec-weapon-slot');
        if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (err) {} }
      }
      return;
    }
    if (!alive && gameMode === 'team') {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') { izleyiciHedefSec(false, -1); return; }
      if (e.code === 'KeyD' || e.code === 'ArrowRight') { izleyiciHedefSec(false, 1); return; }
    }
    if (e.code === 'KeyB' && (phase === 'countdown' || phase === 'free')) { hizliSilahToggle(); return; }
    keys[e.code] = true;
    if (!pointerLocked || !alive || wpOverlayOpen) return;
    if (e.code === 'KeyR') sarjorYenile();
    else if (e.code === 'Digit1' && activeSlot !== 'primary') silahSlotGec('primary');
    else if (e.code === 'Digit2' && activeSlot !== 'secondary') silahSlotGec('secondary');
  });

  document.addEventListener('keyup', function (e) {
    if (e.code === 'Tab') { if (phase !== 'roundEnd' && phase !== 'matchEnd') skorAc(false, false); return; }
    keys[e.code] = false;
  });

  // Silah secim butonlari
  wpPanel.addEventListener('click', function (e) {
    var btn = e.target.closest('.wp-btn');
    if (btn) silahSecimiUygula(btn.getAttribute('data-w'));
  });

  // UI butonlari
  $('btn-solo-team').onclick = function () { sesAc(); Ag.soloBaslat(isimTemizle($('inp-name').value), 'team'); };
  $('btn-solo-ffa').onclick = function () { sesAc(); Ag.soloBaslat(isimTemizle($('inp-name').value), 'ffa'); };
  $('btn-host').onclick = function () { sesAc(); mesajGoster('Oda oluşturuluyor...', true); Ag.odaKur(isimTemizle($('inp-name').value)); };
  $('btn-join').onclick = function () { sesAc(); mesajGoster('Odaya bağlanılıyor...', true); Ag.odayaKatil($('inp-code').value.trim().toUpperCase(), isimTemizle($('inp-name').value)); };
  $('inp-code').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('btn-join').click(); });

  function koduKopyala() {
    var k = Ag.getRoomCode();
    if (k) Ag.kopyala(k, function (ok) { toast(ok ? ('Oda kodu kopyalandı: ' + k) : ('Kod: ' + k)); });
  }
  $('btn-copy-hud').onclick = koduKopyala;
  $('btn-copy-pause').onclick = koduKopyala;
  $('btn-copy-lobby').onclick = function () {
    var k = Ag.getRoomCode();
    if (k) Ag.kopyala(k, function () { $('btn-copy-lobby').textContent = 'Kopyalandı'; setTimeout(function () { $('btn-copy-lobby').textContent = 'Kopyala'; }, 1400); });
  };

  $('btn-mode-team').onclick = function () {
    if (Ag.getMode() !== 'host' || gameMode === 'team') return;
    gameMode = 'team'; targetGoal = 5;
    Object.keys(players).forEach(function (id) { players[id].team = 'blue'; });
    var idx = 0; Object.keys(players).forEach(function (id) { players[id].team = (idx++ % 2 === 0) ? 'blue' : 'red'; });
    myTeam = players[localId].team;
    haritaKur('takim'); lobiGuncelle();
    Ag.herkeseGonder({ t: 'lobby', gameMode: gameMode, players: oyuncularDizi(), targetGoal: targetGoal, phase: 'lobby' });
  };

  $('btn-mode-ffa').onclick = function () {
    if (Ag.getMode() !== 'host' || gameMode === 'ffa') return;
    gameMode = 'ffa'; targetGoal = 15;
    Object.keys(players).forEach(function (id) { players[id].team = 'ffa'; });
    myTeam = 'ffa';
    haritaKur('ffa'); lobiGuncelle();
    Ag.herkeseGonder({ t: 'lobby', gameMode: gameMode, players: oyuncularDizi(), targetGoal: targetGoal, phase: 'lobby' });
  };

  $('btn-switch-team').onclick = function () {
    if (gameMode === 'ffa') return;
    if (Ag.getMode() === 'host') {
      var me = players[localId]; if (!me) return;
      var hedef = me.team === 'blue' ? 'red' : 'blue';
      if (takimSayilari()[hedef] >= 4) return;
      me.team = hedef; myTeam = hedef; lobiGuncelle();
      Ag.herkeseGonder({ t: 'lobby', gameMode: gameMode, players: oyuncularDizi(), targetGoal: targetGoal, phase: 'lobby' });
    } else if (Ag.getMode() === 'client') Ag.takimDegistirGonder();
  };

  $('btn-target-a').onclick = function () {
    if (Ag.getMode() !== 'host') return;
    targetGoal = gameMode === 'ffa' ? 15 : 5; lobiGuncelle();
    Ag.herkeseGonder({ t: 'lobby', gameMode: gameMode, players: oyuncularDizi(), targetGoal: targetGoal, phase: 'lobby' });
  };
  $('btn-target-b').onclick = function () {
    if (Ag.getMode() !== 'host') return;
    targetGoal = gameMode === 'ffa' ? 25 : 7; lobiGuncelle();
    Ag.herkeseGonder({ t: 'lobby', gameMode: gameMode, players: oyuncularDizi(), targetGoal: targetGoal, phase: 'lobby' });
  };

  $('btn-ffa-respawn').onclick = function () {
    if (ffaRespawnLeft > 0) return;
    if (Ag.getMode() === 'solo' || Ag.getMode() === 'host') ffaYenidenDogurOyuncu(localId);
    else Ag.yenidenDogmaIste();
  };

  $('btn-close-wp').onclick = hizliSilahToggle;
  $('btn-spec-wp').onclick = function () {
    var sws = $('spec-weapon-slot');
    var willOpen = sws.classList.contains('hidden');
    sws.classList.toggle('hidden', !willOpen);
    if (willOpen) silahPaneliTasi('spec-weapon-slot');
  };
  $('btn-start-match').onclick = function () { sesAc(); if (Ag.getMode() === 'host') hostMacBaslat(true); };
  $('btn-leave-lobby').onclick = function () { oyundanCik(''); };
  $('btn-resume').onclick = kilitle;
  $('btn-back-lobby-pause').onclick = function () { if (Ag.getMode() === 'host') hostLobiyeDon(); };
  $('btn-rematch').onclick = function () { if (Ag.getMode() === 'host') hostMacBaslat(true); };
  $('btn-match-lobby').onclick = function () { if (Ag.getMode() === 'host') hostLobiyeDon(); };
  $('btn-match-menu').onclick = function () { oyundanCik(''); };
  $('btn-leave').onclick = function () { oyundanCik(''); };

  requestAnimationFrame(dongu);
})();
