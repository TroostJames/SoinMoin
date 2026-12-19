/*
 * minions.js  (TASK C owns this file)
 * -----------------------------------
 * flapno  - flying minion; floats up and down in a sine wave and drifts a little
 *           side to side. Stompable. props.range = bob height in tiles (default 2).
 * spikeno - spiky walker; slow, turns at walls AND ledges. NOT stompable:
 *           use the sword, a cloud or the destroyer.
 */
(function () {
  'use strict';

  // ---------------------------------------------------------------- Flap No
  var BOB_SPEED = 2;      // radians per second
  var DRIFT = 20;         // px/s sideways

  class FlapNo extends G.Enemy {
    constructor(props) {
      super(props);
      this.w = 14; this.h = 14;
      this.facing = -1;
      this.gravity = 0;
      this.solid = false;          // floats through everything
      this.color = '#c04080';
      this.range = (this.props.range != null ? this.props.range : 2) * 16;
      this.baseY = null;
      this.phase = 0;
      this.driftT = 0;
    }
    think(dt) {
      if (this.baseY === null) this.baseY = this.y;   // remember where we were placed
      this.phase += BOB_SPEED * dt;
      this.y = this.baseY + Math.sin(this.phase) * this.range / 2;
      // drift left for a bit, then right, so it covers some ground
      this.driftT += dt;
      if (this.driftT > 2.5) { this.driftT = 0; this.facing = -this.facing; }
      this.x += DRIFT * this.facing * dt;
    }
    draw(ctx, cam) {
      var t = G.level ? G.level.time : 0;
      var name = 'flapno.fly';
      var o = { frame: G.sprites.frameAt(name, t, 8), flipX: this.facing > 0, flipY: !this.alive };
      if (!this.drawSprite(ctx, cam, name, o)) this.drawBox(ctx, cam);
    }
  }
  G.enemies.register('flapno', FlapNo);

  // --------------------------------------------------------------- Spike No
  var SPIKE_SPEED = 22;

  class SpikeNo extends G.Enemy {
    constructor(props) {
      super(props);
      this.w = 14; this.h = 14;
      this.facing = -1;
      this.stompable = false;     // ouch! jumping on spikes hurts
      this.color = '#7a2a8a';
    }
    think(dt) {
      this.vx = SPIKE_SPEED * this.facing;
      this.applyGravity(dt);
      this.moveAndCollide(dt);
      if (this.hitWall) this.facing = -this.hitWall;
      // turn around at a ledge instead of falling
      else if (this.onGround && !this.groundAhead()) this.facing = -this.facing;
    }
  }
  G.enemies.register('spikeno', SpikeNo);
})();
