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
  G.powerups.register('quadruple', { name: 'QUAD' });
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
  G.powerups.register('megaflower', { name: 'MEGA FLWR', onUse: shootFromAllBodies('megaflower') });
  G.powerups.register('iceflower', { name: 'ICE FLWR', onUse: shootFromAllBodies('iceflower') });
  G.powerups.register('speedmush', { name: 'SPEED' });
  G.powerups.register('starmush', { name: 'STAR' });
  G.powerups.register('magnetmush', {
    name: 'MAGNET',
    onUse: function (player) {
      var now = G.level.time;
      if (player.shotReadyAt > now) return;
      player.shotReadyAt = now + 0.55;
      G.audio.sfx('bumper');
      var bodies = player.bodies ? player.bodies() : [player];
      bodies.forEach(function (b) {
        if (G.clones && G.clones.poof) G.clones.poof({ x: b.x - 10, y: b.y - 10, w: b.w + 20, h: b.h + 20 });
        G.level.entities.forEach(function (e) {
          if (e.remove) return;
          var dx = e.cx - b.cx, dy = e.cy - b.cy;
          var d = Math.sqrt(dx * dx + dy * dy);
          if ((e.type === 'mushroom' || e.type === 'coin') && d < 160) {
            e.x = b.x; e.y = b.y;
          } else if (e.isEnemy && e.alive && d < 88) {
            if (e.hitBy) e.hitBy('destroyer', b);
          }
        });
      });
      if (G.level) G.level.spawn('popup', { x: player.cx, y: player.y - 6, text: 'PULSE!', color: '#40f0ff', altColor: '#ff4888', life: 0.5 });
    }
  });

  G.powerups.register('verity', {
    name: 'VERITY',
    onUse: function (player) {
      if (G.verity && G.verity.waveFromPlayer) G.verity.waveFromPlayer(player);
    }
  });

  var COLORS = {
    grow: '#f878a8', cloud: '#fcfcfc', double: '#20a020', triple: '#2050d0', quadruple: '#9028e8',
    destroyer: '#101010', oneup: '#e82020', shield: '#38e8ff', laser: '#38f8ff', jet: '#ff9820', fire: '#ff5818',
    megaflower: '#ff48b8', iceflower: '#40d8ff', speedmush: '#ffe830', magnetmush: '#ff2848', starmush: '#ffe840',
    verity: '#ffe838'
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
      var isFlower = (this.kind === 'megaflower' || this.kind === 'iceflower' || this.kind === 'verity');
      if (isFlower) {
        this.vx = 0;
        if (this.kind !== 'verity') this.applyGravity(dt);
        this.moveAndCollide(dt);
      } else {
        this.vx = 50 * this.facing;
        this.applyGravity(dt);
        this.moveAndCollide(dt);
        if (this.hitWall) this.facing = -this.hitWall;
      }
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
      var name = 'mush.' + this.kind;
      var frame = G.sprites.frameAt(name, this.age, 6);
      if (this.drawSprite(ctx, cam, name, { frame: frame })) return;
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
  class Coin extends G.Entity {
    constructor(props) {
      super(props);
      this.w = 10; this.h = 12;
      this.solid = false;
      this.gravity = 0;
      this.z = 2;
      this.baseY = null;
      this.phase = ((props && props.x) || 0) * 0.08;
      this.pop = !!(props && props.pop);
      if (this.pop) {
        this.vy = -210;
        this.z = 12;
        this.alwaysActive = true;
      }
    }
    update(dt) {
      if (this.pop) {
        this.y += this.vy * dt;
        this.vy += 560 * dt;
        if (this.age > 0.55) this.remove = true;
        return;
      }
      if (this.baseY === null) this.baseY = this.y;
      this.y = this.baseY + Math.sin(this.age * 4.5 + this.phase) * 2;
      var p = G.level && G.level.player;
      if (!p || p.dead) return;
      var bodies = p.bodies ? p.bodies() : [p];
      for (var i = 0; i < bodies.length; i++) {
        if (this.overlaps(bodies[i])) {
          this.remove = true;
          var gotOneUp = G.game.addCoin ? G.game.addCoin(1) : false;
          if (gotOneUp) {
            G.audio.sfx('oneup');
            if (G.level) G.level.spawn('popup', { x: this.cx, y: this.y - 4, text: '100! 1UP', color: '#ffe840', altColor: '#ff4848', life: 1.1 });
          } else {
            G.audio.sfx('coin');
          }
          return;
        }
      }
    }
    draw(ctx, cam) {
      var frame = G.sprites.frameAt('coin', this.age + this.phase * 0.25, this.pop ? 18 : 8);
      if (this.drawSprite(ctx, cam, 'coin', { frame: frame })) return;
      ctx.fillStyle = '#000'; ctx.fillRect(Math.round(this.x) - cam.ox, Math.round(this.y) - cam.oy, this.w, this.h);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(Math.round(this.x) - cam.ox + 1, Math.round(this.y) - cam.oy + 1, this.w - 2, this.h - 2);
    }
  }
  G.entities.register('coin', Coin);
})();
