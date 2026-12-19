/*
 * pack1.js  (Boss Arena Pack 1: 10 Epic Boss Fights!)
 * ---------------------------------------------------
 * Features Oh No Jr., King Oh No, DJ Oh No, Hyper Oh No, plus 6 original mega-bosses!
 * Add more bosses anytime by creating js/bosses/pack2.js calling G.bosses.register(...)
 */
(function () {
  'use strict';
  var W = G.W, H = G.H, F = 204;
  var RAINBOW = ['#ff3868', '#ff9820', '#ffe838', '#40f080', '#38d8ff', '#a858ff'];

  function drawSky(ctx, top, bot) {
    var g = ctx.createLinearGradient(0, 0, 0, F);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, F);
  }
  function drawCrown(ctx, x, y, w) {
    ctx.fillStyle = '#ffe840';
    ctx.fillRect(x - w / 2, y, w, 5);
    ctx.fillRect(x - w / 2, y - 5, 4, 5);
    ctx.fillRect(x - 2, y - 7, 4, 7);
    ctx.fillRect(x + w / 2 - 4, y - 5, 4, 5);
    ctx.fillStyle = '#ff3878'; ctx.fillRect(x - 1, y - 2, 2, 2);
  }
  function drawOhNoBody(ctx, x, y, w, h, col, angry, flash) {
    ctx.fillStyle = flash ? '#fff' : col;
    ctx.fillRect(Math.round(x - w / 2), Math.round(y - h), w, h);
    ctx.fillStyle = flash ? '#fff' : '#281020';
    ctx.fillRect(Math.round(x - w / 2 + 4), Math.round(y - h + 6), w - 8, 12);
    // Glowing angry eyes
    ctx.fillStyle = angry ? '#ff3868' : '#ffe840';
    ctx.fillRect(Math.round(x - 9), Math.round(y - h + 9), 6, 5);
    ctx.fillRect(Math.round(x + 3), Math.round(y - h + 9), 6, 5);
    // Big goofy fang grin
    ctx.fillStyle = '#fff';
    ctx.fillRect(Math.round(x - 8), Math.round(y - 12), 16, 4);
    ctx.fillStyle = '#000';
    ctx.fillRect(Math.round(x - 4), Math.round(y - 12), 2, 4);
    ctx.fillRect(Math.round(x + 2), Math.round(y - 12), 2, 4);
  }

  // ---------------------------------------------------------------- 1. OH NO JR!
  G.bosses.register('ohnojr', {
    title: 'OH NO JR', sub: 'BOUNCY PRINCE OF TROUBLE!',
    color: '#ff9820', bg: '#301438', floor: '#583020', music: 'crazyboss', maxHp: 10,
    platforms: [{ x: 36, y: 148, w: 48 }, { x: 172, y: 148, w: 48 }],
    icon: function (ctx, cx, cy, t) {
      drawOhNoBody(ctx, cx, cy + 10 + Math.round(Math.sin(t * 7) * 2), 22, 18, '#ff7820', false, false);
      drawCrown(ctx, cx, cy - 10 + Math.round(Math.sin(t * 7) * 2), 14);
    },
    init: function (s) { s.boss.w = 28; s.boss.h = 28; s.boss.x = 190; s.boss.y = F; s.boss.vy = 0; s.boss.hops = 0; },
    update: function (s, dt) {
      var b = s.boss;
      b.timer -= dt;
      b.vy += 620 * dt;
      b.y += b.vy * dt; b.x = s.clamp(b.x + b.vx * dt, 22, W - 22);
      if (b.y >= F) {
        b.y = F; b.vy = 0; b.vx *= 0.7;
        if (b.timer <= 0) {
          var dir = s.p.x < b.x ? -1 : 1;
          b.vx = dir * (b.phase === 2 ? 128 : 96);
          b.vy = b.phase === 2 ? -275 : -230;
          b.timer = b.phase === 2 ? 0.55 : 0.9;
          s.sfx('jump');
          // toss spark
          s.spawnHazard({ x: b.x, y: b.y - 10, vx: -dir * 85, vy: -140, w: 8, h: 8, round: true, g: 380, bnc: 0.85, col: '#ffe840', breakable: true });
        }
      }
    },
    drawBg: function (s, ctx) { drawSky(ctx, '#1e0a3c', '#702068'); },
    drawBoss: function (s, ctx) {
      var b = s.boss;
      drawOhNoBody(ctx, b.x, b.y, b.w, b.h, b.phase === 2 ? '#ff3838' : '#ff8820', b.phase === 2, b.flash > 0);
      drawCrown(ctx, Math.round(b.x), Math.round(b.y - b.h - 3), 18);
    }
  });

  // ---------------------------------------------------------------- 2. KING OH NO
  G.bosses.register('ohno', {
    title: 'OH NO!', sub: 'THE BIG CROWNED BOSS!',
    color: '#ff3868', bg: '#300818', floor: '#482020', music: 'volcano', maxHp: 16,
    platforms: [{ x: 24, y: 150, w: 50 }, { x: 103, y: 120, w: 50 }, { x: 182, y: 150, w: 50 }],
    icon: function (ctx, cx, cy) {
      drawOhNoBody(ctx, cx, cy + 12, 26, 22, '#c81840', true, false);
      drawCrown(ctx, cx, cy - 12, 18);
    },
    init: function (s) { s.boss.w = 40; s.boss.h = 42; s.boss.x = 200; s.boss.y = F; s.boss.state = 'fire'; s.boss.timer = 1.0; },
    update: function (s, dt) {
      var b = s.boss;
      b.timer -= dt;
      b.vy += 650 * dt;
      b.x = s.clamp(b.x + b.vx * dt, 26, W - 26);
      b.y += b.vy * dt;
      if (b.y >= F) {
        if (b.vy > 180) {
          s.shake = 5; s.sfx('boom');
          s.spawnHazard({ x: b.x - 16, y: F - 6, vx: -135, vy: 0, w: 12, h: 12, col: '#ff5820', life: 2.2 });
          s.spawnHazard({ x: b.x + 16, y: F - 6, vx: 135, vy: 0, w: 12, h: 12, col: '#ff5820', life: 2.2 });
        }
        b.y = F; b.vy = 0; b.vx *= 0.85;
      }
      if (b.timer <= 0) {
        var dir = s.p.x < b.x ? -1 : 1;
        if (b.state === 'fire') {
          var cnt = b.phase === 2 ? 3 : 2;
          for (var i = 0; i < cnt; i++) {
            s.spawnHazard({ x: b.x + dir * 16, y: b.y - 22, vx: dir * (105 + i * 38), vy: -120 - i * 40, w: 10, h: 10, round: true, g: 380, bnc: 0.85, col: '#ff6818', breakable: true });
          }
          s.sfx('fire'); b.state = 'slam'; b.timer = b.phase === 2 ? 1.1 : 1.5;
        } else if (b.state === 'slam') {
          b.vx = dir * 115; b.vy = -290; s.sfx('roar');
          b.state = 'charge'; b.timer = b.phase === 2 ? 1.15 : 1.55;
        } else {
          b.vx = dir * (b.phase === 2 ? 165 : 125); s.sfx('launch');
          b.state = 'fire'; b.timer = 1.05;
        }
      }
    },
    drawBg: function (s, ctx) { drawSky(ctx, '#280608', '#8c1c10'); },
    drawBoss: function (s, ctx) {
      var b = s.boss;
      drawOhNoBody(ctx, b.x, b.y, b.w, b.h, b.phase === 2 ? '#e82020' : '#a81848', true, b.flash > 0);
      drawCrown(ctx, Math.round(b.x), Math.round(b.y - b.h - 4), 26);
    }
  });

  // ---------------------------------------------------------------- 3. MEGA CRAB
  G.bosses.register('megacrab', {
    title: 'MEGACRAB', sub: 'GIANT REEF MECH-CRAB!',
    color: '#40f0ff', bg: '#0c3050', floor: '#285868', music: 'ocean', maxHp: 14,
    platforms: [{ x: 40, y: 150, w: 54 }, { x: 162, y: 150, w: 54 }],
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#ff4848'; ctx.fillRect(cx - 10, cy - 2, 20, 10);
      ctx.fillRect(cx - 14, cy - 8, 6, 8); ctx.fillRect(cx + 8, cy - 8, 6, 8);
      ctx.fillStyle = '#fff'; ctx.fillRect(cx - 5, cy, 3, 3); ctx.fillRect(cx + 2, cy, 3, 3);
    },
    init: function (s) { s.boss.w = 42; s.boss.h = 28; s.boss.x = 180; s.boss.y = F; s.boss.dir = -1; s.boss.timer = 0.8; },
    update: function (s, dt) {
      var b = s.boss;
      var spd = b.phase === 2 ? 95 : 64;
      b.x += b.dir * spd * dt;
      if (b.x < 34) b.dir = 1;
      if (b.x > W - 34) b.dir = -1;
      b.timer -= dt;
      if (b.timer <= 0) {
        b.timer = b.phase === 2 ? 0.9 : 1.35;
        s.sfx('splash');
        for (var i = 0; i < (b.phase === 2 ? 3 : 2); i++) {
          s.spawnHazard({ x: 30 + Math.random() * (W - 60), y: 24, vx: 0, vy: 85 + i * 22, w: 11, h: 11, round: true, col: '#80f8ff', breakable: true });
        }
        var d = s.p.x < b.x ? -1 : 1;
        s.spawnHazard({ x: b.x + d * 22, y: F - 14, vx: d * 145, vy: 0, w: 10, h: 8, col: '#ff4868', breakable: true });
      }
    },
    drawBg: function (s, ctx) { drawSky(ctx, '#062c58', '#1478a8'); },
    drawBoss: function (s, ctx) {
      var b = s.boss, x = Math.round(b.x), y = Math.round(b.y);
      ctx.fillStyle = b.flash > 0 ? '#fff' : '#ff3848';
      ctx.fillRect(x - 21, y - 24, 42, 20);
      var pinch = Math.sin(s.t * 10) > 0 ? 4 : 0;
      ctx.fillRect(x - 30, y - 30 + pinch, 10, 12);
      ctx.fillRect(x + 20, y - 30 - pinch, 10, 12);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(x - 10, y - 18, 6, 6); ctx.fillRect(x + 4, y - 18, 6, 6);
      ctx.fillStyle = '#40f0ff'; ctx.fillRect(x - 4, y - 28, 8, 5);
    }
  });

  // ---------------------------------------------------------------- 4. MAGMA REX
  G.bosses.register('lavagolem', {
    title: 'MAGMAREX', sub: 'VOLCANO BOULDER TITAN!',
    color: '#ff6818', bg: '#300c08', floor: '#3c1814', music: 'volcano', maxHp: 15,
    platforms: [{ x: 18, y: 146, w: 50 }, { x: 103, y: 120, w: 50 }, { x: 188, y: 146, w: 50 }],
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#502820'; ctx.fillRect(cx - 11, cy - 9, 22, 20);
      ctx.fillStyle = '#ff6818'; ctx.fillRect(cx - 5, cy - 3, 10, 8);
    },
    init: function (s) { s.boss.w = 40; s.boss.h = 46; s.boss.x = 128; s.boss.y = F; s.boss.timer = 1.1; },
    update: function (s, dt) {
      var b = s.boss;
      b.x += (s.p.x > b.x ? 1 : -1) * (b.phase === 2 ? 32 : 20) * dt;
      b.timer -= dt;
      if (b.timer <= 0) {
        b.timer = b.phase === 2 ? 1.0 : 1.45;
        s.shake = 6; s.sfx('boom');
        // Magma geysers from floor
        var gx = 32 + Math.random() * (W - 64);
        s.spawnHazard({ x: gx, y: F - 6, vx: 0, vy: -240, w: 12, h: 18, g: 360, col: '#ff5818' });
        s.spawnHazard({ x: (gx + 100) % (W - 40) + 20, y: 20, vx: (Math.random() - 0.5) * 40, vy: 110, w: 12, h: 12, round: true, col: '#ffe840', breakable: true });
      }
    },
    drawBg: function (s, ctx) { drawSky(ctx, '#200604', '#a82810'); },
    drawBoss: function (s, ctx) {
      var b = s.boss, x = Math.round(b.x), y = Math.round(b.y);
      ctx.fillStyle = b.flash > 0 ? '#fff' : '#4a2620';
      ctx.fillRect(x - 20, y - 46, 40, 46);
      ctx.fillStyle = '#ff6818';
      ctx.fillRect(x - 10, y - 28, 20, 14); // glowing lava core
      ctx.fillStyle = '#ffe840';
      ctx.fillRect(x - 12, y - 40, 7, 5); ctx.fillRect(x + 5, y - 40, 7, 5);
    }
  });

  // ---------------------------------------------------------------- 5. STAR MECH
  G.bosses.register('astrobot', {
    title: 'STARMECH', sub: 'ORBITAL SAUCER ROBOT!',
    color: '#80d8ff', bg: '#081030', floor: '#283058', music: 'space', maxHp: 14,
    platforms: [{ x: 30, y: 152, w: 50 }, { x: 103, y: 116, w: 50 }, { x: 176, y: 152, w: 50 }],
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#80d8ff'; ctx.fillRect(cx - 12, cy, 24, 6);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 7, Math.PI, 0); ctx.fill();
    },
    init: function (s) { s.boss.w = 38; s.boss.h = 26; s.boss.x = 128; s.boss.y = 92; s.boss.timer = 0.8; },
    update: function (s, dt) {
      var b = s.boss;
      b.x = 128 + Math.sin(s.t * (b.phase === 2 ? 1.9 : 1.3)) * 88;
      b.y = 92 + Math.sin(s.t * 2.8) * 18;
      b.timer -= dt;
      if (b.timer <= 0) {
        b.timer = b.phase === 2 ? 0.78 : 1.2;
        s.sfx('laser');
        s.spawnHazard({ x: b.x, y: b.y + 4, vx: 0, vy: 155, w: 6, h: 14, col: '#40f0ff', breakable: true });
        if (b.phase === 2) {
          s.spawnHazard({ x: b.x, y: b.y + 4, vx: -65, vy: 140, w: 6, h: 12, col: '#ff48b8', breakable: true });
          s.spawnHazard({ x: b.x, y: b.y + 4, vx: 65, vy: 140, w: 6, h: 12, col: '#ff48b8', breakable: true });
        }
      }
    },
    drawBg: function (s, ctx) {
      drawSky(ctx, '#04081e', '#142050');
      for (var i = 0; i < 24; i++) { ctx.fillStyle = '#fff'; ctx.fillRect((i * 53) % W, (i * 29) % (F - 10), 2, 2); }
    },
    drawBoss: function (s, ctx) {
      var b = s.boss, x = Math.round(b.x), y = Math.round(b.y);
      ctx.fillStyle = b.flash > 0 ? '#fff' : '#80c8ff';
      ctx.fillRect(x - 19, y - 14, 38, 12);
      ctx.fillStyle = '#40ff90'; ctx.beginPath(); ctx.arc(x, y - 14, 10, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffe840'; ctx.fillRect(x - 14, y - 8, 6, 4); ctx.fillRect(x - 3, y - 8, 6, 4); ctx.fillRect(x + 8, y - 8, 6, 4);
    }
  });

  // ---------------------------------------------------------------- 6. DJ OH NO
  G.bosses.register('djohno', {
    title: 'DJ OHNO', sub: 'DISCO BASS CHAMPION!',
    color: '#ff48d8', bg: '#240848', floor: '#481878', music: 'crazyboss', maxHp: 14,
    platforms: [{ x: 30, y: 148, w: 50 }, { x: 176, y: 148, w: 50 }],
    icon: function (ctx, cx, cy, t) {
      drawOhNoBody(ctx, cx, cy + 12, 24, 20, '#8820e8', false, false);
      ctx.fillStyle = RAINBOW[Math.floor(t * 10) % RAINBOW.length]; ctx.fillRect(cx - 10, cy - 2, 20, 4);
    },
    init: function (s) { s.boss.w = 34; s.boss.h = 34; s.boss.x = 128; s.boss.y = F; s.boss.timer = 0.85; },
    update: function (s, dt) {
      var b = s.boss;
      b.x = 128 + Math.sin(s.t * (b.phase === 2 ? 2.4 : 1.5)) * 78;
      b.timer -= dt;
      if (b.timer <= 0) {
        b.timer = b.phase === 2 ? 0.72 : 1.1;
        s.sfx('bumper');
        var col = RAINBOW[Math.floor(s.t * 5) % RAINBOW.length];
        s.spawnHazard({ x: b.x, y: F - 12, vx: -135, vy: 0, w: 12, h: 12, round: true, col: col, breakable: true });
        s.spawnHazard({ x: b.x, y: F - 12, vx: 135, vy: 0, w: 12, h: 12, round: true, col: col, breakable: true });
      }
    },
    drawBg: function (s, ctx) {
      drawSky(ctx, '#180438', '#581088');
      ctx.fillStyle = RAINBOW[Math.floor(s.t * 6) % RAINBOW.length];
      ctx.globalAlpha = 0.22; ctx.fillRect(0, F - 26, W, 26); ctx.globalAlpha = 1;
    },
    drawBoss: function (s, ctx) {
      var b = s.boss;
      drawOhNoBody(ctx, b.x, b.y, b.w, b.h, '#9028e8', b.phase === 2, b.flash > 0);
      // Disco shades
      ctx.fillStyle = RAINBOW[Math.floor(s.t * 12) % RAINBOW.length];
      ctx.fillRect(Math.round(b.x - 14), Math.round(b.y - b.h + 8), 28, 7);
    }
  });

  // ---------------------------------------------------------------- 7. SNOW YETI
  G.bosses.register('frostyeti', {
    title: 'YETI', sub: 'ARCTIC BLIZZARD BEAST!',
    color: '#c0f8ff', bg: '#103050', floor: '#a0d0e8', music: 'underwater', maxHp: 15,
    platforms: [{ x: 28, y: 148, w: 48 }, { x: 180, y: 148, w: 48 }],
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#e8f8ff'; ctx.fillRect(cx - 11, cy - 10, 22, 22);
      ctx.fillStyle = '#40b8ff'; ctx.fillRect(cx - 6, cy - 4, 4, 4); ctx.fillRect(cx + 2, cy - 4, 4, 4);
    },
    init: function (s) { s.boss.w = 38; s.boss.h = 40; s.boss.x = 192; s.boss.y = F; s.boss.timer = 1.0; },
    update: function (s, dt) {
      var b = s.boss;
      b.vy += 600 * dt; b.y += b.vy * dt;
      if (b.y >= F) { b.y = F; b.vy = 0; }
      b.timer -= dt;
      if (b.timer <= 0) {
        b.timer = b.phase === 2 ? 0.95 : 1.4;
        var dir = s.p.x < b.x ? -1 : 1;
        b.vy = -200; s.sfx('stomp');
        s.spawnHazard({ x: b.x + dir * 18, y: F - 10, vx: dir * 125, vy: 0, w: 14, h: 14, round: true, col: '#fff', breakable: true });
        s.spawnHazard({ x: s.p.x, y: 26, vx: 0, vy: 140, w: 8, h: 16, col: '#80f8ff', breakable: true });
      }
    },
    drawBg: function (s, ctx) { drawSky(ctx, '#184878', '#80d0f8'); },
    drawBoss: function (s, ctx) {
      var b = s.boss, x = Math.round(b.x), y = Math.round(b.y);
      ctx.fillStyle = b.flash > 0 ? '#fff' : '#e8f8ff';
      ctx.fillRect(x - 19, y - 40, 38, 40);
      ctx.fillStyle = '#3898ff'; ctx.fillRect(x - 11, y - 30, 7, 6); ctx.fillRect(x + 4, y - 30, 7, 6);
      ctx.fillStyle = '#204080'; ctx.fillRect(x - 8, y - 16, 16, 5);
    }
  });

  // ---------------------------------------------------------------- 8. SKY WYRM
  G.bosses.register('skywyrm', {
    title: 'SKY WYRM', sub: 'GOLDEN STORM DRAGON!',
    color: '#ffe840', bg: '#183058', floor: '#486078', music: 'venus', maxHp: 15,
    platforms: [{ x: 24, y: 152, w: 50 }, { x: 103, y: 112, w: 50 }, { x: 182, y: 152, w: 50 }],
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#ffe840'; ctx.fillRect(cx - 10, cy - 6, 20, 12);
      ctx.fillStyle = '#ff6818'; ctx.fillRect(cx + 8, cy - 3, 6, 6);
    },
    init: function (s) { s.boss.w = 38; s.boss.h = 26; s.boss.x = 128; s.boss.y = 104; s.boss.timer = 0.9; },
    update: function (s, dt) {
      var b = s.boss;
      b.x = 128 + Math.sin(s.t * (b.phase === 2 ? 2.1 : 1.4)) * 90;
      b.y = 106 + Math.cos(s.t * 2.6) * 34;
      b.timer -= dt;
      if (b.timer <= 0) {
        b.timer = b.phase === 2 ? 0.8 : 1.25;
        s.sfx('laser');
        var ang = Math.atan2(s.p.y - 10 - b.y, s.p.x - b.x);
        s.spawnHazard({ x: b.x, y: b.y, vx: Math.cos(ang) * 140, vy: Math.sin(ang) * 140, w: 10, h: 10, round: true, col: '#ffe840', breakable: true });
      }
    },
    drawBg: function (s, ctx) { drawSky(ctx, '#182858', '#684898'); },
    drawBoss: function (s, ctx) {
      var b = s.boss, x = Math.round(b.x), y = Math.round(b.y);
      ctx.fillStyle = b.flash > 0 ? '#fff' : '#ffd828';
      ctx.fillRect(x - 19, y - 22, 38, 22);
      // flapping wings
      var w = Math.sin(s.t * 14) * 10;
      ctx.fillStyle = '#ff8820';
      ctx.fillRect(x - 30, Math.round(y - 24 + w), 12, 8);
      ctx.fillRect(x + 18, Math.round(y - 24 + w), 12, 8);
      ctx.fillStyle = '#ff3868'; ctx.fillRect(x - 8, y - 16, 5, 5); ctx.fillRect(x + 3, y - 16, 5, 5);
    }
  });

  // ---------------------------------------------------------------- 9. SUGAR BOT
  G.bosses.register('sugarbot', {
    title: 'SUGARBOT', sub: 'GIANT CUPCAKE CANNON!',
    color: '#ff80c8', bg: '#481848', floor: '#883868', music: 'crazy', maxHp: 14,
    platforms: [{ x: 32, y: 150, w: 48 }, { x: 176, y: 150, w: 48 }],
    icon: function (ctx, cx, cy) {
      ctx.fillStyle = '#ff80c8'; ctx.beginPath(); ctx.arc(cx, cy - 2, 9, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ffe840'; ctx.fillRect(cx - 8, cy - 2, 16, 10);
    },
    init: function (s) { s.boss.w = 36; s.boss.h = 36; s.boss.x = 188; s.boss.y = F; s.boss.timer = 0.85; },
    update: function (s, dt) {
      var b = s.boss;
      b.x = 128 + Math.sin(s.t * 1.1) * 70;
      b.timer -= dt;
      if (b.timer <= 0) {
        b.timer = b.phase === 2 ? 0.72 : 1.05;
        s.sfx('ring');
        var d = s.p.x < b.x ? -1 : 1;
        s.spawnHazard({ x: b.x, y: b.y - 20, vx: d * 120, vy: -155, w: 12, h: 12, round: true, g: 340, bnc: 0.9, col: RAINBOW[Math.floor(s.t * 6) % RAINBOW.length], breakable: true });
      }
    },
    drawBg: function (s, ctx) { drawSky(ctx, '#481058', '#d858a8'); },
    drawBoss: function (s, ctx) {
      var b = s.boss, x = Math.round(b.x), y = Math.round(b.y);
      ctx.fillStyle = b.flash > 0 ? '#fff' : '#f8d068';
      ctx.fillRect(x - 16, y - 18, 32, 18);
      ctx.fillStyle = b.flash > 0 ? '#fff' : '#ff78c8';
      ctx.beginPath(); ctx.arc(x, y - 18, 18, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#ff2848'; ctx.beginPath(); ctx.arc(x, y - 36, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000'; ctx.fillRect(x - 7, y - 12, 4, 4); ctx.fillRect(x + 3, y - 12, 4, 4);
    }
  });

  // ---------------------------------------------------------------- 10. HYPER OH NO
  G.bosses.register('hyperohno', {
    title: 'HYPERNO', sub: 'OMEGA COSMIC OH NO!',
    color: '#ffe840', bg: '#100428', floor: '#381058', music: 'crazyboss', maxHp: 20,
    platforms: [{ x: 20, y: 150, w: 46 }, { x: 105, y: 118, w: 46 }, { x: 190, y: 150, w: 46 }],
    icon: function (ctx, cx, cy, t) {
      drawOhNoBody(ctx, cx, cy + 12, 26, 22, RAINBOW[Math.floor(t * 8) % RAINBOW.length], true, false);
      drawCrown(ctx, cx, cy - 12, 18);
    },
    init: function (s) { s.boss.w = 42; s.boss.h = 42; s.boss.x = 128; s.boss.y = 110; s.boss.timer = 0.85; s.boss.mode = 0; },
    update: function (s, dt) {
      var b = s.boss;
      b.x = 128 + Math.sin(s.t * (b.phase === 2 ? 2.2 : 1.3)) * 80;
      b.y = 118 + Math.sin(s.t * 2.4) * 32;
      b.timer -= dt;
      if (b.timer <= 0) {
        b.mode = (b.mode + 1) % 3;
        b.timer = b.phase === 2 ? 0.72 : 1.05;
        if (b.mode === 0) {
          s.sfx('laser');
          var ang = Math.atan2(s.p.y - 10 - b.y, s.p.x - b.x);
          for (var i = -1; i <= 1; i++) {
            s.spawnHazard({ x: b.x, y: b.y - 18, vx: Math.cos(ang + i * 0.3) * 145, vy: Math.sin(ang + i * 0.3) * 145, w: 10, h: 10, round: true, col: RAINBOW[(i + 3) % RAINBOW.length], breakable: true });
          }
        } else if (b.mode === 1) {
          s.sfx('boom');
          for (var m = 0; m < (b.phase === 2 ? 4 : 3); m++) {
            s.spawnHazard({ x: 30 + m * 60 + Math.random() * 20, y: 26, vx: 0, vy: 135, w: 11, h: 11, round: true, col: '#ff4888', breakable: true });
          }
        } else {
          s.sfx('flip');
          b.x = s.clamp(s.p.x + (Math.random() < 0.5 ? -75 : 75), 30, W - 30);
        }
      }
    },
    drawBg: function (s, ctx) {
      drawSky(ctx, '#0c0224', '#400868');
      for (var i = 0; i < 24; i++) {
        ctx.fillStyle = RAINBOW[(i + Math.floor(s.t * 8)) % RAINBOW.length];
        ctx.fillRect((i * 53) % W, (i * 29) % (F - 12), 2, 2);
      }
    },
    drawBoss: function (s, ctx) {
      var b = s.boss;
      var col = RAINBOW[Math.floor(s.t * 8) % RAINBOW.length];
      drawOhNoBody(ctx, b.x, b.y, b.w, b.h, col, true, b.flash > 0);
      drawCrown(ctx, Math.round(b.x), Math.round(b.y - b.h - 4), 28);
    }
  });
})();
