/*
 * map.js  (TASK E owns this file)
 * -------------------------------
 * Five-world map (scene 'map'):
 *   World 1 - Earth (levels 1-4): grassy overworld joined by green pipes.
 *   World 2 - Space (levels 5-8): starry cosmos joined by cyan warp pads.
 *   World 3 - Volcano (levels 9-13): fiery crater land joined by magma pads.
 *   World 4 - Venus (levels 14-18): golden cloud world joined by sulfur pads.
 *   World 5 - Ocean (levels 19-23): tropical sea joined by aqua pearl pads.
 *   World 6 - Galaxy (levels 24-33): cosmic nebula & ringed planet joined by star warp pads!
 * Left/Right travels between unlocked spots; crossing worlds flies the rocket!
 */
(function () {
  'use strict';

  var EARTH_SPOTS = [{ x: 36, y: 190 }, { x: 96, y: 128 }, { x: 160, y: 188 }, { x: 214, y: 100 }];
  var SPACE_SPOTS = [{ x: 40, y: 182 }, { x: 102, y: 118 }, { x: 164, y: 176 }, { x: 212, y: 94 }];
  var VOLCANO_SPOTS = [
    { x: 28, y: 186 },
    { x: 76, y: 132 },
    { x: 124, y: 186 },
    { x: 172, y: 126 },
    { x: 218, y: 92 }
  ];
  var VENUS_SPOTS = [
    { x: 28, y: 184 },
    { x: 76, y: 128 },
    { x: 124, y: 182 },
    { x: 172, y: 124 },
    { x: 218, y: 88 }
  ];
  var OCEAN_SPOTS = [
    { x: 28, y: 184 },
    { x: 76, y: 130 },
    { x: 124, y: 180 },
    { x: 172, y: 126 },
    { x: 218, y: 88 }
  ];
  // 10 Galaxy levels (24-33) winding in two glowing cosmic arcs across the screen
  var GALAXY_SPOTS = [
    { x: 26,  y: 186 }, // 24 Starlight Launch
    { x: 72,  y: 162 }, // 25 Ringed Belt
    { x: 122, y: 186 }, // 26 Comet Highway
    { x: 174, y: 160 }, // 27 Crystal Nebula
    { x: 222, y: 182 }, // 28 Twin Moons
    { x: 220, y: 112 }, // 29 Meteor Canyon
    { x: 174, y: 86  }, // 30 Aurora Spire
    { x: 124, y: 110 }, // 31 Black Hole Edge
    { x: 72,  y: 84  }, // 32 Supernova Run
    { x: 28,  y: 64  }  // 33 Galaxy Core (Grand Finale Citadel!)
  ];
  var PIPE_DX = 20;
  var SINK = 0.35, UNDER = 0.25, RISE = 0.35;

  function worldOf(i) { return i >= 23 ? 6 : i >= 18 ? 5 : i >= 13 ? 4 : i >= 8 ? 3 : i >= 4 ? 2 : 1; }
  function worldRange(w) { return w === 1 ? [0, 4] : w === 2 ? [4, 8] : w === 3 ? [8, 13] : w === 4 ? [13, 18] : w === 5 ? [18, 23] : [23, 33]; }
  function spot(i) {
    if (i >= 23) return GALAXY_SPOTS[Math.min(i - 23, GALAXY_SPOTS.length - 1)];
    if (i >= 18) return OCEAN_SPOTS[Math.min(i - 18, OCEAN_SPOTS.length - 1)];
    if (i >= 13) return VENUS_SPOTS[Math.min(i - 13, VENUS_SPOTS.length - 1)];
    if (i >= 8) return VOLCANO_SPOTS[Math.min(i - 8, VOLCANO_SPOTS.length - 1)];
    if (i >= 4) return SPACE_SPOTS[Math.min(i - 4, SPACE_SPOTS.length - 1)];
    return EARTH_SPOTS[Math.min(i, EARTH_SPOTS.length - 1)];
  }
  function pipePos(i) {
    var s = spot(i);
    if (i >= 23) {
      // Keep warp pads snugly inside screen bounds for the winding 10-level Galaxy layout
      if (i === 27 || i === 28) return { x: s.x - 8, y: s.y - 22 };
      if (i === 32) return { x: s.x + 20, y: s.y - 4 };
      return { x: s.x - 8, y: s.y + 10 };
    }
    return { x: s.x + (i === 12 || i === 17 || i === 22 ? -28 : PIPE_DX), y: s.y - 4 };
  }

  function box(ctx, color, x, y, w, h) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

  function drawSprite(ctx, name, x, y, fallbackColor, opts) {
    if (!G.sprites.draw(ctx, name, x, y, opts)) box(ctx, fallbackColor, x, y, 16, 16);
  }

  function drawConnector(ctx, x, y, w, t) {
    var f = Math.floor(t * 4) % 2;
    if (w === 2) {
      if (G.sprites.draw(ctx, 'map.warppad', x, y, { frame: f })) return;
      box(ctx, '#000', x - 1, y - 1, 18, 18);
      box(ctx, '#30b8e8', x + 1, y + 1, 14, 14);
      return;
    }
    if (w === 3) {
      if (G.sprites.draw(ctx, 'map.lavapad', x, y, { frame: f })) return;
      box(ctx, '#000', x - 1, y - 1, 18, 18);
      box(ctx, '#ff5818', x + 1, y + 1, 14, 14);
      return;
    }
    if (w === 4) {
      if (G.sprites.draw(ctx, 'map.venuspad', x, y, { frame: f })) return;
      box(ctx, '#000', x - 1, y - 1, 18, 18);
      box(ctx, '#ffe048', x + 1, y + 1, 14, 14);
      return;
    }
    if (w === 5) {
      if (G.sprites.draw(ctx, 'map.oceanpad', x, y, { frame: f })) return;
      box(ctx, '#000', x - 1, y - 1, 18, 18);
      box(ctx, '#40d8ff', x + 1, y + 1, 14, 14);
      return;
    }
    if (w === 6) {
      if (G.sprites.draw(ctx, 'map.galaxypad', x, y, { frame: f })) return;
      box(ctx, '#000', x - 1, y - 1, 18, 18);
      box(ctx, '#c860ff', x + 1, y + 1, 14, 14);
      return;
    }
    if (G.sprites.draw(ctx, 'map.pipe', x, y)) return;
    box(ctx, '#000', x - 1, y - 1, 18, 18);
    box(ctx, '#20a020', x, y, 16, 16);
    box(ctx, '#80e060', x + 2, y + 2, 3, 12);
    box(ctx, '#106010', x, y, 16, 4);
  }

  G.scenes.register('map', {
    enter: function (params) {
      params = params || {};
      var n = G.levels.order.length;
      var top = Math.max(0, Math.min(G.game.unlocked, n) - 1);
      this.t = 0;
      this.mv = null;
      this.sel = params.sel != null ? Math.min(params.sel, top) : (params.space ? Math.max(4, Math.min(7, top)) : top);
      if (params.justBeaten) {
        var from = G.levels.order.indexOf(String(params.justBeaten));
        if (from >= 0 && from < top) { this.sel = from; this.auto = top; this.wait = 0.8; }
        else { this.sel = from >= 0 ? from : top; this.auto = null; }
      } else this.auto = null;
      this.playMapMusic();
      var self = this;
      this._onPointer = function (e) {
        if (G.scenes.current !== self || G.scenes.currentName !== 'map') return;
        var canvas = document.getElementById('game');
        if (!canvas) return;
        var r = canvas.getBoundingClientRect();
        var cx = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
        var cy = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
        var px = (cx - r.left) * G.W / r.width;
        var py = (cy - r.top) * G.H / r.height;
        if (px >= 0 && px <= 44 && py >= 0 && py <= 20) {
          if (G.audio && G.audio.sfx) G.audio.sfx('select');
          G.scenes.go('title');
        }
      };
      var cv = document.getElementById('game');
      if (cv) cv.addEventListener('pointerdown', this._onPointer);
    },
    exit: function () {
      var cv = document.getElementById('game');
      if (cv && this._onPointer) cv.removeEventListener('pointerdown', this._onPointer);
    },
    playMapMusic: function () {
      var w = worldOf(this.sel);
      G.audio.playMusic(w === 6 ? 'space' : w === 5 ? 'ocean' : w === 4 ? 'venus' : w === 3 ? 'volcano' : w === 2 ? 'space' : 'map');
    },
    startMove: function (to) {
      var crossing = worldOf(this.sel) !== worldOf(to);
      this.mv = { from: this.sel, to: to, t: 0, popped: false, crossing: crossing };
      G.audio.sfx(crossing ? 'launch' : 'pipe');
    },
    update: function (dt) {
      this.t += dt;
      var n = G.levels.order.length;
      if (this.mv) {
        var m = this.mv;
        m.t += dt;
        if (m.crossing) {
          if (m.t >= 0.7) {
            this.sel = m.to;
            this.mv = null;
            this.playMapMusic();
          }
          return;
        }
        if (!m.popped && m.t >= SINK + UNDER) { m.popped = true; G.audio.sfx('pipe'); }
        if (m.t >= SINK + UNDER + RISE) { this.sel = m.to; this.mv = null; }
        return;
      }
      if (this.auto !== null && this.auto !== undefined) {
        this.wait -= dt;
        if (this.wait <= 0) {
          if (this.sel < this.auto) this.startMove(this.sel + 1); else this.auto = null;
        }
        return;
      }
      if (G.input.pressed('left') && this.sel > 0) this.startMove(this.sel - 1);
      else if (G.input.pressed('right') && this.sel < n - 1 && G.game.isUnlocked(G.levels.order[this.sel + 1])) this.startMove(this.sel + 1);
      else if (G.input.anyPressed()) { G.audio.sfx('confirm'); G.game.startLevel(G.levels.order[this.sel]); }
    },
    draw: function (ctx) {
      var w = worldOf(this.sel);
      var range = worldRange(w);
      var startIdx = range[0], endIdx = Math.min(G.levels.order.length, range[1]);
      var order = G.levels.order;
      var i;

      if (w === 6) {
        // Galaxy World cosmic nebula & ringed planet map backdrop
        var gg = ctx.createLinearGradient(0, 0, 0, G.H);
        gg.addColorStop(0, '#080320'); gg.addColorStop(0.45, '#260b58'); gg.addColorStop(1, '#120630');
        ctx.fillStyle = gg; ctx.fillRect(0, 0, G.W, G.H);
        // swirling magenta/cyan nebula glow clouds
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = '#e048ff';
        ctx.beginPath(); ctx.arc(62, 134, 46, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#38e8ff';
        ctx.beginPath(); ctx.arc(194, 72, 42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff68c0';
        ctx.beginPath(); ctx.arc(134, 146, 36, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // twinkling multi-color starfield
        var gsc = ['#fcfcfc', '#70f8ff', '#ff88ee', '#ffe878'];
        for (var gs = 0; gs < 42; gs++) {
          if (Math.sin(this.t * 3 + gs * 1.4) < -0.5) continue;
          box(ctx, gsc[gs % gsc.length], (gs * 53 + 11) % G.W, (gs * 31 + 7) % 210, gs % 6 === 0 ? 2 : 1, gs % 6 === 0 ? 2 : 1);
        }
        // tiny ringed planet accent behind the winding path
        box(ctx, '#ff78e8', 112, 40, 32, 3);
        ctx.fillStyle = '#7030d8';
        ctx.beginPath(); ctx.arc(128, 41, 10, 0, Math.PI * 2); ctx.fill();
        box(ctx, '#ffe878', 112, 42, 32, 2);
        // shooting star
        var shP = (this.t * 0.4) % 1;
        if (shP < 0.45) {
          var shX = Math.round(G.W - shP * 480);
          var shY = Math.round(18 + shP * 72);
          box(ctx, '#fcfcfc', shX, shY, 3, 2);
          box(ctx, '#70f8ff', shX + 3, shY - 1, 6, 1);
        }
        G.text(ctx, '< OCEAN', 8, 22, '#60f8ff', { shadow: '#000' });
        G.text(ctx, 'GALAXY WORLD', G.W / 2, 8, '#e878ff', { align: 'center', shadow: '#000' });
      } else if (w === 5) {
        // Ocean tropical map backdrop
        var og = ctx.createLinearGradient(0, 0, 0, G.H);
        og.addColorStop(0, '#1878d8'); og.addColorStop(0.5, '#0c50a8'); og.addColorStop(1, '#042860');
        ctx.fillStyle = og; ctx.fillRect(0, 0, G.W, G.H);
        // twinkling sea waves
        for (var wy = 44; wy < 210; wy += 24) {
          for (var wx2 = 0; wx2 < 8; wx2++) {
            var ox = ((wx2 * 44 + Math.round(this.t * (wy % 48 ? 14 : -10))) % (G.W + 30)) - 15;
            box(ctx, '#60d8ff', ox, wy, 14, 2);
          }
        }
        // tiny rising bubbles
        for (var ob = 0; ob < 14; ob++) {
          var obx = (ob * 39 + 11) % G.W;
          var oby = 212 - ((ob * 29 + Math.round(this.t * 18)) % 180);
          box(ctx, '#a0f8ff', obx, oby, 2, 2);
        }
        box(ctx, '#d8a860', 0, 200, G.W, 18);
        box(ctx, '#fff0b8', 0, 200, G.W, 3);
        G.text(ctx, '< VENUS', 8, 28, '#ffe860', { shadow: '#000' });
        if (G.game.isUnlocked('24')) {
          G.sprites.draw(ctx, 'map.rocket', 202, 24 + Math.round(Math.sin(this.t * 4) * 2), { frame: Math.floor(this.t * 8) % 2 });
          G.text(ctx, 'GALAXY >', 196, 42, '#e878ff', { align: 'right', shadow: '#000' });
        }
        G.text(ctx, 'OCEAN WORLD', G.W / 2, 10, '#60f8ff', { align: 'center', shadow: '#000' });
      } else if (w === 4) {
        // Venus golden cloud map backdrop
        var vng = ctx.createLinearGradient(0, 0, 0, G.H);
        vng.addColorStop(0, '#5c2e10'); vng.addColorStop(0.5, '#c87c20'); vng.addColorStop(1, '#f8cc48');
        ctx.fillStyle = vng; ctx.fillRect(0, 0, G.W, G.H);
        // glowing hazy Venus sun
        ctx.fillStyle = '#fff4b0';
        ctx.beginPath(); ctx.arc(128, 60, 28, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,228,120,0.38)';
        for (var vci = 0; vci < 4; vci++) {
          var vcx = ((vci * 90 + this.t * 10) % (G.W + 70)) - 60;
          box(ctx, 'rgba(255,235,140,0.35)', Math.round(vcx), 54 + vci * 28, 68, 12);
        }
        // bubbling sulfur acid band near bottom
        box(ctx, '#98d818', 0, 200, G.W, 18);
        box(ctx, '#f8f868', 0, 200, G.W, 3);
        G.text(ctx, '< VOLCANO', 8, 28, '#ffe898', { shadow: '#000' });
        if (G.game.isUnlocked('19')) {
          G.sprites.draw(ctx, 'map.rocket', 202, 26 + Math.round(Math.sin(this.t * 4) * 2), { frame: Math.floor(this.t * 8) % 2 });
          G.text(ctx, 'OCEAN >', 196, 44, '#60f8ff', { align: 'right', shadow: '#000' });
        }
        G.text(ctx, 'VENUS WORLD', G.W / 2, 10, '#ffe860', { align: 'center', shadow: '#000' });
      } else if (w === 3) {
        // Volcano fiery map backdrop
        var vg = ctx.createLinearGradient(0, 0, 0, G.H);
        vg.addColorStop(0, '#1c0608'); vg.addColorStop(0.55, '#4a120e'); vg.addColorStop(1, '#7c2010');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, G.W, G.H);
        // distant volcano peaks
        ctx.fillStyle = '#2c0c0c';
        ctx.beginPath(); ctx.moveTo(0, 216); ctx.lineTo(54, 110); ctx.lineTo(114, 216); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(110, 216); ctx.lineTo(186, 70); ctx.lineTo(256, 216); ctx.closePath(); ctx.fill();
        // glowing lava rivers
        box(ctx, '#ff5010', 0, 200, G.W, 18);
        box(ctx, '#ffd040', 0, 200, G.W, 3);
        for (var ei = 0; ei < 18; ei++) {
          var ex = (ei * 39 + Math.round(this.t * 10)) % G.W;
          var ey = 212 - ((ei * 27 + Math.round(this.t * 24)) % 190);
          box(ctx, ei % 2 ? '#ffe060' : '#ff6820', ex, ey, 2, 2);
        }
        G.text(ctx, '< SPACE', 8, 28, '#a8e8ff', { shadow: '#000' });
        if (G.game.isUnlocked('14')) {
          G.sprites.draw(ctx, 'map.rocket', 202, 26 + Math.round(Math.sin(this.t * 4) * 2), { frame: Math.floor(this.t * 8) % 2 });
          G.text(ctx, 'VENUS >', 196, 44, '#ffe860', { align: 'right', shadow: '#000' });
        }
        G.text(ctx, 'VOLCANO WORLD', G.W / 2, 10, '#ff8830', { align: 'center', shadow: '#000' });
      } else if (w === 2) {
        // Space starry backdrop
        box(ctx, '#06081a', 0, 0, G.W, G.H);
        box(ctx, 'rgba(90, 50, 170, 0.2)', 0, 60, G.W, 80);
        box(ctx, 'rgba(40, 140, 220, 0.16)', 0, 140, G.W, 60);
        for (var si = 0; si < 52; si++) {
          var sx = (si * 47 + 13) % G.W;
          var sy = (si * 31 + 7) % 212;
          if (Math.sin(this.t * (2 + (si % 3)) + si) < -0.55) continue;
          box(ctx, si % 5 === 0 ? '#88e8ff' : si % 7 === 0 ? '#f8e880' : '#fcfcfc', sx, sy, si % 11 === 0 ? 2 : 1, si % 11 === 0 ? 2 : 1);
        }
        ctx.fillStyle = '#2868e8';
        ctx.beginPath(); ctx.arc(24, 38, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#40b848';
        ctx.beginPath(); ctx.arc(21, 35, 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(28, 41, 4, 0, Math.PI * 2); ctx.fill();
        G.text(ctx, '< EARTH', 42, 34, '#a8e8ff', { shadow: '#000' });
        if (G.game.isUnlocked('9')) {
          G.sprites.draw(ctx, 'map.rocket', 202, 26 + Math.round(Math.sin(this.t * 4) * 2), { frame: Math.floor(this.t * 8) % 2 });
          G.text(ctx, 'VOLCANO >', 196, 44, '#ff7828', { align: 'right', shadow: '#000' });
        }
        G.text(ctx, 'SPACE WORLD', G.W / 2, 10, '#60f0ff', { align: 'center', shadow: '#000' });
      } else {
        // Earth grassy overworld
        box(ctx, '#38a038', 0, 0, G.W, G.H);
        if (G.sprites.has('map.grass')) {
          for (var gy = 0; gy < G.H; gy += 16) for (var gx = 0; gx < G.W; gx += 16) G.sprites.draw(ctx, 'map.grass', gx, gy);
        }
        for (var wx = 0; wx < 3; wx++) drawSprite(ctx, 'map.water', 8 + wx * 16, 48, '#2878f8');
        drawSprite(ctx, 'map.tree', 150, 60, '#106010');
        drawSprite(ctx, 'map.tree', 120, 78, '#106010');
        drawSprite(ctx, 'map.rock', 24, 150, '#808080');
        G.text(ctx, 'SOIN & MOIN WORLD', G.W / 2, 10, '#fff', { align: 'center', shadow: '#000' });
        if (G.game.isUnlocked('5')) {
          G.sprites.draw(ctx, 'map.rocket', 202, 26 + Math.round(Math.sin(this.t * 4) * 2), { frame: Math.floor(this.t * 8) % 2 });
          G.text(ctx, 'SPACE >', 196, 44, '#f8d830', { align: 'right', shadow: '#000' });
        }
      }

      // dotted paths between stops in the active world
      for (i = startIdx; i < endIdx - 1; i++) {
          var a = pipePos(i), b = pipePos(i + 1);
          if (w === 6) { a = spot(i); b = spot(i + 1); }
          var open = G.game.isUnlocked(order[i + 1]);
          for (var k = 1; k < 8; k++) {
            var px = Math.round((w === 6 ? a.x : a.x + 8) + (b.x - a.x) * k / 8);
            var py = Math.round((w === 6 ? a.y : a.y + 8) + (b.y - a.y) * k / 8);
            var dotCol = w === 6 ? (open ? (k % 2 ? '#e878ff' : '#70f8ff') : '#381858')
                       : w === 5 ? (open ? '#60f8ff' : '#184068')
                       : w === 4 ? (open ? '#e8ff60' : '#685020')
                       : w === 3 ? (open ? '#ff9820' : '#4a2018')
                       : w === 2 ? (open ? '#60e8ff' : '#304068')
                       : (open ? '#e8c880' : '#608060');
            box(ctx, dotCol, px - 1, py - 1, 3, 3);
          }
      }

      // level spots in the active world
      for (i = startIdx; i < endIdx; i++) {
        var id = order[i], s = spot(i);
        var unlocked = G.game.isUnlocked(id), done = !!G.game.beaten[id];
        var isBossSpot = (i === 3 || i === 7 || i === 12 || i === 17 || i === 22 || i === 32);
        var iconName = 'map.level' + (i + 1);
        var iw = isBossSpot ? 32 : 16;
        ctx.save();
        if (!unlocked) ctx.globalAlpha = 0.45;
        if (!G.sprites.draw(ctx, iconName, s.x - iw / 2, s.y - iw / 2)) {
          box(ctx, '#000', s.x - 9, s.y - 9, 18, 18);
          box(ctx, unlocked ? (w === 6 ? '#9838e8' : w === 5 ? '#20a8e8' : w === 4 ? '#e8a820' : w === 3 ? '#ff5018' : w === 2 ? '#4080e8' : '#d82020') : '#808080', s.x - 8, s.y - 8, 16, 16);
          G.text(ctx, String(i + 1), s.x, s.y - 3, '#fff', { align: 'center' });
        }
        ctx.restore();
        if (!unlocked && !isBossSpot) box(ctx, 'rgba(60,60,60,0.5)', s.x - 8, s.y - 8, 16, 16);
        if (done) G.text(ctx, '*', s.x, s.y - (isBossSpot ? 24 : 18), '#f8d830', { align: 'center', shadow: '#000' });
        if (w !== 6 && (i < endIdx - 1 || w < 6)) drawConnector(ctx, pipePos(i).x, pipePos(i).y, w, this.t);
      }

      this.drawHero(ctx, w);

      if (G.christmas && G.christmas.enabled) {
        G.christmas.drawOverlay(ctx, this.t, { snowCount: 28, lightsY: 0 });
      }

      // info panel
      var lvl = G.levels.get(order[this.sel]);
      G.text(ctx, 'TITLE', 4, 4, '#fff', { shadow: '#000' });
      box(ctx, 'rgba(0,0,0,0.68)', 0, 216, G.W, 24);
      G.text(ctx, (lvl ? lvl.name : 'LEVEL ' + (this.sel + 1)).toUpperCase(), 8, 222, w === 6 ? '#e878ff' : w === 5 ? '#80f8ff' : w === 4 ? '#ffe860' : w === 3 ? '#ffb060' : w === 2 ? '#a8e8ff' : '#fff');
      G.text(ctx, String(G.game.hero).toUpperCase() + ' @x' + G.game.lives, G.W - 8, 222, '#fff', { align: 'right' });
    },
    drawHero: function (ctx, w) {
      var name = G.game.hero, m = this.mv, x, y, hide = 0;
      var s = spot(this.sel);
      if (m && m.crossing) {
        var goingUp = m.to > m.from;
        var ry = goingUp ? (140 - m.t * 220) : (-10 + m.t * 220);
        G.sprites.draw(ctx, 'map.rocket', G.W / 2 - 12, Math.round(ry), { frame: Math.floor(this.t * 16) % 2, flipY: !goingUp });
        return;
      }
      x = s.x - 8; y = s.y - 8 - 14;
      if (m) {
        var from = pipePos(m.from), to = pipePos(m.to);
        if (m.t < SINK) { x = from.x; y = from.y - 16 + 16 * (m.t / SINK); hide = from.y; }
        else if (m.t < SINK + UNDER) { x = to.x; y = -100; hide = to.y - 1000; }
        else { var r = (m.t - SINK - UNDER) / RISE; x = to.x; y = to.y - 16 * r; hide = to.y; }
      }
      ctx.save();
      if (m && y > -50 && w === 1) { ctx.beginPath(); ctx.rect(0, 0, G.W, hide); ctx.clip(); }
      var moving = !!m;
      if (!G.sprites.draw(ctx, name + (moving ? '.jump' : '.stand'), x, y)) {
        box(ctx, '#f8d830', x + 2, y + 2, 12, 14);
        box(ctx, '#f07818', x + 2, y, 12, 4);
        box(ctx, name === 'moin' ? '#20a020' : '#d82020', x + 2, y + 13, 12, 3);
      }
      if (G.christmas && G.christmas.enabled) {
        G.christmas.drawSantaHat(ctx, x + 8, y + 1, { scale: 0.95, t: this.t });
      }
      ctx.restore();
      if (!m && Math.floor(this.t * 3) % 2 === 0 && this.auto == null) {
        G.text(ctx, G.input.touch ? 'JUMP' : 'ENTER', s.x, s.y - 30, w === 6 ? '#e878ff' : w === 5 ? '#80f8ff' : w === 4 ? '#ffe860' : w === 3 ? '#ffe060' : w === 2 ? '#60f0ff' : '#fff', { align: 'center', shadow: '#000' });
      }
    }
  });
})();
