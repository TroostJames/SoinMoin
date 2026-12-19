/*
 * pack3.js  (Mini Games Pack 3: 10 Original Concepts! Games 21-30, Page 3)
 * ------------------------------------------------------------------------
 * Fresh, inventive mechanics crafted from scratch — zero classic clones!
 */
(function () {
  'use strict';
  var W = G.W, H = G.H;
  var RAINBOW = ['#ff3868', '#ff9820', '#ffe838', '#40f080', '#38d8ff', '#a858ff'];
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function dist(ax, ay, bx, by) { return Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by)); }
  function drawHearts(ctx, hp, max) {
    for (var i = 0; i < max; i++) G.text(ctx, '@', 6 + i * 9, 20, i < hp ? '#ff3878' : '#301838', { shadow: '#000' });
  }

  // ---------------------------------------------------------------- 21. TOAST FLIP!
  // Hold to charge spring toaster, launch toast, tap mid-air to spin so butter lands UP on plates!
  G.miniGames.register('toastflip', {
    title: 'TOAST!', color: '#ffb840', bg: '#482818', music: 'overworld',
    hint: 'HOLD=CHARGE, TAP=FLIP!',
    labels: { left: 'LEFT', right: 'RIGHT', jump: 'FLIP!', sword: 'CHARGE', power: 'FLIP!' },
    icon: function (ctx, cx, cy, t) {
      ctx.save(); ctx.translate(cx, cy - 2); ctx.rotate(Math.sin(t * 4) * 0.25);
      ctx.fillStyle = '#c87830'; ctx.fillRect(-9, -7, 18, 13);
      ctx.fillStyle = '#f8e098'; ctx.fillRect(-7, -5, 14, 9);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(-3, -2, 6, 4);
      ctx.restore();
    },
    init: function (s) {
      s.charge = 0; s.charging = false; s.toast = null;
      s.plate = { x: 178, vx: 42, w: 46 };
      s.butter = { x: 120, y: 84, alive: true };
      s.hp = 3; s.streak = 0; s.aim = 0;
    },
    launch: function (s) {
      var pwr = clamp(s.charge, 0.25, 1);
      s.toast = { x: 42, y: 178, vx: 78 + pwr * 145, vy: -200 - pwr * 115, ang: 0, av: 0, buttered: false, spins: 0 };
      s.charge = 0; s.charging = false; s.sfx('jump');
      s.burst(42, 182, 8, ['#ffe840', '#ff9820'], 60);
    },
    onTap: function (s) {
      if (s.toast) { s.toast.av += 11; s.toast.vy -= 40; s.sfx('flip'); }
      else s.def.launch(s);
    },
    update: function (s, dt) {
      s.plate.x += s.plate.vx * dt;
      if (s.plate.x < 106) { s.plate.x = 106; s.plate.vx = Math.abs(s.plate.vx); }
      if (s.plate.x > W - 30) { s.plate.x = W - 30; s.plate.vx = -Math.abs(s.plate.vx); }

      if (!s.toast) {
        if (G.input.down('jump') || G.input.down('sword') || G.input.down('power')) {
          s.charging = true; s.charge = clamp(s.charge + dt * 1.15, 0, 1);
        } else if (s.charging) {
          s.def.launch(s);
        }
        return;
      }

      var t = s.toast;
      if (G.input.anyPressed(['jump', 'sword', 'power'])) {
        t.av += 10.5; t.vy -= 45; s.sfx('flip');
      }
      t.vx += G.input.axisX() * 75 * dt;
      t.vy += 420 * dt;
      t.x += t.vx * dt; t.y += t.vy * dt;
      t.ang += t.av * dt;
      if (Math.abs(t.ang) >= Math.PI * 2) { t.ang -= Math.PI * 2 * Math.sign(t.ang); t.spins++; }

      if (s.butter.alive && dist(t.x, t.y, s.butter.x, s.butter.y) < 16) {
        s.butter.alive = false; t.buttered = true; s.sfx('star');
        s.addScore(100, t.x, t.y - 10, 'BUTTER!'); s.burst(t.x, t.y, 10, ['#ffe840', '#fff']);
      }
      // Landing check on plate (y=192)
      if (t.vy > 0 && t.y >= 190 && t.y <= 206 && Math.abs(t.x - s.plate.x) < s.plate.w / 2 + 6) {
        var norm = ((t.ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        var up = norm < 1.05 || norm > Math.PI * 2 - 1.05;
        if (up) {
          s.streak++;
          var pts = (100 + t.spins * 50 + (t.buttered ? 100 : 0)) * Math.min(3, s.streak);
          s.sfx('confetti'); s.addScore(pts, t.x, t.y - 18, t.spins > 0 ? 'CRISPY x' + s.streak : 'NICE!');
          s.burst(t.x, t.y, 14, ['#ffe840', '#40ff90', '#fff'], 90);
        } else {
          s.streak = 0; s.hp--; s.shake = 5; s.sfx('hurt');
          s.popup(t.x, t.y - 18, 'BUTTER DOWN!', '#ff4868');
          if (s.hp <= 0) s.end('SOGGY TOAST!');
        }
        s.toast = null;
        s.butter = { x: rnd(96, 200), y: rnd(58, 128), alive: true };
      } else if (t.y > H + 16 || t.x > W + 24 || t.x < -20) {
        s.streak = 0; s.hp--; s.shake = 5; s.sfx('hurt');
        s.popup(W / 2, 140, 'MISSED!', '#ff4868');
        s.toast = null;
        s.butter = { x: rnd(96, 200), y: rnd(58, 128), alive: true };
        if (s.hp <= 0) s.end('BURNT OUT!');
      }
    },
    draw: function (s, ctx) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#58a8e0'); g.addColorStop(0.68, '#b8e8ff'); g.addColorStop(0.68, '#e8d0b0'); g.addColorStop(1, '#c89868');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // Kitchen counter
      ctx.fillStyle = '#885028'; ctx.fillRect(0, 198, W, 42);
      ctx.fillStyle = '#c88848'; ctx.fillRect(0, 198, W, 4);
      // Chrome toaster
      ctx.fillStyle = '#a0b0c0'; ctx.fillRect(22, 174, 40, 26);
      ctx.fillStyle = '#e0f0ff'; ctx.fillRect(25, 177, 10, 20);
      ctx.fillStyle = '#303840'; ctx.fillRect(28, 172, 28, 4);
      // Charge bar
      if (!s.toast) {
        ctx.fillStyle = '#201820'; ctx.fillRect(18, 160, 48, 6);
        ctx.fillStyle = s.charge > 0.75 ? '#ff4848' : '#ffe840';
        ctx.fillRect(18, 160, Math.round(48 * s.charge), 6);
      }
      // Flying butter pat
      if (s.butter.alive) {
        ctx.fillStyle = '#ffe840';
        ctx.fillRect(Math.round(s.butter.x - 6), Math.round(s.butter.y - 4 + Math.sin(s.t * 5) * 3), 12, 8);
        ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(s.butter.x - 4), Math.round(s.butter.y - 2 + Math.sin(s.t * 5) * 3), 4, 3);
      }
      // Moving plate
      ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(s.plate.x - s.plate.w / 2), 192, s.plate.w, 6);
      ctx.fillStyle = '#90c8f0'; ctx.fillRect(Math.round(s.plate.x - s.plate.w / 2 + 6), 195, s.plate.w - 12, 2);
      // Toast slice
      if (s.toast) {
        ctx.save(); ctx.translate(Math.round(s.toast.x), Math.round(s.toast.y)); ctx.rotate(s.toast.ang);
        ctx.fillStyle = '#b86820'; ctx.fillRect(-10, -7, 20, 14);
        ctx.fillStyle = '#f8e0a0'; ctx.fillRect(-8, -5, 16, 10);
        ctx.fillStyle = s.toast.buttered ? '#ffe820' : '#ff9820'; ctx.fillRect(-9, -7, 18, 3);
        ctx.restore();
      }
      drawHearts(ctx, s.hp, 3);
      if (s.streak > 1) G.text(ctx, 'x' + s.streak, W - 8, 20, '#40ff90', { align: 'right', shadow: '#000' });
    }
  });

  // ---------------------------------------------------------------- 22. ECLIPSE (LIGHTHOUSE STEALTH)
  // Aim a rotating garden spotlight & freeze sneaking gnomes before they reach the center shed!
  G.miniGames.register('eclipse', {
    title: 'ECLIPSE', color: '#ffe860', bg: '#0c1828', music: 'space',
    hint: 'AIM BEAM, FLASH GNOMES!',
    labels: { left: 'LEFT', right: 'RIGHT', jump: 'FLASH', sword: 'FLASH', power: 'FLASH' },
    icon: function (ctx, cx, cy, t) {
      ctx.fillStyle = 'rgba(255,232,96,0.35)';
      ctx.beginPath(); ctx.moveTo(cx, cy + 8); ctx.lineTo(cx - 12 + Math.sin(t * 4) * 4, cy - 10); ctx.lineTo(cx + 12 + Math.sin(t * 4) * 4, cy - 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe860'; ctx.beginPath(); ctx.arc(cx, cy + 7, 5, 0, Math.PI * 2); ctx.fill();
    },
    init: function (s) {
      s.ang = -Math.PI / 2; s.gnomes = []; s.spT = 0.4; s.hp = 3; s.flashT = 0; s.cd = 0;
    },
    flash: function (s) {
      if (s.cd > 0) return;
      s.cd = 0.28; s.flashT = 0.16; s.sfx('laser');
      var hits = 0;
      for (var i = s.gnomes.length - 1; i >= 0; i--) {
        var g = s.gnomes[i];
        var ga = Math.atan2(g.y - 196, g.x - 128);
        var diff = Math.abs(Math.atan2(Math.sin(ga - s.ang), Math.cos(ga - s.ang)));
        if (diff < 0.28) {
          hits++;
          s.burst(g.x, g.y, 10, ['#ffe860', '#ff4868', '#fff']);
          s.gnomes.splice(i, 1);
        }
      }
      if (hits > 0) {
        s.addScore(hits * 80 * hits, 128, 70, hits >= 2 ? 'ECLIPSE x' + hits + '!' : 'CAUGHT!');
        s.sfx(hits >= 2 ? 'confetti' : 'star');
      }
    },
    onTap: function (s, pt) {
      s.ang = clamp(Math.atan2(pt.y - 196, pt.x - 128), -Math.PI + 0.18, -0.18);
      s.def.flash(s);
    },
    update: function (s, dt) {
      if (s.cd > 0) s.cd -= dt;
      if (s.flashT > 0) s.flashT -= dt;
      s.ang = clamp(s.ang + G.input.axisX() * 2.5 * dt, -Math.PI + 0.18, -0.18);
      if (G.input.anyPressed(['jump', 'sword', 'power'])) s.def.flash(s);
      s.spT -= dt;
      if (s.spT <= 0) {
        s.spT = Math.max(0.55, 1.35 - s.t * 0.012);
        var a = rnd(-Math.PI + 0.25, -0.25);
        s.gnomes.push({ x: 128 + Math.cos(a) * 160, y: 196 + Math.sin(a) * 155, spd: rnd(26, 44) + s.t * 0.35 });
      }
      for (var i = s.gnomes.length - 1; i >= 0; i--) {
        var g = s.gnomes[i];
        var d = dist(g.x, g.y, 128, 196);
        var ga = Math.atan2(g.y - 196, g.x - 128);
        var inBeam = Math.abs(Math.atan2(Math.sin(ga - s.ang), Math.cos(ga - s.ang))) < 0.24;
        var sp = inBeam ? g.spd * 0.32 : g.spd; // light slows sneaky gnomes!
        g.x -= Math.cos(ga) * sp * dt; g.y -= Math.sin(ga) * sp * dt;
        if (d < 18) {
          s.hp--; s.shake = 6; s.sfx('hurt'); s.burst(128, 196, 10, ['#ff3868', '#ffe840']);
          s.gnomes.splice(i, 1);
          if (s.hp <= 0) s.end('SHED RAIDED!');
        }
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#070f1e'; ctx.fillRect(0, 0, W, H);
      for (var st = 0; st < 20; st++) { ctx.fillStyle = '#406088'; ctx.fillRect((st * 57) % W, (st * 29) % 160, 1, 1); }
      // Spotlight cone
      ctx.save();
      ctx.fillStyle = s.flashT > 0 ? 'rgba(255,255,180,0.68)' : 'rgba(255,232,110,0.25)';
      ctx.beginPath(); ctx.moveTo(128, 196);
      ctx.lineTo(128 + Math.cos(s.ang - 0.24) * 230, 196 + Math.sin(s.ang - 0.24) * 230);
      ctx.lineTo(128 + Math.cos(s.ang + 0.24) * 230, 196 + Math.sin(s.ang + 0.24) * 230);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      // Sneaking garden gnomes
      for (var i = 0; i < s.gnomes.length; i++) {
        var g = s.gnomes[i], x = Math.round(g.x), y = Math.round(g.y);
        ctx.fillStyle = '#ff3848'; ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x - 6, y); ctx.lineTo(x + 6, y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffe0c0'; ctx.fillRect(x - 4, y, 8, 5);
        ctx.fillStyle = '#2078d8'; ctx.fillRect(x - 5, y + 5, 10, 5);
      }
      // Cozy shed/lighthouse
      ctx.fillStyle = '#604030'; ctx.fillRect(114, 192, 28, 28);
      ctx.fillStyle = '#ffe840'; ctx.beginPath(); ctx.arc(128, 196, 8, 0, Math.PI * 2); ctx.fill();
      drawHearts(ctx, s.hp, 3);
    }
  });

  // ---------------------------------------------------------------- 23. MAGNET! (POLARITY SLINGSHOT)
  // Flip NORTH (pull steel crates) vs SOUTH (repel!) to sling crates into the green chute and blast bombs away!
  G.miniGames.register('magnet', {
    title: 'MAGNET!', color: '#40f0ff', bg: '#181830', music: 'venus',
    hint: 'SWAP PULL/PUSH! CHUTE=PTS',
    labels: { left: 'LEFT', right: 'RIGHT', jump: 'FLIP!', sword: 'FLIP!', power: 'FLIP!' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#ff3848'; ctx.fillRect(cx - 10, cy - 8, 6, 16);
      ctx.fillStyle = '#4088ff'; ctx.fillRect(cx + 4, cy - 8, 6, 16);
      ctx.fillStyle = '#d0d0e0'; ctx.fillRect(cx - 10, cy + 4, 20, 5);
    },
    init: function (s) {
      s.px = 128; s.pull = true; s.objs = []; s.spT = 0.25; s.hp = 3;
    },
    onTap: function (s) { s.pull = !s.pull; s.sfx('flip'); s.popup(s.px, 180, s.pull ? 'PULL!' : 'PUSH!', s.pull ? '#4088ff' : '#ff4848'); },
    update: function (s, dt) {
      s.px = clamp(s.px + G.input.axisX() * 170 * dt, 24, W - 24);
      if (G.input.anyPressed(['jump', 'sword', 'power'])) {
        s.pull = !s.pull; s.sfx('flip');
        s.popup(s.px, 182, s.pull ? 'PULL!' : 'PUSH!', s.pull ? '#40f0ff' : '#ff4868');
      }
      s.spT -= dt;
      if (s.spT <= 0) {
        s.spT = rnd(0.65, 1.15);
        var bomb = Math.random() < 0.3;
        s.objs.push({ x: rnd(28, W - 28), y: 24, vx: rnd(-20, 20), vy: 32, bomb: bomb });
      }
      for (var i = s.objs.length - 1; i >= 0; i--) {
        var o = s.objs[i];
        var dx = s.px - o.x, dy = 200 - o.y, d = Math.max(18, dist(o.x, o.y, s.px, 200));
        var force = (s.pull ? 1 : -1) * 260 / (d * 0.032 + 1);
        if (o.bomb) force *= -0.7; // bombs react oppositely so flipping feels tactical!
        o.vx += (dx / d) * force * dt;
        o.vy += ((dy / d) * force * 0.55 + 42) * dt;
        o.x = clamp(o.x + o.vx * dt, 10, W - 10);
        o.y += o.vy * dt;
        // Center green recycling chute
        if (o.y >= 198 && Math.abs(o.x - s.px) < 22) {
          if (o.bomb) {
            s.hp--; s.shake = 7; s.sfx('boom'); s.burst(o.x, o.y, 12, ['#ff3868', '#ffe840']);
            if (s.hp <= 0) s.end('SHORT CIRCUIT!');
          } else {
            s.sfx('star'); s.addScore(100, o.x, 182, 'ZING!'); s.burst(o.x, o.y, 8, ['#40ff90', '#ffe840']);
          }
          s.objs.splice(i, 1); continue;
        }
        if (o.y > H + 14) s.objs.splice(i, 1);
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#141428'; ctx.fillRect(0, 0, W, H);
      for (var r = 1; r <= 3; r++) {
        ctx.strokeStyle = s.pull ? 'rgba(64,200,255,0.22)' : 'rgba(255,72,104,0.22)';
        ctx.lineWidth = 2; ctx.beginPath();
        ctx.arc(Math.round(s.px), 204, ((s.t * 60 + r * 28) % 90) + 12, Math.PI, 0); ctx.stroke();
      }
      for (var i = 0; i < s.objs.length; i++) {
        var o = s.objs[i], x = Math.round(o.x), y = Math.round(o.y);
        if (o.bomb) {
          ctx.fillStyle = '#ff3858'; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
          G.text(ctx, '!', x, y - 4, '#ffe840', { align: 'center' });
        } else {
          ctx.fillStyle = '#a0d0f0'; ctx.fillRect(x - 7, y - 7, 14, 14);
          ctx.fillStyle = '#40f0ff'; ctx.fillRect(x - 4, y - 4, 8, 8);
        }
      }
      ctx.fillStyle = s.pull ? '#4088ff' : '#ff3858';
      ctx.fillRect(Math.round(s.px - 18), 198, 36, 14);
      G.text(ctx, s.pull ? 'N PULL' : 'S PUSH', Math.round(s.px), 201, '#fff', { align: 'center' });
      drawHearts(ctx, s.hp, 3);
    }
  });

  // ---------------------------------------------------------------- 24. ECHO! (BLIND SONAR CAVERN)
  // Dark cave: clap to send a glowing sonar ring that briefly paints hidden walls & golden bells!
  G.miniGames.register('echo', {
    title: 'ECHO!', color: '#80f8ff', bg: '#040814', music: 'underwater', dpad: true,
    hint: 'CLAP TO SEE! FIND THE BELL',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'CLAP!', sword: 'CLAP!', power: 'CLAP!' },
    icon: function (ctx, cx, cy, t) {
      var r = (t * 14) % 10 + 3;
      ctx.strokeStyle = '#80f8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffe840'; ctx.fillRect(cx - 2, cy - 2, 4, 4);
    },
    init: function (s) {
      s.px = 28; s.py = 120; s.rings = []; s.rocks = []; s.cd = 0; s.stage = 1;
      s.def.build(s);
    },
    build: function (s) {
      s.px = 28; s.py = 120; s.rings = [{ x: 28, y: 120, r: 4, max: 140 }];
      s.bell = { x: W - 32, y: rnd(52, H - 42) };
      s.rocks = [];
      for (var i = 0; i < 6 + s.stage; i++) {
        s.rocks.push({ x: rnd(62, W - 62), y: rnd(34, H - 30), r: rnd(10, 17) });
      }
    },
    clap: function (s) {
      if (s.cd > 0) return;
      s.cd = 0.55; s.sfx('ring');
      s.rings.push({ x: s.px, y: s.py, r: 4, max: 165 });
    },
    onTap: function (s) { s.def.clap(s); },
    update: function (s, dt) {
      if (s.cd > 0) s.cd -= dt;
      var mx = G.input.axisX();
      var my = (G.input.down('down') ? 1 : 0) - (G.input.down('up') ? 1 : 0);
      var nx = clamp(s.px + mx * 96 * dt, 14, W - 14);
      var ny = clamp(s.py + my * 96 * dt, 24, H - 14);
      var blocked = false;
      for (var i = 0; i < s.rocks.length; i++) {
        if (dist(nx, ny, s.rocks[i].x, s.rocks[i].y) < s.rocks[i].r + 6) { blocked = true; break; }
      }
      if (!blocked) { s.px = nx; s.py = ny; }
      else if (Math.random() < 0.08) { s.sfx('bump'); s.shake = 2; }
      if (G.input.anyPressed(['jump', 'sword', 'power'])) s.def.clap(s);
      for (var r = s.rings.length - 1; r >= 0; r--) {
        s.rings[r].r += 160 * dt;
        if (s.rings[r].r >= s.rings[r].max) s.rings.splice(r, 1);
      }
      if (dist(s.px, s.py, s.bell.x, s.bell.y) < 16) {
        s.stage++; s.sfx('confetti'); s.addScore(250, s.bell.x, s.bell.y, 'DING! CAVE ' + s.stage);
        s.burst(s.bell.x, s.bell.y, 16, ['#ffe840', '#80f8ff']);
        s.def.build(s);
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#03060f'; ctx.fillRect(0, 0, W, H);
      // Helper: brightness based on closest ring wavefront or player proximity
      function alphaFor(x, y) {
        var a = Math.max(0, 1 - dist(x, y, s.px, s.py) / 42);
        for (var i = 0; i < s.rings.length; i++) {
          var rg = s.rings[i];
          var d = Math.abs(dist(x, y, rg.x, rg.y) - rg.r);
          if (d < 28) a = Math.max(a, (1 - d / 28) * (1 - rg.r / rg.max));
        }
        return clamp(a, 0, 1);
      }
      for (var r = 0; r < s.rings.length; r++) {
        var rg = s.rings[r];
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - rg.r / rg.max);
        ctx.strokeStyle = '#80f8ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(Math.round(rg.x), Math.round(rg.y), Math.round(rg.r), 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      for (var i = 0; i < s.rocks.length; i++) {
        var rk = s.rocks[i], al = alphaFor(rk.x, rk.y);
        if (al < 0.05) continue;
        ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = '#40c8ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(Math.round(rk.x), Math.round(rk.y), Math.round(rk.r), 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      // Golden bell (always faint shimmer so kids always feel hopeful!)
      var bal = Math.max(0.18, alphaFor(s.bell.x, s.bell.y));
      ctx.save(); ctx.globalAlpha = bal; ctx.fillStyle = '#ffe840';
      ctx.beginPath(); ctx.arc(Math.round(s.bell.x), Math.round(s.bell.y), 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(Math.round(s.px), Math.round(s.py), 5, 0, Math.PI * 2); ctx.fill();
      G.text(ctx, 'CAVE ' + s.stage, 6, 20, '#80f8ff', { shadow: '#000' });
    }
  });

  // ---------------------------------------------------------------- 25. GALE! (WIND FAN & KITE)
  // Blow a glowing festival kite with your ground pinwheel fan through floating paper lanterns!
  G.miniGames.register('gale', {
    title: 'GALE!', color: '#40f080', bg: '#184068', music: 'ocean',
    hint: 'STEER FAN, BLOW THE KITE!',
    labels: { left: 'LEFT', right: 'RIGHT', jump: 'GUST!', sword: 'GUST!', power: 'GUST!' },
    icon: function (ctx, cx, cy, t) {
      ctx.fillStyle = '#ff4888';
      ctx.beginPath(); ctx.moveTo(cx, cy - 10 + Math.sin(t * 5) * 2); ctx.lineTo(cx + 8, cy); ctx.lineTo(cx, cy + 7); ctx.lineTo(cx - 8, cy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe840'; ctx.fillRect(cx - 1, cy + 7, 2, 5);
    },
    init: function (s) {
      s.fx = 128; s.k = { x: 128, y: 108, vx: 18, vy: 0, trail: [] };
      s.lan = { x: rnd(40, W - 40), y: rnd(46, 130) };
      s.gustT = 0; s.cloud = { x: 40, y: 66, vx: 42 };
    },
    update: function (s, dt) {
      s.fx = clamp(s.fx + G.input.axisX() * 195 * dt, 20, W - 20);
      var gust = G.input.down('jump') || G.input.down('sword') || G.input.down('power');
      s.gustT = gust ? 1 : 0;
      var k = s.k;
      var dx = k.x - s.fx;
      if (Math.abs(dx) < (gust ? 60 : 42)) {
        var str = (gust ? 290 : 155) * (1 - Math.abs(dx) / (gust ? 62 : 44));
        k.vy -= str * dt; k.vx += dx * 2.2 * dt;
      }
      k.vy += 88 * dt;
      k.vx *= 0.99; k.vy *= 0.99;
      k.x += k.vx * dt; k.y += k.vy * dt;
      if (k.x < 14) { k.x = 14; k.vx = Math.abs(k.vx) * 0.8; }
      if (k.x > W - 14) { k.x = W - 14; k.vx = -Math.abs(k.vx) * 0.8; }
      if (k.y < 24) { k.y = 24; k.vy = Math.abs(k.vy) * 0.5; }
      k.trail.push({ x: k.x, y: k.y }); if (k.trail.length > 14) k.trail.shift();

      if (dist(k.x, k.y, s.lan.x, s.lan.y) < 18) {
        s.sfx('star'); s.addScore(100, s.lan.x, s.lan.y, 'LANTERN!');
        s.burst(s.lan.x, s.lan.y, 10, RAINBOW);
        s.lan = { x: rnd(36, W - 36), y: rnd(42, 146) };
      }
      s.cloud.x += s.cloud.vx * dt;
      if (s.cloud.x < 24 || s.cloud.x > W - 24) s.cloud.vx *= -1;
      if (dist(k.x, k.y, s.cloud.x, s.cloud.y) < 20) {
        s.sfx('hurt'); s.shake = 6; s.end('ZAPPED BY CLOUD!'); return;
      }
      if (k.y > 212) { s.sfx('hurt'); s.end('KITE LANDED!'); }
    },
    draw: function (s, ctx) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#104078'); g.addColorStop(1, '#58c0e8');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // Wind lines above fan
      ctx.fillStyle = s.gustT ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.28)';
      for (var w = 0; w < 4; w++) {
        ctx.fillRect(Math.round(s.fx - 20 + w * 13), Math.round(188 - ((s.t * (s.gustT ? 180 : 90) + w * 38) % 140)), 2, 14);
      }
      // Storm cloud
      ctx.fillStyle = '#383850'; ctx.fillRect(Math.round(s.cloud.x - 16), Math.round(s.cloud.y - 8), 32, 14);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(Math.round(s.cloud.x - 2), Math.round(s.cloud.y + 6), 4, 6);
      // Paper lantern goal
      ctx.fillStyle = '#ff9820'; ctx.beginPath(); ctx.arc(Math.round(s.lan.x), Math.round(s.lan.y), 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe840'; ctx.beginPath(); ctx.arc(Math.round(s.lan.x), Math.round(s.lan.y), 5, 0, Math.PI * 2); ctx.fill();
      // Kite ribbon trail
      for (var i = 0; i < s.k.trail.length; i++) {
        ctx.fillStyle = RAINBOW[i % RAINBOW.length];
        ctx.fillRect(Math.round(s.k.trail[i].x - 2), Math.round(s.k.trail[i].y - 2), 4, 4);
      }
      ctx.fillStyle = '#ff3878';
      ctx.beginPath(); ctx.moveTo(s.k.x, s.k.y - 10); ctx.lineTo(s.k.x + 9, s.k.y); ctx.lineTo(s.k.x, s.k.y + 9); ctx.lineTo(s.k.x - 9, s.k.y); ctx.closePath(); ctx.fill();
      // Pinwheel fan base
      ctx.fillStyle = '#40ff90'; ctx.fillRect(Math.round(s.fx - 20), 210, 40, 10);
      ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(s.fx - 14 + Math.sin(s.t * 25) * 4), 204, 28, 4);
    }
  });

  // ---------------------------------------------------------------- 26. TILTJAR (GRAVITY ALCHEMY)
  // Tilt a glowing potion jar left/right to fuse matching colored marbles into golden star-orbs!
  G.miniGames.register('tiltjar', {
    title: 'TILTJAR', color: '#b858ff', bg: '#200c38', music: 'title',
    hint: 'TILT JAR! MATCH MARBLES',
    labels: { left: 'TILT <', right: 'TILT >', jump: 'SHAKE', sword: 'SHAKE', power: 'SHAKE' },
    icon: function (ctx, cx, cy) {
      ctx.strokeStyle = '#80f8ff'; ctx.lineWidth = 2; ctx.strokeRect(cx - 9, cy - 8, 18, 16);
      ctx.fillStyle = '#ff4888'; ctx.beginPath(); ctx.arc(cx - 4, cy + 2, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#40ff90'; ctx.beginPath(); ctx.arc(cx + 4, cy + 2, 4, 0, Math.PI * 2); ctx.fill();
    },
    init: function (s) {
      s.tilt = 0; s.orbs = []; s.time = 40;
      for (var i = 0; i < 8; i++) s.def.spawn(s);
    },
    spawn: function (s) {
      s.orbs.push({ x: rnd(56, 200), y: rnd(52, 92), vx: rnd(-20, 20), vy: 0, r: 8, c: Math.floor(Math.random() * 4) });
    },
    update: function (s, dt) {
      s.time -= dt; if (s.time <= 0) { s.end('TIME UP!'); return; }
      s.tilt = clamp(s.tilt + G.input.axisX() * 2.2 * dt, -0.75, 0.75);
      if (G.input.axisX() === 0) s.tilt *= 0.92;
      if (G.input.anyPressed(['jump', 'sword', 'power'])) {
        s.sfx('bumper'); s.shake = 4;
        for (var q = 0; q < s.orbs.length; q++) s.orbs[q].vy -= rnd(120, 210);
      }
      var gx = Math.sin(s.tilt) * 320, gy = Math.cos(s.tilt) * 300;
      for (var i = 0; i < s.orbs.length; i++) {
        var o = s.orbs[i]; o.vx += gx * dt; o.vy += gy * dt; o.vx *= 0.99; o.vy *= 0.99;
        o.x += o.vx * dt; o.y += o.vy * dt;
        if (o.x < 46 + o.r) { o.x = 46 + o.r; o.vx = Math.abs(o.vx) * 0.65; }
        if (o.x > 210 - o.r) { o.x = 210 - o.r; o.vx = -Math.abs(o.vx) * 0.65; }
        if (o.y < 38 + o.r) { o.y = 38 + o.r; o.vy = Math.abs(o.vy) * 0.65; }
        if (o.y > 206 - o.r) { o.y = 206 - o.r; o.vy = -Math.abs(o.vy) * 0.65; }
      }
      // Fuse matching colors!
      for (var a = s.orbs.length - 1; a >= 0; a--) {
        for (var b = a - 1; b >= 0; b--) {
          var oa = s.orbs[a], ob = s.orbs[b];
          if (!oa || !ob) continue;
          var d = dist(oa.x, oa.y, ob.x, ob.y);
          if (d < oa.r + ob.r) {
            if (oa.c === ob.c) {
              var mx = (oa.x + ob.x) / 2, my = (oa.y + ob.y) / 2;
              s.sfx('star'); s.addScore(120, mx, my, 'FUSE!'); s.burst(mx, my, 10, [RAINBOW[oa.c], '#ffe840']);
              s.orbs.splice(a, 1); s.orbs.splice(b, 1);
              s.def.spawn(s); s.def.spawn(s);
              break;
            } else {
              var nx = (oa.x - ob.x) / (d || 1), ny = (oa.y - ob.y) / (d || 1);
              var push = (oa.r + ob.r - d) * 0.5;
              oa.x += nx * push; oa.y += ny * push; ob.x -= nx * push; ob.y -= ny * push;
              var tvx = oa.vx; oa.vx = ob.vx * 0.7; ob.vx = tvx * 0.7;
            }
          }
        }
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#180c2e'; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.translate(128, 122); ctx.rotate(s.tilt * 0.25); ctx.translate(-128, -122);
      ctx.fillStyle = 'rgba(128,248,255,0.1)'; ctx.fillRect(46, 38, 164, 168);
      ctx.strokeStyle = '#80f8ff'; ctx.lineWidth = 4; ctx.strokeRect(46, 38, 164, 168);
      for (var i = 0; i < s.orbs.length; i++) {
        var o = s.orbs[i];
        ctx.fillStyle = RAINBOW[o.c]; ctx.beginPath(); ctx.arc(Math.round(o.x), Math.round(o.y), o.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(o.x - 3), Math.round(o.y - 4), 3, 3);
      }
      ctx.restore();
      G.text(ctx, Math.ceil(s.time) + 'S', 6, 20, '#ffe840', { shadow: '#000' });
    }
  });

  // ---------------------------------------------------------------- 27. COURIER (PAPER PLANE GLIDE)
  // Tuck to dive fast & scoop speed, open wings to soar on glowing updraft vents to the moving coffee mug!
  G.miniGames.register('courier', {
    title: 'COURIER', color: '#ffe840', bg: '#204878', music: 'overworld',
    hint: 'HOLD=DIVE, RELEASE=GLIDE!',
    labels: { left: 'GLIDE', right: 'DIVE', jump: 'GLIDE', sword: 'DIVE', power: 'BOOST' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(cx + 11, cy); ctx.lineTo(cx - 10, cy - 8); ctx.lineTo(cx - 6, cy + 2); ctx.lineTo(cx - 10, cy + 7); ctx.closePath(); ctx.fill();
    },
    init: function (s) {
      s.p = { x: 24, y: 74, vx: 110, vy: 0 };
      s.vents = [{ x: 100, w: 34 }, { x: 185, w: 34 }];
      s.stars = [{ x: 116, y: 66 }, { x: 196, y: 88 }];
      s.mug = { x: 222, y: 188 };
    },
    update: function (s, dt) {
      var dive = G.input.down('down') || G.input.down('sword') || G.input.down('right');
      var p = s.p;
      if (dive) { p.vy += 260 * dt; p.vx = Math.min(220, p.vx + 110 * dt); }
      else { p.vy += (p.vx > 140 ? -85 : 58) * dt; p.vx = Math.max(70, p.vx - 28 * dt); }
      for (var v = 0; v < s.vents.length; v++) {
        if (Math.abs(p.x - s.vents[v].x) < s.vents[v].w / 2) { p.vy -= 210 * dt; }
      }
      p.vy = clamp(p.vy, -140, 180);
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y < 22) { p.y = 22; p.vy = 20; }
      for (var i = s.stars.length - 1; i >= 0; i--) {
        if (dist(p.x, p.y, s.stars[i].x, s.stars[i].y) < 16) {
          s.sfx('star'); s.addScore(80, s.stars[i].x, s.stars[i].y); s.burst(s.stars[i].x, s.stars[i].y, 6, ['#ffe840', '#fff']);
          s.stars.splice(i, 1);
        }
      }
      if (dist(p.x, p.y, s.mug.x, s.mug.y) < 20) {
        s.sfx('confetti'); s.addScore(200, s.mug.x, s.mug.y - 16, 'DELIVERED!');
        s.burst(s.mug.x, s.mug.y, 14, RAINBOW);
        s.p = { x: 24, y: rnd(48, 100), vx: 110, vy: 0 };
        s.mug = { x: rnd(170, 232), y: rnd(110, 196) };
        s.vents = [{ x: rnd(70, 118), w: 34 }, { x: rnd(140, 188), w: 34 }];
        s.stars = [{ x: rnd(80, 130), y: rnd(42, 120) }, { x: rnd(150, 210), y: rnd(42, 130) }];
      } else if (p.x > W + 16 || p.y > H + 12) {
        s.sfx('hurt'); s.end('CRASHED!');
      }
    },
    draw: function (s, ctx) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#58a8f0'); g.addColorStop(1, '#c8f0ff');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // Warm air vents
      for (var v = 0; v < s.vents.length; v++) {
        var vn = s.vents[v];
        ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(Math.round(vn.x - vn.w / 2), 24, vn.w, H - 24);
        ctx.fillStyle = '#506070'; ctx.fillRect(Math.round(vn.x - vn.w / 2), H - 10, vn.w, 10);
      }
      for (var i = 0; i < s.stars.length; i++) {
        ctx.fillStyle = '#ffe840'; ctx.beginPath(); ctx.arc(Math.round(s.stars[i].x), Math.round(s.stars[i].y), 6, 0, Math.PI * 2); ctx.fill();
      }
      // Target mug
      ctx.fillStyle = '#ff4848'; ctx.fillRect(Math.round(s.mug.x - 10), Math.round(s.mug.y - 8), 20, 18);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(Math.round(s.mug.x - 12), Math.round(s.mug.y - 11), 24, 4);
      // Paper plane
      ctx.save(); ctx.translate(Math.round(s.p.x), Math.round(s.p.y)); ctx.rotate(Math.atan2(s.p.vy, s.p.vx));
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-10, -7); ctx.lineTo(-6, 1); ctx.lineTo(-10, 6); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  });

  // ---------------------------------------------------------------- 28. GEARUP! (CLOCKWORK HOP)
  // Run along spinning giant brass gears & leap to the next gear when teeth line up!
  G.miniGames.register('gearup', {
    title: 'GEARUP!', color: '#f0b840', bg: '#281810', music: 'volcano',
    hint: 'LEAP BETWEEN SPINNING GEARS!',
    labels: { left: 'WAIT', right: 'JUMP', jump: 'LEAP!', sword: 'LEAP!', power: 'LEAP!' },
    icon: function (ctx, cx, cy, t) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 2);
      ctx.strokeStyle = '#f0b840'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    },
    init: function (s) {
      s.gears = [
        { x: 64, y: 128, r: 34, ang: 0, sp: 2.0 },
        { x: 146, y: 102, r: 28, ang: 1, sp: -2.4 },
        { x: 214, y: 146, r: 32, ang: 2, sp: 2.1 }
      ];
      s.cur = 0; s.ang = -Math.PI / 2; s.fly = null;
    },
    leap: function (s) {
      if (s.fly) return;
      var g = s.gears[s.cur];
      var lx = g.x + Math.cos(s.ang) * (g.r + 6), ly = g.y + Math.sin(s.ang) * (g.r + 6);
      s.fly = { x: lx, y: ly, vx: Math.cos(s.ang) * 210, vy: Math.sin(s.ang) * 210 };
      s.sfx('jump');
    },
    onTap: function (s) { s.def.leap(s); },
    update: function (s, dt) {
      for (var i = 0; i < s.gears.length; i++) s.gears[i].ang += s.gears[i].sp * dt;
      if (!s.fly) {
        s.ang += s.gears[s.cur].sp * dt;
        if (G.input.anyPressed(['jump', 'sword', 'power', 'right'])) s.def.leap(s);
        return;
      }
      var f = s.fly; f.x += f.vx * dt; f.y += f.vy * dt;
      for (var k = 0; k < s.gears.length; k++) {
        if (k === s.cur) continue;
        var g = s.gears[k];
        if (dist(f.x, f.y, g.x, g.y) <= g.r + 10) {
          s.cur = k; s.ang = Math.atan2(f.y - g.y, f.x - g.x); s.fly = null;
          s.sfx('star'); s.addScore(100, g.x, g.y - g.r, 'CLINK!'); s.burst(f.x, f.y, 8, ['#ffe840', '#fff']);
          return;
        }
      }
      if (f.x < -16 || f.x > W + 16 || f.y < -16 || f.y > H + 16) {
        s.sfx('hurt'); s.shake = 6; s.end('FELL OFF!');
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#20140e'; ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < s.gears.length; i++) {
        var g = s.gears[i];
        ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.ang);
        ctx.fillStyle = i === s.cur ? '#ffe060' : '#a87828';
        ctx.beginPath(); ctx.arc(0, 0, g.r, 0, Math.PI * 2); ctx.fill();
        for (var t = 0; t < 8; t++) { ctx.rotate(Math.PI / 4); ctx.fillRect(g.r - 4, -4, 9, 8); }
        ctx.fillStyle = '#20140e'; ctx.beginPath(); ctx.arc(0, 0, g.r * 0.42, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      var px, py;
      if (s.fly) { px = s.fly.x; py = s.fly.y; }
      else { var cg = s.gears[s.cur]; px = cg.x + Math.cos(s.ang) * (cg.r + 6); py = cg.y + Math.sin(s.ang) * (cg.r + 6); }
      ctx.fillStyle = '#40ff90'; ctx.beginPath(); ctx.arc(Math.round(px), Math.round(py), 6, 0, Math.PI * 2); ctx.fill();
    }
  });

  // ---------------------------------------------------------------- 29. BAKERY! (CONVEYOR PIE DUEL)
  // Fill rolling pies right to the green zone, then top with a cherry! Overfill = SPLAT!
  G.miniGames.register('bakery', {
    title: 'BAKERY!', color: '#ff78c8', bg: '#481838', music: 'crazy',
    hint: 'FILL GREEN, THEN CHERRY!',
    labels: { left: 'FILL', right: 'CHERRY', jump: 'FILL', sword: 'CHERRY', power: 'CHERRY' },
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#f8c860'; ctx.fillRect(cx - 10, cy, 20, 8);
      ctx.fillStyle = '#fff'; ctx.fillRect(cx - 8, cy - 5, 16, 6);
      ctx.fillStyle = '#ff2848'; ctx.beginPath(); ctx.arc(cx, cy - 7, 3, 0, Math.PI * 2); ctx.fill();
    },
    init: function (s) {
      s.pies = [{ x: 30, fill: 0, cherry: false, judged: false }];
      s.spT = 2.0; s.hp = 3;
    },
    cherry: function (s) {
      for (var i = 0; i < s.pies.length; i++) {
        var p = s.pies[i];
        if (!p.cherry && Math.abs(p.x - 168) < 28) {
          p.cherry = true; s.sfx('ring');
          if (p.fill >= 0.6 && p.fill <= 0.95) {
            s.addScore(150, p.x, 128, 'YUM!'); s.burst(p.x, 146, 10, ['#ff4888', '#ffe840', '#fff']);
          } else {
            s.addScore(40, p.x, 128, 'OKAY');
          }
          p.judged = true; return;
        }
      }
    },
    update: function (s, dt) {
      var fill = G.input.down('jump') || G.input.down('left');
      if (G.input.anyPressed(['sword', 'right', 'power'])) s.def.cherry(s);
      s.spT -= dt;
      if (s.spT <= 0) {
        s.spT = Math.max(1.25, 2.2 - s.t * 0.015);
        s.pies.push({ x: -20, fill: 0, cherry: false, judged: false });
      }
      for (var i = s.pies.length - 1; i >= 0; i--) {
        var p = s.pies[i]; p.x += (44 + s.t * 0.5) * dt;
        if (fill && Math.abs(p.x - 86) < 26 && !p.judged) {
          p.fill += dt * 1.1;
          if (p.fill > 1.15) {
            p.judged = true; s.hp--; s.shake = 6; s.sfx('boom');
            s.popup(p.x, 124, 'SPLAT!', '#ff4868'); s.burst(p.x, 146, 12, ['#fff', '#ff80c8']);
            s.pies.splice(i, 1);
            if (s.hp <= 0) s.end('PIE MESS!');
            continue;
          }
        }
        if (p.x > W + 24) {
          if (!p.cherry) { s.hp--; s.sfx('hurt'); if (s.hp <= 0) s.end('MISSED PIE!'); }
          s.pies.splice(i, 1);
        }
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#38142e'; ctx.fillRect(0, 0, W, H);
      // Frosting nozzle & cherry dispenser
      ctx.fillStyle = '#fff'; ctx.fillRect(78, 36, 16, 48);
      ctx.fillStyle = '#ff3858'; ctx.fillRect(160, 36, 16, 48);
      G.text(ctx, 'FILL', 86, 90, '#80f8ff', { align: 'center' });
      G.text(ctx, 'TOP', 168, 90, '#ff80c8', { align: 'center' });
      // Conveyor belt
      ctx.fillStyle = '#606878'; ctx.fillRect(0, 164, W, 18);
      for (var i = 0; i < s.pies.length; i++) {
        var p = s.pies[i], x = Math.round(p.x);
        ctx.fillStyle = '#f8c860'; ctx.fillRect(x - 16, 152, 32, 12);
        var fh = Math.round(Math.min(1, p.fill) * 18);
        if (fh > 0) { ctx.fillStyle = p.fill >= 0.6 && p.fill <= 0.95 ? '#40ff90' : '#fff'; ctx.fillRect(x - 13, 152 - fh, 26, fh); }
        if (p.cherry) { ctx.fillStyle = '#ff2848'; ctx.beginPath(); ctx.arc(x, 150 - fh, 4, 0, Math.PI * 2); ctx.fill(); }
      }
      drawHearts(ctx, s.hp, 3);
    }
  });

  // ---------------------------------------------------------------- 30. LANTERN (FIREFLY HERDER)
  // Hum to magnetize glowing fireflies into a shimmering orbit, then deliver them to dark tree lanterns!
  G.miniGames.register('lantern', {
    title: 'LANTERN', color: '#ffe860', bg: '#081820', music: 'ocean', dpad: true,
    hint: 'HUM TO GATHER FIREFLIES!',
    labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'HUM!', sword: 'HUM!', power: 'HUM!' },
    icon: function (ctx, cx, cy, t) {
      ctx.fillStyle = '#ffe860'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
      for (var i = 0; i < 3; i++) {
        var a = t * 4 + i * 2.1;
        ctx.fillStyle = '#80ff90'; ctx.fillRect(Math.round(cx + Math.cos(a) * 9), Math.round(cy + Math.sin(a) * 9), 3, 3);
      }
    },
    init: function (s) {
      s.px = 128; s.py = 120; s.flies = [];
      for (var i = 0; i < 10; i++) s.flies.push({ x: rnd(24, W - 24), y: rnd(30, H - 24), a: rnd(0, 6.28) });
      s.goal = { x: rnd(38, W - 38), y: rnd(42, H - 38) };
      s.frog = { x: 40, y: 180, vx: 38, vy: -24 };
      s.time = 45;
    },
    update: function (s, dt) {
      s.time -= dt; if (s.time <= 0) { s.end('DAWN BREAKS!'); return; }
      var hum = G.input.down('jump') || G.input.down('sword') || G.input.down('power');
      s.px = clamp(s.px + G.input.axisX() * 115 * dt, 16, W - 16);
      s.py = clamp(s.py + ((G.input.down('down') ? 1 : 0) - (G.input.down('up') ? 1 : 0)) * 115 * dt, 26, H - 16);

      var lit = 0;
      for (var i = 0; i < s.flies.length; i++) {
        var f = s.flies[i]; f.a += dt * 3;
        if (hum && dist(f.x, f.y, s.px, s.py) < 88) {
          var tx = s.px + Math.cos(f.a + i) * 16, ty = s.py + Math.sin(f.a + i) * 16;
          f.x += (tx - f.x) * Math.min(1, dt * 6); f.y += (ty - f.y) * Math.min(1, dt * 6);
        } else {
          f.x = clamp(f.x + Math.cos(f.a) * 18 * dt, 12, W - 12);
          f.y = clamp(f.y + Math.sin(f.a * 1.3) * 18 * dt, 24, H - 12);
        }
        if (dist(f.x, f.y, s.goal.x, s.goal.y) < 18) {
          lit++;
          f.x = rnd(24, W - 24); f.y = rnd(30, H - 24);
        }
      }
      if (lit > 0) {
        s.sfx('star'); s.addScore(lit * 60, s.goal.x, s.goal.y, '+' + (lit * 60));
        s.burst(s.goal.x, s.goal.y, 10, ['#ffe860', '#80ff90']);
        if (Math.random() < 0.45) s.goal = { x: rnd(38, W - 38), y: rnd(42, H - 38) };
      }
      // Wandering puddle-frog scatters nearby fireflies
      s.frog.x += s.frog.vx * dt; s.frog.y += s.frog.vy * dt;
      if (s.frog.x < 18 || s.frog.x > W - 18) s.frog.vx *= -1;
      if (s.frog.y < 32 || s.frog.y > H - 18) s.frog.vy *= -1;
      if (dist(s.frog.x, s.frog.y, s.px, s.py) < 18) {
        s.sfx('bumper'); s.shake = 3;
        for (var j = 0; j < s.flies.length; j++) {
          if (dist(s.flies[j].x, s.flies[j].y, s.px, s.py) < 36) {
            s.flies[j].x = rnd(24, W - 24); s.flies[j].y = rnd(30, H - 24);
          }
        }
      }
    },
    draw: function (s, ctx) {
      ctx.fillStyle = '#06141c'; ctx.fillRect(0, 0, W, H);
      // Dark tree lantern goal
      ctx.fillStyle = '#503420'; ctx.fillRect(Math.round(s.goal.x - 4), Math.round(s.goal.y), 8, 22);
      ctx.strokeStyle = '#ffe860'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(Math.round(s.goal.x), Math.round(s.goal.y), 14, 0, Math.PI * 2); ctx.stroke();
      // Puddle frog
      ctx.fillStyle = '#30a848'; ctx.beginPath(); ctx.arc(Math.round(s.frog.x), Math.round(s.frog.y), 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff4868'; ctx.fillRect(Math.round(s.frog.x - 3), Math.round(s.frog.y - 4), 2, 2); ctx.fillRect(Math.round(s.frog.x + 1), Math.round(s.frog.y - 4), 2, 2);
      // Player lantern + hum aura
      ctx.fillStyle = 'rgba(255,232,96,0.18)'; ctx.beginPath(); ctx.arc(Math.round(s.px), Math.round(s.py), 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe860'; ctx.beginPath(); ctx.arc(Math.round(s.px), Math.round(s.py), 6, 0, Math.PI * 2); ctx.fill();
      // Fireflies
      for (var i = 0; i < s.flies.length; i++) {
        ctx.fillStyle = i % 2 ? '#c0ff60' : '#ffe860';
        ctx.fillRect(Math.round(s.flies[i].x - 2), Math.round(s.flies[i].y - 2), 4, 4);
      }
      G.text(ctx, Math.ceil(s.time) + 'S', 6, 20, '#80ff90', { shadow: '#000' });
    }
  });
})();
