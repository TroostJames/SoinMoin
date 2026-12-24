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
    _slots: [],

    handleTap: function (px, py) {
      var slots = this._slots;
      if (!slots || !slots.length) return false;
      for (var i = 0; i < slots.length; i++) {
        var s = slots[i];
        if (px >= s.x - 2 && px <= s.x + s.w + 2 && py >= s.y - 2 && py <= s.y + s.h + 2) {
          if (G.game && G.game.selectPower) G.game.selectPower(s.kind);
          return true;
        }
      }
      return false;
    },

    draw: function (ctx, level) {
      var g = G.game;
      var name = String(g.hero).toUpperCase();
      G.text(ctx, name, 6, 5, '#fff', { shadow: '#000' });
      var x = 6 + G.font.width(name) + 6;
      if (G.sprites.draw(ctx, 'ui.heart', x, 5)) {
        G.text(ctx, 'x' + g.lives, x + 9, 5, '#fff', { shadow: '#000' });
        x += 9 + G.font.width('x' + g.lives) + 6;
      } else {
        G.text(ctx, '@x' + g.lives, x, 5, '#f85858', { shadow: '#000' });
        x += G.font.width('@x' + g.lives) + 6;
      }

      // Coin counter (100 coins = 1-UP)
      var cStr = 'x' + (g.coins || 0);
      if (G.sprites.draw(ctx, 'ui.coin', x, 5)) {
        G.text(ctx, cStr, x + 9, 5, '#ffe840', { shadow: '#000' });
        x += 9 + G.font.width(cStr) + 6;
      } else {
        G.text(ctx, 'O' + cStr, x, 5, '#ffe840', { shadow: '#000' });
        x += G.font.width('O' + cStr) + 6;
      }

      if (g.shield) {
        var pulse = Math.floor((level && level.time || 0) * 6) % 2 === 0;
        ctx.fillStyle = pulse ? '#38f0ff' : '#80ffff';
        ctx.fillRect(x, 5, 8, 8);
        ctx.fillStyle = '#005878';
        ctx.fillRect(x + 2, 7, 4, 4);
        ctx.fillStyle = '#fcfcfc';
        ctx.fillRect(x + 2, 7, 2, 2);
      }

      var p = g.power ? G.powerups.get(g.power) : null;
      var rx = G.W - 6;
      var cloneCnt = Math.max(0, Math.min(3, g.cloneCount || 0));
      var isClonePow = g.power === 'double' || g.power === 'triple' || g.power === 'quadruple';
      if (g.power) {
        if (!G.sprites.draw(ctx, 'mush.' + g.power, rx - 16, 1)) {
          ctx.fillStyle = '#fff'; ctx.fillRect(rx - 12, 5, 8, 8);
        }
        rx -= 19;
        var pLabel = p && p.name ? p.name : g.power.toUpperCase();
        if (cloneCnt > 0 && !isClonePow) pLabel += ' x' + (cloneCnt + 1);
        G.text(ctx, pLabel, rx, 5, '#fff', { align: 'right', shadow: '#000' });
      } else if (g.big) {
        G.text(ctx, 'BIG', rx, 5, '#fff', { align: 'right', shadow: '#000' });
      }

      // Top Power-Up Selector Bar (tap/click any icon or press Q/E/Tab/Shift)
      var inv = Array.isArray(g.inventory) ? g.inventory : [];
      this._slots = [];
      if (inv.length > 0) {
        var gap = inv.length > 12 ? 1 : 2;
        var slotW = Math.min(18, Math.floor((G.W - 8 - (inv.length - 1) * gap) / inv.length));
        var slotH = slotW;
        var pitch = slotW + gap;
        var totalW = inv.length * pitch - gap;
        var startX = Math.max(4, Math.round((G.W - totalW) / 2));
        var barY = 17;
        var blink = Math.floor((level && level.time || 0) * 8) % 2 === 0;

        for (var i = 0; i < inv.length; i++) {
          var kind = inv[i];
          var sx = startX + i * pitch;
          var cloneActive = (cloneCnt === 1 && kind === 'double') || (cloneCnt === 2 && kind === 'triple') || (cloneCnt === 3 && kind === 'quadruple');
          var active = (g.power === kind) || cloneActive;
          var sy = active ? barY - 1 : barY;
          this._slots.push({ kind: kind, x: sx, y: sy, w: slotW, h: slotH });

          ctx.fillStyle = active ? (blink ? '#ffe840' : '#fcfcfc') : '#506088';
          ctx.fillRect(sx, sy, slotW, slotH);
          ctx.fillStyle = active ? '#281858' : 'rgba(12, 16, 36, 0.78)';
          ctx.fillRect(sx + 1, sy + 1, slotW - 2, slotH - 2);

          if (!G.sprites.draw(ctx, 'mush.' + kind, sx + 1, sy + 1, slotW < 18 ? { scale: (slotW - 2) / 16 } : undefined)) {
            ctx.fillStyle = active ? '#ffe840' : '#c0c8e0';
            ctx.fillRect(sx + 4, sy + 4, Math.max(4, slotW - 8), Math.max(4, slotH - 8));
          }
        }
      }

      var t = level && level.time || 0;
      if (t < NAME_SECONDS && level && level.data && level.data.name) {
        G.text(ctx, level.data.name.toUpperCase(), G.W / 2, inv.length > 0 ? 44 : 38, '#f8d830',
          { align: 'center', scale: 2, shadow: '#000' });
      }
    }
  };
})();
