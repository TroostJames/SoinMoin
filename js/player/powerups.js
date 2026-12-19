/*
 * powerups.js  (TASK B owns this file)
 * ------------------------------------
 * PLACEHOLDER. Defines the 5 power-ups and the 'mushroom' item entity that pops
 * out of "?" blocks.
 *
 *   G.powerups.register(kind, { name, onCollect(player), onUse(player) })
 *   kinds: 'grow' | 'cloud' | 'double' | 'triple' | 'destroyer'
 *   onUse is called when Z is pressed while G.game.power === kind.
 *
 * Mushroom entity: type 'mushroom', props.kind, props.fromBlock.
 * Sprite names: 'mush.grow', 'mush.cloud', 'mush.double', 'mush.triple', 'mush.destroyer'.
 */
(function () {
  'use strict';

  // Shooting power-ups: every body (the player and any clones) fires together.
  function shootFromAllBodies(kind) {
    return function (player) {
      var now = G.level.time;
      if (player.shotReadyAt > now) return;          // small cooldown: no machine-gunning
      player.shotReadyAt = now + 0.3;
      var bodies = player.bodies ? player.bodies() : [player];
      bodies.forEach(function (b) { G.shots.fire(kind, b); });
    };
  }

  G.powerups.register('grow', { name: 'GROW' });
  G.powerups.register('cloud', { name: 'CLOUD', onUse: shootFromAllBodies('cloud') });
  G.powerups.register('double', { name: 'DOUBLE' });     // clones are managed by player.syncClones()
  G.powerups.register('triple', { name: 'TRIPLE' });
  G.powerups.register('destroyer', { name: 'DESTROYER', onUse: shootFromAllBodies('destroyer') });

  var COLORS = { grow: '#f878a8', cloud: '#fcfcfc', double: '#20a020', triple: '#2050d0', destroyer: '#101010' };

  class Mushroom extends G.Entity {
    constructor(props) {
      super(props);
      this.kind = props.kind || 'grow';
      this.w = 14; this.h = 14;
      this.rising = props.fromBlock ? 16 : 0;    // pixels left to rise out of the block
      this.z = -2;                                 // behind blocks while rising
      this.facing = 1;
    }
    update(dt) {
      if (this.rising > 0) {
        this.y -= 30 * dt; this.rising -= 30 * dt;
        if (this.rising <= 0) { this.z = 0; this.x += 1; }
        return;
      }
      this.vx = 50 * this.facing;
      this.applyGravity(dt);
      this.moveAndCollide(dt);
      if (this.hitWall) this.facing = -this.hitWall;
      var p = G.level.player;
      if (p && !p.dead && this.touchedBy(p)) { p.collectPowerup(this.kind); this.remove = true; }
    }
    // Touched by the player or any of his clones?
    touchedBy(p) {
      var bodies = p.bodies ? p.bodies() : [p];
      for (var i = 0; i < bodies.length; i++) if (this.overlaps(bodies[i])) return true;
      return false;
    }
    draw(ctx, cam) {
      if (this.drawSprite(ctx, cam, 'mush.' + this.kind)) return;
      this.drawBox(ctx, cam, COLORS[this.kind]);
    }
  }
  G.entities.register('mushroom', Mushroom);
})();
