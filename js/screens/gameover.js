/*
 * gameover.js  (TASK E owns this file)
 * ------------------------------------
 * Game over (scene 'gameover'). After a moment, any key -> back to the pick screen.
 */
(function () {
  'use strict';
  G.scenes.register('gameover', {
    enter: function () { this.t = 0; G.audio.jingle('gameover'); },
    update: function (dt) {
      this.t += dt;
      if (this.t > 1 && G.input.anyPressed()) G.scenes.go('title');
      if (this.t > 12) G.scenes.go('title');
    },
    draw: function (ctx) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.W, G.H);
      G.text(ctx, 'GAME OVER', G.W / 2, 90, '#d82020', { align: 'center', scale: 3, shadow: '#601010' });
      var dead = G.sprites.draw(ctx, G.game.hero + '.dead', G.W / 2 - 16, 130, { scale: 2 });
      if (!dead) { ctx.fillStyle = '#606060'; ctx.fillRect(G.W / 2 - 12, 134, 24, 24); }
      G.text(ctx, 'OH NO WINS... THIS TIME!', G.W / 2, 176, '#fff', { align: 'center' });
      if (this.t > 1 && Math.floor(this.t * 2) % 2 === 0) {
        G.text(ctx, G.input.touch ? 'PRESS JUMP TO TRY AGAIN' : 'PRESS ENTER TO TRY AGAIN', G.W / 2, 208, '#f8d830', { align: 'center' });
      }
    }
  });
})();
