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
      ctx.fillStyle = '#080828'; ctx.fillRect(0, 0, G.W, G.H);
      // twinkling victory starfield
      for (var st = 0; st < 36; st++) {
        if (Math.sin(this.t * 3 + st) < -0.5) continue;
        ctx.fillStyle = st % 5 === 0 ? '#88e8ff' : '#fcfcfc';
        ctx.fillRect((st * 53 + 11) % G.W, (st * 29 + 7) % 184, 1, 1);
      }
      for (var i = 0; i < this.sparks.length; i++) {
        var s = this.sparks[i];
        ctx.fillStyle = s.c; ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
      }
      // lunar surface celebration
      ctx.fillStyle = '#383c5c'; ctx.fillRect(0, 190, G.W, 50);
      ctx.fillStyle = '#88b8ff'; ctx.fillRect(0, 190, G.W, 3);
      var f = Math.floor(this.t * 4) % 2;
      G.sprites.draw(ctx, 'map.rocket', 24, 154, { frame: f });
      drawFigure(ctx, G.game.hero + '.stand', 92, 158, 0, '#f8d830');
      drawFigure(ctx, 'oin.cheer', 140, 158, f, '#f07818');
      G.text(ctx, 'GALAXY SAVED!', G.W / 2, 34, '#60f0ff', { align: 'center', scale: 2, shadow: '#000' });
      G.text(ctx, 'YOU SAVED OIN & SPACE!', G.W / 2, 64, '#f8d830', { align: 'center', shadow: '#000' });
      G.text(ctx, 'THANK YOU ' + String(G.game.hero).toUpperCase() + '!', G.W / 2, 124, '#fff', { align: 'center', shadow: '#000' });
      if (this.t > 2 && Math.floor(this.t * 2) % 2 === 0) {
        G.text(ctx, G.input.touch ? 'PRESS JUMP' : 'PRESS ENTER', G.W / 2, 214, '#fff', { align: 'center', shadow: '#000' });
      }
    }
  });
})();
