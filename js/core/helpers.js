/*
 * helpers.js
 * ----------
 * Autonomous AI Helper Squad (1 to 4 helpers) toggled on the Title screen.
 * Persists { enabled, count } in localStorage ('soinmoin.helpers').
 * Active everywhere: all 23 campaign levels + 5 secret worlds, Mod Sandbox,
 * Boss Arena, Crazy Land, and Mini Games.
 *
 * Helpers are invincible, never trigger level endings, and smoothly jet-warp
 * back beside the hero if they fall into a pit or drift off-screen.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'soinmoin.helpers';
  var COLORS = ['#40f0ff', '#40ff90', '#ff48b8', '#ffe840'];
  var TAGS = ['H1', 'H2', 'H3', 'H4'];
  var SHOT_WEAPONS = ['fire', 'laser', 'megaflower', 'iceflower', 'cloud', 'destroyer'];

  function loadState() {
    try {
      if (typeof localStorage === 'undefined') return { enabled: false, count: 1 };
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { enabled: false, count: 1 };
      var data = JSON.parse(raw);
      return {
        enabled: !!data.enabled,
        count: Math.max(1, Math.min(4, parseInt(data.count, 10) || 1))
      };
    } catch (e) {
      return { enabled: false, count: 1 };
    }
  }

  function saveState(enabled, count) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        enabled: !!enabled,
        count: Math.max(1, Math.min(4, count | 0))
      }));
    } catch (e) { /* ignore storage restrictions */ }
  }

  function distSq(ax, ay, bx, by) {
    var dx = ax - bx, dy = ay - by;
    return dx * dx + dy * dy;
  }

  function rectOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function rectHitsSolid(map, x, y, w, h) {
    if (!map || !map.isSolid) return false;
    var T = (G.TILE || 16);
    var x0 = Math.floor(x / T), x1 = Math.floor((x + w - 0.01) / T);
    var y0 = Math.floor(y / T), y1 = Math.floor((y + h - 0.01) / T);
    for (var ty = y0; ty <= y1; ty++) {
      for (var tx = x0; tx <= x1; tx++) {
        if (map.isSolid(tx, ty)) return true;
      }
    }
    return false;
  }

  var initial = loadState();

  var helpers = {
    enabled: initial.enabled,
    count: initial.count,
    colors: COLORS,
    tags: TAGS,

    activeCount: function () {
      return this.enabled ? Math.max(1, Math.min(4, this.count | 0)) : 0;
    },

    setEnabled: function (on) {
      this.enabled = !!on;
      saveState(this.enabled, this.count);
      return this.enabled;
    },

    toggle: function () {
      this.enabled = !this.enabled;
      saveState(this.enabled, this.count);
      return this.enabled;
    },

    setCount: function (n) {
      var v = Math.max(1, Math.min(4, parseInt(n, 10) || 1));
      this.count = v;
      saveState(this.enabled, this.count);
      return this.count;
    },

    stepCount: function (delta) {
      return this.setCount(this.count + delta);
    },

    // ---- Title screen top-right compact widget (x: 175..252, y: 3..17) ----
    handleTitleTap: function (px, py) {
      if (py < 1 || py > 20) return false;
      if (!this.enabled) {
        if (px >= 200 && px <= 255) {
          this.toggle();
          if (G.audio && G.audio.unlock) G.audio.unlock();
          if (G.audio && G.audio.sfx) G.audio.sfx('powerup');
          return true;
        }
        return false;
      }
      // ON state: [AI:ON] 175..211, [-] 212..224, [N] 225..238, [+] 239..252
      if (px >= 172 && px <= 211) {
        this.toggle();
        if (G.audio && G.audio.unlock) G.audio.unlock();
        if (G.audio && G.audio.sfx) G.audio.sfx('select');
        return true;
      }
      if (px >= 212 && px <= 224) {
        this.stepCount(-1);
        if (G.audio && G.audio.unlock) G.audio.unlock();
        if (G.audio && G.audio.sfx) G.audio.sfx('select');
        return true;
      }
      if (px >= 225 && px <= 238) {
        this.setCount((this.count % 4) + 1);
        if (G.audio && G.audio.unlock) G.audio.unlock();
        if (G.audio && G.audio.sfx) G.audio.sfx('select');
        return true;
      }
      if (px >= 239 && px <= 255) {
        this.stepCount(1);
        if (G.audio && G.audio.unlock) G.audio.unlock();
        if (G.audio && G.audio.sfx) G.audio.sfx('powerup');
        return true;
      }
      return false;
    },

    drawTitleWidget: function (ctx, t) {
      if (!this.enabled) {
        ctx.fillStyle = '#000';
        ctx.fillRect(203, 2, 50, 15);
        ctx.fillStyle = '#606880';
        ctx.fillRect(204, 3, 48, 13);
        ctx.fillStyle = '#181c30';
        ctx.fillRect(205, 4, 46, 11);
        G.text(ctx, 'AI:OFF', 228, 6, '#c0c8dc', { align: 'center', shadow: '#000' });
        return;
      }
      var col = COLORS[(this.count - 1) % COLORS.length];
      var pulse = Math.floor(t * 6) % 2 === 0 ? col : '#fff';
      // Main toggle pill
      ctx.fillStyle = '#000';
      ctx.fillRect(174, 2, 79, 15);
      ctx.fillStyle = pulse;
      ctx.fillRect(175, 3, 36, 13);
      ctx.fillStyle = '#0e282c';
      ctx.fillRect(176, 4, 34, 11);
      G.text(ctx, 'AI:ON', 193, 6, '#fff', { align: 'center', shadow: '#000' });

      // [-] button
      ctx.fillStyle = '#384868';
      ctx.fillRect(212, 3, 12, 13);
      ctx.fillStyle = '#141c30';
      ctx.fillRect(213, 4, 10, 11);
      G.text(ctx, '-', 218, 6, '#fff', { align: 'center', shadow: '#000' });

      // Count display
      ctx.fillStyle = col;
      ctx.fillRect(225, 3, 13, 13);
      ctx.fillStyle = '#101428';
      ctx.fillRect(226, 4, 11, 11);
      G.text(ctx, String(this.count), 231, 6, col, { align: 'center', shadow: '#000' });

      // [+] button
      ctx.fillStyle = '#384868';
      ctx.fillRect(239, 3, 13, 13);
      ctx.fillStyle = '#141c30';
      ctx.fillRect(240, 4, 11, 11);
      G.text(ctx, '+', 245, 6, '#fff', { align: 'center', shadow: '#000' });
    },

    // ---- Shared colorful helper buddy drawing ----
    drawBuddy: function (ctx, x, y, idx, opts) {
      opts = opts || {};
      var col = COLORS[idx % COLORS.length];
      var w = opts.w || 12;
      var h = opts.h || 15;
      var rx = Math.round(x);
      var ry = Math.round(y);
      var t = opts.t || 0;
      var bob = opts.hover ? Math.round(Math.sin(t * 7 + idx * 1.7) * 2) : 0;
      var dy = ry + bob;

      // Soft colored aura ring (rainbow pulse when helper has Star power!)
      ctx.save();
      if (opts.starT > 0) {
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = COLORS[Math.floor(t * 14 + idx) % COLORS.length];
        ctx.beginPath();
        ctx.arc(rx + w / 2, dy + h / 2, Math.max(w, h) * 0.78, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.28 + Math.sin(t * 8 + idx) * 0.08;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(rx + w / 2, dy + h / 2, Math.max(w, h) * 0.68, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Tiny winged jetpack sparks when flying/returning
      if (opts.jet || opts.hover) {
        ctx.fillStyle = Math.floor(t * 20 + idx) % 2 ? col : '#fff';
        ctx.fillRect(rx + w / 2 - 2, dy + h - 1, 4, 3);
      }

      var hero = (G.game && G.game.hero) || 'soin';
      var buddyName = idx % 2 === 0 ? hero : (hero === 'soin' ? 'moin' : 'soin');
      var pose = opts.slashT > 0 ? '.swing' : (opts.pose || '.stand');
      var fullName = buddyName + pose;
      var sc = opts.scale || 1;
      var sz = (G.sprites && G.sprites.size) ? G.sprites.size(fullName) : null;
      var sx = sz ? Math.round(x + w / 2 - (sz.w * sc) / 2) : rx;
      var sy = sz ? Math.round(y + h - sz.h * sc) + bob : dy;
      var drawn = G.sprites && G.sprites.draw && G.sprites.draw(ctx, fullName, sx, sy, {
        flipX: !!opts.flipX,
        frame: Math.floor(t * 9 + idx) % 2,
        scale: sc
      });
      if (!drawn) {
        ctx.fillStyle = col;
        ctx.fillRect(rx, dy, w, h);
        ctx.fillStyle = '#000';
        ctx.fillRect(rx + 2, dy + 4, 2, 2);
        ctx.fillRect(rx + w - 4, dy + 4, 2, 2);
      }

      // Colored sword slash arc
      if (opts.slashT > 0) {
        var dir = opts.flipX ? -1 : 1;
        var slx = dir > 0 ? rx + w : rx - 14;
        if (!(G.sprites && G.sprites.draw && G.sprites.draw(ctx, 'fx.sword', slx, dy + 1, { flipX: !!opts.flipX }))) {
          ctx.fillStyle = col;
          ctx.fillRect(slx, dy + 4, 14, 4);
        }
      }

      var topHatY = sz ? sy : dy;
      var xmasHat = G.christmas && G.christmas.enabled;
      if (xmasHat) {
        G.christmas.drawSantaHat(ctx, rx + w / 2, topHatY + 1, {
          scale: Math.max(0.85, sc * 0.9),
          flipX: !!opts.flipX,
          t: t,
          phase: idx * 1.1
        });
      }

      // Tiny color badge diamond above helper
      if (!opts.noTag) {
        var cx = rx + Math.round(w / 2);
        var topY = topHatY - (xmasHat ? 7 : 0);
        ctx.fillStyle = '#000';
        ctx.fillRect(cx - 2, topY - 6, 4, 4);
        ctx.fillStyle = col;
        ctx.fillRect(cx - 1, topY - 5, 2, 2);
      }
    },

    // =========================================================================
    // CAMPAIGN LEVELS & SECRET WORLDS AI
    // =========================================================================
    createLevelHelper: function (idx, player) {
      var offX = (idx % 2 === 0 ? -1 : 1) * (18 + Math.floor(idx / 2) * 14);
      var base = G.Entity ? new G.Entity({ type: 'helper' }) : {};
      base.type = 'helper';
      base.isHelper = true;
      base.isClone = true; // silences overlapping player shot SFX in G.shots.fire
      base.idx = idx;
      base.color = COLORS[idx % COLORS.length];
      base.x = player ? player.x + offX : 32 + idx * 14;
      base.y = player ? player.y - (idx % 2) * 4 : 64;
      base.w = 12;
      base.h = 15;
      base.vx = 0;
      base.vy = 0;
      base.facing = player ? (player.facing || 1) : 1;
      base.onGround = false;
      base.gravity = (G.CONFIG && G.CONFIG.GRAVITY) || 720;
      base.solid = true;
      base.alive = true;
      base.age = idx * 0.4;
      base.slashT = 0;
      base.slashCd = 0;
      base.shotCd = 0.25 + idx * 0.14;
      base.jumpCd = 0;
      base.jetFx = 0;
      base.bubbleCd = 0.4 + idx * 0.2;
      base.power = null;
      base.speedT = 0;
      base.starT = 0;
      base.wanderOff = offX * 1.6;
      base.wanderT = 0.6 + idx * 0.55;
      base.hopT = 1.4 + idx * 0.45;
      base.z = 8;
      base.onHeadBump = function (tx, ty) {
        if (G.level && G.level.bumpTile) G.level.bumpTile(tx, ty, this);
      };
      // Place safely above player feet and never inside a solid tile
      if (player) {
        base.y = player.y + (player.h || 15) - base.h;
        var map = G.level && G.level.map;
        if (rectHitsSolid(map, base.x, base.y, base.w, base.h)) {
          base.x = player.x;
          base.y = player.y + (player.h || 15) - base.h;
        }
      }
      return base;
    },

    pickWeapon: function () {
      var pw = G.game && G.game.power;
      if (pw && SHOT_WEAPONS.indexOf(pw) >= 0) return pw;
      return 'laser';
    },

    spawnSparkle: function (level, x, y, color) {
      if (!level || !level.spawn) return;
      for (var i = 0; i < 4; i++) {
        var a = (i / 4) * Math.PI * 2 + Math.random() * 0.6;
        level.spawn('debris', {
          x: x, y: y,
          vx: Math.cos(a) * 65,
          vy: Math.sin(a) * 55 - 40
        });
      }
      if (color) {
        level.spawn('popup', { x: x, y: y - 6, text: '*', color: color, life: 0.28, vy: -22 });
      }
    },

    updateLevelHelpers: function (level, dt) {
      if (!level || !level.player) return;
      var want = this.activeCount();
      if (!level.helpers) level.helpers = [];
      var p = level.player;

      while (level.helpers.length < want) {
        var nh = this.createLevelHelper(level.helpers.length, p);
        level.helpers.push(nh);
        this.spawnSparkle(level, nh.cx || (nh.x + 6), nh.cy || (nh.y + 7), nh.color);
      }
      if (level.helpers.length > want) {
        level.helpers.length = want;
      }
      if (want === 0) return;

      var underwater = level.theme === 'underwater';
      var ents = level.entities || [];
      var map = level.map;
      var weapon = this.pickWeapon();

      // Pre-gather visible candidate lists once per frame
      var T = G.TILE || 16;
      var powerups = [], enemies = [], coins = [], blocks = [];
      for (var i = 0; i < ents.length; i++) {
        var e = ents[i];
        if (!e || e.remove) continue;
        if (e.type === 'mushroom' && (e.rising || 0) <= 0) {
          if (distSq(e.x, e.y, p.x, p.y) < 205 * 205) powerups.push(e);
        } else if (e.isEnemy && e.alive && !e.indestructible) {
          if (distSq(e.x, e.y, p.x, p.y) < 185 * 185) enemies.push(e);
        } else if (e.type === 'coin' && !e.pop) {
          if (distSq(e.x, e.y, p.x, p.y) < 175 * 175) coins.push(e);
        }
      }
      if (map && map.def) {
        var bx0 = Math.max(0, Math.floor((p.x - 165) / T));
        var bx1 = Math.min(map.w - 1, Math.floor((p.x + 195) / T));
        var by0 = Math.max(1, Math.floor((p.y - 110) / T));
        var by1 = Math.min(map.h - 2, Math.floor((p.y + 40) / T));
        for (var bty = by0; bty <= by1; bty++) {
          for (var btx = bx0; btx <= bx1; btx++) {
            var bd = map.def(btx, bty);
            if (bd && bd.item && !map.isSolid(btx, bty + 1)) {
              blocks.push({ tx: btx, ty: bty, x: btx * T + 2, y: (bty + 1) * T + 2, w: 12, h: 12 });
            }
          }
        }
      }

      for (var hi = 0; hi < level.helpers.length; hi++) {
        var h = level.helpers[hi];
        h.age += dt;
        if (h.slashT > 0) h.slashT -= dt;
        if (h.slashCd > 0) h.slashCd -= dt;
        if (h.shotCd > 0) h.shotCd -= dt;
        if (h.jumpCd > 0) h.jumpCd -= dt;
        if (h.jetFx > 0) h.jetFx -= dt;
        if (h.speedT > 0) h.speedT -= dt;
        if (h.starT > 0) h.starT -= dt;
        h.wanderT -= dt;
        h.hopT -= dt;
        if (h.wanderT <= 0) {
          h.wanderT = 1.4 + Math.random() * 1.8;
          // Roam freely ahead & around the player so helpers genuinely search around
          var bias = (p.facing || 1) * 18;
          h.wanderOff = bias + (Math.random() * 2 - 1) * 96;
        }

        // Safe escort offset beside/around player
        var side = hi % 2 === 0 ? -1 : 1;
        var rank = Math.floor(hi / 2);
        var formX = p.x + side * (18 + rank * 14);
        var roamX = Math.max(4, Math.min((map ? map.pxW - h.w - 4 : 9999), p.x + h.wanderOff));
        var formY = p.y - (rank * 4);

        // Jet-return immediately if helper falls in a pit or drifts too far
        var farX = Math.abs(h.x - p.x) > 168;
        var farY = Math.abs(h.y - p.y) > 130;
        var inPit = map && (h.y > map.pxH - 6 || h.y < -48);
        if (farX || farY || inPit || !map) {
          var rx = Math.max(4, Math.min((map ? map.pxW - h.w - 4 : 9999), formX));
          var ry = Math.max(8, p.y + (p.h || 15) - h.h);
          if (rectHitsSolid(map, rx, ry, h.w, h.h)) {
            rx = p.x;
            ry = Math.max(8, p.y + (p.h || 15) - h.h);
          }
          h.x = rx;
          h.y = ry;
          h.vx = 0;
          h.vy = 0;
          h.jetFx = 0.45;
          continue;
        }

        // Priority target selection: free power-ups > ? blocks > enemies > coins > roaming search
        var target = null, tKind = 'roam';
        var bestScore = Infinity;

        for (var pi = 0; pi < powerups.length; pi++) {
          var pu = powerups[pi];
          if (pu.remove) continue;
          var pd = distSq(h.x, h.y, pu.x, pu.y);
          if (pd < bestScore) { bestScore = pd; target = pu; tKind = 'powerup'; }
        }
        if (!target && blocks.length > 0) {
          for (var bli = 0; bli < blocks.length; bli++) {
            var bl = blocks[bli];
            var bld = distSq(h.x, h.y, bl.x, bl.y) + ((bli % want === hi) ? 0 : 1100);
            if (bld < bestScore) { bestScore = bld; target = bl; tKind = 'block'; }
          }
        }
        if (!target) {
          for (var ei = 0; ei < enemies.length; ei++) {
            var en = enemies[ei];
            if (!en.alive || en.remove) continue;
            var ed = distSq(h.x, h.y, en.x, en.y) + ((ei % want === hi) ? 0 : 900);
            if (ed < bestScore) { bestScore = ed; target = en; tKind = 'enemy'; }
          }
        }
        if (!target) {
          for (var ci = 0; ci < coins.length; ci++) {
            var cn = coins[ci];
            if (cn.remove) continue;
            var cd = distSq(h.x, h.y, cn.x, cn.y) + ((ci % want === hi) ? 0 : 700);
            if (cd < bestScore) { bestScore = cd; target = cn; tKind = 'coin'; }
          }
        }

        var tx = target ? (target.x + (target.w || 12) / 2 - h.w / 2) : roamX;
        var ty = target ? (target.y + (target.h || 12) / 2 - h.h / 2) : formY;
        var dx = tx - h.x;
        var dy = ty - h.y;

        if (tKind === 'enemy' && target) {
          h.facing = (target.cx != null ? target.cx : target.x) >= (h.x + h.w / 2) ? 1 : -1;
          if (Math.abs(dx) > 42 && Math.abs(dy) < 28) {
            tx = target.x - h.facing * 26;
            dx = tx - h.x;
          }
        } else if (Math.abs(dx) > 3) {
          h.facing = dx >= 0 ? 1 : -1;
        } else {
          h.facing = p.facing || 1;
        }

        // Physics & navigation (underwater swim vs agile explorer + jetpack assist)
        var spdMul = h.speedT > 0 ? 1.32 : 1.0;
        var maxSpd = ((tKind === 'roam') ? 116 : 148) * spdMul;
        var accel = underwater ? 360 : 620;
        var desiredVx = Math.abs(dx) > 5 ? Math.max(-maxSpd, Math.min(maxSpd, dx * 5.2)) : 0;
        if (desiredVx > h.vx) h.vx = Math.min(desiredVx, h.vx + accel * dt);
        else h.vx = Math.max(desiredVx, h.vx - accel * dt);

        if (underwater) {
          h.gravity = 120;
          var bobY = tKind === 'roam' ? Math.sin(h.age * 2.5 + hi) * 18 : 0;
          var desiredVy = Math.max(-105, Math.min(105, (dy + bobY) * 3.8));
          h.vy += (desiredVy - h.vy) * Math.min(1, dt * 6);
          h.bubbleCd -= dt;
          if (h.bubbleCd <= 0 && level.spawn) {
            h.bubbleCd = 0.75 + Math.random() * 0.8;
            level.spawn('swimbubble', { x: h.x + h.w / 2, y: h.y });
          }
          // Underwater head-bump check for ? blocks
          if (tKind === 'block' && target && Math.abs(dx) < 10 && Math.abs(h.y - (target.ty + 1) * T) < 12) {
            level.bumpTile(target.tx, target.ty, h);
            target = null;
          }
        } else {
          h.gravity = (level.data && level.data.gravityScale) ? Math.round(720 * level.data.gravityScale) : 720;
          var underBlock = tKind === 'block' && target && Math.abs(dx) < 10 && h.y > (target.ty + 1) * T - 2;
          var curiousHop = tKind === 'roam' && h.onGround && h.hopT <= 0;
          if (curiousHop) h.hopT = 1.6 + Math.random() * 2.0;
          var wantJump = ((underBlock || dy < -18 || h.hitWall || curiousHop) && h.onGround && h.jumpCd <= 0);
          if (wantJump) {
            h.vy = curiousHop ? -215 : -295;
            h.onGround = false;
            h.jumpCd = 0.22;
          }
          // Gentle hover-jet when target is high above or hovering over a gap
          if (dy < -26 && h.vy > -115) {
            h.vy -= (h.gravity + 280) * dt;
            h.jetFx = 0.14;
          } else if (tKind === 'enemy' && target && h.y + h.h < target.y + 4 && Math.abs(dx) < 22 && h.vy > 0) {
            h.vy += 120 * dt;
          }
          h.vy = Math.min(280, h.vy + h.gravity * dt);
        }

        if (h.moveAndCollide) {
          h.moveAndCollide(dt);
        } else {
          h.x += h.vx * dt;
          h.y += h.vy * dt;
        }

        // Collect power-ups for both the player AND the helper's own perk!
        for (var p2 = 0; p2 < powerups.length; p2++) {
          var m = powerups[p2];
          if (m.remove) continue;
          if (rectOverlap(h, m)) {
            m.remove = true;
            if (SHOT_WEAPONS.indexOf(m.kind) >= 0) h.power = m.kind;
            else if (m.kind === 'speedmush') h.speedT = 10;
            else if (m.kind === 'starmush') h.starT = 8;
            if (p.collectPowerup) p.collectPowerup(m.kind);
            h.jetFx = 0.25;
          }
        }

        // Collect coins for player!
        for (var c2 = 0; c2 < coins.length; c2++) {
          var cn2 = coins[c2];
          if (cn2.remove) continue;
          if (rectOverlap(h, cn2)) {
            cn2.remove = true;
            var gotOneUp = G.game && G.game.addCoin ? G.game.addCoin(1) : false;
            if (G.audio && G.audio.sfx) G.audio.sfx(gotOneUp ? 'oneup' : 'coin');
            if (level.spawn) {
              level.spawn('popup', {
                x: cn2.x + 5,
                y: cn2.y - 6,
                text: gotOneUp ? '100! 1UP' : '+1',
                color: '#ffe840',
                altColor: gotOneUp ? '#ff4848' : '#fcfcfc',
                vy: gotOneUp ? -46 : -36,
                life: gotOneUp ? 1.1 : 0.45
              });
            }
          }
        }

        // Fight enemies: stomp, sword slash, and ranged shots!
        for (var e2 = 0; e2 < enemies.length; e2++) {
          var en2 = enemies[e2];
          if (!en2.alive || en2.remove || !en2.hitBy) continue;
          var edx = (en2.cx != null ? en2.cx : en2.x) - (h.x + h.w / 2);
          var edy = (en2.cy != null ? en2.cy : en2.y) - (h.y + h.h / 2);
          // Star power knocks out enemies on touch!
          if (h.starT > 0 && rectOverlap(h, en2)) {
            en2.hitBy('destroyer', h);
            if (G.audio && G.audio.sfx) G.audio.sfx('stomp');
            continue;
          }
          // Stomp
          if (rectOverlap(h, en2) && h.vy > 10 && h.y + h.h * 0.65 < en2.y + en2.h * 0.75) {
            en2.hitBy('stomp', h);
            h.vy = -215;
            if (G.audio && G.audio.sfx) G.audio.sfx('stomp');
            continue;
          }
          // Sword slash when close
          if (h.slashCd <= 0 && Math.abs(edx) < 28 && Math.abs(edy) < 20) {
            h.facing = edx >= 0 ? 1 : -1;
            h.slashT = 0.2;
            h.slashCd = 0.36;
            en2.hitBy('sword', h);
            if (G.audio && G.audio.sfx) G.audio.sfx('sword');
            break;
          }
        }

        // Fire ranged projectile (uses the helper's own grabbed power-up first, else player's active weapon!)
        if (tKind === 'enemy' && target && target.alive && !target.remove && h.shotCd <= 0 && G.shots && G.shots.fire) {
          var sdx = (target.cx != null ? target.cx : target.x) - (h.x + h.w / 2);
          var sdy = (target.cy != null ? target.cy : target.y) - (h.y + h.h / 2);
          if (Math.abs(sdx) < 165 && Math.abs(sdy) < 42) {
            h.facing = sdx >= 0 ? 1 : -1;
            h.shotCd = 0.62 + (hi % 2) * 0.12;
            G.shots.fire(h.power || weapon, h);
          }
        }
      }
    },

    drawLevelHelpers: function (level, ctx, cam) {
      if (!level || !level.helpers || !level.helpers.length) return;
      for (var i = 0; i < level.helpers.length; i++) {
        var h = level.helpers[i];
        this.drawBuddy(ctx, h.x - cam.ox, h.y - cam.oy, h.idx, {
          w: h.w,
          h: h.h,
          t: level.time,
          flipX: h.facing < 0,
          slashT: h.slashT,
          jet: h.jetFx > 0,
          starT: h.starT,
          pose: !h.onGround ? '.jump' : (Math.abs(h.vx) > 8 ? '.walk' : '.stand')
        });
      }
    }
  };

  G.helpers = helpers;
})();
