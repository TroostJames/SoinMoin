/*
 * title.js  (TASK E owns this file)
 * ---------------------------------
 * Title + Soin/Moin pick screen (scene 'title').
 * Left/Right choose, Enter or Space starts -> G.game.newGame(hero).
 */
(function () {
  'use strict';
  var HEROES = ['soin', 'moin'];
  var BOOT_COLOR = ['#d82020', '#20a020'];

  // Fallback figure when the hero sprite is missing.
  function drawHeroBox(ctx, i, x, y) {
    ctx.fillStyle = '#f8d830'; ctx.fillRect(x, y, 32, 32);
    ctx.fillStyle = '#f07818'; ctx.fillRect(x, y, 32, 10);
    ctx.fillStyle = BOOT_COLOR[i]; ctx.fillRect(x, y + 26, 32, 6);
  }

  function drawClouds(ctx, t) {
    ctx.fillStyle = '#fff';
    for (var i = 0; i < 3; i++) {
      var x = ((i * 110 + t * 8) % (G.W + 60)) - 40, y = 96 + i * 12;
      ctx.fillRect(x, y, 30, 8); ctx.fillRect(x + 6, y - 5, 18, 6);
    }
  }

  G.scenes.register('title', {
    enter: function () {
      this.sel = HEROES.indexOf(G.game.hero);
      if (this.sel < 0) this.sel = 0;
      this.t = 0;
      G.audio.playMusic('title');
    },
    update: function (dt) {
      this.t += dt;
      if (G.input.pressed('left') || G.input.pressed('right')) { this.sel = 1 - this.sel; G.audio.sfx('select'); }
      if (G.input.anyPressed()) { G.audio.sfx('confirm'); G.game.newGame(HEROES[this.sel]); }
    },
    draw: function (ctx) {
      ctx.fillStyle = '#5c94fc'; ctx.fillRect(0, 0, G.W, G.H);
      drawClouds(ctx, this.t);
      // ground strip
      ctx.fillStyle = '#c84c0c'; ctx.fillRect(0, 196, G.W, 44);
      ctx.fillStyle = '#38a038'; ctx.fillRect(0, 196, G.W, 6);

      var bob = Math.round(Math.sin(this.t * 3) * 2);
      G.text(ctx, 'SOIN & MOIN', G.W / 2, 28 + bob, '#f8d830', { align: 'center', scale: 3, shadow: '#000' });
      G.text(ctx, 'ADVENTURES', G.W / 2, 58, '#fff', { align: 'center', scale: 2, shadow: '#000' });
      G.text(ctx, 'OH NO TOOK OIN! GO SAVE HER!', G.W / 2, 82, '#fff', { align: 'center', shadow: '#000' });

      for (var i = 0; i < 2; i++) {
        var cx = 80 + i * 96, y = 164;
        var picked = this.sel === i;
        var hop = picked ? -Math.abs(Math.round(Math.sin(this.t * 6) * 4)) : 0;
        var name = HEROES[i];
        var ok = G.sprites.draw(ctx, name + (picked ? '.walk' : '.stand'), cx - 24, y - 48 + hop, { scale: 3, frame: Math.floor(this.t * 6) % 2 });
        if (!ok) ok = G.sprites.draw(ctx, name + '.stand', cx - 24, y - 48 + hop, { scale: 3 });
        if (!ok) drawHeroBox(ctx, i, cx - 16, y - 32 + hop);
        G.text(ctx, name.toUpperCase(), cx, 170, picked ? '#fff' : '#a0a0a0', { align: 'center', shadow: '#000' });
        if (picked && Math.floor(this.t * 3) % 2 === 0) G.text(ctx, '>', cx - 34, 170, '#fff', { shadow: '#000' });
      }
      G.text(ctx, G.input.touch ? '< > CHOOSE   JUMP = START' : '< > CHOOSE   ENTER = START', G.W / 2, 214, '#fff', { align: 'center', shadow: '#000' });
      G.text(ctx, 'V2', G.W - 6, G.H - 12, '#f8d830', { align: 'right', shadow: '#000' });
    }
  });
})();
