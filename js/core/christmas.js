/*
 * christmas.js
 * ------------
 * Festive Christmas Mode (ON/OFF toggle inside the Title screen Settings menu).
 * Persists { enabled } in localStorage ('soinmoin.xmas'). Defaults ON for Christmas Eve!
 *
 * Exposes:
 *   G.christmas.enabled
 *   G.christmas.setEnabled(on) / G.christmas.toggle()
 *   G.christmas.drawSantaHat(ctx, cx, topY, opts)   crisp pixel-art Santa hat
 *   G.christmas.drawLights(ctx, t, y, opts)         twinkling Christmas lights string
 *   G.christmas.drawSnow(ctx, t, opts)              multi-layer falling snowflakes
 *   G.christmas.drawTree(ctx, cx, baseY, t, opts)   decorated tree + wrapped presents
 *   G.christmas.drawOverlay(ctx, t, opts)           shared gentle snow + top lights overlay
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'soinmoin.xmas';
  var BULB_COLS = ['#ff2838', '#40ff78', '#ffe840', '#48c8ff', '#ff58c8'];

  function loadEnabled() {
    try {
      if (typeof localStorage === 'undefined') return true;
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return true; // Default ON for Christmas Eve cheer!
      var data = JSON.parse(raw);
      return data && typeof data.enabled === 'boolean' ? data.enabled : true;
    } catch (e) {
      return true;
    }
  }

  function saveEnabled(on) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled: !!on }));
    } catch (e) { /* ignore storage restrictions */ }
  }

  // Deterministic flake seeds so snow drifts smoothly without jitter or GC churn
  var FLAKES = [];
  for (var i = 0; i < 42; i++) {
    FLAKES.push({
      x: (i * 59 + 17) % 256,
      y: (i * 37 + 11) % 240,
      spd: 14 + (i % 5) * 6,
      drift: 6 + (i % 3) * 4,
      phase: i * 0.9,
      sz: (i % 6 === 0) ? 2 : 1,
      a: (i % 3 === 0) ? 0.95 : (i % 3 === 1) ? 0.72 : 0.48
    });
  }

  var xmas = {
    enabled: loadEnabled(),

    setEnabled: function (on) {
      this.enabled = !!on;
      saveEnabled(this.enabled);
      return this.enabled;
    },

    toggle: function () {
      this.enabled = !this.enabled;
      saveEnabled(this.enabled);
      return this.enabled;
    },

    // Crisp retro pixel-art Santa hat seated neatly on top of any character head!
    // cx = horizontal center of head, topY = top edge of head/sprite.
    drawSantaHat: function (ctx, cx, topY, opts) {
      if (!this.enabled) return;
      opts = opts || {};
      var sc = opts.scale || 1;
      var flip = opts.flipX ? -1 : 1;
      var x = Math.round(cx);
      var y = Math.round(topY + (opts.offsetY || 0));
      var bob = opts.t != null ? Math.round(Math.sin(opts.t * 5 + (opts.phase || 0)) * Math.max(0.5, sc * 0.35)) : 0;

      ctx.save();
      ctx.translate(x, y);
      if (flip < 0) ctx.scale(-1, 1);

      var u = Math.max(0.65, sc);
      function r(col, rx, ry, rw, rh) {
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(rx * u), Math.round(ry * u), Math.max(1, Math.round(rw * u)), Math.max(1, Math.round(rh * u)));
      }

      // Black outline backing for crisp visibility on any sky/background
      r('#000000', -6.5, -2.5, 13, 3.5);
      r('#000000', -5.5, -5.5, 10, 3.5);
      r('#000000', -4, -7.5, 7, 3);
      r('#000000', 2, -6.5, 5, 3);

      // Classic bright red Santa cap body curving slightly backward
      r('#a81018', -4.5, -4.5, 8.5, 2.5);
      r('#e02028', -4.5, -5.0, 8, 2.5);
      r('#e02028', -3.2, -6.8, 5.8, 2.4);
      r('#ff4850', -2.8, -6.2, 2.8, 1.4); // sunny cloth highlight
      // Drooping tip trailing to the side
      r('#e02028', 2.2, -5.6, 3.4, 2.0);
      r('#a81018', 2.8, -4.6, 2.6, 1.2);

      // Fluffy white fur brim across forehead
      r('#dcdce8', -5.8, -1.2, 11.6, 1.8);
      r('#fcfcfc', -5.6, -2.0, 11.2, 1.8);

      // Bouncing white fur pom-pom!
      var py = -4.2 + bob * 0.25;
      r('#000000', 4.6, py - 1.2, 3.2, 3.2);
      r('#fcfcfc', 5.1, py - 0.7, 2.2, 2.2);

      ctx.restore();
    },

    // Twinkling Christmas string lights across the width of the screen
    drawLights: function (ctx, t, y, opts) {
      if (!this.enabled) return;
      opts = opts || {};
      var W = opts.w || G.W || 256;
      var x0 = opts.x0 || 0;
      var spacing = opts.spacing || 18;
      var ly = Math.round(y == null ? 2 : y);
      var phase = Math.floor((t || 0) * 3.5);

      ctx.save();
      // Dark pine-green hanging wire with gentle festoon dips
      ctx.strokeStyle = '#184020';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var wx = x0; wx <= x0 + W; wx += 4) {
        var sag = Math.abs(Math.sin(((wx - x0) / spacing) * Math.PI)) * 2.5;
        if (wx === x0) ctx.moveTo(wx, ly + sag);
        else ctx.lineTo(wx, ly + sag);
      }
      ctx.stroke();

      // Glowing colored bulbs
      for (var i = 0, bx = x0 + 8; bx < x0 + W - 4; i++, bx += spacing) {
        var by = ly + 3;
        var col = BULB_COLS[(i + phase) % BULB_COLS.length];
        var lit = ((i + phase) % 2 === 0);
        // Tiny dark socket
        ctx.fillStyle = '#182018';
        ctx.fillRect(bx - 1, by - 2, 2, 2);
        // Warm glow halo
        if (lit) {
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.28;
          ctx.fillRect(bx - 3, by - 1, 6, 6);
          ctx.globalAlpha = 1;
        }
        // Bulb body
        ctx.fillStyle = lit ? col : '#485058';
        ctx.fillRect(bx - 1, by, 3, 3);
        if (lit) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(bx - 1, by, 1, 1);
        }
      }
      ctx.restore();
    },

    // Gentle multi-layer falling snow across the viewport
    drawSnow: function (ctx, t, opts) {
      if (!this.enabled) return;
      opts = opts || {};
      var W = G.W || 256, H = G.H || 240;
      var count = Math.min(FLAKES.length, opts.count || 32);
      var time = t || 0;
      var alphaMul = opts.alpha == null ? 1 : opts.alpha;

      ctx.save();
      ctx.fillStyle = '#fcfcfc';
      for (var i = 0; i < count; i++) {
        var f = FLAKES[i];
        var fy = (f.y + time * f.spd) % (H + 6) - 3;
        var fx = (f.x + Math.sin(time * 1.1 + f.phase) * f.drift + time * 4) % (W + 8);
        if (fx < 0) fx += W + 8;
        ctx.globalAlpha = f.a * alphaMul;
        ctx.fillRect(Math.round(fx - 4), Math.round(fy), f.sz, f.sz);
      }
      ctx.restore();
    },

    // Decorated retro pixel Christmas tree with glowing star topper & wrapped presents!
    drawTree: function (ctx, cx, baseY, t, opts) {
      if (!this.enabled) return;
      opts = opts || {};
      var x = Math.round(cx);
      var y = Math.round(baseY);
      var tw = Math.floor((t || 0) * 4);

      ctx.save();
      // Trunk
      ctx.fillStyle = '#000';
      ctx.fillRect(x - 4, y - 8, 8, 8);
      ctx.fillStyle = '#784018';
      ctx.fillRect(x - 3, y - 7, 6, 7);

      // 3 lush green pine tiers
      var tiers = [
        { w: 30, h: 12, oy: -8 },
        { w: 22, h: 11, oy: -18 },
        { w: 14, h: 10, oy: -27 }
      ];
      for (var ti = 0; ti < tiers.length; ti++) {
        var tr = tiers[ti];
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.moveTo(x, y + tr.oy - tr.h - 1);
        ctx.lineTo(x - tr.w / 2 - 1, y + tr.oy + 1);
        ctx.lineTo(x + tr.w / 2 + 1, y + tr.oy + 1);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = ti === 0 ? '#186828' : ti === 1 ? '#208834' : '#28a840';
        ctx.beginPath();
        ctx.moveTo(x, y + tr.oy - tr.h);
        ctx.lineTo(x - tr.w / 2, y + tr.oy);
        ctx.lineTo(x + tr.w / 2, y + tr.oy);
        ctx.closePath();
        ctx.fill();

        // Tiny snow dusting on branch tips
        ctx.fillStyle = '#fcfcfc';
        ctx.fillRect(Math.round(x - tr.w / 2 + 2), Math.round(y + tr.oy - 2), 4, 2);
        ctx.fillRect(Math.round(x + tr.w / 2 - 6), Math.round(y + tr.oy - 2), 4, 2);
      }

      // Twinkling colorful ornaments
      var orns = [
        { ox: -7, oy: -12 }, { ox: 6, oy: -11 }, { ox: 0, oy: -14 },
        { ox: -4, oy: -21 }, { ox: 5, oy: -20 }, { ox: 0, oy: -29 }
      ];
      for (var oi = 0; oi < orns.length; oi++) {
        var o = orns[oi];
        ctx.fillStyle = BULB_COLS[(oi + tw) % BULB_COLS.length];
        ctx.fillRect(x + o.ox - 1, y + o.oy - 1, 2, 2);
      }

      // Glowing golden star topper
      var stCol = tw % 2 === 0 ? '#ffe840' : '#fff9b0';
      ctx.fillStyle = 'rgba(255, 232, 64, 0.35)';
      ctx.fillRect(x - 5, y - 44, 10, 10);
      ctx.fillStyle = stCol;
      ctx.fillRect(x - 1, y - 42, 2, 6);
      ctx.fillRect(x - 3, y - 40, 6, 2);

      // Two cute wrapped presents at the base!
      // Red gift with gold ribbon
      ctx.fillStyle = '#000'; ctx.fillRect(x - 14, y - 8, 9, 8);
      ctx.fillStyle = '#e02028'; ctx.fillRect(x - 13, y - 7, 7, 6);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(x - 10, y - 7, 1, 6); ctx.fillRect(x - 13, y - 4, 7, 1);
      // Blue gift with white ribbon
      ctx.fillStyle = '#000'; ctx.fillRect(x + 5, y - 7, 8, 7);
      ctx.fillStyle = '#2888f0'; ctx.fillRect(x + 6, y - 6, 6, 5);
      ctx.fillStyle = '#fcfcfc'; ctx.fillRect(x + 8, y - 6, 2, 5); ctx.fillRect(x + 6, y - 4, 6, 1);

      ctx.restore();
    },

    // Combined screen-edge festive overlay (snow + lights) for gameplay & menus
    drawOverlay: function (ctx, t, opts) {
      if (!this.enabled) return;
      opts = opts || {};
      this.drawSnow(ctx, t, { count: opts.snowCount || 28, alpha: opts.alpha == null ? 0.85 : opts.alpha });
      if (opts.lights !== false) {
        this.drawLights(ctx, t, opts.lightsY == null ? 0 : opts.lightsY, { spacing: opts.spacing || 20 });
      }
    }
  };

  G.christmas = xmas;
})();
