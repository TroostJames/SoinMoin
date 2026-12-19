/*
 * map.js  (TASK E owns this file)
 * -------------------------------
 * Overworld map (scene 'map'). Four level spots joined by green pipes.
 * Left/Right: the hero goes down the pipe next to the current spot and pops out of
 * the pipe at the next one. Enter/Space enters the level (if unlocked).
 * After beating a level the hero auto-walks (pipes!) to the next spot.
 */
(function () {
  'use strict';

  // Screen position (centre) of each level spot, in G.levels.order order.
  var SPOTS = [{ x: 36, y: 190 }, { x: 96, y: 128 }, { x: 160, y: 188 }, { x: 214, y: 100 }];
  var PIPE_DX = 20;                // pipe sits this far to the side of its spot
  var SINK = 0.35, UNDER = 0.25, RISE = 0.35;   // seconds of each pipe phase

  function spot(i) { return SPOTS[Math.min(i, SPOTS.length - 1)]; }
  // pipe on the "outgoing" side (right/up) of spot i is used for both directions
  function pipePos(i) { var s = spot(i); return { x: s.x + PIPE_DX, y: s.y - 4 }; }

  function box(ctx, color, x, y, w, h) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

  function drawSprite(ctx, name, x, y, fallbackColor, opts) {
    if (!G.sprites.draw(ctx, name, x, y, opts)) box(ctx, fallbackColor, x, y, 16, 16);
  }

  function drawPipe(ctx, x, y) {   // x,y = top-left of a 16x16 pipe piece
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
      this.mv = null;                       // current pipe trip { from, to, t }
      this.sel = top;
      if (params.justBeaten) {              // start on the beaten spot, then auto-walk on
        var from = G.levels.order.indexOf(String(params.justBeaten));
        if (from >= 0 && from < top) { this.sel = from; this.auto = top; this.wait = 0.8; }
        else this.auto = null;
      } else this.auto = null;
      G.audio.playMusic('map');
    },
    startMove: function (to) {
      this.mv = { from: this.sel, to: to, t: 0, sfx: false };
      G.audio.sfx('pipe');
    },
    update: function (dt) {
      this.t += dt;
      var n = G.levels.order.length;
      if (this.mv) {
        var m = this.mv;
        m.t += dt;
        if (!m.popped && m.t >= SINK + UNDER) { m.popped = true; G.audio.sfx('pipe'); }
        if (m.t >= SINK + UNDER + RISE) { this.sel = m.to; this.mv = null; }
        return;
      }
      if (this.auto !== null && this.auto !== undefined) {
        this.wait -= dt;
        if (this.wait <= 0) {
          if (this.sel < this.auto) this.startMove(this.sel + 1); else this.auto = null;
        }
        return;                              // no input during the auto walk
      }
      if (G.input.pressed('left') && this.sel > 0) this.startMove(this.sel - 1);
      else if (G.input.pressed('right') && this.sel < n - 1 && G.game.isUnlocked(G.levels.order[this.sel + 1])) this.startMove(this.sel + 1);
      else if (G.input.anyPressed()) { G.audio.sfx('confirm'); G.game.startLevel(G.levels.order[this.sel]); }
    },
    draw: function (ctx) {
      var order = G.levels.order, i;
      // grass everywhere (tiled sprite, or flat green)
      box(ctx, '#38a038', 0, 0, G.W, G.H);
      if (G.sprites.has('map.grass')) {
        for (var gy = 0; gy < G.H; gy += 16) for (var gx = 0; gx < G.W; gx += 16) G.sprites.draw(ctx, 'map.grass', gx, gy);
      }
      // a pond for decoration
      for (var wx = 0; wx < 3; wx++) drawSprite(ctx, 'map.water', 8 + wx * 16, 48 + (wx % 2) * 0, '#2878f8');
      drawSprite(ctx, 'map.tree', 150, 60, '#106010');
      drawSprite(ctx, 'map.tree', 120, 78, '#106010');
      drawSprite(ctx, 'map.rock', 24, 150, '#808080');

      G.text(ctx, 'SOIN & MOIN WORLD', G.W / 2, 10, '#fff', { align: 'center', shadow: '#000' });

      // dotted path from each spot's pipe to the next spot's pipe
      for (i = 0; i < order.length - 1; i++) {
        var a = pipePos(i), b = pipePos(i + 1);
        var open = G.game.isUnlocked(order[i + 1]);
        for (var k = 1; k < 8; k++) {
          var px = Math.round(a.x + 8 + (b.x - a.x) * k / 8), py = Math.round(a.y + 8 + (b.y - a.y) * k / 8);
          box(ctx, open ? '#e8c880' : '#608060', px - 1, py - 1, 3, 3);
        }
      }

      // level spots
      for (i = 0; i < order.length; i++) {
        var id = order[i], s = spot(i);
        var unlocked = G.game.isUnlocked(id), done = !!G.game.beaten[id];
        var isCastle = i === order.length - 1;
        var iconName = 'map.level' + (i + 1);
        var iw = isCastle ? 32 : 16;
        ctx.save();
        if (!unlocked) ctx.globalAlpha = 0.45;       // greyed out
        if (!G.sprites.draw(ctx, iconName, s.x - iw / 2, s.y - iw / 2)) {
          box(ctx, '#000', s.x - 9, s.y - 9, 18, 18);
          box(ctx, unlocked ? '#d82020' : '#808080', s.x - 8, s.y - 8, 16, 16);
          G.text(ctx, String(i + 1), s.x, s.y - 3, '#fff', { align: 'center' });
        }
        ctx.restore();
        if (!unlocked) box(ctx, 'rgba(60,60,60,0.5)', s.x - 8, s.y - 8, 16, 16);
        if (done) G.text(ctx, '*', s.x, s.y - 22, '#f8d830', { align: 'center', shadow: '#000' });
        drawPipe(ctx, pipePos(i).x, pipePos(i).y);
      }

      // hero (drawn before the pipe covers him? no: pipes already drawn, so clip instead)
      this.drawHero(ctx);

      // info panel
      var lvl = G.levels.get(order[this.sel]);
      box(ctx, 'rgba(0,0,0,0.6)', 0, 216, G.W, 24);
      G.text(ctx, (lvl ? lvl.name : 'LEVEL ' + (this.sel + 1)).toUpperCase(), 8, 222, '#fff');
      G.text(ctx, String(G.game.hero).toUpperCase() + ' @x' + G.game.lives, G.W - 8, 222, '#fff', { align: 'right' });
    },
    drawHero: function (ctx) {
      var name = G.game.hero, m = this.mv, x, y, hide = 0;
      var s = spot(this.sel), p = pipePos(this.sel);
      x = s.x - 8; y = s.y - 8 - 14 + Math.round(Math.sin(this.t * 6) * 0);   // standing on the spot
      if (m) {
        var from = pipePos(m.from), to = pipePos(m.to);
        if (m.t < SINK) { x = from.x; y = from.y - 16 + 16 * (m.t / SINK) ; hide = from.y; }
        else if (m.t < SINK + UNDER) { x = to.x; y = to.y; hide = to.y - 1000; y = -100; }
        else { var r = (m.t - SINK - UNDER) / RISE; x = to.x; y = to.y - 16 * r; hide = to.y; }
      }
      // clip so the part of the hero below the pipe top is not drawn
      ctx.save();
      if (m && y > -50) { ctx.beginPath(); ctx.rect(0, 0, G.W, hide); ctx.clip(); }
      var moving = !!m;
      if (!G.sprites.draw(ctx, name + (moving ? '.jump' : '.stand'), x, y)) {
        box(ctx, '#f8d830', x + 2, y + 2, 12, 14);
        box(ctx, '#f07818', x + 2, y, 12, 4);
        box(ctx, name === 'moin' ? '#20a020' : '#d82020', x + 2, y + 13, 12, 3);
      }
      ctx.restore();
      if (!m && Math.floor(this.t * 3) % 2 === 0 && this.auto == null) {
        G.text(ctx, G.input.touch ? 'JUMP' : 'ENTER', s.x, s.y - 30, '#fff', { align: 'center', shadow: '#000' });
      }
    }
  });
})();
