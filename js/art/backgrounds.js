/*
 * backgrounds.js  (TASK A owns this file)
 * ---------------------------------------
 * One painter per theme, drawn after the sky color and before the tiles:
 *     G.backgrounds.register(theme, function (ctx, cam, time) { ... })
 * Layers scroll slower than the level (cam.x * factor) = parallax. Everything is built
 * from a few rectangles per layer, so it stays cheap.
 */
(function () {
  'use strict';

  var W = 256, H = 240;
  var GROUND_Y = 208;                          // top of the ground row in most levels (13 * 16)

  function rect(ctx, col, x, y, w, h) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
  function mod(a, n) { return ((a % n) + n) % n; }

  // Pre-render small pictures once, then just stamp them.
  var cache = {};
  function pic(name, w, h, fn) {
    if (!cache[name]) {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      fn(c.getContext('2d'));
      cache[name] = c;
    }
    return cache[name];
  }
  function disc(ctx, col, cx, cy, r) {
    ctx.fillStyle = col;
    for (var y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (var x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
        if ((x + 0.5 - cx) * (x + 0.5 - cx) + (y + 0.5 - cy) * (y + 0.5 - cy) <= r * r) ctx.fillRect(x, y, 1, 1);
  }

  // Repeat a stamp across the screen with parallax. 'period' = distance between stamps.
  function stampRow(ctx, img, scroll, period, y, offset) {
    var first = -mod(scroll - (offset || 0), period);
    for (var x = first; x < W; x += period) ctx.drawImage(img, Math.round(x), Math.round(y));
  }

  // A row of rounded hills as vertical strips; cheap (one fillRect per 2 px).
  function hills(ctx, scroll, base, period, height, col, hi) {
    for (var sx = 0; sx < W; sx += 2) {
      var u = mod(sx + scroll, period) / period;               // 0..1 along one hill
      var s = Math.sqrt(Math.max(0, 1 - Math.pow(u * 2 - 1, 2)));
      var h = Math.round(s * height);
      if (h <= 0) continue;
      rect(ctx, col, sx, base - h, 2, h);
      if (hi && h > 3) rect(ctx, hi, sx, base - h, 2, 2);
    }
  }

  // ---------------- overworld: blue sky, clouds, two layers of green hills ----------------
  function cloudPic() {
    return pic('cloud', 48, 24, function (c) {
      disc(c, '#000', 12, 16, 8); disc(c, '#000', 24, 11, 10); disc(c, '#000', 36, 16, 8); c.fillStyle = '#000'; c.fillRect(12, 16, 25, 9);
      disc(c, '#fcfcfc', 12, 16, 7); disc(c, '#fcfcfc', 24, 11, 9); disc(c, '#fcfcfc', 36, 16, 7);
      c.fillStyle = '#fcfcfc'; c.fillRect(12, 16, 25, 7);
      c.fillStyle = '#c8d8f8'; c.fillRect(8, 21, 33, 1);
    });
  }
  G.backgrounds.register('overworld', function (ctx, cam, time) {
    var cx = cam.x || 0;
    var cl = cloudPic();
    stampRow(ctx, cl, cx * 0.15 + time * 3, 150, 22, 0);
    stampRow(ctx, cl, cx * 0.2 + time * 4, 190, 60, 90);
    hills(ctx, cx * 0.3, GROUND_Y, 220, 90, '#58b850', '#80d878');
    hills(ctx, cx * 0.5 + 60, GROUND_Y, 160, 56, '#38a038', '#58c850');
    var bush = pic('hillbush', 16, 8, function (c) { disc(c, '#208820', 8, 8, 8); });
    stampRow(ctx, bush, cx * 0.5, 96, GROUND_Y - 8, 20);
  });

  // ---------------- underground: dark cave, dim rocks, stalactites ----------------
  function rockPic() {
    return pic('stalactites', 160, 64, function (c) {
      c.fillStyle = '#1c2450';
      var lens = [18, 34, 12, 40, 22, 30, 14, 26];
      for (var i = 0; i < lens.length; i++) {
        var x = i * 20;
        for (var y = 0; y < lens[i]; y++) {
          var w = Math.max(2, Math.round(18 * (1 - y / lens[i])));
          c.fillRect(x + 10 - (w >> 1), y, w, 1);
        }
      }
      c.fillRect(0, 0, 160, 8);
    });
  }
  function stonesPic() {
    return pic('cavestones', 128, 70, function (c) {
      var spec = [[10, 60, 18, 10], [34, 50, 14, 20], [60, 56, 22, 14], [92, 44, 16, 26], [112, 58, 14, 12]];
      spec.forEach(function (s) {
        c.fillStyle = '#26306c'; c.fillRect(s[0], s[1], s[2], s[3] + 10);
        c.fillStyle = '#323e86'; c.fillRect(s[0], s[1], s[2], 2);
        c.fillStyle = '#323e86'; c.fillRect(s[0] + 2, s[1] - 2, s[2] - 4, 2);
      });
    });
  }
  G.backgrounds.register('underground', function (ctx, cam, time) {
    var cx = cam.x || 0;
    rect(ctx, '#08081c', 0, 0, W, H);
    rect(ctx, '#0c0c28', 0, 90, W, 70);
    rect(ctx, '#101034', 0, 160, W, 80);
    stampRow(ctx, stonesPic(), cx * 0.3, 128, GROUND_Y - 70, 0);
    stampRow(ctx, rockPic(), cx * 0.5, 160, 0, 30);
    // a few glowing crystals twinkle in the dark
    var gem = pic('gem', 4, 4, function (c) { c.fillStyle = '#58c8f8'; c.fillRect(1, 0, 2, 4); c.fillRect(0, 1, 4, 2); });
    for (var i = 0; i < 6; i++) {
      var gx = mod(i * 97 - cx * 0.4, 280) - 12;
      var on = Math.sin(time * 2 + i * 1.7) > -0.3;
      if (on) ctx.drawImage(gem, Math.round(gx), 40 + ((i * 37) % 120));
    }
  });

  // ---------------- treetops: light sky, far forest silhouettes, drifting clouds ----------------
  function forest(ctx, scroll, base, period, hgt, col, hi) {
    for (var sx = 0; sx < W; sx += 2) {
      var x = mod(sx + scroll, period);
      // each period holds 2 round treetops of different size
      var a = Math.sqrt(Math.max(0, 1 - Math.pow((x - period * 0.25) / (period * 0.22), 2)));
      var b = Math.sqrt(Math.max(0, 1 - Math.pow((x - period * 0.7) / (period * 0.27), 2)));
      var h = Math.round(Math.max(a * hgt * 0.8, b * hgt));
      if (h > 0) { rect(ctx, col, sx, base - h, 2, h); if (hi && h > 2) rect(ctx, hi, sx, base - h, 2, 2); }
    }
    // trunks reach the bottom of the screen
    rect(ctx, col, 0, base, W, H - base);
  }
  G.backgrounds.register('treetops', function (ctx, cam, time) {
    var cx = cam.x || 0;
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#60b8f8'); sky.addColorStop(1, '#c8f0f8');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    var cl = cloudPic();
    stampRow(ctx, cl, cx * 0.1 + time * 5, 170, 30, 0);
    stampRow(ctx, cl, cx * 0.15 + time * 6, 210, 100, 100);
    forest(ctx, cx * 0.2, 190, 200, 60, '#78c8a8', '#a0e0c0');
    forest(ctx, cx * 0.35 + 80, 215, 150, 52, '#48a888', '#68c8a0');
    forest(ctx, cx * 0.55 + 20, 240, 120, 40, '#2c8868', '#48a080');
    // faint trunk lines on the nearest layer
    for (var i = 0; i < 6; i++) rect(ctx, '#1c6850', mod(i * 53 - cx * 0.55, 330) - 30, 200, 3, 40);
  });

  // ---------------- castle: dark brick wall, arched windows, flickering torches ----------------
  function wallPic() {
    return pic('castlewall', 32, 32, function (c) {
      c.fillStyle = '#1c1830'; c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#2c2848';
      [[0, 0, 15], [16, 0, 16], [0, 8, 7], [8, 8, 16], [24, 8, 8], [0, 16, 15], [16, 16, 16], [0, 24, 7], [8, 24, 16], [24, 24, 8]].forEach(function (b) {
        c.fillRect(b[0] + 1, b[1] + 1, b[2] - 1, 6);
      });
      c.fillStyle = '#383458';
      [[1, 1, 14], [17, 1, 15], [1, 17, 14], [17, 17, 15]].forEach(function (b) { c.fillRect(b[0], b[1], b[2], 1); });
    });
  }
  function windowPic() {
    return pic('castlewindow', 24, 48, function (c) {
      c.fillStyle = '#08060e'; c.fillRect(0, 10, 24, 38); disc(c, '#08060e', 12, 12, 12);
      c.fillStyle = '#1c2c6c'; c.fillRect(3, 12, 18, 36); disc(c, '#1c2c6c', 12, 12, 9);
      c.fillStyle = '#2c4090'; c.fillRect(3, 30, 18, 18);
      c.fillStyle = '#fcfcfc'; c.fillRect(8, 8, 1, 1); c.fillRect(15, 16, 1, 1); c.fillRect(7, 24, 1, 1);
      c.fillStyle = '#f8e898'; disc(c, '#f8e898', 15, 10, 3); disc(c, '#1c2c6c', 17, 9, 2.5);   // crescent moon
      c.fillStyle = '#08060e'; c.fillRect(11, 3, 2, 45); c.fillRect(3, 22, 18, 2);              // window bars
    });
  }
  G.backgrounds.register('castle', function (ctx, cam, time) {
    var cx = cam.x || 0;
    rect(ctx, '#100c20', 0, 0, W, H);
    var wall = wallPic();
    var off = mod(cx * 0.5, 32);
    for (var y = 0; y < H; y += 32) for (var x = -off; x < W; x += 32) ctx.drawImage(wall, Math.round(x), y);
    stampRow(ctx, windowPic(), cx * 0.5, 128, 36, -50);
    // torches: a bracket and a flame that flickers
    for (var i = 0; i < 3; i++) {
      var tx = Math.round(mod(i * 128 + 14 - cx * 0.5, 384) - 40);
      var fl = Math.floor(time * 8 + i) % 2;
      rect(ctx, '#000', tx, 120, 4, 8); rect(ctx, '#605848', tx + 1, 121, 2, 7);
      rect(ctx, '#d82020', tx - 1, 112 - fl, 6, 8 + fl);
      rect(ctx, '#f89020', tx, 114 - fl, 4, 6 + fl);
      rect(ctx, '#f8e878', tx + 1, 117, 2, 3);
    }
    // gloom toward the floor
    rect(ctx, 'rgba(0,0,0,0.25)', 0, GROUND_Y - 24, W, 24);
  });

  // ---------------- space: deep starfield, ringed planet, distant Earth, shooting stars ----------------
  function ringedPlanetPic() {
    return pic('ringplanet', 64, 40, function (c) {
      // back ring half
      c.save(); c.translate(32, 20); c.scale(1, 0.32);
      disc(c, '#f8d080', 0, 0, 26); disc(c, '#060818', 0, 0, 19);
      c.restore();
      // planet body
      disc(c, '#000', 32, 20, 14);
      disc(c, '#e89048', 32, 20, 13);
      disc(c, '#f8c070', 29, 16, 8);
      c.fillStyle = '#c86030'; c.fillRect(21, 21, 22, 3); c.fillRect(23, 14, 18, 2);
      // front ring band
      c.save(); c.translate(32, 20); c.scale(1, 0.32);
      c.fillStyle = '#f8d890'; c.fillRect(-26, 2, 52, 4);
      c.restore();
    });
  }
  function earthPic() {
    return pic('earth', 24, 24, function (c) {
      disc(c, '#2868e8', 12, 12, 10);
      disc(c, '#40b848', 9, 9, 4); disc(c, '#40b848', 15, 14, 3); disc(c, '#40b848', 13, 8, 2);
      c.fillStyle = '#fcfcfc'; c.fillRect(6, 7, 5, 1); c.fillRect(12, 16, 4, 1);
      disc(c, '#88d0ff', 9, 7, 2);
    });
  }
  G.backgrounds.register('space', function (ctx, cam, time) {
    var cx = cam.x || 0;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#040614'); g.addColorStop(0.6, '#0b1030'); g.addColorStop(1, '#1a1240');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // soft nebula glow
    ctx.fillStyle = 'rgba(110, 60, 190, 0.14)'; ctx.fillRect(0, 110, W, 60);
    ctx.fillStyle = 'rgba(40, 150, 220, 0.10)'; ctx.fillRect(0, 30, W, 48);
    // far & near twinkling stars
    for (var i = 0; i < 48; i++) {
      var sx = mod(i * 53 - cx * (i % 2 ? 0.08 : 0.16), W + 8) - 4;
      var sy = (i * 37) % (H - 20);
      var tw = Math.sin(time * (2 + (i % 3)) + i * 1.3);
      if (tw < -0.5) continue;
      var col = i % 5 === 0 ? '#a8e8ff' : i % 7 === 0 ? '#f8e880' : '#fcfcfc';
      rect(ctx, col, Math.round(sx), sy, i % 9 === 0 && tw > 0.4 ? 2 : 1, i % 9 === 0 && tw > 0.4 ? 2 : 1);
    }
    // distant Earth and ringed planet
    ctx.drawImage(earthPic(), Math.round(mod(48 - cx * 0.03, 360) - 30), 28);
    ctx.drawImage(ringedPlanetPic(), Math.round(mod(185 - cx * 0.05, 420) - 64), 38);
    // occasional shooting star
    var st = mod(time, 5.5);
    if (st < 0.7) {
      var px = Math.round(240 - st * 260), py = Math.round(18 + st * 95);
      rect(ctx, '#fcfcfc', px, py, 2, 2);
      rect(ctx, '#88e0ff', px + 2, py - 1, 5, 1);
      rect(ctx, 'rgba(136,224,255,0.4)', px + 7, py - 2, 6, 1);
    }
  });

  // ---------------- station: metallic hull corridor with huge starry viewport windows ----------------
  function stationWallPic() {
    return pic('stationwall', 32, 32, function (c) {
      c.fillStyle = '#182038'; c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#243050'; c.fillRect(1, 1, 30, 30);
      c.fillStyle = '#304068'; c.fillRect(1, 1, 30, 1);
      c.fillStyle = '#141a2e'; c.fillRect(0, 16, 32, 1);
      c.fillStyle = '#50648c'; c.fillRect(3, 3, 1, 1); c.fillRect(28, 3, 1, 1); c.fillRect(3, 28, 1, 1); c.fillRect(28, 28, 1, 1);
    });
  }
  function viewportPic() {
    return pic('stationview', 48, 56, function (c) {
      c.fillStyle = '#0c1020'; c.fillRect(0, 0, 48, 56);
      c.fillStyle = '#405078'; c.fillRect(2, 2, 44, 52);
      c.fillStyle = '#040614'; c.fillRect(5, 5, 38, 46);
      // stars visible outside the hull window
      c.fillStyle = '#fcfcfc';
      [[10, 12], [22, 10], [35, 16], [14, 28], [28, 24], [38, 34], [12, 42], [26, 44]].forEach(function (p) {
        c.fillRect(p[0], p[1], 1, 1);
      });
      disc(c, '#3878e8', 30, 32, 6);
      disc(c, '#60d070', 29, 31, 2.5);
      c.fillStyle = '#304068'; c.fillRect(23, 5, 2, 46); c.fillRect(5, 27, 38, 2);
    });
  }
  G.backgrounds.register('station', function (ctx, cam, time) {
    var cx = cam.x || 0;
    var wall = stationWallPic();
    var off = mod(cx * 0.4, 32);
    for (var y = 0; y < H; y += 32) for (var x = -off; x < W; x += 32) ctx.drawImage(wall, Math.round(x), y);
    stampRow(ctx, viewportPic(), cx * 0.35, 112, 44, 20);
    // blinking control panel LEDs along the wall
    for (var i = 0; i < 6; i++) {
      var lx = Math.round(mod(i * 64 + 8 - cx * 0.4, 384) - 20);
      var on = Math.floor(time * 3 + i) % 2 === 0;
      rect(ctx, '#0c1020', lx, 120, 12, 8);
      rect(ctx, on ? '#38f0ff' : '#185060', lx + 2, 122, 3, 2);
      rect(ctx, on ? '#f85050' : '#f8d030', lx + 7, 122, 3, 2);
    }
    rect(ctx, 'rgba(0,0,0,0.3)', 0, GROUND_Y - 16, W, 16);
  });

  // ---------------- volcano: crimson sky, smoking peaks, lava rivers, rising embers ----------------
  function volcanoPeakPic() {
    return pic('volcanopeak', 160, 130, function (c) {
      // distant dark ash volcano peak
      c.fillStyle = '#3c1410';
      c.beginPath(); c.moveTo(8, 130); c.lineTo(66, 28); c.lineTo(94, 28); c.lineTo(152, 130); c.closePath(); c.fill();
      // lighter rim edge
      c.fillStyle = '#602218';
      c.beginPath(); c.moveTo(66, 28); c.lineTo(76, 28); c.lineTo(44, 130); c.lineTo(24, 130); c.closePath(); c.fill();
      // glowing crater rim
      c.fillStyle = '#ff6818'; c.fillRect(66, 26, 28, 5);
      c.fillStyle = '#ffd040'; c.fillRect(70, 26, 20, 2);
      // trickling lava river down the slope
      c.fillStyle = '#f84810';
      c.fillRect(76, 31, 4, 22); c.fillRect(78, 53, 5, 24); c.fillRect(82, 77, 6, 28); c.fillRect(85, 105, 8, 25);
      c.fillStyle = '#ffd040';
      c.fillRect(77, 31, 2, 18); c.fillRect(79, 53, 2, 20); c.fillRect(84, 77, 2, 22);
    });
  }
  G.backgrounds.register('volcano', function (ctx, cam, time) {
    var cx = cam.x || 0;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1e060a'); g.addColorStop(0.55, '#681810'); g.addColorStop(1, '#c84010');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // drifting dark ash clouds
    for (var ci = 0; ci < 3; ci++) {
      var ax = mod(ci * 110 - cx * 0.12 - time * 6, 330) - 60;
      var ay = 18 + (ci % 2) * 20;
      rect(ctx, 'rgba(30,10,12,0.55)', ax, ay, 56, 14);
      rect(ctx, 'rgba(50,18,18,0.5)', ax + 10, ay - 6, 34, 8);
    }
    stampRow(ctx, volcanoPeakPic(), cx * 0.25, 180, GROUND_Y - 122, 20);
    // foreground craggy silhouette ridge
    hills(ctx, cx * 0.5, GROUND_Y, 140, 42, '#280e0e', '#501c14');
    // glowing rising embers
    for (var i = 0; i < 18; i++) {
      var ex = mod(i * 41 - cx * 0.4 + Math.sin(time * 2 + i) * 8, W + 10) - 5;
      var ey = H - mod(i * 29 + time * (24 + (i % 3) * 10), H);
      rect(ctx, i % 3 === 0 ? '#ffe060' : '#ff6820', Math.round(ex), Math.round(ey), i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }
  });

  // ---------------- magma: deep glowing volcano cavern with lava light below ----------------
  function magmaWallPic() {
    return pic('magmawall', 64, 64, function (c) {
      c.fillStyle = '#1e0a0e'; c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#321418'; c.fillRect(2, 2, 28, 28); c.fillRect(34, 34, 28, 28);
      c.fillStyle = '#3a181c'; c.fillRect(34, 2, 28, 28); c.fillRect(2, 34, 28, 28);
      // glowing lava veins
      c.fillStyle = '#d83808'; c.fillRect(30, 12, 2, 18); c.fillRect(10, 32, 20, 2);
      c.fillStyle = '#ff9820'; c.fillRect(30, 18, 1, 8); c.fillRect(16, 32, 8, 1);
    });
  }
  G.backgrounds.register('magma', function (ctx, cam, time) {
    var cx = cam.x || 0;
    var wall = magmaWallPic();
    var off = mod(cx * 0.35, 64);
    for (var y = 0; y < H; y += 64) for (var x = -off; x < W; x += 64) ctx.drawImage(wall, Math.round(x), y);
    // fiery glow radiating upward from magma below
    var lg = ctx.createLinearGradient(0, 110, 0, H);
    lg.addColorStop(0, 'rgba(255,60,0,0)');
    lg.addColorStop(1, 'rgba(255,90,10,' + (0.28 + Math.sin(time * 3) * 0.05).toFixed(3) + ')');
    ctx.fillStyle = lg; ctx.fillRect(0, 110, W, H - 110);
    // basalt stalactites
    stampRow(ctx, rockPic(), cx * 0.45, 160, 16, 0);
    // rising cavern embers
    for (var i = 0; i < 14; i++) {
      var ex = mod(i * 47 - cx * 0.5, W + 8) - 4;
      var ey = H - mod(i * 31 + time * (28 + (i % 2) * 14), H);
      rect(ctx, i % 2 ? '#ffd040' : '#ff5818', Math.round(ex), Math.round(ey), 2, 2);
    }
  });

  // ---------------- venus: golden sulfuric sky, hazy banded sun, rolling amber clouds & copper mesas ----------------
  function venusSunPic() {
    return pic('venussun', 68, 68, function (c) {
      disc(c, '#fff4b0', 34, 34, 28);
      disc(c, '#ffe068', 34, 34, 23);
      c.fillStyle = 'rgba(232, 148, 40, 0.35)';
      c.fillRect(10, 26, 48, 5);
      c.fillRect(12, 40, 44, 4);
    });
  }
  G.backgrounds.register('venus', function (ctx, cam, time) {
    var cx = cam.x || 0;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#6c3410'); g.addColorStop(0.45, '#c87820'); g.addColorStop(0.8, '#f0b840'); g.addColorStop(1, '#ffe478');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // huge hazy sun drifting gently
    ctx.drawImage(venusSunPic(), Math.round(mod(160 - cx * 0.04, 340) - 40), 14);
    // thick swirling sulfur cloud bands
    for (var ci = 0; ci < 5; ci++) {
      var ax = mod(ci * 96 - cx * (0.1 + (ci % 2) * 0.06) - time * (8 + ci * 2), 340) - 70;
      var ay = 26 + ci * 22;
      rect(ctx, ci % 2 ? 'rgba(255,228,120,0.42)' : 'rgba(180,100,24,0.40)', Math.round(ax), ay, 72, 12);
      rect(ctx, 'rgba(255,245,180,0.3)', Math.round(ax + 12), ay - 4, 48, 6);
    }
    // layered amber dunes & plateaus
    hills(ctx, cx * 0.25, GROUND_Y, 210, 74, '#9c4c1c', '#d88830');
    hills(ctx, cx * 0.45 + 70, GROUND_Y, 150, 46, '#703018', '#b86420');
    // floating golden pollen / sulfur specks
    for (var i = 0; i < 16; i++) {
      var px = mod(i * 43 - cx * 0.35 + time * 10, W + 8) - 4;
      var py = 30 + mod(i * 31 + Math.round(Math.sin(time * 2 + i) * 10), H - 50);
      rect(ctx, i % 3 === 0 ? '#e8ff60' : '#fff4a0', Math.round(px), Math.round(py), 2, 1);
    }
  });

  // ---------------- venuscore: deep bronze-violet sulfur storm temple interior ----------------
  function venusWallPic() {
    return pic('venuswall', 64, 64, function (c) {
      c.fillStyle = '#241428'; c.fillRect(0, 0, 64, 64);
      c.fillStyle = '#381e38'; c.fillRect(2, 2, 28, 28); c.fillRect(34, 34, 28, 28);
      c.fillStyle = '#44243e'; c.fillRect(34, 2, 28, 28); c.fillRect(2, 34, 28, 28);
      // golden filigree seams
      c.fillStyle = '#a87828'; c.fillRect(31, 0, 2, 64); c.fillRect(0, 31, 64, 2);
      c.fillStyle = '#e8c848'; c.fillRect(30, 30, 4, 4);
    });
  }
  function venusWindowPic() {
    return pic('venuswin', 32, 52, function (c) {
      c.fillStyle = '#180c1c'; c.fillRect(0, 12, 32, 40); disc(c, '#180c1c', 16, 14, 14);
      c.fillStyle = '#c87820'; c.fillRect(3, 14, 26, 36); disc(c, '#c87820', 16, 14, 11);
      c.fillStyle = '#ffe068'; c.fillRect(3, 28, 26, 14);
      c.fillStyle = '#382028'; c.fillRect(15, 4, 2, 46); c.fillRect(3, 24, 26, 2);
    });
  }
  G.backgrounds.register('venuscore', function (ctx, cam, time) {
    var cx = cam.x || 0;
    var wall = venusWallPic();
    var off = mod(cx * 0.35, 64);
    for (var y = 0; y < H; y += 64) for (var x = -off; x < W; x += 64) ctx.drawImage(wall, Math.round(x), y);
    stampRow(ctx, venusWindowPic(), cx * 0.4, 128, 42, 16);
    // eerie acid-yellow storm glow rising from below
    var lg = ctx.createLinearGradient(0, 120, 0, H);
    lg.addColorStop(0, 'rgba(160,240,40,0)');
    lg.addColorStop(1, 'rgba(180,240,50,' + (0.20 + Math.sin(time * 3.5) * 0.05).toFixed(3) + ')');
    ctx.fillStyle = lg; ctx.fillRect(0, 120, W, H - 120);
    // rising glowing acid bubbles
    for (var i = 0; i < 12; i++) {
      var bx = mod(i * 49 - cx * 0.45, W + 8) - 4;
      var by = H - mod(i * 33 + time * (22 + (i % 2) * 12), H);
      rect(ctx, i % 2 ? '#d8ff50' : '#ffd840', Math.round(bx), Math.round(by), 2, 2);
    }
  });

  // ---------------- ocean: bright tropical sky, puffy clouds, palm islands, sparkling ocean horizon ----------------
  function islandPic() {
    return pic('palmIsland', 72, 48, function (c) {
      // sandy mound
      disc(c, '#e8c068', 36, 46, 26);
      disc(c, '#f8e090', 32, 38, 18);
      c.fillStyle = '#38a838'; c.fillRect(16, 40, 40, 8);
      // curved palm trunk
      c.fillStyle = '#7c4c1c';
      c.fillRect(36, 16, 4, 24); c.fillRect(38, 10, 4, 8);
      // palm fronds
      c.fillStyle = '#289830';
      c.fillRect(24, 8, 16, 4); c.fillRect(40, 8, 16, 4);
      c.fillRect(28, 4, 12, 4); c.fillRect(40, 4, 12, 4);
      c.fillStyle = '#60d848';
      c.fillRect(28, 6, 10, 2); c.fillRect(42, 6, 10, 2);
    });
  }
  G.backgrounds.register('ocean', function (ctx, cam, time) {
    var cx = cam.x || 0;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2090f0'); g.addColorStop(0.55, '#68d0ff'); g.addColorStop(0.75, '#b8f0ff');
    g.addColorStop(0.76, '#1078d8'); g.addColorStop(1, '#0848a0');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // warm tropical sun
    disc(ctx, '#fff8c0', Math.round(mod(196 - cx * 0.03, 340) - 30), 34, 18);
    disc(ctx, '#fcfcfc', Math.round(mod(196 - cx * 0.03, 340) - 30), 34, 12);
    // puffy drifting clouds
    var cl = cloudPic();
    stampRow(ctx, cl, cx * 0.12 + time * 4, 150, 18, 0);
    stampRow(ctx, cl, cx * 0.18 + time * 5, 190, 56, 80);
    // far palm islands along the horizon
    stampRow(ctx, islandPic(), cx * 0.25, 210, 136, 30);
    // shimmering animated sea waves
    for (var wy = 182; wy < H; wy += 8) {
      var shift = (time * (wy % 16 ? 16 : -12) + cx * 0.4);
      for (var i = 0; i < 10; i++) {
        var wx = mod(i * 34 - shift, W + 24) - 12;
        rect(ctx, wy < 198 ? '#a0f0ff' : '#40a8f8', Math.round(wx), wy, 10, 2);
      }
    }
  });

  // ---------------- underwater: cobalt-to-navy deep sea, shimmering sunbeams, kelp, rising bubbles ----------------
  G.backgrounds.register('underwater', function (ctx, cam, time) {
    var cx = cam.x || 0;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1068a8'); g.addColorStop(0.45, '#083868'); g.addColorStop(1, '#041838');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // sunlit diagonal god-rays swaying gently from the surface
    for (var r = 0; r < 5; r++) {
      var rx = mod(r * 72 - cx * 0.12 + Math.sin(time * 0.9 + r) * 12, W + 80) - 40;
      ctx.fillStyle = 'rgba(130, 235, 255, 0.10)';
      ctx.beginPath();
      ctx.moveTo(rx, 0); ctx.lineTo(rx + 26, 0); ctx.lineTo(rx - 18, H); ctx.lineTo(rx - 44, H);
      ctx.closePath(); ctx.fill();
    }
    // far underwater coral/rock ridge
    hills(ctx, cx * 0.25, GROUND_Y + 8, 180, 68, '#0c3058', '#185080');
    // swaying kelp stalks in the midground
    for (var k = 0; k < 8; k++) {
      var kx = mod(k * 44 - cx * 0.4, W + 40) - 20;
      for (var seg = 0; seg < 10; seg++) {
        var sway = Math.round(Math.sin(time * 2.2 + k + seg * 0.5) * 3);
        rect(ctx, seg % 2 ? '#187858' : '#289868', Math.round(kx + sway), GROUND_Y - seg * 8, 4, 8);
      }
    }
    // rising shimmering bubbles
    for (var b = 0; b < 18; b++) {
      var bx = mod(b * 43 - cx * 0.35 + Math.sin(time * 2 + b) * 5, W + 10) - 5;
      var by = H - mod(b * 29 + time * (18 + (b % 3) * 8), H);
      var sz = b % 4 === 0 ? 3 : 2;
      rect(ctx, '#90f0ff', Math.round(bx), Math.round(by), sz, sz);
      if (sz === 3) rect(ctx, '#fcfcfc', Math.round(bx), Math.round(by), 1, 1);
    }
  });

  // ---------------- galaxy: deep cosmic cosmos, swirling nebula ribbons, ringed planet, shooting comets ----------------
  function ringedPlanetPic() {
    return pic('galaxyPlanet', 76, 52, function (c) {
      // back ring arc
      c.fillStyle = '#c880ff';
      c.fillRect(4, 24, 68, 4);
      c.fillStyle = '#70e8ff';
      c.fillRect(8, 22, 60, 2);
      // planet body
      disc(c, '#32146c', 38, 26, 20);
      disc(c, '#6a2cb8', 36, 24, 18);
      disc(c, '#a848e8', 32, 18, 12);
      // cosmic cloud bands
      c.fillStyle = '#48d8ff';
      c.fillRect(21, 18, 30, 3);
      c.fillStyle = '#ff78d8';
      c.fillRect(20, 26, 34, 3);
      c.fillStyle = '#ffe888';
      c.fillRect(24, 33, 24, 2);
      // sunlit rim
      c.fillStyle = '#fff0ff';
      c.fillRect(24, 11, 10, 2);
      // front ring band crossing in front of planet
      c.fillStyle = '#ffe078';
      c.fillRect(4, 27, 68, 2);
      c.fillStyle = '#ff78d8';
      c.fillRect(6, 29, 64, 2);
      c.fillStyle = '#60f8ff';
      c.fillRect(10, 25, 56, 2);
    });
  }
  function crescentMoonPic() {
    return pic('galaxyMoon', 28, 28, function (c) {
      disc(c, '#e8e0ff', 14, 14, 11);
      disc(c, '#fcfcff', 12, 11, 7);
      disc(c, '#14083a', 19, 11, 9);
    });
  }
  function drawStarfield(ctx, cx, time, count, colors) {
    for (var s = 0; s < count; s++) {
      var tw = Math.sin(time * (2.0 + (s % 4) * 0.7) + s * 1.7);
      if (tw < -0.55) continue;
      var sx = mod(s * 67 + (s % 5) * 19 - cx * (0.04 + (s % 3) * 0.03), W);
      var sy = mod(s * 41 + 11, H - 30);
      var sz = (s % 7 === 0 && tw > 0.3) ? 2 : 1;
      rect(ctx, colors[s % colors.length], Math.round(sx), Math.round(sy), sz, sz);
      if (s % 13 === 0 && tw > 0.55) {
        rect(ctx, '#fcfcfc', Math.round(sx) - 1, Math.round(sy), 3, 1);
        rect(ctx, '#fcfcfc', Math.round(sx), Math.round(sy) - 1, 1, 3);
      }
    }
  }
  function drawComet(ctx, time, period, yBase, col) {
    var phase = mod(time, period) / period;
    if (phase > 0.36) return;
    var p = phase / 0.36;
    var cx = W + 24 - p * (W + 64);
    var cy = yBase + p * 38;
    for (var t = 0; t < 8; t++) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.08, 0.85 - t * 0.11);
      rect(ctx, t < 2 ? '#fcfcfc' : col, Math.round(cx + t * 4), Math.round(cy - t * 2), t < 2 ? 3 : 2, t < 2 ? 2 : 1);
      ctx.restore();
    }
  }

  G.backgrounds.register('galaxy', function (ctx, cam, time) {
    var cx = cam.x || 0;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#07031c');
    g.addColorStop(0.42, '#1a0944');
    g.addColorStop(0.75, '#3b126c');
    g.addColorStop(1, '#12062c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // swirling translucent nebula clouds
    for (var n = 0; n < 5; n++) {
      var nx = mod(n * 84 - cx * 0.08 + Math.sin(time * 0.4 + n) * 8, W + 110) - 55;
      var ny = 42 + (n % 3) * 38 + Math.cos(time * 0.5 + n) * 5;
      ctx.save();
      ctx.globalAlpha = 0.18;
      disc(ctx, n % 2 === 0 ? '#e048ff' : '#30d8ff', nx, ny, 38 + (n % 2) * 12);
      ctx.globalAlpha = 0.11;
      disc(ctx, n % 3 === 0 ? '#ffe060' : '#ff58b8', nx + 18, ny + 8, 22);
      ctx.restore();
    }

    drawStarfield(ctx, cx, time, 46, ['#fcfcfc', '#b8f0ff', '#ffb8ff', '#ffe888', '#a0c8ff']);

    // giant ringed planet + distant crescent moon
    ctx.drawImage(ringedPlanetPic(), Math.round(mod(168 - cx * 0.03, 360) - 44), 16);
    ctx.drawImage(crescentMoonPic(), Math.round(mod(48 - cx * 0.05, 340) - 20), 22);

    drawComet(ctx, time, 6.5, 22, '#68f8ff');
    drawComet(ctx, time + 3.2, 9.0, 56, '#ff88ee');

    // distant crystalline cosmic hills & spires
    hills(ctx, cx * 0.16, GROUND_Y + 6, 170, 54, '#1b0b40', '#482088');
    hills(ctx, cx * 0.28, GROUND_Y + 12, 130, 34, '#29115a', '#7030b8');
  });

  // ---------------- nebula: rose-plum aurora nebula core with shimmering curtains & floating crystals ----------------
  G.backgrounds.register('nebula', function (ctx, cam, time) {
    var cx = cam.x || 0;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#120328');
    g.addColorStop(0.38, '#3d0c5c');
    g.addColorStop(0.72, '#881c74');
    g.addColorStop(1, '#200630');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // sweeping shimmering aurora ribbons
    for (var a = 0; a < 6; a++) {
      var ax = mod(a * 56 - cx * 0.14 + Math.sin(time * 0.9 + a) * 14, W + 80) - 40;
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = a % 3 === 0 ? '#50f8e8' : a % 3 === 1 ? '#ff70e0' : '#ffe070';
      ctx.beginPath();
      ctx.moveTo(ax, 0);
      ctx.lineTo(ax + 24, 0);
      ctx.lineTo(ax - 12 + Math.sin(time * 1.4 + a) * 8, H);
      ctx.lineTo(ax - 36 + Math.sin(time * 1.4 + a) * 8, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // glowing supernova halo
    var hx = Math.round(mod(128 - cx * 0.04, 340) - 40);
    ctx.save();
    ctx.globalAlpha = 0.22;
    disc(ctx, '#ff68c8', hx, 64, 46);
    ctx.globalAlpha = 0.18;
    disc(ctx, '#ffe888', hx, 64, 24);
    ctx.restore();

    drawStarfield(ctx, cx, time, 50, ['#fcfcfc', '#ffe898', '#ff98f0', '#70ffff']);
    drawComet(ctx, time + 1.4, 7.2, 30, '#ffe878');

    // drifting background crystal shards
    for (var k = 0; k < 10; k++) {
      var kx = mod(k * 42 - cx * 0.24, W + 24) - 12;
      var ky = 72 + (k % 4) * 28 + Math.round(Math.sin(time * 2.1 + k) * 4);
      rect(ctx, k % 2 ? '#ff88ee' : '#68f8ff', Math.round(kx), ky, 3, 7);
      rect(ctx, '#fcfcfc', Math.round(kx) + 1, ky + 1, 1, 3);
    }

    hills(ctx, cx * 0.18, GROUND_Y + 8, 160, 52, '#2a0844', '#b838a8');
    hills(ctx, cx * 0.30, GROUND_Y + 14, 120, 30, '#441064', '#ff70d0');
  });
})();
