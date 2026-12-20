/*
 * oin.js  (TASK D owns this file)
 * -------------------------------
 * Oin, the kidnapped sister. She waits at the end of level 4, hops happily
 * and floats little hearts. Touch her to win the game.
 * Sprites: 'oin.cheer' (2 frames) or 'oin.stand'.
 */
(function () {
  'use strict';

  var HOP_SPEED = 170;      // little happy hop (px/s)
  var HOP_EVERY = 1.2;      // seconds between hops
  var HEART_EVERY = 0.7;    // seconds between hearts

  class Oin extends G.Entity {
    constructor(props) {
      super(props);
      this.w = 12; this.h = 15; this.color = '#f8d830';
      this.facing = -1;     // she looks back toward the hero
      this.hopTimer = 0.5;
      this.heartTimer = 0;
      this.hearts = [];
      this.won = false;
    }
    update(dt) {
      this.applyGravity(dt);
      this.moveAndCollide(dt);
      this.hopTimer -= dt;
      if (this.onGround && this.hopTimer <= 0) { this.vy = -HOP_SPEED; this.hopTimer = HOP_EVERY; }
      this.heartTimer -= dt;
      if (this.heartTimer <= 0) {
        this.heartTimer = HEART_EVERY;
        this.hearts.push({ x: this.x + this.w / 2 + (Math.random() * 10 - 5), y: this.y - 2, t: 0 });
      }
      this.hearts.forEach(function (h) { h.t += dt; h.y -= 14 * dt; });
      this.hearts = this.hearts.filter(function (h) { return h.t < 1.2; });
      var p = G.level && G.level.player;
      if (!this.won && p && !p.dead) {
        var bodies = p.bodies ? p.bodies() : [p];
        for (var i = 0; i < bodies.length; i++) {
          if (this.overlaps(bodies[i])) { this.won = true; G.level.win(); break; }
        }
      }
    }
    drawHearts(ctx, cam) {
      this.hearts.forEach(function (h) {
        if (!G.sprites.draw(ctx, 'ui.heart', Math.round(h.x) - 4 - cam.ox, Math.round(h.y) - cam.oy, { alpha: 1 - h.t / 1.2 })) {
          G.text(ctx, '@', Math.round(h.x) - 3 - cam.ox, Math.round(h.y) - cam.oy, '#f04058');
        }
      });
    }
    draw(ctx, cam) {
      this.drawHearts(ctx, cam);
      var opts = { flipX: this.facing < 0, frame: G.sprites.frameAt('oin.cheer', this.age || 0, 4) };
      if (this.drawSprite(ctx, cam, 'oin.cheer', opts)) return;
      if (this.drawSprite(ctx, cam, 'oin.stand', { flipX: this.facing < 0 })) return;
      this.drawBox(ctx, cam);
      ctx.fillStyle = '#f07818';
      ctx.fillRect(Math.round(this.x) - cam.ox, Math.round(this.y) - cam.oy, this.w, 4);
    }
  }
  G.entities.register('oin', Oin);
})();
