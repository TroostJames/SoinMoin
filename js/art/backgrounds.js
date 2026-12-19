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
})();
