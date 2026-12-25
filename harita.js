(function () {
  // Tek parca kapali kama rampasi (z-fighting ve arka bosluk yok)
  function rampaKamaEkle(grup, r, mats, disposeList, rayMeshes) {
    var x0 = r.x - r.w / 2;
    var x1 = r.x + r.w / 2;
    var z0 = r.z - r.d / 2;
    var z1 = r.z + r.d / 2;
    var y0 = 0.015; // zeminden cok hafif yukarida -> z-fighting yok
    var y1 = r.yMax;

    var pA, pB, pC, pD, b1, b2;
    if (r.axis === 'z') {
      var zLow = r.dir === 1 ? z0 : z1;
      var zHigh = r.dir === 1 ? z1 : z0;
      pA = [x0, y0, zLow]; pB = [x1, y0, zLow];
      pC = [x1, y1, zHigh]; pD = [x0, y1, zHigh];
      b1 = [x0, y0, zHigh]; b2 = [x1, y0, zHigh];
    } else {
      var xLow = r.dir === 1 ? x0 : x1;
      var xHigh = r.dir === 1 ? x1 : x0;
      pA = [xLow, y0, z0]; pB = [xLow, y0, z1];
      pC = [xHigh, y1, z1]; pD = [xHigh, y1, z0];
      b1 = [xHigh, y0, z0]; b2 = [xHigh, y0, z1];
    }

    function ucgenYuz(pts, uvs, mat) {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      if (uvs) g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.computeVertexNormals();
      var m = new THREE.Mesh(g, mat);
      grup.add(m);
      disposeList.push(g);
      return m;
    }

    function dortgen(a, b, c, d, mat, ray) {
      // Dis yuzey normali saati ters yonu icin capraz kontrol
      var va = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      var vb = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      var n = new THREE.Vector3().crossVectors(va, vb);
      var pts, uvs;
      if (ray && n.y < 0) {
        pts = [].concat(a, c, b, a, d, c);
        uvs = [0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1];
      } else {
        pts = [].concat(a, b, c, a, c, d);
        uvs = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
      }
      var m = ucgenYuz(pts, uvs, mat);
      if (ray) rayMeshes.push(m);
    }

    function yanUcgen(a, b, c, outDir) {
      var va = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      var vb = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      var n = new THREE.Vector3().crossVectors(va, vb);
      var dot = n.x * outDir[0] + n.y * outDir[1] + n.z * outDir[2];
      var pts = dot >= 0 ? [].concat(a, b, c) : [].concat(a, c, b);
      ucgenYuz(pts, [0, 0, 1, 0, 0.5, 1], mats.rampaYan || mats.duvarKoyu);
    }

    // Ust egimli yuzey (normal yukari bakar)
    dortgen(pA, pB, pC, pD, mats.rampa, true);
    // Yan dik ucgenler
    if (r.axis === 'z') {
      yanUcgen(pA, pD, b1, [-1, 0, 0]);
      yanUcgen(pB, pC, b2, [1, 0, 0]);
      // Yuksek kenar arka kapama
      dortgen(b1, pD, pC, b2, mats.rampaYan || mats.duvarKoyu, false);
    } else {
      yanUcgen(pA, pD, b1, [0, 0, -1]);
      yanUcgen(pB, pC, b2, [0, 0, 1]);
      dortgen(b1, pD, pC, b2, mats.rampaYan || mats.duvarKoyu, false);
    }
  }

  function rampaYukseklik(rampalar, x, z) {
    var best = -1;
    for (var i = 0; i < rampalar.length; i++) {
      var r = rampalar[i];
      var minX = r.x - r.w / 2, maxX = r.x + r.w / 2;
      var minZ = r.z - r.d / 2, maxZ = r.z + r.d / 2;
      if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
        var t;
        if (r.axis === 'z') t = r.dir === 1 ? (z - minZ) / r.d : (maxZ - z) / r.d;
        else t = r.dir === 1 ? (x - minX) / r.w : (maxX - x) / r.w;
        t = Math.max(0, Math.min(1, t));
        var h = t * r.yMax;
        if (h > best) best = h;
      }
    }
    return best;
  }

  // ---- 1) TAKIM SAVASI (4v4) HARITASI: 108 x 128 ----
  function takimVeri() {
    var bloklar = [
      // Dis duvarlar
      { x: 0, y: 0, z: -64.75, w: 111, h: 8.5, d: 1.5, mat: 'duvar' },
      { x: 0, y: 0, z: 64.75, w: 111, h: 8.5, d: 1.5, mat: 'duvar' },
      { x: -54.75, y: 0, z: 0, w: 1.5, h: 8.5, d: 131, mat: 'duvar' },
      { x: 54.75, y: 0, z: 0, w: 1.5, h: 8.5, d: 131, mat: 'duvar' },

      // Orta meydan merkez sandik ve siperler
      { x: 0, y: 0, z: 0, w: 5.4, h: 2.5, d: 5.4, mat: 'kutu' },
      { x: 0, y: 0, z: -3.7, w: 2.8, h: 1.18, d: 1.9, mat: 'kutu' },
      { x: 0, y: 0, z: 3.7, w: 2.8, h: 1.18, d: 1.9, mat: 'kutu' },
      { x: -8.5, y: 0, z: 0, w: 2.6, h: 1.18, d: 3.4, mat: 'siper' },
      { x: 8.5, y: 0, z: 0, w: 2.6, h: 1.18, d: 3.4, mat: 'siper' },

      // A ve B balkon platformlari (yere tam oturan)
      { x: -47.5, y: 0, z: 0, w: 13, h: 2.3, d: 18, mat: 'duvar' },
      { x: 47.5, y: 0, z: 0, w: 13, h: 2.3, d: 18, mat: 'duvar' },
      // Balkon alcak korkuluklari
      { x: -41.4, y: 2.3, z: 0, w: 0.75, h: 1.12, d: 11.5, mat: 'siper' },
      { x: 41.4, y: 2.3, z: 0, w: 0.75, h: 1.12, d: 11.5, mat: 'siper' },
      { x: -49.2, y: 2.3, z: -3.2, w: 2.2, h: 1.4, d: 2.2, mat: 'kutu' },
      { x: 49.2, y: 2.3, z: 3.2, w: 2.2, h: 1.4, d: 2.2, mat: 'kutu' },

      // A ve B bolge sandik yiginlari
      { x: -31.5, y: 0, z: 0, w: 3.4, h: 2.0, d: 3.4, mat: 'kutu' },
      { x: -31.5, y: 2.0, z: 0, w: 1.9, h: 1.25, d: 1.9, mat: 'kutu' },
      { x: 31.5, y: 0, z: 0, w: 3.4, h: 2.0, d: 3.4, mat: 'kutu' },
      { x: 31.5, y: 2.0, z: 0, w: 1.9, h: 1.25, d: 1.9, mat: 'kutu' }
    ];

    var zs = [-1, 1], xs = [-1, 1];
    for (var i = 0; i < zs.length; i++) {
      var sz = zs[i];
      // Us onu siper duvarlari + yuksek Sniper Kuleleri (cift rampali, egilme korkuluklu)
      bloklar.push({ x: 0, y: 0, z: sz * 47.5, w: 10, h: 3.2, d: 2.0, mat: 'duvar' });
      bloklar.push({ x: 0, y: 0, z: sz * 35, w: 12, h: 3.0, d: 8, mat: 'duvarKoyu' });
      bloklar.push({ x: 0, y: 3.0, z: sz * 31.4, w: 10.4, h: 1.12, d: 0.75, mat: 'siper' });
      bloklar.push({ x: sz * 4.2, y: 3.0, z: sz * 37.2, w: 2.0, h: 1.5, d: 2.0, mat: 'kutu' });
      bloklar.push({ x: 0, y: 0, z: sz * 21.5, w: 6.2, h: 1.18, d: 1.5, mat: 'siper' });

      for (var j = 0; j < xs.length; j++) {
        var sx = xs[j];
        // 3 koridoru ayiran yere oturan kalin duvarlar
        bloklar.push({ x: sx * 20, y: 0, z: sz * 28, w: 2.6, h: 5.8, d: 20, mat: 'duvar' });
        bloklar.push({ x: sx * 20, y: 0, z: sz * 6, w: 2.6, h: 5.8, d: 6.5, mat: 'duvar' });

        // Orta kapi sutunlari (havada kiris YOK, tam destekli kolon)
        bloklar.push({ x: sx * 10.5, y: 0, z: sz * 30, w: 4.4, h: 5.6, d: 2.2, mat: 'duvar' });

        // Us yan sandiklari
        bloklar.push({ x: sx * 29, y: 0, z: sz * 46, w: 3.6, h: 2.0, d: 3.6, mat: 'kutu' });
        bloklar.push({ x: sx * 35, y: 0, z: sz * 46, w: 2.4, h: 1.18, d: 2.4, mat: 'kutu' });

        // Yan koridor yaklasim siperleri
        bloklar.push({ x: sx * 29.5, y: 0, z: sz * 25.5, w: 3.8, h: 1.18, d: 1.6, mat: 'siper' });
        bloklar.push({ x: sx * 42.5, y: 0, z: sz * 31.5, w: 3.8, h: 1.85, d: 3.2, mat: 'kutu' });
        bloklar.push({ x: sx * 31.5, y: 0, z: sz * 11.5, w: 3.2, h: 1.18, d: 1.5, mat: 'siper' });
        bloklar.push({ x: sx * 13.5, y: 0, z: sz * 13, w: 2.8, h: 1.6, d: 2.8, mat: 'kutu' });
      }
    }

    var rampalar = [
      { x: -47.5, z: -15, w: 7.4, d: 12, yMax: 2.3, axis: 'z', dir: 1 },
      { x: -47.5, z: 15, w: 7.4, d: 12, yMax: 2.3, axis: 'z', dir: -1 },
      { x: 47.5, z: -15, w: 7.4, d: 12, yMax: 2.3, axis: 'z', dir: 1 },
      { x: 47.5, z: 15, w: 7.4, d: 12, yMax: 2.3, axis: 'z', dir: -1 },
      // Sniper kule cift tarafli rampalar
      { x: -11.5, z: -35, w: 11, d: 6.2, yMax: 3.0, axis: 'x', dir: 1 },
      { x: 11.5, z: -35, w: 11, d: 6.2, yMax: 3.0, axis: 'x', dir: -1 },
      { x: -11.5, z: 35, w: 11, d: 6.2, yMax: 3.0, axis: 'x', dir: 1 },
      { x: 11.5, z: 35, w: 11, d: 6.2, yMax: 3.0, axis: 'x', dir: -1 }
    ];

    var dogus = {
      blue: [
        { x: -12, y: 0, z: -57, yaw: Math.PI },
        { x: -4, y: 0, z: -57, yaw: Math.PI },
        { x: 4, y: 0, z: -57, yaw: Math.PI },
        { x: 12, y: 0, z: -57, yaw: Math.PI }
      ],
      red: [
        { x: -12, y: 0, z: 57, yaw: 0 },
        { x: -4, y: 0, z: 57, yaw: 0 },
        { x: 4, y: 0, z: 57, yaw: 0 },
        { x: 12, y: 0, z: 57, yaw: 0 }
      ]
    };

    return {
      ad: 'Takım Arenası',
      sinirX: 53.5, sinirZ: 63.5,
      zeminW: 110, zeminD: 130,
      bloklar: bloklar, rampalar: rampalar, dogus: dogus
    };
  }

  // ---- 2) HERKES TEK (FFA) HARITASI: 136 x 136 ----
  function ffaVeri() {
    var bloklar = [
      // Dis duvarlar
      { x: 0, y: 0, z: -68.75, w: 139, h: 8.5, d: 1.5, mat: 'duvar' },
      { x: 0, y: 0, z: 68.75, w: 139, h: 8.5, d: 1.5, mat: 'duvar' },
      { x: -68.75, y: 0, z: 0, w: 1.5, h: 8.5, d: 139, mat: 'duvar' },
      { x: 68.75, y: 0, z: 0, w: 1.5, h: 8.5, d: 139, mat: 'duvar' },

      // Merkez meydan platformu + ortada anit kutu
      { x: 0, y: 0, z: 0, w: 16, h: 1.8, d: 16, mat: 'duvar' },
      { x: 0, y: 1.8, z: 0, w: 4.2, h: 1.6, d: 4.2, mat: 'kutu' },

      // Bati ve Dogu kenar balkonlari
      { x: -60.5, y: 0, z: 0, w: 15, h: 2.2, d: 22, mat: 'duvar' },
      { x: 60.5, y: 0, z: 0, w: 15, h: 2.2, d: 22, mat: 'duvar' },
      { x: -53.4, y: 2.2, z: 0, w: 0.8, h: 1.12, d: 13, mat: 'siper' },
      { x: 53.4, y: 2.2, z: 0, w: 0.8, h: 1.12, d: 13, mat: 'siper' }
    ];

    // 4 simetrik kadran duvarlari, kolonlar, siperler ve sandiklar
    var xs = [-1, 1], zs = [-1, 1];
    for (var i = 0; i < xs.length; i++) {
      for (var j = 0; j < zs.length; j++) {
        var sx = xs[i], sz = zs[j];
        // L seklinde kadran bolme duvarlari (bol kacis yollu)
        bloklar.push({ x: sx * 28, y: 0, z: sz * 26, w: 16, h: 4.6, d: 2.2, mat: 'duvar' });
        bloklar.push({ x: sx * 26, y: 0, z: sz * 36, w: 2.2, h: 4.6, d: 14, mat: 'duvar' });

        // Meydan cevresi kolonlar
        bloklar.push({ x: sx * 19, y: 0, z: sz * 15, w: 2.8, h: 5.5, d: 2.8, mat: 'duvarKoyu' });

        // Dis koridor duvar adalari
        bloklar.push({ x: sx * 48, y: 0, z: sz * 40, w: 3.4, h: 4.4, d: 14, mat: 'duvar' });

        // Sandik yiginlari ve alcak siperler
        bloklar.push({ x: sx * 38, y: 0, z: sz * 16, w: 3.6, h: 2.0, d: 3.6, mat: 'kutu' });
        bloklar.push({ x: sx * 38, y: 2.0, z: sz * 16, w: 1.9, h: 1.2, d: 1.9, mat: 'kutu' });
        bloklar.push({ x: sx * 14, y: 0, z: sz * 46, w: 4.2, h: 1.18, d: 1.6, mat: 'siper' });
        bloklar.push({ x: sx * 48, y: 0, z: sz * 22, w: 3.4, h: 1.18, d: 1.6, mat: 'siper' });
        bloklar.push({ x: sx * 16, y: 0, z: sz * 28, w: 3.0, h: 1.6, d: 3.0, mat: 'kutu' });
        bloklar.push({ x: sx * 36, y: 0, z: sz * 54, w: 4.2, h: 1.8, d: 2.8, mat: 'kutu' });
      }
      // Eksen uzeri koridor siperleri + Kuzey/Guney yuksek sniper catilari
      bloklar.push({ x: sx * 34, y: 0, z: 0, w: 2.2, h: 1.18, d: 6.5, mat: 'siper' });
      bloklar.push({ x: 0, y: 0, z: sx * 36, w: 6.5, h: 1.18, d: 2.2, mat: 'siper' });
      bloklar.push({ x: 0, y: 0, z: sx * 56, w: 14, h: 3.2, d: 10, mat: 'duvarKoyu' });
      bloklar.push({ x: 0, y: 3.2, z: sx * 51.4, w: 12, h: 1.12, d: 0.8, mat: 'siper' });
      bloklar.push({ x: sx * 4.5, y: 3.2, z: sx * 58, w: 2.2, h: 1.5, d: 2.2, mat: 'kutu' });
    }

    var rampalar = [
      // Merkez platform 4 rampa
      { x: 0, z: -13, w: 6.4, d: 10, yMax: 1.8, axis: 'z', dir: 1 },
      { x: 0, z: 13, w: 6.4, d: 10, yMax: 1.8, axis: 'z', dir: -1 },
      { x: -13, z: 0, w: 10, d: 6.4, yMax: 1.8, axis: 'x', dir: 1 },
      { x: 13, z: 0, w: 10, d: 6.4, yMax: 1.8, axis: 'x', dir: -1 },
      // Bati/Dogu balkon rampalari
      { x: -60.5, z: -17, w: 7.4, d: 12, yMax: 2.2, axis: 'z', dir: 1 },
      { x: -60.5, z: 17, w: 7.4, d: 12, yMax: 2.2, axis: 'z', dir: -1 },
      { x: 60.5, z: -17, w: 7.4, d: 12, yMax: 2.2, axis: 'z', dir: 1 },
      { x: 60.5, z: 17, w: 7.4, d: 12, yMax: 2.2, axis: 'z', dir: -1 },
      // Kuzey/Guney sniper catisi cift tarafli rampalar
      { x: -12.5, z: -56, w: 11, d: 6.8, yMax: 3.2, axis: 'x', dir: 1 },
      { x: 12.5, z: -56, w: 11, d: 6.8, yMax: 3.2, axis: 'x', dir: -1 },
      { x: -12.5, z: 56, w: 11, d: 6.8, yMax: 3.2, axis: 'x', dir: 1 },
      { x: 12.5, z: 56, w: 11, d: 6.8, yMax: 3.2, axis: 'x', dir: -1 }
    ];

    // 12 daginik guvenli dogus noktasi
    var ffaSpawns = [
      { x: -58, y: 0, z: -56, yaw: -2.35 },
      { x: 58, y: 0, z: -56, yaw: 2.35 },
      { x: -58, y: 0, z: 56, yaw: -0.78 },
      { x: 58, y: 0, z: 56, yaw: 0.78 },
      { x: -21, y: 0, z: -62, yaw: -2.7 },
      { x: 21, y: 0, z: 62, yaw: 0.45 },
      { x: -40, y: 0, z: -40, yaw: -2.35 },
      { x: 40, y: 0, z: -40, yaw: 2.35 },
      { x: -40, y: 0, z: 40, yaw: -0.78 },
      { x: 40, y: 0, z: 40, yaw: 0.78 },
      { x: -45, y: 0, z: 0, yaw: -Math.PI / 2 },
      { x: 45, y: 0, z: 0, yaw: Math.PI / 2 }
    ];

    return {
      ad: 'Açık Meydan (FFA)',
      sinirX: 67.0, sinirZ: 67.0,
      zeminW: 138, zeminD: 138,
      bloklar: bloklar, rampalar: rampalar, dogus: { ffa: ffaSpawns }
    };
  }

  function olustur(scene, mats, tip) {
    var veri = tip === 'ffa' ? ffaVeri() : takimVeri();
    var grup = new THREE.Group();
    var kutular = [];
    var carpismaMeshes = [];
    var disposeList = [];

    // Gokyuzu kubbesi (far clipping plane < 550 icinde guvenli)
    var skyGeo = new THREE.SphereGeometry(320, 22, 14);
    disposeList.push(skyGeo);
    grup.add(new THREE.Mesh(skyGeo, mats.gokyuzu));

    // Zemin
    var zeminGeo = new THREE.PlaneGeometry(veri.zeminW, veri.zeminD);
    disposeList.push(zeminGeo);
    var zemin = new THREE.Mesh(zeminGeo, mats.zemin);
    zemin.rotation.x = -Math.PI / 2;
    grup.add(zemin);
    carpismaMeshes.push(zemin);

    if (tip !== 'ffa') {
      // Orta yol koyu tas/asfalt seridi
      var yolGeo = new THREE.PlaneGeometry(11, 120);
      disposeList.push(yolGeo);
      var yolM = new THREE.Mesh(yolGeo, mats.yol);
      yolM.rotation.x = -Math.PI / 2; yolM.position.set(0, 0.018, 0);
      grup.add(yolM);

      var padGeo = new THREE.PlaneGeometry(34, 11);
      disposeList.push(padGeo);
      var mPad = new THREE.Mesh(padGeo, mats.maviBolge);
      mPad.rotation.x = -Math.PI / 2; mPad.position.set(0, 0.025, -57);
      grup.add(mPad);
      var rPad = new THREE.Mesh(padGeo, mats.kirmiziBolge);
      rPad.rotation.x = -Math.PI / 2; rPad.position.set(0, 0.025, 57);
      grup.add(rPad);

      var siteGeo = new THREE.PlaneGeometry(13, 13);
      disposeList.push(siteGeo);
      var sA = new THREE.Mesh(siteGeo, mats.bolgeAZemin);
      sA.rotation.x = -Math.PI / 2; sA.position.set(-31.5, 0.03, 0);
      grup.add(sA);
      var sB = new THREE.Mesh(siteGeo, mats.bolgeBZemin);
      sB.rotation.x = -Math.PI / 2; sB.position.set(31.5, 0.03, 0);
      grup.add(sB);

      var tabGeo = new THREE.PlaneGeometry(3.0, 3.0);
      disposeList.push(tabGeo);
      var tabCoords = [
        [-53.9, 5.2, 0, Math.PI / 2, mats.tabelaA],
        [53.9, 5.2, 0, -Math.PI / 2, mats.tabelaB],
        [-21.4, 4.0, -28, -Math.PI / 2, mats.tabelaA],
        [-21.4, 4.0, 28, -Math.PI / 2, mats.tabelaA],
        [21.4, 4.0, -28, Math.PI / 2, mats.tabelaB],
        [21.4, 4.0, 28, Math.PI / 2, mats.tabelaB]
      ];
      for (var ti = 0; ti < tabCoords.length; ti++) {
        var tc = tabCoords[ti];
        var tm = new THREE.Mesh(tabGeo, tc[4]);
        tm.position.set(tc[0], tc[1], tc[2]); tm.rotation.y = tc[3];
        grup.add(tm);
      }

      // Duvarlarda kucuk takim bayraklari (hafif dekor)
      var flagGeo = new THREE.PlaneGeometry(1.8, 3.2);
      disposeList.push(flagGeo);
      var flags = [
        [-10.5, 3.6, -28.8, Math.PI, mats.bayrakMavi],
        [10.5, 3.6, -28.8, Math.PI, mats.bayrakMavi],
        [-10.5, 3.6, 28.8, 0, mats.bayrakKirmizi],
        [10.5, 3.6, 28.8, 0, mats.bayrakKirmizi]
      ];
      for (var fi = 0; fi < flags.length; fi++) {
        var fl = flags[fi];
        var fm = new THREE.Mesh(flagGeo, fl[4]);
        fm.position.set(fl[0], fl[1], fl[2]); fm.rotation.y = fl[3];
        grup.add(fm);
      }

      var cizgiGeo = new THREE.PlaneGeometry(108, 0.32);
      disposeList.push(cizgiGeo);
      var cizgi = new THREE.Mesh(cizgiGeo, mats.duvarKoyu);
      cizgi.rotation.x = -Math.PI / 2; cizgi.position.y = 0.02;
      grup.add(cizgi);
    } else {
      // FFA capraz koyu tas yollar
      var fYolZ = new THREE.PlaneGeometry(9, 134);
      var fYolX = new THREE.PlaneGeometry(134, 9);
      disposeList.push(fYolZ, fYolX);
      var mz = new THREE.Mesh(fYolZ, mats.yol);
      mz.rotation.x = -Math.PI / 2; mz.position.y = 0.018;
      var mx = new THREE.Mesh(fYolX, mats.yol);
      mx.rotation.x = -Math.PI / 2; mx.position.y = 0.019;
      grup.add(mz, mx);
      var fFlagGeo = new THREE.PlaneGeometry(1.8, 3.0);
      disposeList.push(fFlagGeo);
      [[-19, 3.8, -13.5, 0], [19, 3.8, -13.5, 0], [-19, 3.8, 13.5, Math.PI], [19, 3.8, 13.5, Math.PI]].forEach(function (fc) {
        var ffm = new THREE.Mesh(fFlagGeo, mats.bayrakSari);
        ffm.position.set(fc[0], fc[1], fc[2]); ffm.rotation.y = fc[3];
        grup.add(ffm);
      });
    }

    // Paylasilan birim kutu ve temas golge geometrisi
    var birimKutuGeo = new THREE.BoxGeometry(1, 1, 1);
    var golgeGeo = new THREE.PlaneGeometry(1, 1);
    disposeList.push(birimKutuGeo, golgeGeo);

    for (var i = 0; i < veri.bloklar.length; i++) {
      var b = veri.bloklar[i];
      var mesh = new THREE.Mesh(birimKutuGeo, mats[b.mat] || mats.duvar);
      mesh.position.set(b.x, b.y + b.h / 2, b.z);
      mesh.scale.set(b.w, b.h, b.d);
      grup.add(mesh);
      carpismaMeshes.push(mesh);

      // Yuksek duvar ustlerinde ince koyu kenarlik (trim) ve dipte alt kenarlik
      if (b.mat === 'duvar' && b.h >= 4.2) {
        var trim = new THREE.Mesh(birimKutuGeo, mats.kiris);
        trim.position.set(b.x, b.y + b.h + 0.14, b.z);
        trim.scale.set(b.w + 0.18, 0.28, b.d + 0.18);
        grup.add(trim);
        var base = new THREE.Mesh(birimKutuGeo, mats.kiris);
        base.position.set(b.x, b.y + 0.16, b.z);
        base.scale.set(b.w + 0.1, 0.32, b.d + 0.1);
        grup.add(base);
      }

      // Zemindeki kutu/duvar altina hafif temas golgesi
      if (b.y === 0 && b.w < 60 && b.d < 60) {
        var sh = new THREE.Mesh(golgeGeo, mats.golgeSerit);
        sh.rotation.x = -Math.PI / 2;
        sh.position.set(b.x, 0.012, b.z);
        sh.scale.set(b.w + 0.7, b.d + 0.7, 1);
        grup.add(sh);
      }

      kutular.push({
        minX: b.x - b.w / 2, maxX: b.x + b.w / 2,
        minY: b.y, maxY: b.y + b.h,
        minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2,
        noStand: (b.h >= 4.2 && (b.mat === 'duvar' || b.mat === 'duvarKoyu'))
      });
    }

    // Temiz kapali kama rampalar + ince yan korkuluk kenarligi
    for (var ri = 0; ri < veri.rampalar.length; ri++) {
      var rp = veri.rampalar[ri];
      rampaKamaEkle(grup, rp, mats, disposeList, carpismaMeshes);
      var railLen = Math.sqrt((rp.axis === 'z' ? rp.d : rp.w) * (rp.axis === 'z' ? rp.d : rp.w) + rp.yMax * rp.yMax);
      var railAng = Math.atan2(rp.yMax, rp.axis === 'z' ? rp.d : rp.w);
      for (var side = -1; side <= 1; side += 2) {
        var rail = new THREE.Mesh(birimKutuGeo, mats.kiris);
        if (rp.axis === 'z') {
          rail.scale.set(0.18, 0.22, railLen);
          rail.position.set(rp.x + side * (rp.w / 2 - 0.09), rp.yMax / 2 + 0.12, rp.z);
          rail.rotation.x = rp.dir === 1 ? -railAng : railAng;
        } else {
          rail.scale.set(railLen, 0.22, 0.18);
          rail.position.set(rp.x, rp.yMax / 2 + 0.12, rp.z + side * (rp.d / 2 - 0.09));
          rail.rotation.z = rp.dir === 1 ? railAng : -railAng;
        }
        grup.add(rail);
      }
    }

    // Uzak bina siluetleri
    var dist = tip === 'ffa' ? 92 : 82;
    var binalar = [
      { x: -dist, z: -34, w: 18, h: 24, d: 22 },
      { x: -dist - 4, z: 26, w: 20, h: 30, d: 22 },
      { x: dist, z: -28, w: 18, h: 28, d: 20 },
      { x: dist + 4, z: 32, w: 18, h: 20, d: 20 },
      { x: -28, z: -dist - 12, w: 26, h: 26, d: 18 },
      { x: 30, z: -dist - 14, w: 22, h: 32, d: 18 },
      { x: -30, z: dist + 12, w: 24, h: 26, d: 18 },
      { x: 26, z: dist + 10, w: 22, h: 22, d: 18 }
    ];
    for (var bi = 0; bi < binalar.length; bi++) {
      var bn = binalar[bi];
      var bm = new THREE.Mesh(birimKutuGeo, mats.uzakBina);
      bm.position.set(bn.x, bn.h / 2 - 0.5, bn.z);
      bm.scale.set(bn.w, bn.h, bn.d);
      grup.add(bm);
    }

    scene.add(grup);
    return {
      tip: tip === 'ffa' ? 'ffa' : 'takim',
      ad: veri.ad,
      sinirX: veri.sinirX,
      sinirZ: veri.sinirZ,
      dogus: veri.dogus,
      rampalar: veri.rampalar,
      grup: grup,
      kutular: kutular,
      carpismaMeshes: carpismaMeshes,
      disposeList: disposeList
    };
  }

  function temizle(scene, haritaVeri) {
    if (!haritaVeri) return;
    scene.remove(haritaVeri.grup);
    var dl = haritaVeri.disposeList || [];
    for (var i = 0; i < dl.length; i++) {
      if (dl[i] && dl[i].dispose) dl[i].dispose();
    }
  }

  window.Harita = {
    olustur: olustur,
    temizle: temizle,
    rampaYukseklik: rampaYukseklik
  };
})();
