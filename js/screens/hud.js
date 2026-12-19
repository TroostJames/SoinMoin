/*
 * hud.js  (TASK E owns this file)
 * -------------------------------
 * HUD drawn on top of levels. Contract: G.hud = { draw(ctx, level) }.
 * Top-left: hero name + lives. Top-right: power-up icon. Level name at the start.
 */
(function () {
  'use strict';
  var NAME_SECONDS = 3;

  G.hud = {
    draw: function (ctx, level) {
      var g = G.game;
      var name = String(g.hero).toUpperCase();
      G.text(ctx, name, 8, 6, '#fff', { shadow: '#000' });
      // heart sprite if it exists, otherwise the '@' heart letter
      var x = 8 + G.font.width(name) + 8;
      if (G.sprites.draw(ctx, 'ui.heart', x, 6)) {
        G.text(ctx, 'x' + g.lives, x + 10, 6, '#fff', { shadow: '#000' });
        x += 10 + G.font.width('x' + g.lives) + 6;
      } else {
        G.text(ctx, '@x' + g.lives, x, 6, '#f85858', { shadow: '#000' });
        x += G.font.width('@x' + g.lives) + 6;
      }
      if (g.shield) {
        var pulse = Math.floor((level && level.time || 0) * 6) % 2 === 0;
        ctx.fillStyle = pulse ? '#38f0ff' : '#80ffff';
        ctx.fillRect(x, 6, 8, 8);
        ctx.fillStyle = '#005878';
        ctx.fillRect(x + 2, 8, 4, 4);
        ctx.fillStyle = '#fcfcfc';
        ctx.fillRect(x + 2, 8, 2, 2);
      }

      var p = g.power ? G.powerups.get(g.power) : null;
      var rx = G.W - 8;
      if (g.power) {
        if (!G.sprites.draw(ctx, 'mush.' + g.power, rx - 16, 2)) {
          ctx.fillStyle = '#fff'; ctx.fillRect(rx - 12, 6, 8, 8);
        }
        rx -= 20;
        G.text(ctx, p && p.name ? p.name : g.power.toUpperCase(), rx, 6, '#fff', { align: 'right', shadow: '#000' });
      } else if (g.big) {
        G.text(ctx, 'BIG', rx, 6, '#fff', { align: 'right', shadow: '#000' });
      }

      var t = level && level.time || 0;
      if (t < NAME_SECONDS && level && level.data && level.data.name) {
        G.text(ctx, level.data.name.toUpperCase(), G.W / 2, 40, '#f8d830',
          { align: 'center', scale: 2, shadow: '#000' });
      }
    }
  };
})();
