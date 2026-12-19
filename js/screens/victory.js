/*
 * victory.js  (TASK E owns this file)
 * -----------------------------------
 * Victory screen (scene 'victory'): hero + Oin, fireworks. Enter -> pick screen.
 */
(function () {
  'use strict';
  var COLORS = ['#f8d830', '#f85858', '#58d8f8', '#78f878', '#fff'];

  function drawFigure(ctx, name, x, y, frame, fallback) {
    if (!G.sprites.draw(ctx, name, x, y, { scale: 2, frame: frame })) {
      ctx.fillStyle = fallback; ctx.fillRect(x + 4, y + 2, 24, 30);
    }
  }

  G.scenes.register('victory', {
    enter: function () { this.t = 0; this.sparks = []; this.next = 0; G.audio.playMusic('ending'); },
    update: function (dt) {
      this.t += dt;
      this.next -= dt;
      if (this.next <= 0) {          // launch a new firework burst
        this.next = 0.5 + Math.random() * 0.5;
        var cx = 30 + Math.random() * (G.W - 60), cy = 30 + Math.random() * 70;
        var col = COLORS[Math.floor(Math.random() * COLORS.length)];
        for (var i = 0; i < 16; i++) {
          var a = i / 16 * Math.PI * 2;
          this.sparks.push({ x: cx, y: cy, vx: Math.cos(a) * 50, vy: Math.sin(a) * 50, life: 1, c: col });
        }
      }
      for (var j = this.sparks.length - 1; j >= 0; j--) {
        var s = this.sparks[j];
        s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 40 * dt; s.life -= dt;
        if (s.life <= 0) this.sparks.splice(j, 1);
      }
      if (this.t > 2 && G.input.anyPressed()) G.scenes.go('title');
    },
    draw: function (ctx) {
      var vg = ctx.createLinearGradient(0, 0, 0, 190);
      vg.addColorStop(0, '#0a2458'); vg.addColorStop(0.55, '#1878c8'); vg.addColorStop(1, '#68d8ff');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, G.W, G.H);
      for (var st = 0; st < 32; st++) {
        if (Math.sin(this.t * 3 + st) < -0.5) continue;
        ctx.fillStyle = st % 5 === 0 ? '#90f8ff' : '#fcfcfc';
        ctx.fillRect((st * 53 + 11) % G.W, (st * 29 + 7) % 86, 1, 1);
      }
      // glowing ocean sunset / golden sun on the horizon
      ctx.fillStyle = '#fff4b0';
      ctx.beginPath(); ctx.arc(198, 134, 24, 0, Math.PI * 2); ctx.fill();
      // sparkling waves behind the beach
      ctx.fillStyle = '#0c58b8'; ctx.fillRect(0, 152, G.W, 38);
      for (var wx = 0; wx < 9; wx++) {
        var ox = ((wx * 34 + Math.round(this.t * 14)) % (G.W + 24)) - 12;
        ctx.fillStyle = '#a0f0ff'; ctx.fillRect(ox, 162 + (wx % 2) * 10, 12, 2);
      }
      for (var i = 0; i < this.sparks.length; i++) {
        var s = this.sparks[i];
        ctx.fillStyle = s.c; ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
      }
      // sandy tropical beach ground
      ctx.fillStyle = '#d8a860'; ctx.fillRect(0, 190, G.W, 50);
      ctx.fillStyle = '#fff0b8'; ctx.fillRect(0, 190, G.W, 3);
      var f = Math.floor(this.t * 4) % 2;
      G.sprites.draw(ctx, 'map.rocket', 24, 154, { frame: f });
      drawFigure(ctx, G.game.hero + '.stand', 92, 158, 0, '#f8d830');
      drawFigure(ctx, 'oin.cheer', 140, 158, f, '#f07818');
      G.text(ctx, 'YOU BEAT IT ALL!', G.W / 2, 28, '#ffe060', { align: 'center', scale: 2, shadow: '#000' });
      G.text(ctx, 'EARTH, SPACE, VOLCANO, VENUS & OCEAN!', G.W / 2, 56, '#80f8ff', { align: 'center', shadow: '#000' });
      G.text(ctx, 'CHAMPION ' + String(G.game.hero).toUpperCase() + '!', G.W / 2, 120, '#fff', { align: 'center', shadow: '#000' });
      if (this.t > 2 && Math.floor(this.t * 2) % 2 === 0) {
        G.text(ctx, G.input.touch ? 'PRESS JUMP' : 'PRESS ENTER', G.W / 2, 214, '#fff', { align: 'center', shadow: '#000' });
      }
    }
  });
})();
