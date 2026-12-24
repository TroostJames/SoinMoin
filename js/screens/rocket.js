/*
 * rocket.js
 * ---------
 * Dual-mode rocket cutscene:
 *   mode 'space' (after Level 4):  countdown -> blast off from Earth -> Space World (level 5)
 *   mode 'crash' (after Level 8):  flying home -> wobble -> CRASH into a Volcano -> Volcano World (level 9)
 *   mode 'venus' (after Level 13): blast off from Volcano -> cruise past stars -> Venus World (level 14)
 *   mode 'ocean'  (after Level 18): blast off from Venus -> SPLASH into Earth's Ocean -> Ocean World (level 19)
 *   mode 'galaxy' (after Level 23): blast off from Ocean -> soaring into Galaxy World (level 24)
 */
(function () {
  'use strict';

  var BLAST_AT = 2.6;
  var END_SPACE = 7.0;
  var CRASH_AT = 3.5;
  var END_CRASH = 7.5;

  function lerp(a, b, t) { return a + (b - a) * Math.max(0, Math.min(1, t)); }
  function lerpCol(c1, c2, t) {
    t = Math.max(0, Math.min(1, t));
    var r = Math.round(lerp(c1[0], c2[0], t));
    var g = Math.round(lerp(c1[1], c2[1], t));
    var b = Math.round(lerp(c1[2], c2[2], t));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function rect(ctx, col, x, y, w, h) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

  G.scenes.register('rocket', {
    enter: function (params) {
      params = params || {};
      this.mode = params.mode === 'crash' ? 'crash'
        : params.mode === 'venus' ? 'venus'
        : params.mode === 'ocean' ? 'ocean'
        : params.mode === 'galaxy' ? 'galaxy'
        : 'space';
      this.t = 0;
      this.stage = 0;
      this.puffs = [];
      this.sparks = [];
      this.stars = [];
      for (var i = 0; i < 60; i++) {
        this.stars.push({
          x: Math.random() * G.W,
          y: Math.random() * G.H,
          s: (i % 5 === 0) ? 2 : 1,
          sp: 40 + (i % 4) * 35
        });
      }
      G.audio.stopMusic();
      if (this.mode === 'crash') G.audio.sfx('launch');
    },
    finish: function () {
      if (this.mode === 'crash') G.scenes.go('map', { sel: 8 });
      else if (this.mode === 'venus') G.scenes.go('map', { sel: 13 });
      else if (this.mode === 'ocean') G.scenes.go('map', { sel: 18 });
      else if (this.mode === 'galaxy') G.scenes.go('map', { sel: 23 });
      else G.scenes.go('map', { space: true, sel: 4 });
    },
    update: function (dt) {
      this.t += dt;
      if (this.mode === 'crash') this.updateCrash(dt);
      else if (this.mode === 'ocean') this.updateOcean(dt);
      else this.updateSpace(dt);

      for (var j = this.puffs.length - 1; j >= 0; j--) {
        var p = this.puffs[j];
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += 10 * dt; p.life -= dt;
        if (p.life <= 0) this.puffs.splice(j, 1);
      }
      for (var k = this.sparks.length - 1; k >= 0; k--) {
        var s = this.sparks[k];
        s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 120 * dt; s.life -= dt;
        if (s.life <= 0) this.sparks.splice(k, 1);
      }
      var endAt = (this.mode === 'crash' || this.mode === 'ocean') ? END_CRASH : END_SPACE;
      if (this.t >= endAt || (this.t > 1.0 && G.input.anyPressed())) this.finish();
    },
    updateSpace: function (dt) {
      if (this.stage === 0 && this.t >= 0.5) { this.stage = 1; G.audio.sfx('beep'); }
      if (this.stage === 1 && this.t >= 1.2) { this.stage = 2; G.audio.sfx('beep'); }
      if (this.stage === 2 && this.t >= 1.9) { this.stage = 3; G.audio.sfx('beep'); }
      if (this.stage === 3 && this.t >= BLAST_AT) { this.stage = 4; G.audio.sfx('launch'); }

      if (this.t >= BLAST_AT) {
        var ft = this.t - BLAST_AT;
        for (var i = 0; i < this.stars.length; i++) {
          var st = this.stars[i];
          st.y += st.sp * (0.4 + Math.min(2.0, ft * 0.9)) * dt;
          if (st.y > G.H) { st.y -= G.H; st.x = Math.random() * G.W; }
        }
        if (Math.random() < 0.75) {
          this.puffs.push({
            x: G.W / 2 + (Math.random() * 14 - 7),
            y: this.rocketY() + 36 * 1.5,
            vx: (Math.random() * 2 - 1) * 34,
            vy: 60 + Math.random() * 70,
            r: 4 + Math.random() * 5,
            life: 0.75
          });
        }
      }
    },
    updateCrash: function (dt) {
      if (this.stage === 0 && this.t >= 1.8) { this.stage = 1; G.audio.sfx('beep'); }
      if (this.stage === 1 && this.t >= 2.2) { this.stage = 2; G.audio.sfx('beep'); }
      if (this.stage === 2 && this.t >= 2.6) { this.stage = 3; G.audio.sfx('crash'); }
      if (this.t < CRASH_AT) {
        for (var i = 0; i < this.stars.length; i++) {
          var st = this.stars[i];
          st.y -= st.sp * (this.t > 1.8 ? 1.8 : 0.8) * dt;
          if (st.y < 0) { st.y += G.H; st.x = Math.random() * G.W; }
        }
        // smoke trail when wobbling
        if (this.t > 1.8 && Math.random() < 0.7) {
          this.puffs.push({
            x: G.W / 2 + Math.sin(this.t * 18) * 14,
            y: this.crashRocketY() - 6,
            vx: (Math.random() * 2 - 1) * 28,
            vy: -40 - Math.random() * 35,
            r: 4 + Math.random() * 4,
            life: 0.65,
            dark: true
          });
        }
      } else {
        // crash impact burst!
        if (this.stage < 4) {
          this.stage = 4;
          G.audio.sfx('boom');
          for (var sp = 0; sp < 26; sp++) {
            var a = -Math.PI + Math.random() * Math.PI;
            var spd = 45 + Math.random() * 95;
            this.sparks.push({
              x: G.W / 2, y: 170,
              vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 40,
              c: sp % 3 === 0 ? '#ffe860' : sp % 2 === 0 ? '#ff6818' : '#e0e8f8',
              life: 0.9 + Math.random() * 0.5
            });
          }
        }
        // steady volcano crater smoke after the crash
        if (Math.random() < 0.25) {
          this.puffs.push({
            x: G.W / 2 + (Math.random() * 16 - 8),
            y: 162,
            vx: (Math.random() * 2 - 1) * 16,
            vy: -26 - Math.random() * 22,
            r: 5 + Math.random() * 4,
            life: 1.0,
            dark: true
          });
        }
      }
    },
    rocketY: function () {
      if (this.t < BLAST_AT) return 126;
      var ft = this.t - BLAST_AT;
      if (ft < 1.2) return 126 - (ft / 1.2) * 36;
      return 90 + Math.sin(ft * 6) * 1.5;
    },
    crashRocketY: function () {
      if (this.t < 1.8) return 86 + Math.sin(this.t * 4) * 4;
      if (this.t < CRASH_AT) {
        var u = (this.t - 1.8) / (CRASH_AT - 1.8);
        return 86 + u * u * 72;
      }
      return 146;
    },
    updateOcean: function (dt) {
      if (this.stage === 0 && this.t >= 1.5) { this.stage = 1; G.audio.sfx('beep'); }
      if (this.stage === 1 && this.t >= 2.0) { this.stage = 2; G.audio.sfx('beep'); }
      if (this.stage === 2 && this.t >= 2.5) { this.stage = 3; G.audio.sfx('launch'); }
      if (this.t < CRASH_AT) {
        for (var i = 0; i < this.stars.length; i++) {
          var st = this.stars[i];
          st.y -= st.sp * (this.t > 1.5 ? 1.8 : 0.9) * dt;
          if (st.y < 0) { st.y += G.H; st.x = Math.random() * G.W; }
        }
        if (this.t > 1.5 && Math.random() < 0.65) {
          this.puffs.push({
            x: G.W / 2 + Math.sin(this.t * 14) * 10,
            y: this.crashRocketY() - 8,
            vx: (Math.random() * 2 - 1) * 24,
            vy: -36 - Math.random() * 28,
            r: 4 + Math.random() * 4,
            life: 0.6,
            water: false
          });
        }
      } else {
        if (this.stage < 4) {
          this.stage = 4;
          G.audio.sfx('splash');
          for (var sp = 0; sp < 32; sp++) {
            var a = -Math.PI + Math.random() * Math.PI;
            var spd = 55 + Math.random() * 110;
            this.sparks.push({
              x: G.W / 2, y: 176,
              vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 50,
              c: sp % 3 === 0 ? '#fcfcfc' : sp % 2 === 0 ? '#90f0ff' : '#3098f8',
              life: 0.85 + Math.random() * 0.45
            });
          }
        }
        if (Math.random() < 0.28) {
          this.puffs.push({
            x: G.W / 2 + (Math.random() * 28 - 14),
            y: 174,
            vx: (Math.random() * 2 - 1) * 18,
            vy: -18 - Math.random() * 14,
            r: 3 + Math.random() * 3,
            life: 0.7,
            water: true
          });
        }
      }
    },
    draw: function (ctx) {
      if (this.mode === 'crash') this.drawCrash(ctx);
      else if (this.mode === 'venus') this.drawVenus(ctx);
      else if (this.mode === 'ocean') this.drawOcean(ctx);
      else if (this.mode === 'galaxy') this.drawGalaxy(ctx);
      else this.drawSpace(ctx);
    },
    drawSpace: function (ctx) {
      var ft = Math.max(0, this.t - BLAST_AT);
      var spaceMix = Math.min(1, ft / 2.2);
      var sky = spaceMix < 0.5
        ? lerpCol([48, 108, 212], [20, 28, 86], spaceMix * 2)
        : lerpCol([20, 28, 86], [4, 6, 20], (spaceMix - 0.5) * 2);
      rect(ctx, sky, 0, 0, G.W, G.H);

      var sx = 0, sy = 0;
      if (this.t >= BLAST_AT && ft < 1.5) {
        var mag = (1 - ft / 1.5) * 3;
        sx = Math.round((Math.random() * 2 - 1) * mag);
        sy = Math.round((Math.random() * 2 - 1) * mag);
      }
      ctx.save();
      ctx.translate(sx, sy);

      if (spaceMix > 0.05) {
        ctx.save();
        ctx.globalAlpha = spaceMix;
        for (var i = 0; i < this.stars.length; i++) {
          var st = this.stars[i];
          rect(ctx, i % 6 === 0 ? '#88e8ff' : i % 8 === 0 ? '#f8e880' : '#fcfcfc', st.x, st.y, st.s, st.s);
        }
        ctx.restore();
      }

      var groundY = 186 + Math.pow(ft, 2) * 95;
      if (groundY < G.H + 20) {
        rect(ctx, '#287838', 0, groundY - 12, G.W, 12);
        rect(ctx, '#38a838', 0, groundY, G.W, G.H - groundY + 40);
        rect(ctx, '#8890a4', G.W / 2 - 36, groundY, 72, 10);
        rect(ctx, '#c0c8dc', G.W / 2 - 36, groundY, 72, 2);
        if (this.t < BLAST_AT) {
          G.sprites.draw(ctx, G.game.hero + '.stand', G.W / 2 - 34, groundY - 16);
          G.sprites.draw(ctx, 'oin.cheer', G.W / 2 + 20, groundY - 16, { frame: Math.floor(this.t * 4) % 2, flipX: true });
        }
      }

      if (ft > 2.0) {
        var ey = 212 + (ft - 2.0) * 14;
        ctx.fillStyle = '#2868e8';
        ctx.beginPath(); ctx.arc(G.W / 2, ey + 90, 96, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#40b848';
        ctx.beginPath(); ctx.arc(G.W / 2 - 22, ey + 42, 22, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(G.W / 2 + 26, ey + 55, 16, 0, Math.PI * 2); ctx.fill();
      }

      for (var j = 0; j < this.puffs.length; j++) {
        var p = this.puffs[j];
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / 0.75);
        ctx.fillStyle = p.life > 0.5 ? '#f8e070' : '#e0e8f8';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      var rx = G.W / 2 - 18, ry = this.rocketY();
      var rf = (this.t >= BLAST_AT) ? (Math.floor(this.t * 16) % 2) : 0;
      G.sprites.draw(ctx, 'map.rocket', rx, ry, { scale: 1.5, frame: rf });

      if (this.t < BLAST_AT) {
        var label = this.stage === 0 ? 'READY...' : this.stage === 1 ? '3' : this.stage === 2 ? '2' : '1';
        G.text(ctx, label, G.W / 2, 48, '#f8d830', { align: 'center', scale: this.stage > 0 ? 3 : 2, shadow: '#000' });
        G.text(ctx, 'ROCKET TO SPACE!', G.W / 2, 212, '#fff', { align: 'center', shadow: '#000' });
      } else if (ft < 1.6) {
        G.text(ctx, 'BLAST OFF!', G.W / 2, 36, '#ff8040', { align: 'center', scale: 2, shadow: '#000' });
      } else {
        G.text(ctx, 'WELCOME TO SPACE!', G.W / 2, 30, '#60f0ff', { align: 'center', scale: 1, shadow: '#000' });
        G.text(ctx, '4 NEW LEVELS UNLOCKED', G.W / 2, 44, '#f8d830', { align: 'center', shadow: '#000' });
      }

      ctx.restore();
    },
    drawCrash: function (ctx) {
      var heatMix = this.t < 1.6 ? 0 : Math.min(1, (this.t - 1.6) / 1.9);
      var sky = heatMix < 0.5
        ? lerpCol([6, 8, 28], [76, 16, 20], heatMix * 2)
        : lerpCol([76, 16, 20], [184, 52, 16], (heatMix - 0.5) * 2);
      rect(ctx, sky, 0, 0, G.W, G.H);

      var sx = 0, sy = 0;
      if (this.t >= 1.8 && this.t < CRASH_AT + 1.0) {
        var mag = this.t >= CRASH_AT ? Math.max(0, (1 - (this.t - CRASH_AT)) * 7) : 2.5;
        sx = Math.round((Math.random() * 2 - 1) * mag);
        sy = Math.round((Math.random() * 2 - 1) * mag);
      }
      ctx.save();
      ctx.translate(sx, sy);

      // Stars fade out as we plunge into the volcano sky
      if (heatMix < 0.8) {
        ctx.save();
        ctx.globalAlpha = 1 - heatMix;
        for (var i = 0; i < this.stars.length; i++) {
          var st = this.stars[i];
          rect(ctx, '#fcfcfc', st.x, st.y, st.s, st.s);
        }
        ctx.restore();
      }

      // Volcano crater rises up from below
      var groundY = this.t < 1.8 ? G.H + 80 : this.t < CRASH_AT ? lerp(G.H + 80, 174, (this.t - 1.8) / (CRASH_AT - 1.8)) : 174;
      if (groundY < G.H + 40) {
        ctx.fillStyle = '#381210';
        ctx.beginPath(); ctx.moveTo(0, G.H + 20); ctx.lineTo(52, groundY - 24); ctx.lineTo(204, groundY - 24); ctx.lineTo(G.W, G.H + 20); ctx.closePath(); ctx.fill();
        rect(ctx, '#281010', 0, groundY, G.W, G.H - groundY + 20);
        rect(ctx, '#ff5818', 78, groundY - 4, 100, 8);
        rect(ctx, '#ffd040', 96, groundY - 4, 64, 3);
      }

      // Smoke puffs
      for (var j = 0; j < this.puffs.length; j++) {
        var p = this.puffs[j];
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.dark ? '#584444' : '#e0e8f8';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // The rocket: flying straight -> wobbling downward -> stuck nose-down in the crater!
      var ry = this.crashRocketY();
      var wx = (this.t >= 1.8 && this.t < CRASH_AT) ? Math.sin(this.t * 20) * 14 : 0;
      ctx.save();
      ctx.translate(G.W / 2 + wx, ry + 18);
      if (this.t >= CRASH_AT) {
        ctx.rotate(Math.PI - 0.35);
      } else if (this.t >= 1.8) {
        ctx.rotate(Math.PI + Math.sin(this.t * 16) * 0.25);
      } else {
        ctx.rotate(Math.PI);
      }
      var rf = this.t < CRASH_AT ? (Math.floor(this.t * 16) % 2) : 0;
      G.sprites.draw(ctx, 'map.rocket', -18, -27, { scale: 1.5, frame: rf });
      ctx.restore();

      // Impact sparks
      for (var k = 0; k < this.sparks.length; k++) {
        var sp = this.sparks[k];
        rect(ctx, sp.c, sp.x, sp.y, 3, 3);
      }

      // Hero hops safely out of the crashed rocket!
      if (this.t >= CRASH_AT + 0.5) {
        var ht = this.t - (CRASH_AT + 0.5);
        var hx = G.W / 2 - 42 - Math.min(18, ht * 22);
        var hy = 158 - Math.abs(Math.sin(Math.min(1, ht) * Math.PI)) * 22;
        G.sprites.draw(ctx, G.game.hero + '.jump', hx, hy);
        G.sprites.draw(ctx, 'oin.cheer', G.W / 2 + 38 + Math.min(16, ht * 18), 158, { frame: Math.floor(this.t * 4) % 2, flipX: true });
      }

      // Banners
      if (this.t < 1.8) {
        G.text(ctx, 'HEADING HOME...', G.W / 2, 34, '#60f0ff', { align: 'center', scale: 1, shadow: '#000' });
      } else if (this.t < CRASH_AT) {
        G.text(ctx, 'OH NO! WATCH OUT!', G.W / 2, 36, '#ff6820', { align: 'center', scale: 2, shadow: '#000' });
      } else if (this.t < CRASH_AT + 1.4) {
        G.text(ctx, 'CRASH!!', G.W / 2, 36, '#ffd040', { align: 'center', scale: 3, shadow: '#000' });
      } else {
        G.text(ctx, 'VOLCANO WORLD!', G.W / 2, 30, '#ff7828', { align: 'center', scale: 2, shadow: '#000' });
        G.text(ctx, '5 NEW LEVELS UNLOCKED', G.W / 2, 54, '#ffe860', { align: 'center', shadow: '#000' });
      }

      ctx.restore();
    },
    drawVenus: function (ctx) {
      var ft = Math.max(0, this.t - BLAST_AT);
      var mix = Math.min(1, ft / 2.2);
      var sky = mix < 0.5
        ? lerpCol([130, 32, 16], [30, 14, 42], mix * 2)
        : lerpCol([30, 14, 42], [180, 118, 28], (mix - 0.5) * 2);
      rect(ctx, sky, 0, 0, G.W, G.H);

      var sx = 0, sy = 0;
      if (this.t >= BLAST_AT && ft < 1.4) {
        var mag = (1 - ft / 1.4) * 3;
        sx = Math.round((Math.random() * 2 - 1) * mag);
        sy = Math.round((Math.random() * 2 - 1) * mag);
      }
      ctx.save();
      ctx.translate(sx, sy);

      if (mix > 0.05 && mix < 0.9) {
        ctx.save();
        ctx.globalAlpha = Math.sin(mix * Math.PI);
        for (var i = 0; i < this.stars.length; i++) {
          var st = this.stars[i];
          rect(ctx, i % 5 === 0 ? '#ffe878' : '#fcfcfc', st.x, st.y, st.s, st.s);
        }
        ctx.restore();
      }

      // Leaving the smoky volcano crater
      var groundY = 186 + Math.pow(ft, 2) * 95;
      if (groundY < G.H + 20) {
        rect(ctx, '#4c2018', 0, groundY - 12, G.W, 12);
        rect(ctx, '#281010', 0, groundY, G.W, G.H - groundY + 40);
        rect(ctx, '#ff6818', G.W / 2 - 36, groundY, 72, 6);
        if (this.t < BLAST_AT) {
          G.sprites.draw(ctx, G.game.hero + '.stand', G.W / 2 - 34, groundY - 16);
          G.sprites.draw(ctx, 'oin.cheer', G.W / 2 + 20, groundY - 16, { frame: Math.floor(this.t * 4) % 2, flipX: true });
        }
      }

      // Approaching glowing golden planet Venus
      if (ft > 1.4) {
        var vy = lerp(-80, 126, Math.min(1, (ft - 1.4) / 2.2));
        ctx.fillStyle = '#e8a830';
        ctx.beginPath(); ctx.arc(G.W / 2, vy + 90, 96, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe068';
        ctx.beginPath(); ctx.arc(G.W / 2 - 20, vy + 46, 36, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(200,120,24,0.45)';
        ctx.fillRect(G.W / 2 - 70, Math.round(vy + 42), 140, 10);
        ctx.fillRect(G.W / 2 - 58, Math.round(vy + 68), 116, 8);
      }

      for (var j = 0; j < this.puffs.length; j++) {
        var p = this.puffs[j];
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / 0.75);
        ctx.fillStyle = p.life > 0.5 ? '#ffe860' : '#f8e0a8';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      var rx = G.W / 2 - 18, ry = this.rocketY();
      var rf = (this.t >= BLAST_AT) ? (Math.floor(this.t * 16) % 2) : 0;
      G.sprites.draw(ctx, 'map.rocket', rx, ry, { scale: 1.5, frame: rf });

      if (this.t < BLAST_AT) {
        var label = this.stage === 0 ? 'REPAIRED!' : this.stage === 1 ? '3' : this.stage === 2 ? '2' : '1';
        G.text(ctx, label, G.W / 2, 48, '#ffe060', { align: 'center', scale: this.stage > 0 ? 3 : 2, shadow: '#000' });
        G.text(ctx, 'NEXT STOP: VENUS!', G.W / 2, 212, '#fff', { align: 'center', shadow: '#000' });
      } else if (ft < 1.6) {
        G.text(ctx, 'BACK TO SPACE!', G.W / 2, 36, '#ffe060', { align: 'center', scale: 2, shadow: '#000' });
      } else {
        G.text(ctx, 'WELCOME TO VENUS!', G.W / 2, 30, '#ffe860', { align: 'center', scale: 1, shadow: '#000' });
        G.text(ctx, '5 NEW LEVELS UNLOCKED', G.W / 2, 44, '#c8ff40', { align: 'center', shadow: '#000' });
      }

      ctx.restore();
    },
    drawOcean: function (ctx) {
      var mix = this.t < 1.5 ? 0 : Math.min(1, (this.t - 1.5) / 1.9);
      var sky = mix < 0.5
        ? lerpCol([136, 84, 24], [30, 68, 128], mix * 2)
        : lerpCol([30, 68, 128], [64, 176, 248], (mix - 0.5) * 2);
      rect(ctx, sky, 0, 0, G.W, G.H);

      var sx = 0, sy = 0;
      if (this.t >= 1.5 && this.t < CRASH_AT + 0.9) {
        var mag = this.t >= CRASH_AT ? Math.max(0, (1 - (this.t - CRASH_AT) / 0.9) * 5) : 1.5;
        sx = Math.round((Math.random() * 2 - 1) * mag);
        sy = Math.round((Math.random() * 2 - 1) * mag);
      }
      ctx.save();
      ctx.translate(sx, sy);

      if (mix < 0.75) {
        ctx.save();
        ctx.globalAlpha = 1 - mix;
        for (var i = 0; i < this.stars.length; i++) {
          var st = this.stars[i];
          rect(ctx, '#fcfcfc', st.x, st.y, st.s, st.s);
        }
        ctx.restore();
      }

      // Tropical ocean rises from below
      var seaY = this.t < 1.5 ? G.H + 80 : this.t < CRASH_AT ? lerp(G.H + 80, 176, (this.t - 1.5) / (CRASH_AT - 1.5)) : 176;
      if (seaY < G.H + 40) {
        rect(ctx, '#1078d8', 0, seaY, G.W, G.H - seaY + 30);
        rect(ctx, '#084898', 0, seaY + 26, G.W, G.H - seaY + 10);
        for (var wx = 0; wx < G.W; wx += 16) {
          var wh = Math.round(Math.sin(this.t * 5 + wx * 0.2) * 2);
          rect(ctx, '#a0f0ff', wx, seaY + wh, 12, 3);
        }
      }

      // Spray & smoke puffs
      for (var j = 0; j < this.puffs.length; j++) {
        var p = this.puffs[j];
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.water ? '#c8f8ff' : '#f0e8d0';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Rocket plunges down and bobs gently in the ocean after splashdown
      var ry = this.t >= CRASH_AT ? 154 + Math.sin(this.t * 4) * 3 : this.crashRocketY();
      var wx2 = (this.t >= 1.5 && this.t < CRASH_AT) ? Math.sin(this.t * 16) * 10 : 0;
      ctx.save();
      ctx.translate(G.W / 2 + wx2, ry + 18);
      if (this.t >= CRASH_AT) {
        ctx.rotate(Math.PI - 0.18 + Math.sin(this.t * 3) * 0.08);
      } else if (this.t >= 1.5) {
        ctx.rotate(Math.PI + Math.sin(this.t * 12) * 0.18);
      } else {
        ctx.rotate(Math.PI);
      }
      var rf = this.t < CRASH_AT ? (Math.floor(this.t * 16) % 2) : 0;
      G.sprites.draw(ctx, 'map.rocket', -18, -27, { scale: 1.5, frame: rf });
      ctx.restore();

      // Water droplets from splashdown
      for (var k = 0; k < this.sparks.length; k++) {
        var sp = this.sparks[k];
        rect(ctx, sp.c, sp.x, sp.y, 3, 3);
      }

      // Hero & Oin pop out cheering on a little raft after splashdown!
      if (this.t >= CRASH_AT + 0.5) {
        var ht = this.t - (CRASH_AT + 0.5);
        var hx = G.W / 2 - 48 - Math.min(10, ht * 16);
        var bob = Math.sin(this.t * 4) * 2;
        rect(ctx, '#a06830', hx - 4, 174 + bob, 24, 5);
        G.sprites.draw(ctx, G.game.hero + '.stand', hx, 158 + bob);
        rect(ctx, '#a06830', G.W / 2 + 34, 174 + bob, 24, 5);
        G.sprites.draw(ctx, 'oin.cheer', G.W / 2 + 38, 158 + bob, { frame: Math.floor(this.t * 4) % 2, flipX: true });
      }

      if (this.t < 1.5) {
        G.text(ctx, 'LEAVING VENUS...', G.W / 2, 34, '#ffe860', { align: 'center', shadow: '#000' });
      } else if (this.t < CRASH_AT) {
        G.text(ctx, 'HEADING TO EARTH!', G.W / 2, 36, '#80f0ff', { align: 'center', scale: 2, shadow: '#000' });
      } else if (this.t < CRASH_AT + 1.4) {
        G.text(ctx, 'SPLASHDOWN!!', G.W / 2, 34, '#a0f8ff', { align: 'center', scale: 2, shadow: '#000' });
      } else {
        G.text(ctx, 'OCEAN WORLD!', G.W / 2, 30, '#40f0ff', { align: 'center', scale: 2, shadow: '#000' });
        G.text(ctx, '5 NEW LEVELS UNLOCKED', G.W / 2, 54, '#ffe860', { align: 'center', shadow: '#000' });
      }

      ctx.restore();
    },
    drawGalaxy: function (ctx) {
      var ft = Math.max(0, this.t - BLAST_AT);
      var mix = Math.min(1, ft / 2.2);
      var sky = mix < 0.5
        ? lerpCol([20, 88, 178], [40, 14, 96], mix * 2)
        : lerpCol([40, 14, 96], [10, 4, 34], (mix - 0.5) * 2);
      rect(ctx, sky, 0, 0, G.W, G.H);

      var sx = 0, sy = 0;
      if (this.t >= BLAST_AT && this.t < BLAST_AT + 1.4) {
        var mag = Math.max(0, (1 - (this.t - BLAST_AT) / 1.4) * 3.5);
        sx = Math.round((Math.random() * 2 - 1) * mag);
        sy = Math.round((Math.random() * 2 - 1) * mag);
      }
      ctx.save();
      ctx.translate(sx, sy);

      // Swirling nebula clouds fade in as we soar upward
      if (mix > 0.2) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.28, (mix - 0.2) * 0.4);
        ctx.fillStyle = '#e048ff';
        ctx.beginPath(); ctx.arc(64, 92, 54, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#40e8ff';
        ctx.beginPath(); ctx.arc(198, 128, 48, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Multi-color cosmic starfield
      var sc = ['#fcfcfc', '#70f8ff', '#ff78f0', '#ffe878'];
      for (var i = 0; i < this.stars.length; i++) {
        var st = this.stars[i];
        rect(ctx, sc[i % sc.length], st.x, st.y, st.s, st.s);
      }

      // Giant ringed Galaxy planet rising into view
      if (ft > 1.0) {
        var py = lerp(-70, 108, Math.min(1, (ft - 1.0) / 2.4));
        ctx.fillStyle = '#ff78e8';
        ctx.fillRect(G.W / 2 - 74, Math.round(py + 16), 148, 6);
        ctx.fillStyle = '#5a24a8';
        ctx.beginPath(); ctx.arc(G.W / 2, py + 18, 42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#a848ff';
        ctx.beginPath(); ctx.arc(G.W / 2 - 10, py + 8, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#68f8ff';
        ctx.fillRect(G.W / 2 - 34, Math.round(py + 8), 68, 5);
        ctx.fillStyle = '#ffe878';
        ctx.fillRect(G.W / 2 - 74, Math.round(py + 20), 148, 4);
      }

      for (var j = 0; j < this.puffs.length; j++) {
        var p = this.puffs[j];
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / 0.75);
        ctx.fillStyle = p.life > 0.45 ? '#ff78f0' : '#70f8ff';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      var rx = G.W / 2 - 18, ry = this.rocketY();
      var rf = (this.t >= BLAST_AT) ? (Math.floor(this.t * 16) % 2) : 0;
      G.sprites.draw(ctx, 'map.rocket', rx, ry, { scale: 1.5, frame: rf });

      if (this.t < BLAST_AT) {
        var lbl = this.stage === 0 ? 'OCEAN CLEAR!' : this.stage === 1 ? '3' : this.stage === 2 ? '2' : '1';
        G.text(ctx, lbl, G.W / 2, 48, '#e878ff', { align: 'center', scale: this.stage > 0 ? 3 : 2, shadow: '#000' });
        G.text(ctx, 'NEXT: GALAXY WORLD!', G.W / 2, 212, '#70f8ff', { align: 'center', shadow: '#000' });
      } else if (ft < 1.5) {
        G.text(ctx, 'WARP SPEED!!', G.W / 2, 36, '#ffe878', { align: 'center', scale: 2, shadow: '#000' });
      } else {
        G.text(ctx, 'GALAXY WORLD!', G.W / 2, 28, '#e878ff', { align: 'center', scale: 2, shadow: '#000' });
        G.text(ctx, '10 NEW LEVELS UNLOCKED', G.W / 2, 52, '#70f8ff', { align: 'center', shadow: '#000' });
      }

      ctx.restore();
    }
  });
})();
