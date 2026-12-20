/*
 * builtins.js  (CORE)
 * -------------------
 * A few small entity types every level can use:
 *   'goal'        touch it to finish the level        sprite: 'goal'  (16x48, flag pole)
 *   'checkpoint'  touch it to restart here on death   sprites: 'checkpoint', 'checkpoint.on' (16x32)
 *   'debris'      flying brick bits (spawned by breakTile) sprite: 'fx.debris' (8x8)
 */
(function () {
  'use strict';

  function touchingPlayer(e) {
    var p = G.level && G.level.player;
    if (!p || p.dead) return false;
    var bodies = p.bodies ? p.bodies() : [p];
    for (var i = 0; i < bodies.length; i++) {
      if (G.util.overlap(e, bodies[i])) return true;
    }
    return false;
  }

  class Goal extends G.Entity {
    constructor(props) { super(props); this.w = 16; this.h = 48; this.gravity = 0; this.solid = false; this.z = -1; }
    update() { if (touchingPlayer(this)) G.level.complete(); }
    draw(ctx, cam) {
      if (this.drawSprite(ctx, cam, 'goal')) return;
      var x = Math.round(this.x) - cam.ox, y = Math.round(this.y) - cam.oy;
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 7, y, 2, this.h);
      ctx.fillStyle = '#f83800'; ctx.fillRect(x + 9, y + 2, 7, 6);
    }
  }
  G.entities.register('goal', Goal);

  class Checkpoint extends G.Entity {
    constructor(props) { super(props); this.w = 16; this.h = 32; this.gravity = 0; this.solid = false; this.z = -1; this.reached = false; }
    update() {
      var cp = G.game.checkpoint;
      if (cp && cp.levelId === G.level.id && cp.x === this.tx) this.reached = true;
      if (!this.reached && touchingPlayer(this)) {
        this.reached = true;
        G.game.checkpoint = { levelId: G.level.id, x: this.tx, y: this.ty };
        G.audio.sfx('checkpoint');
      }
    }
    draw(ctx, cam) {
      if (this.drawSprite(ctx, cam, this.reached ? 'checkpoint.on' : 'checkpoint')) return;
      var x = Math.round(this.x) - cam.ox, y = Math.round(this.y) - cam.oy;
      ctx.fillStyle = '#ccc'; ctx.fillRect(x + 7, y, 2, this.h);
      ctx.fillStyle = this.reached ? '#00c800' : '#888'; ctx.fillRect(x + 9, y + 2, 6, 5);
    }
  }
  G.entities.register('checkpoint', Checkpoint);

  class Debris extends G.Entity {
    constructor(props) {
      super(props); this.w = 8; this.h = 8; this.solid = false; this.z = 20;
      this.vx = props.vx || 0; this.vy = props.vy || -200; this.color = '#b84c1c';
    }
    update(dt) {
      this.applyGravity(dt);
      this.x += this.vx * dt; this.y += this.vy * dt;
      if (this.age > 2) this.remove = true;
    }
    draw(ctx, cam) {
      if (this.drawSprite(ctx, cam, 'fx.debris', { flipX: (this.age * 10 | 0) % 2 === 1 })) return;
      this.drawBox(ctx, cam);
    }
  }
  G.entities.register('debris', Debris);
})();
