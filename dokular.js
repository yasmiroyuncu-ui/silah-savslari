(function () {
  function kanalYap(boyut, ciz, tekrar) {
    var c = document.createElement('canvas');
    c.width = boyut;
    c.height = boyut;
    var ctx = c.getContext('2d');
    ciz(ctx, boyut);
    var tex = new THREE.CanvasTexture(c);
    if (tekrar !== false) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    return tex;
  }

  function gurultu(ctx, s, miktar, alfa) {
    for (var i = 0; i < miktar; i++) {
      var v = Math.random() > 0.5 ? 255 : 0;
      ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + alfa + ')';
      var w = 1 + Math.floor(Math.random() * 3);
      ctx.fillRect(Math.random() * s, Math.random() * s, w, w);
    }
  }

  function bolgeTabelasi(harf, renk) {
    return kanalYap(128, function (ctx, s) {
      ctx.fillStyle = '#2d333b';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = renk;
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, s - 12, s - 12);
      ctx.fillStyle = renk;
      ctx.font = 'bold 82px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(harf, s / 2, s / 2 + 4);
    }, false);
  }

  function bolgeZemini(harf) {
    return kanalYap(256, function (ctx, s) {
      ctx.fillStyle = '#7e7564';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, s - 24, s - 24);
      ctx.setLineDash([16, 12]);
      ctx.strokeStyle = 'rgba(217,164,65,0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#e8b954';
      ctx.font = 'bold 116px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(harf, s / 2, s / 2 + 6);
      gurultu(ctx, s, 260, 0.05);
    }, false);
  }

  function gokyuzuDokusu() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, c.height);
    g.addColorStop(0.0, '#2a4b72');
    g.addColorStop(0.35, '#5982ac');
    g.addColorStop(0.58, '#a6b6c2');
    g.addColorStop(0.74, '#cbbba4');
    g.addColorStop(1.0, '#9a8b77');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);

    var sg = ctx.createRadialGradient(340, 88, 6, 340, 88, 95);
    sg.addColorStop(0, 'rgba(255,244,210,0.9)');
    sg.addColorStop(0.3, 'rgba(255,224,160,0.35)');
    sg.addColorStop(1, 'rgba(255,224,160,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, c.width, c.height);

    for (var i = 0; i < 8; i++) {
      var bx = (i * 73 + 20) % 480;
      var by = 54 + (i % 3) * 18;
      var cg = ctx.createRadialGradient(bx, by, 4, bx, by, 58);
      cg.addColorStop(0, 'rgba(248,244,236,0.16)');
      cg.addColorStop(1, 'rgba(248,244,236,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(bx - 60, by - 25, 120, 50);
    }
    return new THREE.CanvasTexture(c);
  }

  function olustur() {
    var zeminTex = kanalYap(256, function (ctx, s) {
      ctx.fillStyle = '#9c8f78';
      ctx.fillRect(0, 0, s, s);
      var tones = ['#968971', '#a3967d', '#90836c', '#9e917a'];
      for (var y = 0; y < 4; y++) {
        for (var x = 0; x < 4; x++) {
          ctx.fillStyle = tones[(x * 3 + y * 5) % tones.length];
          ctx.fillRect(x * 64 + 1, y * 64 + 1, 62, 62);
        }
      }
      ctx.strokeStyle = 'rgba(58,50,38,0.28)';
      ctx.lineWidth = 2;
      for (var k = 0; k <= s; k += 64) {
        ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k, s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, k); ctx.lineTo(s, k); ctx.stroke();
      }
      gurultu(ctx, s, 450, 0.055);
    });
    zeminTex.repeat.set(22, 24);

    var duvarTex = kanalYap(256, function (ctx, s) {
      ctx.fillStyle = '#b4a38a';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#7e6e58';
      ctx.fillRect(0, s * 0.66, s, s * 0.34);
      ctx.strokeStyle = 'rgba(56,47,36,0.26)';
      ctx.lineWidth = 2;
      for (var row = 0; row < 8; row++) {
        var yy = row * 32;
        ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(s, yy); ctx.stroke();
        var off = (row % 2) * 32;
        for (var col = -1; col < 5; col++) {
          ctx.beginPath();
          ctx.moveTo(col * 64 + off, yy);
          ctx.lineTo(col * 64 + off, yy + 32);
          ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(35,28,22,0.22)';
      ctx.fillRect(0, s * 0.65, s, 4);
      gurultu(ctx, s, 420, 0.05);
    });
    duvarTex.repeat.set(2, 1);

    var kutuTex = kanalYap(128, function (ctx, s) {
      ctx.fillStyle = '#855c37';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#52361e';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, s - 10, s - 10);
      ctx.lineWidth = 3;
      for (var y = 24; y < s - 10; y += 20) {
        ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(s - 10, y); ctx.stroke();
      }
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(12, 12); ctx.lineTo(s - 12, s - 12); ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.fillRect(2, 2, 10, 10); ctx.fillRect(s - 12, 2, 10, 10);
      ctx.fillRect(2, s - 12, 10, 10); ctx.fillRect(s - 12, s - 12, 10, 10);
      gurultu(ctx, s, 200, 0.06);
    });

    var siperTex = kanalYap(128, function (ctx, s) {
      ctx.fillStyle = '#5c6670';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#464e57';
      ctx.fillRect(0, 0, s, 14);
      ctx.fillRect(0, s - 22, s, 22);
      ctx.fillStyle = '#cf9c36';
      for (var x = -20; x < s + 20; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, s); ctx.lineTo(x + 11, s);
        ctx.lineTo(x + 21, s - 13); ctx.lineTo(x + 10, s - 13);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#333b44';
      for (var rx = 14; rx < s; rx += 32) ctx.fillRect(rx, 6, 4, 4);
      gurultu(ctx, s, 190, 0.055);
    });

    var rampaTex = kanalYap(128, function (ctx, s) {
      ctx.fillStyle = '#7d5939';
      ctx.fillRect(0, 0, s, s);
      for (var y = 0; y < s; y += 22) {
        ctx.fillStyle = (y / 22) % 2 === 0 ? '#745132' : '#876240';
        ctx.fillRect(0, y, s, 20);
        ctx.fillStyle = 'rgba(42,28,16,0.5)';
        ctx.fillRect(0, y + 20, s, 2);
      }
      gurultu(ctx, s, 160, 0.05);
    });
    rampaTex.repeat.set(1, 3);

    var rampaYanTex = kanalYap(128, function (ctx, s) {
      ctx.fillStyle = '#5e452f';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(34,23,14,0.45)';
      ctx.lineWidth = 3;
      for (var y = 0; y < s; y += 24) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke();
      }
      ctx.strokeRect(4, 4, s - 8, s - 8);
      gurultu(ctx, s, 150, 0.06);
    });

    var betonKoyuTex = kanalYap(128, function (ctx, s) {
      ctx.fillStyle = '#5d5850';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(34,31,27,0.38)';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, s - 4, s - 4);
      ctx.beginPath();
      ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
      ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s);
      ctx.stroke();
      gurultu(ctx, s, 220, 0.06);
    });
    betonKoyuTex.repeat.set(2, 1);

    var yolTex = kanalYap(128, function (ctx, s) {
      ctx.fillStyle = '#5c5f63';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(30,33,36,0.32)';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, s - 4, s - 4);
      ctx.fillStyle = 'rgba(218,195,120,0.32)';
      ctx.fillRect(s / 2 - 2, 16, 4, 34);
      ctx.fillRect(s / 2 - 2, 76, 4, 34);
      gurultu(ctx, s, 240, 0.06);
    });
    yolTex.repeat.set(1, 10);

    var maviTex = kanalYap(128, function (ctx, s) {
      ctx.fillStyle = '#6f6c66';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#2563a8';
      ctx.fillRect(0, 0, s, 10);
      ctx.fillRect(0, s - 10, s, 10);
      ctx.strokeStyle = 'rgba(30,30,30,0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 10, s - 4, s - 20);
      gurultu(ctx, s, 160, 0.05);
    });
    maviTex.repeat.set(4, 1);

    var kirmiziTex = kanalYap(128, function (ctx, s) {
      ctx.fillStyle = '#6f6c66';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#a82c2c';
      ctx.fillRect(0, 0, s, 10);
      ctx.fillRect(0, s - 10, s, 10);
      ctx.strokeStyle = 'rgba(30,30,30,0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 10, s - 4, s - 20);
      gurultu(ctx, s, 160, 0.05);
    });
    kirmiziTex.repeat.set(4, 1);

    var binaTex = kanalYap(128, function (ctx, s) {
      ctx.fillStyle = '#756f66';
      ctx.fillRect(0, 0, s, s);
      for (var y = 10; y < s - 10; y += 20) {
        for (var x = 10; x < s - 10; x += 18) {
          ctx.fillStyle = ((x + y) % 5 === 0) ? '#9aa8b5' : '#4a4e54';
          ctx.fillRect(x, y, 10, 12);
        }
      }
      gurultu(ctx, s, 140, 0.04);
    });
    binaTex.repeat.set(1, 2);

    return {
      zemin: new THREE.MeshLambertMaterial({ map: zeminTex }),
      yol: new THREE.MeshLambertMaterial({ map: yolTex }),
      duvar: new THREE.MeshLambertMaterial({ map: duvarTex }),
      duvarKoyu: new THREE.MeshLambertMaterial({ map: betonKoyuTex }),
      rampaYan: new THREE.MeshLambertMaterial({ map: rampaYanTex }),
      kiris: new THREE.MeshLambertMaterial({ color: 0x464a50 }),
      bayrakMavi: new THREE.MeshLambertMaterial({ color: 0x1d68b8 }),
      bayrakKirmizi: new THREE.MeshLambertMaterial({ color: 0xb92b2b }),
      bayrakSari: new THREE.MeshLambertMaterial({ color: 0xd99b26 }),
      kutu: new THREE.MeshLambertMaterial({ map: kutuTex }),
      siper: new THREE.MeshLambertMaterial({ map: siperTex }),
      rampa: new THREE.MeshLambertMaterial({ map: rampaTex }),
      maviBolge: new THREE.MeshLambertMaterial({ map: maviTex }),
      kirmiziBolge: new THREE.MeshLambertMaterial({ map: kirmiziTex }),
      bolgeAZemin: new THREE.MeshLambertMaterial({ map: bolgeZemini('A') }),
      bolgeBZemin: new THREE.MeshLambertMaterial({ map: bolgeZemini('B') }),
      tabelaA: new THREE.MeshBasicMaterial({ map: bolgeTabelasi('A', '#f59e0b') }),
      tabelaB: new THREE.MeshBasicMaterial({ map: bolgeTabelasi('B', '#38bdf8') }),
      gokyuzu: new THREE.MeshBasicMaterial({ map: gokyuzuDokusu(), side: THREE.BackSide, fog: false, depthWrite: false }),
      uzakBina: new THREE.MeshLambertMaterial({ map: binaTex }),
      golgeSerit: new THREE.MeshBasicMaterial({ color: 0x1a1714, transparent: true, opacity: 0.24, depthWrite: false }),
      mermiIzi: new THREE.MeshBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
      silahKoyu: new THREE.MeshLambertMaterial({ color: 0x22272e }),
      silahGovde: new THREE.MeshLambertMaterial({ color: 0x353d47 }),
      silahMetal: new THREE.MeshLambertMaterial({ color: 0x737f8e }),
      silahTutamac: new THREE.MeshLambertMaterial({ color: 0x16191e }),
      silahAhcap: new THREE.MeshLambertMaterial({ color: 0x6b472a }),
      kirmiziNokta: new THREE.MeshBasicMaterial({ color: 0xff3b30 }),
      tabancaNokta: new THREE.MeshBasicMaterial({ color: 0x4ade80 }),
      oyuncuMavi: new THREE.MeshLambertMaterial({ color: 0x2563eb }),
      oyuncuKirmizi: new THREE.MeshLambertMaterial({ color: 0xdc2626 }),
      oyuncuFfa: new THREE.MeshLambertMaterial({ color: 0xd97706 }),
      oyuncuKoyu: new THREE.MeshLambertMaterial({ color: 0x1e242c }),
      oyuncuKafa: new THREE.MeshLambertMaterial({ color: 0xdfb996 }),
      oyuncuVizor: new THREE.MeshBasicMaterial({ color: 0x0f172a }),
      kalkan: new THREE.MeshBasicMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.28, depthWrite: false
      }),
      iz: new THREE.LineBasicMaterial({ color: 0xffe8a3, transparent: true, opacity: 0.85 }),
      kivilcimDuvar: new THREE.MeshBasicMaterial({ color: 0xffd56b }),
      kivilcimOyuncu: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      namluAlev: new THREE.MeshBasicMaterial({ color: 0xffcc4d, transparent: true, opacity: 0.72, depthWrite: false })
    };
  }

  window.Dokular = { olustur: olustur };
})();
