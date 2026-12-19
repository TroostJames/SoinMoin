/*
 * map.js  (TASK E owns this file)
 * -------------------------------
 * Two-world map (scene 'map'):
 *   Earth World (levels 1-4): grassy overworld joined by green pipes.
 *   Space World (levels 5-8): starry cosmos joined by cyan warp pads.
 * Left/Right travels between unlocked spots; crossing between level 4 and 5
 * launches the rocket shuttle between Earth and Space!
 */
(function () {
  'use strict';

  var EARTH_COUNT = 4;
  var EARTH_SPOTS = [{ x: 36, y: 190 }, { x: 96, y: 128 }, { x: 160, y: 188 }, { x: 214, y: 100 }];
  var SPACE_SPOTS = [{ x: 40, y: 182 }, { x: 102, y: 118 }, { x: 164, y: 176 }, { x: 212, y: 94 }];
  var PIPE_DX = 20;
  var SINK = 0.35, UNDER = 0.25, RISE = 0.35;

  function isSpaceIdx(i) { return i >= EARTH_COUNT; }
  function spot(i) {
    if (isSpaceIdx(i)) return SPACE_SPOTS[Math.min(i - EARTH_COUNT, SPACE_SPOTS.length - 1)];
    return EARTH_SPOTS[Math.min(i, EARTH_SPOTS.length - 1)];
  }
  function pipePos(i) { var s = spot(i); return { x: s.x + PIPE_DX, y: s.y - 4 }; }

  function box(ctx, color, x, y, w, h) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

  function drawSprite(ctx, name, x, y, fallbackColor, opts) {
    if (!G.sprites.draw(ctx, name, x, y, opts)) box(ctx, fallbackColor, x, y, 16, 16);
  }

  function drawConnector(ctx, x, y, space, t) {
    if (space) {
      var f = Math.floor(t * 4) % 2;
      if (G.sprites.draw(ctx, 'map.warppad', x, y, { frame: f })) return;
      box(ctx, '#000', x - 1, y - 1, 18, 18);
      box(ctx, '#30b8e8', x + 1, y + 1, 14, 14);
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
      this.sel = params.sel != null ? Math.min(params.sel, top) : (params.space ? Math.max(EARTH_COUNT, top) : top);
      if (params.justBeaten) {
        var from = G.levels.order.indexOf(String(params.justBeaten));
        if (from >= 0 && from < top) { this.sel = from; this.auto = top; this.wait = 0.8; }
        else { this.sel = from >= 0 ? from : top; this.auto = null; }
      } else this.auto = null;
      this.playMapMusic();
    },
    playMapMusic: function () {
      G.audio.playMusic(isSpaceIdx(this.sel) ? 'space' : 'map');
    },
    startMove: function (to) {
      var crossing = isSpaceIdx(this.sel) !== isSpaceIdx(to);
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
      var space = isSpaceIdx(this.sel);
      var order = G.levels.order;
      var startIdx = space ? EARTH_COUNT : 0;
      var endIdx = Math.min(order.length, startIdx + EARTH_COUNT);
      var i;

      if (space) {
        // Space backdrop with twinkling stars & nebula
        box(ctx, '#06081a', 0, 0, G.W, G.H);
        box(ctx, 'rgba(90, 50, 170, 0.2)', 0, 60, G.W, 80);
        box(ctx, 'rgba(40, 140, 220, 0.16)', 0, 140, G.W, 60);
        for (var si = 0; si < 52; si++) {
          var sx = (si * 47 + 13) % G.W;
          var sy = (si * 31 + 7) % 212;
          if (Math.sin(this.t * (2 + (si % 3)) + si) < -0.55) continue;
          box(ctx, si % 5 === 0 ? '#88e8ff' : si % 7 === 0 ? '#f8e880' : '#fcfcfc', sx, sy, si % 11 === 0 ? 2 : 1, si % 11 === 0 ? 2 : 1);
        }
        // tiny Earth in bottom-left to show where we came from
        ctx.fillStyle = '#2868e8';
        ctx.beginPath(); ctx.arc(24, 38, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#40b848';
        ctx.beginPath(); ctx.arc(21, 35, 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(28, 41, 4, 0, Math.PI * 2); ctx.fill();
        G.text(ctx, '< EARTH', 42, 34, '#a8e8ff', { shadow: '#000' });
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
        // Show the ready rocket shuttle to Space once level 5 is unlocked!
        if (G.game.isUnlocked('5')) {
          G.sprites.draw(ctx, 'map.rocket', 202, 26 + Math.round(Math.sin(this.t * 4) * 2), { frame: Math.floor(this.t * 8) % 2 });
          G.text(ctx, 'SPACE >', 196, 44, '#f8d830', { align: 'right', shadow: '#000' });
        }
      }

      // dotted paths between stops in the active world
      for (i = startIdx; i < endIdx - 1; i++) {
        var a = pipePos(i), b = pipePos(i + 1);
        var open = G.game.isUnlocked(order[i + 1]);
        for (var k = 1; k < 8; k++) {
          var px = Math.round(a.x + 8 + (b.x - a.x) * k / 8), py = Math.round(a.y + 8 + (b.y - a.y) * k / 8);
          box(ctx, space ? (open ? '#60e8ff' : '#304068') : (open ? '#e8c880' : '#608060'), px - 1, py - 1, 3, 3);
        }
      }

      // level spots in the active world
      for (i = startIdx; i < endIdx; i++) {
        var id = order[i], s = spot(i);
        var unlocked = G.game.isUnlocked(id), done = !!G.game.beaten[id];
        var isBossSpot = (i === 3 || i === 7);
        var iconName = 'map.level' + (i + 1);
        var iw = isBossSpot ? 32 : 16;
        ctx.save();
        if (!unlocked) ctx.globalAlpha = 0.45;
        if (!G.sprites.draw(ctx, iconName, s.x - iw / 2, s.y - iw / 2)) {
          box(ctx, '#000', s.x - 9, s.y - 9, 18, 18);
          box(ctx, unlocked ? (space ? '#4080e8' : '#d82020') : '#808080', s.x - 8, s.y - 8, 16, 16);
          G.text(ctx, String(i + 1), s.x, s.y - 3, '#fff', { align: 'center' });
        }
        ctx.restore();
        if (!unlocked && !isBossSpot) box(ctx, 'rgba(60,60,60,0.5)', s.x - 8, s.y - 8, 16, 16);
        if (done) G.text(ctx, '*', s.x, s.y - (isBossSpot ? 24 : 18), '#f8d830', { align: 'center', shadow: '#000' });
        drawConnector(ctx, pipePos(i).x, pipePos(i).y, space, this.t);
      }

      this.drawHero(ctx, space);

      // info panel
      var lvl = G.levels.get(order[this.sel]);
      box(ctx, 'rgba(0,0,0,0.65)', 0, 216, G.W, 24);
      G.text(ctx, (lvl ? lvl.name : 'LEVEL ' + (this.sel + 1)).toUpperCase(), 8, 222, space ? '#a8e8ff' : '#fff');
      G.text(ctx, String(G.game.hero).toUpperCase() + ' @x' + G.game.lives, G.W - 8, 222, '#fff', { align: 'right' });
    },
    drawHero: function (ctx, space) {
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
      if (m && y > -50 && !space) { ctx.beginPath(); ctx.rect(0, 0, G.W, hide); ctx.clip(); }
      var moving = !!m;
      if (!G.sprites.draw(ctx, name + (moving ? '.jump' : '.stand'), x, y)) {
        box(ctx, '#f8d830', x + 2, y + 2, 12, 14);
        box(ctx, '#f07818', x + 2, y, 12, 4);
        box(ctx, name === 'moin' ? '#20a020' : '#d82020', x + 2, y + 13, 12, 3);
      }
      ctx.restore();
      if (!m && Math.floor(this.t * 3) % 2 === 0 && this.auto == null) {
        G.text(ctx, G.input.touch ? 'JUMP' : 'ENTER', s.x, s.y - 30, space ? '#60f0ff' : '#fff', { align: 'center', shadow: '#000' });
      }
    }
  });
})();
