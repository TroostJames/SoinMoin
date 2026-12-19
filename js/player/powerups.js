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
      var cd = kind === 'fire' ? 0.22 : 0.3;
      if (player.shotReadyAt > now) return;          // small cooldown: no machine-gunning
      player.shotReadyAt = now + cd;
      var bodies = player.bodies ? player.bodies() : [player];
      bodies.forEach(function (b) { G.shots.fire(kind, b); });
    };
  }

  G.powerups.register('grow', { name: 'GROW' });
  G.powerups.register('cloud', { name: 'CLOUD', onUse: shootFromAllBodies('cloud') });
  G.powerups.register('double', { name: 'DOUBLE' });     // clones are managed by player.syncClones()
  G.powerups.register('triple', { name: 'TRIPLE' });
  G.powerups.register('destroyer', { name: 'DESTROYER', onUse: shootFromAllBodies('destroyer') });
  G.powerups.register('oneup', { name: '1UP' });
  G.powerups.register('shield', { name: 'SHIELD' });
  G.powerups.register('laser', { name: 'LASER', onUse: shootFromAllBodies('laser') });
  G.powerups.register('jet', {
    name: 'JET',
    onUse: function (player) {
      var bodies = player.bodies ? player.bodies() : [player];
      bodies.forEach(function (b) { if (b.jetBoost) b.jetBoost(false); });
    }
  });
  G.powerups.register('fire', { name: 'FIRE', onUse: shootFromAllBodies('fire') });

  var COLORS = {
    grow: '#f878a8', cloud: '#fcfcfc', double: '#20a020', triple: '#2050d0',
    destroyer: '#101010', oneup: '#e82020', shield: '#38e8ff', laser: '#38f8ff', jet: '#ff9820', fire: '#ff5818'
  };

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

  class Popup extends G.Entity {
    constructor(props) {
      super(props);
      this.text = props.text || '';
      this.color = props.color || '#fcfcfc';
      this.altColor = props.altColor || null;
      this.life = props.life || 1.0;
      this.vy = props.vy != null ? props.vy : -36;
      this.gravity = 0;
      this.solid = false;
      this.z = 30;
    }
    update(dt) {
      this.y += this.vy * dt;
      if (this.age >= this.life) this.remove = true;
    }
    draw(ctx, cam) {
      var col = (this.altColor && Math.floor(this.age * 10) % 2 === 1) ? this.altColor : this.color;
      G.text(ctx, this.text, Math.round(this.x) - cam.ox, Math.round(this.y) - cam.oy, col, { align: 'center', shadow: '#000' });
    }
  }
  G.entities.register('popup', Popup);
})();
