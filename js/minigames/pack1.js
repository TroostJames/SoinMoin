/*
 * pack1.js  (Mini Games Pack 1: 10 varied launch games!)
 * ------------------------------------------------------
 * Add more games anytime by creating pack2.js and calling G.miniGames.register(...)
 */
(function () {
  'use strict';
  var W = G.W, H = G.H;
  var RAINBOW = ['#ff3868', '#ff9820', '#ffe838', '#40f080', '#38d8ff', '#a858ff'];
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function hit(ax, ay, aw, ah, bx, by, bw, bh) { return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by; }
  function drawStar(ctx, x, y, r, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x - r), Math.round(y - 1), r * 2, 2);
    ctx.fillRect(Math.round(x - 1), Math.round(y - r), 2, r * 2);
    ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(x - 1), Math.round(y - 1), 2, 2);
  }
  function drawHearts(ctx, hp, max) {
    for (var i = 0; i < max; i++) G.text(ctx, '@', 6 + i * 9, 20, i < hp ? '#ff3878' : '#301838', { shadow: '#000' });
  }

  // ---------------------------------------------------------------- 1. STAR CATCH
  G.miniGames.register('starcatch', {
    title: 'STAR CATCH', color: '#ffe840', bg: '#181448', music: 'ocean',
    hint: 'CATCH STARS, DODGE ANVILS!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'DASH', sword: 'DASH', power: 'DASH' },
    icon: function (ctx, cx, cy, t) {
      drawStar(ctx, cx, cy - 2 + Math.round(Math.sin(t * 6) * 2), 6, '#ffe840');
      ctx.fillStyle = '#38d8ff'; ctx.fillRect(cx - 8, cy + 8, 16, 4);
    },
    init: function (s) {
      s.px = W / 2; s.hp = 3; s.items = []; s.spT = 0.2; s.dashT = 0;
    },
    update: function (s, dt) {
      var spd = s.dashT > 0 ? 250 : 160;
      s.dashT = Math.max(0, s.dashT - dt);
      if (G.input.pressed('jump') || G.input.pressed('sword') || G.input.pressed('power')) { s.dashT = 0.18; s.sfx('flip'); }
      s.px = clamp(s.px + G.input.axisX() * spd * dt, 16, W - 16);
      s.spT -= dt;
      if (s.spT <= 0) {
        s.spT = Math.max(0.28, 0.65 - s.score * 0.0005);
        var anvil = Math.random() < 0.28;
        s.items.push({ k: anvil ? 'anvil' : 'star', x: rnd(18, W - 18), y: 12, vy: rnd(70, 125) });
      }
      for (var i = s.items.length - 1; i >= 0; i--) {
        var it = s.items[i]; it.y += it.vy * dt;
        if (hit(s.px - 11, 200, 22, 18, it.x - 7, it.y - 7, 14, 14)) {
          if (it.k === 'star') {
            s.sfx('star'); s.addScore(50, it.x, it.y); s.burst(it.x, it.y, 6, ['#ffe840', '#fff']);
          } else {
            s.sfx('hurt'); s.hp--; s.shake = 6; s.burst(it.x, it.y, 10, ['#ff3868', '#808090']);
            if (s.hp <= 0) s.end('OUT OF HEARTS!');
          }
          s.items.splice(i, 1); continue;
        }
        if (it.y > H + 12) s.items.splice(i, 1);
      }
    },
    draw: function (s, ctx) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0a0828'); g.addColorStop(1, '#281868');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#38a038'; ctx.fillRect(0, 218, W, 22);
      for (var i = 0; i < s.items.length; i++) {
        var it = s.items[i];
        if (it.k === 'star') drawStar(ctx, it.x, it.y, 6, RAINBOW[i % RAINBOW.length]);
        else { ctx.fillStyle = '#484860'; ctx.fillRect(Math.round(it.x - 7), Math.round(it.y - 5), 14, 10); ctx.fillStyle = '#ff3868'; ctx.fillRect(Math.round(it.x - 3), Math.round(it.y - 2), 6, 4); }
      }
      if (!G.sprites.draw(ctx, s.hero + '.walk', Math.round(s.px - 8), 202, { frame: Math.floor(s.t * 8) % 2 })) {
        ctx.fillStyle = '#ffe840'; ctx.fillRect(Math.round(s.px - 7), 202, 14, 16);
      }
      drawHearts(ctx, s.hp, 3);
    }
  });

  // ---------------------------------------------------------------- 2. WHACK-A-NO
  function holePos(i) {
    var c = i % 3, r = Math.floor(i / 3);
    return { x: 64 + c * 64, y: 84 + r * 54 };
  }
  G.miniGames.register('whackano', {
    title: 'WHACK-NO', color: '#ff6828', bg: '#301420', music: 'crazy',
    hint: 'TAP OR BONK OH NO! SKIP OIN!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'BONK!', sword: 'BONK!', power: 'BONK!' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#381818'; ctx.fillRect(cx - 10, cy + 4, 20, 7);
      ctx.fillStyle = '#ff8820'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(cx - 3, cy - 2, 2, 2); ctx.fillRect(cx + 1, cy - 2, 2, 2);
    },
    init: function (s) {
      s.cur = 4; s.timeLeft = 35; s.holes = [0, 0, 0, 0, 0, 0, 0, 0, 0]; s.kinds = []; s.spT = 0.4;
      for (var i = 0; i < 9; i++) s.kinds.push('bad');
    },
    bonk: function (s, idx) {
      if (s.over || s.holes[idx] <= 0) return;
      var p = holePos(idx);
      if (s.kinds[idx] === 'bad') {
        s.holes[idx] = 0; s.sfx('stomp'); s.addScore(100, p.x, p.y - 16, 'BONK!'); s.burst(p.x, p.y, 10, ['#ff8820', '#ffe840']);
      } else {
        s.holes[idx] = 0; s.sfx('hurt'); s.score = Math.max(0, s.score - 50); s.popup(p.x, p.y - 16, 'OOPS!', '#ff4888'); s.shake = 5;
      }
    },
    onTap: function (s, pt) {
      for (var i = 0; i < 9; i++) {
        var p = holePos(i);
        if (Math.abs(pt.x - p.x) < 26 && Math.abs(pt.y - p.y) < 24) { s.cur = i; s.def.bonk(s, i); return; }
      }
    },
    update: function (s, dt) {
      s.timeLeft -= dt;
      if (s.timeLeft <= 0) { s.timeLeft = 0; s.end('TIME UP!'); return; }
      if (G.input.pressed('left')) s.cur = (s.cur + 8) % 9;
      if (G.input.pressed('right')) s.cur = (s.cur + 1) % 9;
      if (G.input.pressed('up')) s.cur = (s.cur + 6) % 9;
      if (G.input.pressed('down')) s.cur = (s.cur + 3) % 9;
      if (G.input.anyPressed(['jump', 'sword', 'power'])) s.def.bonk(s, s.cur);
      s.spT -= dt;
      if (s.spT <= 0) {
        s.spT = rnd(0.45, 0.9);
        var idx = Math.floor(Math.random() * 9);
        if (s.holes[idx] <= 0) { s.holes[idx] = rnd(1.0, 1.8); s.kinds[idx] = Math.random() < 0.2 ? 'good' : 'bad'; }
      }
      for (var i = 0; i < 9; i++) if (s.holes[i] > 0) s.holes[i] -= dt;
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#2c6830'; ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < 9; i++) {
        var p = holePos(i);
        ctx.fillStyle = '#381c0c'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 8, 22, 10, 0, 0, Math.PI * 2); ctx.fill();
        if (s.holes[i] > 0) {
          if (s.kinds[i] === 'bad') {
            ctx.fillStyle = '#ff8820'; ctx.beginPath(); ctx.arc(p.x, p.y - 2, 12, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.fillRect(p.x - 6, p.y - 6, 4, 4); ctx.fillRect(p.x + 2, p.y - 6, 4, 4);
            ctx.fillStyle = '#000'; ctx.fillRect(p.x - 5, p.y - 5, 2, 2); ctx.fillRect(p.x + 3, p.y - 5, 2, 2);
          } else {
            G.sprites.draw(ctx, 'oin.cheer', p.x - 8, p.y - 14, { frame: Math.floor(s.t * 4) % 2 });
          }
        }
        if (i === s.cur) { ctx.strokeStyle = '#ffe840'; ctx.lineWidth = 2; ctx.strokeRect(p.x - 24, p.y - 20, 48, 38); }
      }
      G.text(ctx, 'TIME ' + Math.ceil(s.timeLeft), W / 2, 24, '#ffe840', { align: 'center', shadow: '#000' });
    }
  });

  // ---------------------------------------------------------------- 3. FLAPPY HERO
  G.miniGames.register('flappy', {
    title: 'FLAPPY', color: '#40ff90', bg: '#0c3048', music: 'overworld',
    hint: 'TAP OR JUMP TO FLAP!',
    labels: { left: 'FLAP', right: 'FLAP', jump: 'FLAP!', sword: 'FLAP', power: 'FLAP' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#38c040'; ctx.fillRect(cx + 4, cy - 12, 6, 10); ctx.fillRect(cx + 4, cy + 4, 6, 10);
      ctx.fillStyle = '#ffe840'; ctx.beginPath(); ctx.arc(cx - 5, cy, 5, 0, Math.PI * 2); ctx.fill();
    },
    init: function (s) { s.y = 115; s.vy = 0; s.pipes = []; s.spT = 0.2; },
    onTap: function (s) { s.vy = -175; s.sfx('jump'); s.burst(54, s.y + 6, 5, ['#fff', '#80f8ff']); },
    update: function (s, dt) {
      if (G.input.anyPressed(['jump', 'sword', 'power', 'left', 'right'])) { s.vy = -175; s.sfx('jump'); s.burst(54, s.y + 6, 5, ['#fff', '#80f8ff']); }
      s.vy += 470 * dt; s.y += s.vy * dt;
      if (s.y < 18) { s.y = 18; s.vy = 0; }
      if (s.y > H - 16) { s.sfx('hurt'); s.end('SPLASH!'); return; }
      s.spT -= dt;
      if (s.spT <= 0) { s.spT = 1.55; s.pipes.push({ x: W + 16, gap: rnd(62, 162), h: 72, passed: false }); }
      for (var i = s.pipes.length - 1; i >= 0; i--) {
        var p = s.pipes[i]; p.x -= 92 * dt;
        if (!p.passed && p.x < 50) { p.passed = true; s.sfx('star'); s.addScore(1, 60, s.y - 14, '+1'); }
        if (hit(52, s.y - 6, 12, 12, p.x, 0, 22, p.gap - p.h / 2) || hit(52, s.y - 6, 12, 12, p.x, p.gap + p.h / 2, 22, H)) {
          s.sfx('hurt'); s.shake = 6; s.end('BONK!'); return;
        }
        if (p.x < -30) s.pipes.splice(i, 1);
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#48a8f8'; ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < s.pipes.length; i++) {
        var p = s.pipes[i], top = p.gap - p.h / 2, bot = p.gap + p.h / 2;
        ctx.fillStyle = '#28a838'; ctx.fillRect(Math.round(p.x), 0, 22, Math.round(top)); ctx.fillRect(Math.round(p.x), Math.round(bot), 22, H - Math.round(bot));
        ctx.fillStyle = '#70e860'; ctx.fillRect(Math.round(p.x + 2), 0, 5, Math.round(top)); ctx.fillRect(Math.round(p.x + 2), Math.round(bot), 5, H - Math.round(bot));
      }
      ctx.fillStyle = '#38a038'; ctx.fillRect(0, H - 10, W, 10);
      G.sprites.draw(ctx, s.hero + '.jump', 50, Math.round(s.y - 8));
    }
  });

  // ---------------------------------------------------------------- 4. METEOR DODGE
  G.miniGames.register('meteors', {
    title: 'METEORS', color: '#ff48a8', bg: '#180828', music: 'space',
    hint: 'DODGE THE SPACE ROCKS!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'UP', sword: 'DOWN', power: 'DASH' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#ff6820'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe840'; ctx.fillRect(cx - 3, cy - 3, 4, 4);
    },
    init: function (s) { s.x = W / 2; s.y = 186; s.rocks = []; s.spT = 0.2; s.ptT = 0; },
    update: function (s, dt) {
      var spd = G.input.down('power') ? 210 : 140;
      var dy = (G.input.down('down') || G.input.down('sword') ? 1 : 0) - (G.input.down('up') || G.input.down('jump') ? 1 : 0);
      s.x = clamp(s.x + G.input.axisX() * spd * dt, 14, W - 14);
      s.y = clamp(s.y + dy * spd * dt, 40, 218);
      s.ptT += dt; if (s.ptT >= 0.25) { s.ptT = 0; s.score += 10; }
      s.spT -= dt;
      if (s.spT <= 0) {
        s.spT = Math.max(0.18, 0.45 - s.t * 0.008);
        s.rocks.push({ x: rnd(14, W - 14), y: -14, r: rnd(7, 13), vy: rnd(85, 165), vx: rnd(-28, 28) });
      }
      for (var i = s.rocks.length - 1; i >= 0; i--) {
        var r = s.rocks[i]; r.x += r.vx * dt; r.y += r.vy * dt;
        var d = Math.sqrt(Math.pow(s.x - r.x, 2) + Math.pow(s.y - r.y, 2));
        if (d < r.r + 6) { s.sfx('boom'); s.shake = 7; s.burst(s.x, s.y, 16, RAINBOW); s.end('METEOR HIT!'); return; }
        if (r.y > H + 20) s.rocks.splice(i, 1);
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#060820'; ctx.fillRect(0, 0, W, H);
      for (var k = 0; k < 24; k++) { ctx.fillStyle = '#fff'; ctx.fillRect((k * 43) % W, (k * 31 + Math.floor(s.t * 40)) % H, 1, 1); }
      for (var i = 0; i < s.rocks.length; i++) {
        var r = s.rocks[i];
        ctx.fillStyle = '#ff6820'; ctx.beginPath(); ctx.arc(Math.round(r.x), Math.round(r.y), r.r + 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#704840'; ctx.beginPath(); ctx.arc(Math.round(r.x), Math.round(r.y), r.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#40f0ff';
      ctx.beginPath(); ctx.moveTo(s.x, s.y - 10); ctx.lineTo(s.x + 8, s.y + 8); ctx.lineTo(s.x - 8, s.y + 8); ctx.closePath(); ctx.fill();
    }
  });

  // ---------------------------------------------------------------- 5. BRICK BUSTER
  G.miniGames.register('bricks', {
    title: 'BRICKS', color: '#38d8ff', bg: '#0c2048', music: 'space',
    hint: 'SMASH ALL THE BRICKS!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'FAST', sword: 'FAST', power: 'FAST' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#ff48a8'; ctx.fillRect(cx - 12, cy - 8, 10, 5);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(cx, cy - 8, 10, 5);
      ctx.fillStyle = '#40f0ff'; ctx.fillRect(cx - 10, cy + 8, 20, 3);
      ctx.fillStyle = '#fff'; ctx.fillRect(cx - 2, cy, 4, 4);
    },
    init: function (s) {
      s.px = W / 2; s.bx = W / 2; s.by = 170; s.bvx = 95; s.bvy = -125; s.bricks = [];
      for (var r = 0; r < 4; r++) for (var c = 0; c < 8; c++) s.bricks.push({ x: 8 + c * 30, y: 34 + r * 14, w: 28, h: 12, c: RAINBOW[r] });
    },
    update: function (s, dt) {
      var pspd = G.input.down('jump') || G.input.down('sword') ? 230 : 165;
      s.px = clamp(s.px + G.input.axisX() * pspd * dt, 24, W - 24);
      s.bx += s.bvx * dt; s.by += s.bvy * dt;
      if (s.bx < 5 || s.bx > W - 5) { s.bvx = -s.bvx; s.sfx('bump'); }
      if (s.by < 22) { s.bvy = Math.abs(s.bvy); s.sfx('bump'); }
      if (s.bvy > 0 && hit(s.bx - 4, s.by - 4, 8, 8, s.px - 24, 206, 48, 8)) {
        s.bvy = -Math.abs(s.bvy); s.bvx = (s.bx - s.px) * 5.2; s.sfx('bumper');
      }
      for (var i = s.bricks.length - 1; i >= 0; i--) {
        var b = s.bricks[i];
        if (hit(s.bx - 4, s.by - 4, 8, 8, b.x, b.y, b.w, b.h)) {
          s.bvy = -s.bvy; s.sfx('star'); s.addScore(100, b.x + 14, b.y + 6); s.burst(b.x + 14, b.y + 6, 8, [b.c, '#fff']);
          s.bricks.splice(i, 1); break;
        }
      }
      if (!s.bricks.length) s.end('ALL CLEARED!');
      if (s.by > H + 10) { s.sfx('hurt'); s.end('BALL LOST!'); }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#0c1028'; ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < s.bricks.length; i++) {
        var b = s.bricks[i]; ctx.fillStyle = b.c; ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(b.x, b.y, b.w, 2);
      }
      ctx.fillStyle = '#40f0ff'; ctx.fillRect(Math.round(s.px - 24), 206, 48, 8);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(Math.round(s.bx), Math.round(s.by), 4, 0, Math.PI * 2); ctx.fill();
    }
  });

  // ---------------------------------------------------------------- 6. FROG HOP
  G.miniGames.register('froghop', {
    title: 'FROG HOP', color: '#40f080', bg: '#103820', music: 'overworld', dpad: true,
    hint: 'HOP TO THE TOP GOAL!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'HOP ^', sword: 'BACK v', power: 'HOP ^' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#40f080'; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(cx - 5, cy - 6, 4, 4); ctx.fillRect(cx + 1, cy - 6, 4, 4);
    },
    init: function (s) {
      s.col = 5; s.row = 9;
      s.cars = [
        { row: 8, x: 20, w: 32, vx: 62, c: '#ff4888' }, { row: 8, x: 140, w: 32, vx: 62, c: '#ffe840' },
        { row: 6, x: 80, w: 40, vx: -78, c: '#40f0ff' }, { row: 6, x: 210, w: 40, vx: -78, c: '#ff9820' },
        { row: 4, x: 30, w: 34, vx: 88, c: '#a858ff' }, { row: 4, x: 170, w: 34, vx: 88, c: '#ff3868' }
      ];
    },
    update: function (s, dt) {
      if (G.input.pressed('left')) { s.col = clamp(s.col - 1, 0, 10); s.sfx('jump'); }
      if (G.input.pressed('right')) { s.col = clamp(s.col + 1, 0, 10); s.sfx('jump'); }
      if (G.input.pressed('jump') || G.input.pressed('up') || G.input.pressed('power')) { s.row = clamp(s.row - 1, 1, 9); s.sfx('jump'); }
      if (G.input.pressed('sword') || G.input.pressed('down')) { s.row = clamp(s.row + 1, 1, 9); s.sfx('jump'); }
      var px = 16 + s.col * 22, py = 24 + s.row * 20;
      if (s.row === 1) { s.sfx('confetti'); s.addScore(250, px, py, 'GOAL!'); s.burst(px, py, 16, RAINBOW); s.row = 9; }
      for (var i = 0; i < s.cars.length; i++) {
        var c = s.cars[i]; c.x += c.vx * dt;
        if (c.x > W + 40) c.x = -c.w - 10;
        if (c.x < -c.w - 20) c.x = W + 20;
        if (c.row === s.row && hit(px - 6, py - 6, 12, 12, c.x, 24 + c.row * 20 - 8, c.w, 16)) {
          s.sfx('hurt'); s.shake = 6; s.end('SQUISHED!'); return;
        }
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#205828'; ctx.fillRect(0, 0, W, H);
      [4, 6, 8].forEach(function (r) { ctx.fillStyle = '#282838'; ctx.fillRect(0, 24 + r * 20 - 10, W, 20); });
      ctx.fillStyle = '#ffe840'; ctx.fillRect(0, 34, W, 20);
      G.text(ctx, 'GOAL!', W / 2, 40, '#000', { align: 'center' });
      for (var i = 0; i < s.cars.length; i++) {
        var c = s.cars[i]; ctx.fillStyle = c.c; ctx.fillRect(Math.round(c.x), 24 + c.row * 20 - 8, c.w, 16);
      }
      var px = 16 + s.col * 22, py = 24 + s.row * 20;
      G.sprites.draw(ctx, s.hero + '.stand', px - 8, py - 8);
    }
  });

  // ---------------------------------------------------------------- 7. SWORD SLASH
  G.miniGames.register('slash', {
    title: 'SLASH!', color: '#ff4888', bg: '#280c2c', music: 'crazyboss',
    hint: 'TAP OR SLASH FLYING FRUIT!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'SLASH!', sword: 'SLASH!', power: 'SLASH!' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#ff3868'; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 10, cy + 8); ctx.lineTo(cx + 10, cy - 8); ctx.stroke();
    },
    init: function (s) { s.items = []; s.spT = 0.25; s.slashT = 0; s.hp = 3; s.px = W / 2; },
    doSlash: function (s, x, y) {
      s.slashT = 0.16; s.sfx('sword');
      for (var i = s.items.length - 1; i >= 0; i--) {
        var it = s.items[i];
        if (Math.sqrt(Math.pow(it.x - x, 2) + Math.pow(it.y - y, 2)) < 42) {
          if (it.bomb) { s.sfx('boom'); s.hp--; s.shake = 7; s.burst(it.x, it.y, 12, ['#ff3868', '#ffe840']); if (s.hp <= 0) s.end('BOOM!'); }
          else { s.sfx('star'); s.addScore(100, it.x, it.y, 'SLICE!'); s.burst(it.x, it.y, 10, [it.c, '#fff'], 120); }
          s.items.splice(i, 1);
        }
      }
    },
    onTap: function (s, pt) { s.px = pt.x; s.def.doSlash(s, pt.x, pt.y); },
    update: function (s, dt) {
      s.slashT = Math.max(0, s.slashT - dt);
      s.px = clamp(s.px + G.input.axisX() * 180 * dt, 24, W - 24);
      if (G.input.anyPressed(['jump', 'sword', 'power'])) s.def.doSlash(s, s.px, 120);
      s.spT -= dt;
      if (s.spT <= 0) {
        s.spT = rnd(0.45, 0.9);
        var bomb = Math.random() < 0.22;
        s.items.push({ x: rnd(30, W - 30), y: H + 8, vx: rnd(-45, 45), vy: rnd(-260, -190), bomb: bomb, c: RAINBOW[Math.floor(Math.random() * 5)] });
      }
      for (var i = s.items.length - 1; i >= 0; i--) {
        var it = s.items[i]; it.vy += 240 * dt; it.x += it.vx * dt; it.y += it.vy * dt;
        if (it.y > H + 26) s.items.splice(i, 1);
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#240c2c'; ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < s.items.length; i++) {
        var it = s.items[i];
        ctx.fillStyle = it.bomb ? '#282838' : it.c;
        ctx.beginPath(); ctx.arc(Math.round(it.x), Math.round(it.y), 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = it.bomb ? '#ff3838' : '#fff';
        ctx.fillRect(Math.round(it.x - 3), Math.round(it.y - 3), 4, 4);
      }
      if (s.slashT > 0) {
        ctx.strokeStyle = '#80f8ff'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(Math.round(s.px), 120, 32, -1, 1); ctx.stroke();
      }
      ctx.fillStyle = '#ffe840'; ctx.fillRect(Math.round(s.px - 2), 114, 4, 12);
      drawHearts(ctx, s.hp, 3);
    }
  });

  // ---------------------------------------------------------------- 8. SNAKE RUSH
  G.miniGames.register('snake', {
    title: 'SNAKE', color: '#40f0ff', bg: '#0c2828', music: 'ocean', dpad: true,
    hint: 'EAT APPLES & GROW LONG!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'UP ^', sword: 'DN v', power: 'BOOST' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#40ff90'; ctx.fillRect(cx - 10, cy, 16, 6); ctx.fillRect(cx + 2, cy - 6, 6, 8);
      ctx.fillStyle = '#ff3868'; ctx.fillRect(cx - 10, cy - 8, 5, 5);
    },
    init: function (s) {
      s.body = [{ x: 8, y: 7 }, { x: 7, y: 7 }, { x: 6, y: 7 }]; s.dx = 1; s.dy = 0; s.stepT = 0;
      s.apple = { x: 14, y: 7 };
    },
    update: function (s, dt) {
      if (G.input.pressed('left') && s.dx !== 1) { s.dx = -1; s.dy = 0; }
      else if (G.input.pressed('right') && s.dx !== -1) { s.dx = 1; s.dy = 0; }
      else if ((G.input.pressed('up') || G.input.pressed('jump')) && s.dy !== 1) { s.dx = 0; s.dy = -1; }
      else if ((G.input.pressed('down') || G.input.pressed('sword')) && s.dy !== -1) { s.dx = 0; s.dy = 1; }
      s.stepT += dt;
      var rate = G.input.down('power') ? 0.08 : 0.13;
      if (s.stepT < rate) return;
      s.stepT = 0;
      var h = { x: (s.body[0].x + s.dx + 20) % 20, y: (s.body[0].y + s.dy + 15) % 15 };
      if (h.y < 2) h.y = 14;
      for (var i = 0; i < s.body.length; i++) {
        if (s.body[i].x === h.x && s.body[i].y === h.y) { s.sfx('hurt'); s.end('OOPS!'); return; }
      }
      s.body.unshift(h);
      if (h.x === s.apple.x && h.y === s.apple.y) {
        s.sfx('star'); s.addScore(100, h.x * 12 + 8, h.y * 14 + 20); s.burst(h.x * 12 + 8, h.y * 14 + 20, 8, RAINBOW);
        s.apple = { x: Math.floor(rnd(1, 19)), y: Math.floor(rnd(3, 14)) };
      } else s.body.pop();
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#0c1c28'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ff3868'; ctx.fillRect(s.apple.x * 12 + 8, s.apple.y * 14 + 14, 10, 10);
      for (var i = 0; i < s.body.length; i++) {
        ctx.fillStyle = RAINBOW[i % RAINBOW.length];
        ctx.fillRect(s.body[i].x * 12 + 8, s.body[i].y * 14 + 14, 11, 11);
      }
    }
  });

  // ---------------------------------------------------------------- 9. BASKET DUNK
  G.miniGames.register('dunk', {
    title: 'DUNK!', color: '#ff9820', bg: '#2c140c', music: 'crazy',
    hint: 'TIME YOUR SHOT FOR SWISH!',
    labels: { left: 'AIM', right: 'AIM', jump: 'SHOOT!', sword: 'SHOOT!', power: 'SHOOT!' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#ff7820'; ctx.beginPath(); ctx.arc(cx, cy - 2, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(cx - 8, cy + 7, 16, 3);
    },
    init: function (s) {
      s.ball = null; s.hoopX = 128; s.aim = 128; s.left = 8;
    },
    onTap: function (s) {
      if (!s.ball && s.left > 0) { s.ball = { x: 128, y: 204, vx: (s.aim - 128) * 1.4, vy: -310 }; s.left--; s.sfx('jump'); }
    },
    update: function (s, dt) {
      s.hoopX = 128 + Math.sin(s.t * 1.8) * 68;
      s.aim = 128 + Math.sin(s.t * 3.1) * 76;
      if (!s.ball && G.input.anyPressed(['jump', 'sword', 'power'])) {
        if (s.left <= 0) { s.end('FINAL SCORE!'); return; }
        s.ball = { x: 128, y: 204, vx: (s.aim - 128) * 1.4, vy: -310 };
        s.left--; s.sfx('jump');
      }
      if (s.ball) {
        var b = s.ball; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.vy > 0 && Math.abs(b.x - s.hoopX) < 18 && Math.abs(b.y - 78) < 12) {
          s.sfx('confetti'); s.addScore(200, s.hoopX, 60, 'SWISH!'); s.burst(s.hoopX, 78, 16, RAINBOW, 90); s.ball = null;
        } else if (b.y > H + 12) { s.ball = null; if (s.left <= 0) s.end('GAME OVER!'); }
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#2c1810'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#d89850'; ctx.fillRect(0, 210, W, 30);
      var hx = Math.round(s.hoopX);
      ctx.fillStyle = '#fff'; ctx.fillRect(hx - 24, 54, 48, 22);
      ctx.fillStyle = '#ff4820'; ctx.fillRect(hx - 16, 76, 32, 4);
      if (!s.ball) {
        ctx.fillStyle = '#ffe840'; ctx.fillRect(Math.round(s.aim - 2), 184, 4, 14);
        ctx.fillStyle = '#ff7820'; ctx.beginPath(); ctx.arc(128, 204, 8, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#ff7820'; ctx.beginPath(); ctx.arc(Math.round(s.ball.x), Math.round(s.ball.y), 8, 0, Math.PI * 2); ctx.fill();
      }
      G.text(ctx, 'BALLS ' + s.left, 10, 22, '#ffe840', { shadow: '#000' });
    }
  });

  // ---------------------------------------------------------------- 10. MEMORY MATCH
  G.miniGames.register('memory', {
    title: 'MEMORY', color: '#b858ff', bg: '#200c38', music: 'title', dpad: true,
    hint: 'MATCH ALL 6 PAIRS!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'FLIP!', sword: 'FLIP!', power: 'FLIP!' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#ffe840'; ctx.fillRect(cx - 11, cy - 8, 9, 14);
      ctx.fillStyle = '#40f0ff'; ctx.fillRect(cx + 2, cy - 8, 9, 14);
    },
    init: function (s) {
      var vals = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5];
      for (var i = vals.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = vals[i]; vals[i] = vals[j]; vals[j] = t; }
      s.cards = vals.map(function (v) { return { v: v, up: false, done: false }; });
      s.cur = 0; s.pick = -1; s.wait = 0; s.left = 6;
    },
    flip: function (s, idx) {
      if (s.wait > 0 || s.cards[idx].up || s.cards[idx].done) return;
      s.cards[idx].up = true; s.sfx('select');
      if (s.pick < 0) { s.pick = idx; return; }
      if (s.cards[s.pick].v === s.cards[idx].v) {
        s.cards[s.pick].done = true; s.cards[idx].done = true; s.pick = -1; s.left--;
        s.sfx('star'); s.addScore(200, W / 2, 36, 'MATCH!');
        if (s.left <= 0) { s.sfx('confetti'); s.end('ALL MATCHED!'); }
      } else {
        s.wait = 0.65; s.pick2 = idx;
      }
    },
    onTap: function (s, pt) {
      for (var i = 0; i < 12; i++) {
        var c = i % 4, r = Math.floor(i / 4), x = 32 + c * 50, y = 40 + r * 60;
        if (pt.x >= x && pt.x <= x + 42 && pt.y >= y && pt.y <= y + 50) { s.cur = i; s.def.flip(s, i); return; }
      }
    },
    update: function (s, dt) {
      if (s.wait > 0) {
        s.wait -= dt;
        if (s.wait <= 0) { s.cards[s.pick].up = false; s.cards[s.pick2].up = false; s.pick = -1; }
        return;
      }
      if (G.input.pressed('left')) s.cur = (s.cur + 11) % 12;
      if (G.input.pressed('right')) s.cur = (s.cur + 1) % 12;
      if (G.input.pressed('up')) s.cur = (s.cur + 8) % 12;
      if (G.input.pressed('down')) s.cur = (s.cur + 4) % 12;
      if (G.input.anyPressed(['jump', 'sword', 'power'])) s.def.flip(s, s.cur);
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#180c30'; ctx.fillRect(0, 0, W, H);
      var syms = ['*', '@', '+', 'O', '#', '^'];
      for (var i = 0; i < 12; i++) {
        var c = i % 4, r = Math.floor(i / 4), x = 32 + c * 50, y = 40 + r * 60, cd = s.cards[i];
        ctx.fillStyle = i === s.cur ? '#ffe840' : '#40f0ff';
        ctx.fillRect(x - 2, y - 2, 46, 54);
        ctx.fillStyle = (cd.up || cd.done) ? RAINBOW[cd.v] : '#2c1858';
        ctx.fillRect(x, y, 42, 50);
        if (cd.up || cd.done) G.text(ctx, syms[cd.v], x + 21, y + 18, '#000', { align: 'center', scale: 2 });
        else G.text(ctx, '?', x + 21, y + 18, '#80f8ff', { align: 'center', scale: 2 });
      }
    }
  });
})();
