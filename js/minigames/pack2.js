/*
 * pack2.js  (Mini Games Pack 2: 10 MORE varied arcade games! Games 11-20)
 * ----------------------------------------------------------------------
 * Takes advantage of the optional 4-way D-pad (dpad: true) plus tap controls!
 */
(function () {
  'use strict';
  var W = G.W, H = G.H;
  var RAINBOW = ['#ff3868', '#ff9820', '#ffe838', '#40f080', '#38d8ff', '#a858ff'];
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function hit(ax, ay, aw, ah, bx, by, bw, bh) { return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by; }
  function drawHearts(ctx, hp, max) {
    for (var i = 0; i < max; i++) G.text(ctx, '@', 6 + i * 9, 20, i < hp ? '#ff3878' : '#301838', { shadow: '#000' });
  }
  function drawHero(ctx, name, x, y, frame) {
    var ok = G.sprites && G.sprites.draw(ctx, name + '.walk', Math.round(x - 8), Math.round(y - 16), { scale: 1, frame: frame % 2 });
    if (!ok) ok = G.sprites && G.sprites.draw(ctx, name + '.stand', Math.round(x - 8), Math.round(y - 16), { scale: 1 });
    if (!ok) {
      ctx.fillStyle = name === 'moin' ? '#20d050' : '#ff4040';
      ctx.fillRect(Math.round(x - 6), Math.round(y - 14), 12, 14);
      ctx.fillStyle = '#ffe840';
      ctx.fillRect(Math.round(x - 5), Math.round(y - 11), 10, 6);
    }
  }

  // ---------------------------------------------------------------- 11. MAZE RUN
  var MAZE_MAP = [
    '###############',
    '#o..#.....#..o#',
    '#.#.#.###.#.#.#',
    '#.............#',
    '#.##.#...#.##.#',
    '#....#...#....#',
    '#.##.#####.##.#',
    '#.............#',
    '#.#.###.###.#.#',
    '#o..#.....#..o#',
    '###############'
  ];
  G.miniGames.register('mazerun', {
    title: 'MAZE RUN', color: '#ffe840', bg: '#101440', music: 'crazy', dpad: true,
    hint: 'CHOMP GEMS, DODGE GHOSTS!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'DASH', sword: 'DASH', power: 'DASH' },
    icon: function (ctx, cx, cy, t) {
      var open = 0.25 + Math.abs(Math.sin(t * 7)) * 0.45;
      ctx.fillStyle = '#ffe840';
      ctx.beginPath(); ctx.moveTo(cx - 2, cy); ctx.arc(cx - 2, cy, 8, open, Math.PI * 2 - open); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(cx + 8, cy - 2, 4, 4);
    },
    init: function (s) {
      s.rows = MAZE_MAP.length; s.cols = MAZE_MAP[0].length;
      s.cw = 16; s.ch = 16; s.ox = 8; s.oy = 36;
      s.grid = []; s.gems = 0;
      for (var r = 0; r < s.rows; r++) {
        var row = [];
        for (var c = 0; c < s.cols; c++) {
          var ch = MAZE_MAP[r][c];
          row.push(ch);
          if (ch === '.' || ch === 'o') s.gems++;
        }
        s.grid.push(row);
      }
      s.px = 7; s.py = 7; s.dx = 1; s.dy = 0; s.wx = 1; s.wy = 0;
      s.moveT = 0; s.powT = 0; s.hp = 3; s.invT = 0; s.wave = 1;
      s.ghosts = [
        { x: 6, y: 4, dx: -1, dy: 0, col: '#ff4088', t: 0 },
        { x: 8, y: 4, dx: 1, dy: 0, col: '#40f0ff', t: 0 }
      ];
    },
    open: function (s, c, r) {
      if (r < 0 || r >= s.rows || c < 0 || c >= s.cols) return false;
      return s.grid[r][c] !== '#';
    },
    refill: function (s) {
      s.gems = 0;
      for (var r = 0; r < s.rows; r++) {
        for (var c = 0; c < s.cols; c++) {
          var ch = MAZE_MAP[r][c];
          s.grid[r][c] = ch;
          if (ch === '.' || ch === 'o') s.gems++;
        }
      }
      s.wave++;
      s.sfx('confetti');
      s.addScore(300, W / 2, 110, 'WAVE ' + s.wave + '!');
      s.burst(W / 2, H / 2, 18, RAINBOW, 60);
    },
    update: function (s, dt) {
      if (s.powT > 0) s.powT -= dt;
      if (s.invT > 0) s.invT -= dt;
      if (G.input.down('left'))  { s.wx = -1; s.wy = 0; }
      if (G.input.down('right')) { s.wx = 1;  s.wy = 0; }
      if (G.input.down('up'))    { s.wx = 0;  s.wy = -1; }
      if (G.input.down('down'))  { s.wx = 0;  s.wy = 1; }
      var spd = (G.input.down('jump') || G.input.down('sword') || G.input.down('power')) ? 0.11 : 0.16;
      s.moveT -= dt;
      if (s.moveT <= 0) {
        s.moveT = spd;
        if (s.def.open(s, s.px + s.wx, s.py + s.wy)) { s.dx = s.wx; s.dy = s.wy; }
        if (s.def.open(s, s.px + s.dx, s.py + s.dy)) {
          s.px += s.dx; s.py += s.dy;
          var cell = s.grid[s.py][s.px];
          if (cell === '.' || cell === 'o') {
            s.grid[s.py][s.px] = ' '; s.gems--;
            var gx = s.ox + s.px * s.cw + 8, gy = s.oy + s.py * s.ch + 8;
            if (cell === 'o') {
              s.powT = 5.5; s.sfx('powerup'); s.addScore(100, gx, gy, 'CHOMP!');
              s.burst(gx, gy, 12, ['#ff3898', '#ffe840']);
            } else {
              s.sfx('star'); s.addScore(20);
            }
            if (s.gems <= 0) s.def.refill(s);
          }
        }
      }
      var gStep = Math.max(0.18, 0.30 - s.wave * 0.02);
      for (var i = 0; i < s.ghosts.length; i++) {
        var g = s.ghosts[i];
        g.t -= dt;
        if (g.t <= 0) {
          g.t = s.powT > 0 ? gStep * 1.45 : gStep;
          var dirs = [[1,0],[-1,0],[0,1],[0,-1]].filter(function (d) {
            return s.def.open(s, g.x + d[0], g.y + d[1]);
          });
          var noBack = dirs.filter(function (d) { return !(d[0] === -g.dx && d[1] === -g.dy); });
          var pick = noBack.length ? noBack : dirs;
          if (pick.length) {
            pick.sort(function (a, b) {
              var da = Math.abs(g.x + a[0] - s.px) + Math.abs(g.y + a[1] - s.py);
              var db = Math.abs(g.x + b[0] - s.px) + Math.abs(g.y + b[1] - s.py);
              return s.powT > 0 ? db - da : da - db;
            });
            var chd = Math.random() < 0.72 ? pick[0] : pick[Math.floor(Math.random() * pick.length)];
            g.dx = chd[0]; g.dy = chd[1]; g.x += g.dx; g.y += g.dy;
          }
        }
        if (g.x === s.px && g.y === s.py) {
          var hx = s.ox + g.x * s.cw + 8, hy = s.oy + g.y * s.ch + 8;
          if (s.powT > 0) {
            s.sfx('stomp'); s.addScore(250, hx, hy, 'YUM!');
            s.burst(hx, hy, 12, [g.col, '#fff']);
            g.x = 7; g.y = 4;
          } else if (s.invT <= 0) {
            s.hp--; s.invT = 1.6; s.shake = 6; s.sfx('hurt');
            s.burst(hx, hy, 12, ['#ff3868', '#ffe840']);
            s.px = 7; s.py = 7;
            if (s.hp <= 0) s.end('CAUGHT!');
          }
        }
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#080c24'; ctx.fillRect(0, 0, W, H);
      for (var r = 0; r < s.rows; r++) {
        for (var c = 0; c < s.cols; c++) {
          var x = s.ox + c * s.cw, y = s.oy + r * s.ch, ch = s.grid[r][c];
          if (ch === '#') {
            ctx.fillStyle = '#2848d8'; ctx.fillRect(x, y, s.cw, s.ch);
            ctx.fillStyle = '#141e68'; ctx.fillRect(x + 2, y + 2, s.cw - 4, s.ch - 4);
          } else if (ch === '.') {
            ctx.fillStyle = '#ffe880'; ctx.fillRect(x + 6, y + 6, 4, 4);
          } else if (ch === 'o') {
            ctx.fillStyle = Math.floor(s.t * 8) % 2 ? '#ff48b8' : '#ffe840';
            ctx.beginPath(); ctx.arc(x + 8, y + 8, 5, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      var px = s.ox + s.px * s.cw + 8, py = s.oy + s.py * s.ch + 8;
      if (!(s.invT > 0 && Math.floor(s.t * 14) % 2 === 0)) {
        var ang = s.dx === -1 ? Math.PI : s.dy === -1 ? -Math.PI / 2 : s.dy === 1 ? Math.PI / 2 : 0;
        var mouth = 0.15 + Math.abs(Math.sin(s.t * 14)) * 0.48;
        ctx.fillStyle = '#ffe840';
        ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 7, ang + mouth, ang + Math.PI * 2 - mouth); ctx.closePath(); ctx.fill();
      }
      for (var i = 0; i < s.ghosts.length; i++) {
        var g = s.ghosts[i], gx = s.ox + g.x * s.cw + 8, gy = s.oy + g.y * s.ch + 8;
        ctx.fillStyle = s.powT > 0 ? (Math.floor(s.t * 10) % 2 ? '#3060ff' : '#fff') : g.col;
        ctx.beginPath(); ctx.arc(gx, gy - 1, 6, Math.PI, 0); ctx.lineTo(gx + 6, gy + 6); ctx.lineTo(gx - 6, gy + 6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(gx - 4, gy - 3, 3, 3); ctx.fillRect(gx + 1, gy - 3, 3, 3);
      }
      drawHearts(ctx, s.hp, 3);
      G.text(ctx, s.powT > 0 ? 'POWER!' : ('WAVE ' + s.wave), W - 6, 20, s.powT > 0 ? '#40ff90' : '#80f8ff', { align: 'right', shadow: '#000' });
    }
  });

  // ---------------------------------------------------------------- 12. JET RUSH
  G.miniGames.register('jetrush', {
    title: 'JETRUSH', color: '#ff8820', bg: '#201038', music: 'space', dpad: true,
    hint: 'FLY, DODGE & BLAST LASERS!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'FLY!', sword: 'ZAP!', power: 'ZAP!' },
    icon: function (ctx, cx, cy, t) {
      ctx.fillStyle = '#ff9820'; ctx.fillRect(cx - 11, cy - 2 + Math.round(Math.sin(t * 12)), 8, 5);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(cx - 4, cy - 6, 12, 11);
      ctx.fillStyle = '#40f0ff'; ctx.fillRect(cx + 2, cy - 4, 5, 4);
    },
    init: function (s) {
      s.py = H / 2; s.vy = 0; s.px = 54; s.bars = []; s.rings = []; s.shots = [];
      s.spT = 0.6; s.rgT = 0.9; s.cd = 0; s.hp = 3; s.invT = 0; s.spd = 120;
    },
    fire: function (s) {
      if (s.cd > 0) return;
      s.cd = 0.25; s.shots.push({ x: s.px + 10, y: s.py - 2 }); s.sfx('laser');
    },
    update: function (s, dt) {
      if (s.cd > 0) s.cd -= dt;
      if (s.invT > 0) s.invT -= dt;
      s.spd = Math.min(220, 120 + s.t * 4);
      var thrust = G.input.down('up') || G.input.down('jump');
      var dive = G.input.down('down');
      if (thrust) { s.vy -= 440 * dt; if (Math.random() < 0.45) s.parts.push({ x: s.px - 9, y: s.py + 2, vx: -90, vy: rnd(-20, 40), life: 0.2, sz: 3, g: 0, c: Math.random() < 0.5 ? '#ffe840' : '#ff5820' }); }
      else if (dive) s.vy += 420 * dt;
      else s.vy += 260 * dt;
      s.vy = clamp(s.vy, -170, 170);
      s.py = clamp(s.py + s.vy * dt, 30, H - 24);
      s.px = clamp(s.px + G.input.axisX() * 90 * dt, 24, 120);
      if (G.input.pressed('sword') || G.input.pressed('power')) s.def.fire(s);

      s.spT -= dt;
      if (s.spT <= 0) {
        s.spT = rnd(0.85, 1.45);
        var h = rnd(34, 62), y = rnd(28, H - 26 - h);
        s.bars.push({ x: W + 16, y: y, h: h, zapped: false });
      }
      s.rgT -= dt;
      if (s.rgT <= 0) {
        s.rgT = rnd(0.7, 1.2);
        s.rings.push({ x: W + 12, y: rnd(40, H - 36) });
      }
      for (var k = s.shots.length - 1; k >= 0; k--) {
        var sh = s.shots[k]; sh.x += 260 * dt;
        var used = false;
        for (var bi = 0; bi < s.bars.length; bi++) {
          var b = s.bars[bi];
          if (hit(sh.x - 4, sh.y - 2, 10, 4, b.x - 4, b.y, 8, b.h)) {
            s.sfx('boom'); s.burst(b.x, b.y + b.h / 2, 10, ['#ff3868', '#ffe840']);
            s.addScore(40, b.x, b.y + b.h / 2, 'ZAP!');
            b.zapped = true; used = true; break;
          }
        }
        if (used || sh.x > W + 10) s.shots.splice(k, 1);
      }
      for (var i = s.bars.length - 1; i >= 0; i--) {
        var br = s.bars[i]; br.x -= s.spd * dt;
        if (br.zapped || br.x < -20) { s.bars.splice(i, 1); continue; }
        if (s.invT <= 0 && hit(s.px - 7, s.py - 10, 14, 16, br.x - 4, br.y, 8, br.h)) {
          s.hp--; s.invT = 1.4; s.shake = 6; s.sfx('hurt');
          s.burst(s.px, s.py, 10, ['#ff3868', '#ffe840']);
          s.bars.splice(i, 1);
          if (s.hp <= 0) s.end('CRASHED!');
        }
      }
      for (var j = s.rings.length - 1; j >= 0; j--) {
        var rg = s.rings[j]; rg.x -= s.spd * dt;
        if (Math.abs(rg.x - s.px) < 15 && Math.abs(rg.y - s.py) < 16) {
          s.sfx('ring'); s.addScore(50, rg.x, rg.y); s.burst(rg.x, rg.y, 6, ['#ffe840', '#40f0ff']);
          s.rings.splice(j, 1); continue;
        }
        if (rg.x < -16) s.rings.splice(j, 1);
      }
    },
    draw: function (s, ctx) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#100828'); g.addColorStop(1, '#341458');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (var st = 0; st < 20; st++) {
        ctx.fillStyle = st % 2 ? '#80f8ff' : '#fff';
        ctx.fillRect(Math.round(((st * 61 - s.t * (40 + (st % 3) * 30)) % W + W) % W), 22 + (st * 29) % (H - 36), 2, 2);
      }
      ctx.fillStyle = '#502878'; ctx.fillRect(0, 16, W, 6); ctx.fillRect(0, H - 10, W, 10);
      for (var j = 0; j < s.rings.length; j++) {
        ctx.strokeStyle = '#ffe840'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(Math.round(s.rings[j].x), Math.round(s.rings[j].y), 7, 0, Math.PI * 2); ctx.stroke();
      }
      for (var i = 0; i < s.bars.length; i++) {
        var b = s.bars[i];
        ctx.fillStyle = '#ff3878'; ctx.fillRect(Math.round(b.x - 4), Math.round(b.y), 8, Math.round(b.h));
        ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(b.x - 1), Math.round(b.y + 2), 2, Math.round(b.h - 4));
      }
      ctx.fillStyle = '#40ff90';
      for (var k = 0; k < s.shots.length; k++) ctx.fillRect(Math.round(s.shots[k].x), Math.round(s.shots[k].y - 2), 10, 4);
      if (!(s.invT > 0 && Math.floor(s.t * 14) % 2 === 0)) {
        drawHero(ctx, s.hero, s.px, s.py + 8, Math.floor(s.t * 10));
      }
      drawHearts(ctx, s.hp, 3);
    }
  });

  // ---------------------------------------------------------------- 13. CYBER PONG
  G.miniGames.register('pong', {
    title: 'PONG', color: '#40f0ff', bg: '#081830', music: 'venus', dpad: true,
    hint: 'FIRST TO 5 WINS! JUMP=SMASH',
    labels: { left: 'UP', right: 'DN', jump: 'SMASH', sword: 'SMASH', power: 'SMASH' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#40f0ff'; ctx.fillRect(cx - 12, cy - 8, 4, 16);
      ctx.fillStyle = '#ff4898'; ctx.fillRect(cx + 8, cy - 8, 4, 16);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(cx - 3, cy - 3, 6, 6);
    },
    init: function (s) {
      s.py = H / 2; s.ey = H / 2; s.pScore = 0; s.eScore = 0; s.rally = 0; s.smashT = 0;
      s.def.serve(s, 1);
    },
    serve: function (s, dir) {
      s.bx = W / 2; s.by = H / 2; s.vx = 128 * dir; s.vy = rnd(-70, 70); s.rally = 0;
    },
    update: function (s, dt) {
      if (s.smashT > 0) s.smashT -= dt;
      var move = (G.input.down('down') || G.input.down('right') ? 1 : 0) - (G.input.down('up') || G.input.down('left') ? 1 : 0);
      s.py = clamp(s.py + move * 165 * dt, 38, H - 22);
      if (G.input.anyPressed(['jump', 'sword', 'power'])) { s.smashT = 0.25; s.sfx('flip'); }
      // AI bot
      var diff = s.by - s.ey;
      s.ey = clamp(s.ey + clamp(diff * 4.5, -108, 108) * dt, 38, H - 22);

      s.bx += s.vx * dt; s.by += s.vy * dt;
      if (s.by < 24) { s.by = 24; s.vy = Math.abs(s.vy); s.sfx('bumper'); }
      if (s.by > H - 10) { s.by = H - 10; s.vy = -Math.abs(s.vy); s.sfx('bumper'); }
      // Player paddle
      if (s.vx < 0 && s.bx <= 24 && s.bx >= 12 && Math.abs(s.by - s.py) < 24) {
        s.bx = 24; s.rally++;
        var boost = s.smashT > 0 ? 1.38 : 1.08;
        s.vx = Math.min(280, Math.abs(s.vx) * boost);
        s.vy = (s.by - s.py) * 4.2;
        s.sfx(s.smashT > 0 ? 'boom' : 'bumper');
        if (s.smashT > 0) { s.shake = 4; s.burst(24, s.by, 10, ['#ffe840', '#40f0ff']); }
        s.addScore(s.smashT > 0 ? 60 : 25, 42, s.by, s.smashT > 0 ? 'SMASH!' : '+25');
      }
      // Enemy paddle
      if (s.vx > 0 && s.bx >= W - 24 && s.bx <= W - 12 && Math.abs(s.by - s.ey) < 24) {
        s.bx = W - 24; s.vx = -Math.min(250, Math.abs(s.vx) * 1.05);
        s.vy = (s.by - s.ey) * 3.8; s.sfx('bumper');
      }
      if (s.bx > W + 8) {
        s.pScore++; s.sfx('confetti'); s.addScore(200, W / 2, 60, 'GOAL!');
        s.burst(W - 12, s.by, 16, RAINBOW, 60);
        if (s.pScore >= 5) s.end('YOU WIN!'); else s.def.serve(s, -1);
      } else if (s.bx < -8) {
        s.eScore++; s.sfx('hurt'); s.shake = 5;
        if (s.eScore >= 5) s.end('BOT WINS!'); else s.def.serve(s, 1);
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#081028'; ctx.fillRect(0, 0, W, H);
      for (var y = 22; y < H; y += 14) { ctx.fillStyle = '#203868'; ctx.fillRect(W / 2 - 1, y, 2, 8); }
      G.text(ctx, String(s.pScore), W / 2 - 34, 24, '#40f0ff', { align: 'center', scale: 2, shadow: '#000' });
      G.text(ctx, String(s.eScore), W / 2 + 34, 24, '#ff4898', { align: 'center', scale: 2, shadow: '#000' });
      ctx.fillStyle = s.smashT > 0 ? '#ffe840' : '#40f0ff';
      ctx.fillRect(14, Math.round(s.py - 20), 6, 40);
      ctx.fillStyle = '#ff4898'; ctx.fillRect(W - 20, Math.round(s.ey - 20), 6, 40);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(Math.round(s.bx - 4), Math.round(s.by - 4), 8, 8);
    }
  });

  // ---------------------------------------------------------------- 14. COLOR BEAT (SIMON)
  var BEAT_COLS = ['#ffe840', '#40f080', '#40b8ff', '#ff4898']; // 0:UP, 1:DOWN, 2:LEFT, 3:RIGHT
  var BEAT_DIM  = ['#504410', '#104424', '#103458', '#501034'];
  var BEAT_LBL  = ['\u25b2\ufe0e', '\u25bc\ufe0e', '\u25c0\ufe0e', '\u25b6\ufe0e'];
  var BEAT_POS  = [{ x: 100, y: 40 }, { x: 100, y: 158 }, { x: 42, y: 99 }, { x: 158, y: 99 }];
  G.miniGames.register('simon', {
    title: 'BEAT!', color: '#ff48b8', bg: '#200834', music: 'title', dpad: true,
    hint: 'TAP OR PRESS D-PAD MATCH!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'HINT', sword: 'HINT', power: 'HINT' },
    icon: function (ctx, cx, cy, t) {
      var lit = Math.floor(t * 4) % 4;
      for (var i = 0; i < 4; i++) {
        ctx.fillStyle = i === lit ? BEAT_COLS[i] : BEAT_DIM[i];
        ctx.fillRect(cx - 10 + (i % 2) * 11, cy - 10 + Math.floor(i / 2) * 11, 9, 9);
      }
    },
    init: function (s) {
      s.seq = []; s.pos = 0; s.showIdx = 0; s.showT = 0.5; s.lit = -1; s.litT = 0; s.phase = 'show';
      s.def.addStep(s);
    },
    addStep: function (s) {
      s.seq.push(Math.floor(Math.random() * 4));
      s.showIdx = 0; s.showT = 0.55; s.pos = 0; s.phase = 'show';
    },
    pressPad: function (s, idx) {
      if (s.phase !== 'input' || s.over) return;
      s.lit = idx; s.litT = 0.25;
      if (idx === s.seq[s.pos]) {
        s.sfx(['star', 'ring', 'bumper', 'flip'][idx]);
        s.addScore(50, BEAT_POS[idx].x + 28, BEAT_POS[idx].y + 10);
        s.burst(BEAT_POS[idx].x + 28, BEAT_POS[idx].y + 24, 6, [BEAT_COLS[idx], '#fff']);
        s.pos++;
        if (s.pos >= s.seq.length) {
          s.sfx('confetti'); s.addScore(100, W / 2, 120, 'ROUND ' + (s.seq.length + 1) + '!');
          s.phase = 'wait'; s.showT = 0.75;
        }
      } else {
        s.sfx('hurt'); s.shake = 7; s.end('ROUND ' + s.seq.length + '!');
      }
    },
    onTap: function (s, pt) {
      for (var i = 0; i < 4; i++) {
        var p = BEAT_POS[i];
        if (pt.x >= p.x && pt.x <= p.x + 56 && pt.y >= p.y && pt.y <= p.y + 48) { s.def.pressPad(s, i); return; }
      }
    },
    update: function (s, dt) {
      if (s.litT > 0) { s.litT -= dt; if (s.litT <= 0) s.lit = -1; }
      if (s.phase === 'wait') { s.showT -= dt; if (s.showT <= 0) s.def.addStep(s); return; }
      if (s.phase === 'show') {
        s.showT -= dt;
        if (s.showT <= 0) {
          if (s.showIdx >= s.seq.length) { s.phase = 'input'; s.pos = 0; return; }
          var p = s.seq[s.showIdx++]; s.lit = p; s.litT = 0.34; s.showT = 0.52;
          s.sfx(['star', 'ring', 'bumper', 'flip'][p]);
        }
        return;
      }
      if (G.input.pressed('up')) s.def.pressPad(s, 0);
      if (G.input.pressed('down')) s.def.pressPad(s, 1);
      if (G.input.pressed('left')) s.def.pressPad(s, 2);
      if (G.input.pressed('right')) s.def.pressPad(s, 3);
      if (G.input.anyPressed(['jump', 'sword', 'power']) && s.seq.length) {
        s.showIdx = 0; s.showT = 0.25; s.phase = 'show'; s.sfx('select');
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#140824'; ctx.fillRect(0, 0, W, H);
      G.text(ctx, s.phase === 'show' ? 'WATCH!' : (s.phase === 'input' ? 'YOUR TURN!' : 'NICE!'), W / 2, 22, '#fff', { align: 'center', shadow: '#000' });
      for (var i = 0; i < 4; i++) {
        var p = BEAT_POS[i], on = s.lit === i;
        ctx.fillStyle = on ? '#fff' : BEAT_COLS[i]; ctx.fillRect(p.x - 2, p.y - 2, 60, 52);
        ctx.fillStyle = on ? BEAT_COLS[i] : BEAT_DIM[i]; ctx.fillRect(p.x, p.y, 56, 48);
        G.text(ctx, BEAT_LBL[i], p.x + 28, p.y + 16, on ? '#000' : '#fff', { align: 'center', scale: 2 });
      }
      G.text(ctx, 'ROUND ' + s.seq.length, W / 2, 220, '#80f8ff', { align: 'center', shadow: '#000' });
    }
  });

  // ---------------------------------------------------------------- 15. POP FEST
  G.miniGames.register('popfest', {
    title: 'POPFEST', color: '#ff4888', bg: '#183868', music: 'ocean', dpad: true,
    hint: 'POP BALLOONS, SKIP BOMBS!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'POP!', sword: 'POP!', power: 'POP!' },
    icon: function (ctx, cx, cy, t) {
      ctx.fillStyle = '#ff4888'; ctx.beginPath(); ctx.arc(cx - 5, cy - 3 + Math.sin(t * 5) * 2, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe840'; ctx.beginPath(); ctx.arc(cx + 6, cy - 1 - Math.sin(t * 5) * 2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(cx - 5, cy + 4, 1, 7); ctx.fillRect(cx + 6, cy + 5, 1, 6);
    },
    init: function (s) {
      s.cx = W / 2; s.cy = H / 2; s.bs = []; s.spT = 0.25; s.time = 35;
    },
    popAt: function (s, x, y) {
      s.cx = x; s.cy = y; s.sfx('flip');
      for (var i = s.bs.length - 1; i >= 0; i--) {
        var b = s.bs[i];
        if (Math.sqrt(Math.pow(b.x - x, 2) + Math.pow(b.y - y, 2)) < b.r + 14) {
          if (b.bomb) {
            s.sfx('boom'); s.score = Math.max(0, s.score - 100); s.shake = 7;
            s.popup(b.x, b.y, 'BOOM!', '#ff3868'); s.burst(b.x, b.y, 12, ['#ff3868', '#ffe840']);
          } else {
            var pts = b.gold ? 150 : 50;
            s.sfx('star'); s.addScore(pts, b.x, b.y, b.gold ? 'GOLD!' : '+50');
            s.burst(b.x, b.y, 10, [b.c, '#fff']);
          }
          s.bs.splice(i, 1); return;
        }
      }
    },
    onTap: function (s, pt) { s.def.popAt(s, pt.x, pt.y); },
    update: function (s, dt) {
      s.time -= dt;
      if (s.time <= 0) { s.end('TIME UP!'); return; }
      s.cx = clamp(s.cx + G.input.axisX() * 170 * dt, 16, W - 16);
      s.cy = clamp(s.cy + ((G.input.down('down') ? 1 : 0) - (G.input.down('up') ? 1 : 0)) * 170 * dt, 24, H - 16);
      if (G.input.anyPressed(['jump', 'sword', 'power'])) s.def.popAt(s, s.cx, s.cy);
      s.spT -= dt;
      if (s.spT <= 0) {
        s.spT = rnd(0.32, 0.62);
        var bomb = Math.random() < 0.16, gold = !bomb && Math.random() < 0.2;
        s.bs.push({ x: rnd(20, W - 20), y: H + 16, vy: rnd(48, 92), r: gold ? 10 : 12, bomb: bomb, gold: gold, c: gold ? '#ffe840' : RAINBOW[Math.floor(Math.random() * RAINBOW.length)] });
      }
      for (var i = s.bs.length - 1; i >= 0; i--) {
        var b = s.bs[i]; b.y -= b.vy * dt; b.x += Math.sin(s.t * 3 + i) * 14 * dt;
        if (b.y < -20) s.bs.splice(i, 1);
      }
    },
    draw: function (s, ctx) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#1c68c8'); g.addColorStop(1, '#70d8ff');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < s.bs.length; i++) {
        var b = s.bs[i];
        ctx.fillStyle = b.bomb ? '#202028' : b.c;
        ctx.beginPath(); ctx.arc(Math.round(b.x), Math.round(b.y), b.r, 0, Math.PI * 2); ctx.fill();
        if (b.bomb) G.text(ctx, 'X', Math.round(b.x), Math.round(b.y - 4), '#ff3868', { align: 'center' });
        else {
          ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(b.x - 4), Math.round(b.y - 5), 3, 3);
          ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(b.x), Math.round(b.y + b.r), 1, 12);
        }
      }
      // crosshair
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(Math.round(s.cx), Math.round(s.cy), 10, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ff3868'; ctx.fillRect(Math.round(s.cx - 2), Math.round(s.cy - 2), 4, 4);
      G.text(ctx, Math.ceil(s.time) + 'S', 6, 20, '#ffe840', { shadow: '#000' });
    }
  });

  // ---------------------------------------------------------------- 16. SKI RUSH
  G.miniGames.register('skirush', {
    title: 'SKIRUSH', color: '#80f8ff', bg: '#183868', music: 'overworld',
    hint: 'STEER TREES, HIT GATES!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'HOP!', sword: 'HOP!', power: 'HOP!' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#20a048';
      ctx.beginPath(); ctx.moveTo(cx, cy - 10); ctx.lineTo(cx - 9, cy + 5); ctx.lineTo(cx + 9, cy + 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe840'; ctx.fillRect(cx - 6, cy + 7, 12, 3);
    },
    init: function (s) {
      s.px = W / 2; s.z = 0; s.obs = []; s.spT = 0.2; s.hp = 3; s.invT = 0; s.spd = 120;
    },
    update: function (s, dt) {
      if (s.invT > 0) s.invT -= dt;
      if (s.z > 0) s.z = Math.max(0, s.z - dt * 2.2);
      else if (G.input.anyPressed(['jump', 'sword', 'power'])) { s.z = 0.9; s.sfx('jump'); }
      s.spd = Math.min(240, 120 + s.t * 4.5);
      s.px = clamp(s.px + G.input.axisX() * 165 * dt, 18, W - 18);
      s.spT -= dt;
      if (s.spT <= 0) {
        s.spT = rnd(0.28, 0.56);
        var kind = Math.random() < 0.24 ? 'gate' : (Math.random() < 0.2 ? 'ramp' : 'tree');
        s.obs.push({ k: kind, x: rnd(26, W - 26), y: H + 18, hit: false });
      }
      for (var i = s.obs.length - 1; i >= 0; i--) {
        var o = s.obs[i]; o.y -= s.spd * dt;
        if (!o.hit && Math.abs(o.y - 68) < 12) {
          if (o.k === 'gate' && Math.abs(o.x - s.px) < 22) {
            o.hit = true; s.sfx('ring'); s.addScore(100, o.x, 56, 'GATE!'); s.burst(o.x, 68, 8, ['#40ff90', '#ffe840']);
          } else if (o.k === 'ramp' && Math.abs(o.x - s.px) < 18 && s.z <= 0.1) {
            o.hit = true; s.z = 1.25; s.sfx('fliptrick'); s.addScore(120, o.x, 52, 'TRICK!'); s.burst(o.x, 68, 10, RAINBOW);
          } else if (o.k === 'tree' && Math.abs(o.x - s.px) < 14 && s.z <= 0.35 && s.invT <= 0) {
            o.hit = true; s.hp--; s.invT = 1.3; s.shake = 6; s.sfx('hurt');
            s.burst(s.px, 68, 10, ['#ff3868', '#fff']);
            if (s.hp <= 0) s.end('WIPEOUT!');
          }
        }
        if (o.y < -20) s.obs.splice(i, 1);
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#e8f8ff'; ctx.fillRect(0, 0, W, H);
      for (var m = 0; m < 10; m++) {
        ctx.fillStyle = '#c8e4f8';
        ctx.fillRect((m * 59) % W, Math.round(((m * 37 - s.t * s.spd) % H + H) % H), 6, 2);
      }
      for (var i = 0; i < s.obs.length; i++) {
        var o = s.obs[i], x = Math.round(o.x), y = Math.round(o.y);
        if (o.k === 'tree') {
          ctx.fillStyle = '#603820'; ctx.fillRect(x - 2, y + 2, 4, 8);
          ctx.fillStyle = '#188838';
          ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x - 10, y + 4); ctx.lineTo(x + 10, y + 4); ctx.closePath(); ctx.fill();
        } else if (o.k === 'gate') {
          ctx.fillStyle = '#ff3878'; ctx.fillRect(x - 22, y - 10, 4, 16); ctx.fillRect(x + 18, y - 10, 4, 16);
          ctx.fillStyle = 'rgba(255, 232, 64, 0.35)'; ctx.fillRect(x - 18, y - 6, 36, 6);
        } else {
          ctx.fillStyle = '#40d8ff'; ctx.fillRect(x - 14, y - 4, 28, 10);
          ctx.fillStyle = '#fff'; ctx.fillRect(x - 14, y - 4, 28, 3);
        }
      }
      var lift = Math.round(Math.sin(s.z * Math.PI) * 18);
      if (!(s.invT > 0 && Math.floor(s.t * 14) % 2 === 0)) {
        ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(Math.round(s.px - 8), 70, 16, 4);
        ctx.fillStyle = '#3848ff'; ctx.fillRect(Math.round(s.px - 7), 66 - lift, 3, 12); ctx.fillRect(Math.round(s.px + 4), 66 - lift, 3, 12);
        drawHero(ctx, s.hero, s.px, 68 - lift, Math.floor(s.t * 8));
      }
      drawHearts(ctx, s.hp, 3);
    }
  });

  // ---------------------------------------------------------------- 17. UFO ZAP
  G.miniGames.register('ufozap', {
    title: 'UFO ZAP', color: '#40ff90', bg: '#081028', music: 'space',
    hint: 'BLAST UFOS! POW=SHIELD',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'FIRE', sword: 'FIRE', power: 'SHLD' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#40ff90'; ctx.fillRect(cx - 10, cy - 2, 20, 6);
      ctx.fillStyle = '#80f8ff'; ctx.beginPath(); ctx.arc(cx, cy - 2, 5, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffe840'; ctx.fillRect(cx - 1, cy + 6, 2, 5);
    },
    init: function (s) {
      s.px = W / 2; s.shots = []; s.drops = []; s.ufos = []; s.dir = 1; s.cd = 0; s.hp = 3; s.shieldT = 0; s.wave = 1;
      s.def.spawnWave(s);
    },
    spawnWave: function (s) {
      s.ufos = [];
      for (var r = 0; r < 3; r++) {
        for (var c = 0; c < 6; c++) {
          s.ufos.push({ x: 38 + c * 36, y: 34 + r * 24, c: RAINBOW[(r + c) % RAINBOW.length] });
        }
      }
    },
    update: function (s, dt) {
      if (s.cd > 0) s.cd -= dt;
      if (s.shieldT > 0) s.shieldT -= dt;
      s.px = clamp(s.px + G.input.axisX() * 160 * dt, 16, W - 16);
      if ((G.input.down('jump') || G.input.down('sword')) && s.cd <= 0) {
        s.cd = 0.22; s.shots.push({ x: s.px, y: 204 }); s.sfx('laser');
      }
      if (G.input.pressed('power') && s.shieldT <= 0) { s.shieldT = 2.0; s.sfx('shieldpop'); }
      var edge = false;
      var spd = 28 + s.wave * 8 + (18 - s.ufos.length) * 2;
      for (var i = 0; i < s.ufos.length; i++) {
        s.ufos[i].x += s.dir * spd * dt;
        if (s.ufos[i].x < 18 || s.ufos[i].x > W - 18) edge = true;
        if (Math.random() < dt * (0.28 + s.wave * 0.05)) s.drops.push({ x: s.ufos[i].x, y: s.ufos[i].y + 8 });
      }
      if (edge) {
        s.dir *= -1;
        for (var d = 0; d < s.ufos.length; d++) {
          s.ufos[d].y += 8;
          if (s.ufos[d].y > 192) { s.end('INVADED!'); return; }
        }
      }
      for (var k = s.shots.length - 1; k >= 0; k--) {
        var sh = s.shots[k]; sh.y -= 240 * dt;
        var dead = false;
        for (var u = s.ufos.length - 1; u >= 0; u--) {
          if (Math.abs(sh.x - s.ufos[u].x) < 13 && Math.abs(sh.y - s.ufos[u].y) < 9) {
            s.sfx('boom'); s.addScore(100, s.ufos[u].x, s.ufos[u].y);
            s.burst(s.ufos[u].x, s.ufos[u].y, 8, [s.ufos[u].c, '#ffe840']);
            s.ufos.splice(u, 1); dead = true; break;
          }
        }
        if (dead || sh.y < 14) s.shots.splice(k, 1);
      }
      if (!s.ufos.length) {
        s.wave++; s.sfx('confetti'); s.addScore(300, W / 2, 100, 'WAVE ' + s.wave + '!');
        s.def.spawnWave(s);
      }
      for (var j = s.drops.length - 1; j >= 0; j--) {
        var dr = s.drops[j]; dr.y += 120 * dt;
        if (Math.abs(dr.x - s.px) < 12 && Math.abs(dr.y - 210) < 10) {
          if (s.shieldT > 0) { s.sfx('bumper'); s.burst(dr.x, dr.y, 6, ['#40f0ff', '#fff']); }
          else { s.hp--; s.shake = 6; s.sfx('hurt'); s.burst(s.px, 210, 10, ['#ff3868', '#ffe840']); if (s.hp <= 0) s.end('SHIP HIT!'); }
          s.drops.splice(j, 1); continue;
        }
        if (dr.y > H + 10) s.drops.splice(j, 1);
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#060a1e'; ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < s.ufos.length; i++) {
        var u = s.ufos[i], x = Math.round(u.x), y = Math.round(u.y);
        ctx.fillStyle = u.c; ctx.fillRect(x - 10, y - 2, 20, 6);
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 5, y - 6, 10, 4);
      }
      ctx.fillStyle = '#ffe840';
      for (var k = 0; k < s.shots.length; k++) ctx.fillRect(Math.round(s.shots[k].x - 1), Math.round(s.shots[k].y - 6), 3, 8);
      ctx.fillStyle = '#ff3878';
      for (var j = 0; j < s.drops.length; j++) ctx.fillRect(Math.round(s.drops[j].x - 2), Math.round(s.drops[j].y), 4, 8);
      // Player cannon
      ctx.fillStyle = '#40f0ff'; ctx.fillRect(Math.round(s.px - 10), 210, 20, 8);
      ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(s.px - 3), 202, 6, 8);
      if (s.shieldT > 0) {
        ctx.strokeStyle = '#40ff90'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(Math.round(s.px), 210, 16, 0, Math.PI * 2); ctx.stroke();
      }
      drawHearts(ctx, s.hp, 3);
      G.text(ctx, 'W' + s.wave, W - 6, 20, '#80f8ff', { align: 'right', shadow: '#000' });
    }
  });

  // ---------------------------------------------------------------- 18. TOWER UP
  G.miniGames.register('towerup', {
    title: 'TOWERUP', color: '#ff9820', bg: '#201038', music: 'crazy',
    hint: 'TAP OR DROP TO STACK HIGH!',
    labels: { left: 'DROP', right: 'DROP', jump: 'DROP!', sword: 'DROP!', power: 'DROP!' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#38d8ff'; ctx.fillRect(cx - 12, cy + 5, 24, 5);
      ctx.fillStyle = '#40f080'; ctx.fillRect(cx - 9, cy - 1, 18, 5);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(cx - 6, cy - 7, 12, 5);
    },
    init: function (s) {
      s.stack = [{ x: 68, w: 120, c: RAINBOW[0] }];
      s.mov = { x: 10, w: 120, dir: 1, c: RAINBOW[1] };
      s.streak = 0; s.h = 14;
    },
    drop: function (s) {
      if (s.over) return;
      var top = s.stack[s.stack.length - 1];
      var m = s.mov;
      var left = Math.max(top.x, m.x), right = Math.min(top.x + top.w, m.x + m.w);
      var overlap = right - left;
      if (overlap <= 2) {
        s.sfx('boom'); s.shake = 7; s.end('TOWER FELL!'); return;
      }
      var perfect = Math.abs(m.x - top.x) <= 4;
      if (perfect) {
        left = top.x; overlap = top.w; s.streak++;
        s.sfx('confetti'); s.addScore(150 + s.streak * 50, left + overlap / 2, 120, 'PERFECT!');
        s.burst(left + overlap / 2, 150, 14, RAINBOW, 60);
      } else {
        s.streak = 0; s.sfx('bumper'); s.addScore(50, left + overlap / 2, 120, '+50');
      }
      s.stack.push({ x: left, w: overlap, c: m.c });
      if (s.stack.length > 10) s.stack.shift();
      s.mov = { x: Math.random() < 0.5 ? 10 : W - overlap - 10, w: overlap, dir: Math.random() < 0.5 ? 1 : -1, c: RAINBOW[s.stack.length % RAINBOW.length] };
    },
    onTap: function (s) { s.def.drop(s); },
    update: function (s, dt) {
      var spd = Math.min(250, 95 + s.score * 0.08);
      s.mov.x += s.mov.dir * spd * dt;
      if (s.mov.x < 8) { s.mov.x = 8; s.mov.dir = 1; }
      if (s.mov.x + s.mov.w > W - 8) { s.mov.x = W - 8 - s.mov.w; s.mov.dir = -1; }
      if (G.input.anyPressed(['jump', 'sword', 'power', 'left', 'right'])) s.def.drop(s);
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#140c2c'; ctx.fillRect(0, 0, W, H);
      var baseY = H - 22;
      for (var i = 0; i < s.stack.length; i++) {
        var b = s.stack[i], y = baseY - i * s.h;
        ctx.fillStyle = b.c; ctx.fillRect(Math.round(b.x), y, Math.round(b.w), s.h - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(Math.round(b.x), y, Math.round(b.w), 3);
      }
      var my = baseY - s.stack.length * s.h;
      ctx.fillStyle = s.mov.c; ctx.fillRect(Math.round(s.mov.x), my, Math.round(s.mov.w), s.h - 2);
      ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(s.mov.x), my, Math.round(s.mov.w), 2);
      G.text(ctx, 'FLOORS ' + s.stack.length, 6, 20, '#ffe840', { shadow: '#000' });
    }
  });

  // ---------------------------------------------------------------- 19. BUBBLES
  G.miniGames.register('bubbles', {
    title: 'BUBBLES', color: '#80f8ff', bg: '#0c3860', music: 'underwater', dpad: true,
    hint: 'POP BUBBLES, SKIP URCHINS!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'POP!', sword: 'POP!', power: 'POP!' },
    icon: function (ctx, cx, cy, t) {
      ctx.strokeStyle = '#80f8ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx - 4, cy + 2 + Math.sin(t * 5) * 2, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 7, cy - 6 - Math.sin(t * 6) * 2, 4, 0, Math.PI * 2); ctx.stroke();
    },
    init: function (s) {
      s.px = W / 2; s.py = H / 2; s.bs = []; s.spT = 0.2; s.hp = 3; s.popT = 0;
    },
    popNear: function (s, x, y, rad) {
      s.popT = 0.16; s.sfx('flip');
      for (var i = s.bs.length - 1; i >= 0; i--) {
        var b = s.bs[i];
        if (Math.sqrt(Math.pow(b.x - x, 2) + Math.pow(b.y - y, 2)) < b.r + rad) {
          if (b.bad) {
            s.hp--; s.shake = 6; s.sfx('hurt'); s.burst(b.x, b.y, 10, ['#a020f0', '#ff3868']);
            if (s.hp <= 0) s.end('OUCH! SPIKY!');
          } else {
            var pts = b.pearl ? 150 : 40;
            s.sfx('star'); s.addScore(pts, b.x, b.y, b.pearl ? 'PEARL!' : '+40');
            s.burst(b.x, b.y, 8, [b.c, '#fff']);
          }
          s.bs.splice(i, 1);
        }
      }
    },
    onTap: function (s, pt) { s.px = pt.x; s.py = pt.y; s.def.popNear(s, pt.x, pt.y, 16); },
    update: function (s, dt) {
      if (s.popT > 0) s.popT -= dt;
      s.px = clamp(s.px + G.input.axisX() * 175 * dt, 16, W - 16);
      s.py = clamp(s.py + ((G.input.down('down') ? 1 : 0) - (G.input.down('up') ? 1 : 0)) * 175 * dt, 24, H - 18);
      if (G.input.anyPressed(['jump', 'sword', 'power'])) s.def.popNear(s, s.px, s.py, 22);
      s.spT -= dt;
      if (s.spT <= 0) {
        s.spT = rnd(0.28, 0.56);
        var bad = Math.random() < 0.2, pearl = !bad && Math.random() < 0.18;
        s.bs.push({ x: rnd(18, W - 18), y: H + 14, vy: rnd(38, 78), r: pearl ? 9 : 11, bad: bad, pearl: pearl, c: pearl ? '#ffe8ff' : '#80f8ff' });
      }
      for (var i = s.bs.length - 1; i >= 0; i--) {
        var b = s.bs[i]; b.y -= b.vy * dt; b.x += Math.sin(s.t * 2.5 + i) * 16 * dt;
        if (b.y < -18) s.bs.splice(i, 1);
      }
    },
    draw: function (s, ctx) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#085888'); g.addColorStop(1, '#042040');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < s.bs.length; i++) {
        var b = s.bs[i], x = Math.round(b.x), y = Math.round(b.y);
        if (b.bad) {
          ctx.fillStyle = '#9020d8'; ctx.beginPath(); ctx.arc(x, y, b.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ff4898'; ctx.fillRect(x - b.r - 2, y - 1, b.r * 2 + 4, 2); ctx.fillRect(x - 1, y - b.r - 2, 2, b.r * 2 + 4);
        } else {
          ctx.fillStyle = b.pearl ? 'rgba(255,220,255,0.6)' : 'rgba(128,248,255,0.35)';
          ctx.beginPath(); ctx.arc(x, y, b.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = b.c; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.fillRect(x - 4, y - 5, 3, 3);
        }
      }
      ctx.strokeStyle = s.popT > 0 ? '#ffe840' : '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(Math.round(s.px), Math.round(s.py), s.popT > 0 ? 18 : 11, 0, Math.PI * 2); ctx.stroke();
      drawHearts(ctx, s.hp, 3);
    }
  });

  // ---------------------------------------------------------------- 20. DINO HOP
  G.miniGames.register('dinohop', {
    title: 'DINOHOP', color: '#ffe048', bg: '#583010', music: 'venus', dpad: true,
    hint: 'JUMP CACTI! DOWN=DUCK BIRDS',
    labels: { left: 'DUCK', right: 'DUCK', jump: 'HOP!', sword: 'DUCK', power: 'HOP!' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#40d860'; ctx.fillRect(cx - 2, cy - 8, 5, 16); ctx.fillRect(cx - 8, cy - 2, 6, 4); ctx.fillRect(cx + 3, cy - 4, 5, 4);
    },
    init: function (s) {
      s.gy = 198; s.py = s.gy; s.vy = 0; s.obs = []; s.spT = 0.7; s.spd = 140; s.duck = false; s.dist = 0;
    },
    onTap: function (s) { if (s.py >= s.gy - 1) { s.vy = -255; s.sfx('jump'); } },
    update: function (s, dt) {
      s.spd = Math.min(260, 140 + s.t * 4.5);
      s.dist += s.spd * dt * 0.1;
      s.duck = G.input.down('down') || G.input.down('sword') || G.input.down('left') || G.input.down('right');
      if (s.py >= s.gy - 1 && G.input.anyPressed(['jump', 'power'])) { s.vy = -255; s.sfx('jump'); }
      s.vy += 680 * dt;
      s.py += s.vy * dt;
      if (s.py >= s.gy) { s.py = s.gy; s.vy = 0; }
      s.spT -= dt;
      if (s.spT <= 0) {
        s.spT = rnd(0.85, 1.55);
        var r = Math.random();
        if (r < 0.25) s.obs.push({ k: 'coin', x: W + 16, y: s.gy - rnd(26, 52), w: 10, h: 10 });
        else if (r < 0.55) s.obs.push({ k: 'bird', x: W + 16, y: s.gy - 22, w: 18, h: 10 });
        else s.obs.push({ k: 'cactus', x: W + 16, y: s.gy - 22, w: 12, h: 22 });
      }
      var ph = s.duck ? 10 : 18;
      var pBox = { x: 42, y: s.py - ph, w: 12, h: ph };
      for (var i = s.obs.length - 1; i >= 0; i--) {
        var o = s.obs[i]; o.x -= s.spd * dt;
        if (hit(pBox.x, pBox.y, pBox.w, pBox.h, o.x, o.y, o.w, o.h)) {
          if (o.k === 'coin') {
            s.sfx('star'); s.addScore(100, o.x, o.y, '+100'); s.burst(o.x, o.y, 6, ['#ffe840', '#fff']);
            s.obs.splice(i, 1); continue;
          }
          s.sfx('hurt'); s.shake = 6; s.end('BONKED!'); return;
        }
        if (o.x < -24) { if (o.k !== 'coin') s.score += 20; s.obs.splice(i, 1); }
      }
    },
    draw: function (s, ctx) {
      var g = ctx.createLinearGradient(0, 0, 0, s.gy);
      g.addColorStop(0, '#ff8828'); g.addColorStop(1, '#ffe070');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, s.gy);
      ctx.fillStyle = '#fff0b0'; ctx.beginPath(); ctx.arc(204, 58, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a86828'; ctx.fillRect(0, s.gy, W, H - s.gy);
      ctx.fillStyle = '#f8c860'; ctx.fillRect(0, s.gy, W, 3);
      for (var i = 0; i < s.obs.length; i++) {
        var o = s.obs[i], x = Math.round(o.x), y = Math.round(o.y);
        if (o.k === 'cactus') {
          ctx.fillStyle = '#209838'; ctx.fillRect(x + 3, y, 6, 22); ctx.fillRect(x, y + 6, 12, 4);
        } else if (o.k === 'bird') {
          var wing = Math.floor(s.t * 10) % 2 ? -4 : 4;
          ctx.fillStyle = '#301048'; ctx.fillRect(x, y + 3, 16, 6);
          ctx.fillRect(x + 4, y + wing, 8, 4);
        } else {
          ctx.fillStyle = '#ffe840'; ctx.beginPath(); ctx.arc(x + 5, y + 5, 5, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (s.duck) {
        ctx.fillStyle = s.hero === 'moin' ? '#20d050' : '#ff4040';
        ctx.fillRect(40, Math.round(s.py - 10), 16, 10);
      } else {
        drawHero(ctx, s.hero, 48, s.py, Math.floor(s.t * 12));
      }
    }
  });
})();
