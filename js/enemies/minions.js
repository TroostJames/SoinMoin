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

  // ----------------------------------------------------------------- Blorb (Space walker)
  class Blorb extends G.Enemy {
    constructor(props) {
      super(props);
      this.w = 14; this.h = 14;
      this.facing = -1;
      this.color = '#38d890';
    }
    think(dt) {
      this.vx = 34 * this.facing;
      this.applyGravity(dt);
      this.moveAndCollide(dt);
      if (this.hitWall) this.facing = -this.hitWall;
    }
  }
  G.enemies.register('blorb', Blorb);

  // ------------------------------------------------------------------- UFO (Space flyer)
  class UFO extends FlapNo {
    constructor(props) {
      super(props);
      this.color = '#a8c8f8';
    }
    draw(ctx, cam) {
      var t = G.level ? G.level.time : 0;
      var name = 'ufo.fly';
      var o = { frame: G.sprites.frameAt(name, t, 8), flipX: this.facing > 0, flipY: !this.alive };
      if (!this.drawSprite(ctx, cam, name, o)) this.drawBox(ctx, cam);
    }
  }
  G.enemies.register('ufo', UFO);

  // ---------------------------------------------------------------- ZapBot (Space spiky bot)
  class ZapBot extends SpikeNo {
    constructor(props) {
      super(props);
      this.color = '#58c0ff';
    }
  }
  G.enemies.register('zapbot', ZapBot);

  // --------------------------------------------------------------- Magmite (Volcano walker)
  class Magmite extends G.Enemy {
    constructor(props) {
      super(props);
      this.w = 14; this.h = 14;
      this.facing = -1;
      this.color = '#e85818';
    }
    think(dt) {
      this.vx = 32 * this.facing;
      this.applyGravity(dt);
      this.moveAndCollide(dt);
      if (this.hitWall) this.facing = -this.hitWall;
    }
  }
  G.enemies.register('magmite', Magmite);

  // -------------------------------------------------------------- EmberBat (Volcano flyer)
  class EmberBat extends FlapNo {
    constructor(props) {
      super(props);
      this.color = '#ff7020';
    }
    draw(ctx, cam) {
      var t = G.level ? G.level.time : 0;
      var name = 'emberbat.fly';
      var o = { frame: G.sprites.frameAt(name, t, 9), flipX: this.facing > 0, flipY: !this.alive };
      if (!this.drawSprite(ctx, cam, name, o)) this.drawBox(ctx, cam);
    }
  }
  G.enemies.register('emberbat', EmberBat);

  // ----------------------------------------------------------- CinderSpike (Volcano spiky crab)
  class CinderSpike extends SpikeNo {
    constructor(props) {
      super(props);
      this.color = '#d83818';
    }
  }
  G.enemies.register('cinderspike', CinderSpike);

  // -------------------------------------------------------------- LavaBlob (Volcano hopper)
  class LavaBlob extends G.Enemy {
    constructor(props) {
      super(props);
      this.w = 14; this.h = 14;
      this.facing = -1;
      this.color = '#ff8818';
      this.hopTimer = 0.6 + (props.x ? (Math.abs(props.x) % 5) * 0.15 : 0);
      this.wasOnGround = false;
    }
    think(dt) {
      if (this.onGround) {
        this.vx = 0;
        if (!this.wasOnGround) {
          this.hopTimer = 0.85;
        }
        this.hopTimer -= dt;
        if (this.hopTimer <= 0) {
          var p = G.level && G.level.player;
          if (p && Math.abs(p.cx - this.cx) < 180) {
            this.facing = p.cx < this.cx ? -1 : 1;
          } else if (!this.groundAhead()) {
            this.facing = -this.facing;
          }
          this.vy = -210;
          this.vx = 42 * this.facing;
        }
      } else {
        this.vx = 42 * this.facing;
      }
      this.wasOnGround = this.onGround;
      this.applyGravity(dt);
      this.moveAndCollide(dt);
      if (this.hitWall) {
        this.facing = -this.hitWall;
        this.vx = 42 * this.facing;
      }
    }
    draw(ctx, cam) {
      var name = 'lavablob.hop';
      var frame = (!this.alive || !this.onGround) ? 1 : 0;
      var o = { frame: frame, flipX: this.facing > 0, flipY: !this.alive };
      if (!this.drawSprite(ctx, cam, name, o)) this.drawBox(ctx, cam);
    }
  }
  G.enemies.register('lavablob', LavaBlob);

  // ------------------------------------------------------------- SulfurSlime (Venus walker)
  class SulfurSlime extends G.Enemy {
    constructor(props) {
      super(props);
      this.w = 14; this.h = 14;
      this.facing = -1;
      this.color = '#a8e820';
    }
    think(dt) {
      this.vx = 36 * this.facing;
      this.applyGravity(dt);
      this.moveAndCollide(dt);
      if (this.hitWall) this.facing = -this.hitWall;
    }
  }
  G.enemies.register('sulfurslime', SulfurSlime);

  // --------------------------------------------------------------- CloudRay (Venus flyer)
  class CloudRay extends FlapNo {
    constructor(props) {
      super(props);
      this.color = '#38d8c8';
    }
    draw(ctx, cam) {
      var t = G.level ? G.level.time : 0;
      var name = 'cloudray.fly';
      var o = { frame: G.sprites.frameAt(name, t, 8), flipX: this.facing > 0, flipY: !this.alive };
      if (!this.drawSprite(ctx, cam, name, o)) this.drawBox(ctx, cam);
    }
  }
  G.enemies.register('cloudray', CloudRay);

  // -------------------------------------------------------------- SpikeStar (Venus spiky walker)
  class SpikeStar extends SpikeNo {
    constructor(props) {
      super(props);
      this.color = '#e8a830';
    }
  }
  G.enemies.register('spikestar', SpikeStar);

  // ---------------------------------------------------------------- CrabBot (Ocean walker)
  class CrabBot extends G.Enemy {
    constructor(props) {
      super(props);
      this.w = 14; this.h = 14;
      this.facing = -1;
      this.color = '#e83838';
    }
    think(dt) {
      this.vx = 36 * this.facing;
      this.applyGravity(dt);
      this.moveAndCollide(dt);
      if (this.hitWall) this.facing = -this.hitWall;
    }
  }
  G.enemies.register('crabbot', CrabBot);

  // --------------------------------------------------------------- JellyBob (Ocean swimmer/flyer)
  class JellyBob extends FlapNo {
    constructor(props) {
      super(props);
      this.color = '#ff68c0';
    }
    draw(ctx, cam) {
      var t = G.level ? G.level.time : 0;
      var name = 'jellybob.fly';
      var o = { frame: G.sprites.frameAt(name, t, 7), flipX: this.facing > 0, flipY: !this.alive };
      if (!this.drawSprite(ctx, cam, name, o)) this.drawBox(ctx, cam);
    }
  }
  G.enemies.register('jellybob', JellyBob);

  // ----------------------------------------------------------------- Puffer (Ocean spiky walker)
  class Puffer extends SpikeNo {
    constructor(props) {
      super(props);
      this.color = '#f8d030';
    }
  }
  G.enemies.register('puffer', Puffer);
})();
