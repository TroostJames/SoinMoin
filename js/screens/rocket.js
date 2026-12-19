/*
 * rocket.js
 * ---------
 * Animated cutscene played after beating level 4: Soin/Moin & Oin blast off
 * in a rocket from Earth into outer space, unlocking levels 5-8 on the Space Map!
 */
(function () {
  'use strict';

  var BLAST_AT = 2.6;
  var END_AT = 7.0;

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
    enter: function () {
      this.t = 0;
      this.stage = 0;      // 0..3 countdown beeps, 4 launched
      this.puffs = [];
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
    },
    goSpace: function () {
      G.scenes.go('map', { space: true, sel: 4 });
    },
    update: function (dt) {
      this.t += dt;
      if (this.stage === 0 && this.t >= 0.5) { this.stage = 1; G.audio.sfx('beep'); }
      if (this.stage === 1 && this.t >= 1.2) { this.stage = 2; G.audio.sfx('beep'); }
      if (this.stage === 2 && this.t >= 1.9) { this.stage = 3; G.audio.sfx('beep'); }
      if (this.stage === 3 && this.t >= BLAST_AT) { this.stage = 4; G.audio.sfx('launch'); }

      if (this.t >= BLAST_AT) {
        var ft = this.t - BLAST_AT;
        // scroll stars faster as we climb into space
        for (var i = 0; i < this.stars.length; i++) {
          var st = this.stars[i];
          st.y += st.sp * (0.4 + Math.min(2.0, ft * 0.9)) * dt;
          if (st.y > G.H) { st.y -= G.H; st.x = Math.random() * G.W; }
        }
        // spawn exhaust puffs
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
      for (var j = this.puffs.length - 1; j >= 0; j--) {
        var p = this.puffs[j];
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += 10 * dt; p.life -= dt;
        if (p.life <= 0) this.puffs.splice(j, 1);
      }

      if (this.t >= END_AT || (this.t > 1.0 && G.input.anyPressed())) this.goSpace();
    },
    rocketY: function () {
      if (this.t < BLAST_AT) return 126;
      var ft = this.t - BLAST_AT;
      // rise smoothly toward the middle-upper sky, then hold as space rushes past
      if (ft < 1.2) return 126 - (ft / 1.2) * 36;
      return 90 + Math.sin(ft * 6) * 1.5;
    },
    draw: function (ctx) {
      var ft = Math.max(0, this.t - BLAST_AT);
      var spaceMix = Math.min(1, ft / 2.2);
      var sky = spaceMix < 0.5
        ? lerpCol([48, 108, 212], [20, 28, 86], spaceMix * 2)
        : lerpCol([20, 28, 86], [4, 6, 20], (spaceMix - 0.5) * 2);
      rect(ctx, sky, 0, 0, G.W, G.H);

      // screen shake during ignition
      var sx = 0, sy = 0;
      if (this.t >= BLAST_AT && ft < 1.5) {
        var mag = (1 - ft / 1.5) * 3;
        sx = Math.round((Math.random() * 2 - 1) * mag);
        sy = Math.round((Math.random() * 2 - 1) * mag);
      }
      ctx.save();
      ctx.translate(sx, sy);

      // stars fade in as we leave the atmosphere
      if (spaceMix > 0.05) {
        ctx.save();
        ctx.globalAlpha = spaceMix;
        for (var i = 0; i < this.stars.length; i++) {
          var st = this.stars[i];
          rect(ctx, i % 6 === 0 ? '#88e8ff' : i % 8 === 0 ? '#f8e880' : '#fcfcfc', st.x, st.y, st.s, st.s);
        }
        ctx.restore();
      }

      // grassy launchpad rushes away downwards after blast-off
      var groundY = 186 + Math.pow(ft, 2) * 95;
      if (groundY < G.H + 20) {
        // distant green hills
        rect(ctx, '#287838', 0, groundY - 12, G.W, 12);
        rect(ctx, '#38a838', 0, groundY, G.W, G.H - groundY + 40);
        rect(ctx, '#8890a4', G.W / 2 - 36, groundY, 72, 10);
        rect(ctx, '#c0c8dc', G.W / 2 - 36, groundY, 72, 2);
        // cheering hero and Oin before boarding / waving goodbye from the pad
        if (this.t < BLAST_AT) {
          G.sprites.draw(ctx, G.game.hero + '.stand', G.W / 2 - 34, groundY - 16);
          G.sprites.draw(ctx, 'oin.cheer', G.W / 2 + 20, groundY - 16, { frame: Math.floor(this.t * 4) % 2, flipX: true });
        }
      }

      // tiny green/blue Earth shrinking far below once in space
      if (ft > 2.0) {
        var ey = 212 + (ft - 2.0) * 14;
        ctx.fillStyle = '#2868e8';
        ctx.beginPath(); ctx.arc(G.W / 2, ey + 90, 96, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#40b848';
        ctx.beginPath(); ctx.arc(G.W / 2 - 22, ey + 42, 22, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(G.W / 2 + 26, ey + 55, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        rect(ctx, 'rgba(255,255,255,0.6)', G.W / 2 - 14, ey + 24, 24, 4);
      }

      // exhaust smoke puffs
      for (var j = 0; j < this.puffs.length; j++) {
        var p = this.puffs[j];
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / 0.75);
        ctx.fillStyle = p.life > 0.5 ? '#f8e070' : '#e0e8f8';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // the rocket! (scaled 1.5x for hero-movie drama)
      var rx = G.W / 2 - 18, ry = this.rocketY();
      var rf = (this.t >= BLAST_AT) ? (Math.floor(this.t * 16) % 2) : 0;
      if (!G.sprites.draw(ctx, 'map.rocket', rx, ry, { scale: 1.5, frame: rf })) {
        rect(ctx, '#f0f4ff', rx + 8, ry + 8, 20, 34);
        rect(ctx, '#e82020', rx + 10, ry, 16, 10);
      }

      // countdown / banner copy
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
    }
  });
})();
