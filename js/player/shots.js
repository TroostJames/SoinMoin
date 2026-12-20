/*
 * shots.js  (TASK B owns this file)
 * ---------------------------------
 *   'cloudshot'      a puff that flies forward; enemy.hitBy('cloud') (flies up, falls)
 *   'destroyershot'  a blast that destroys any enemy and breaks blocks in its path
 *
 *   G.shots.fire(kind, body)   body = the player or a clone; kind 'cloud' | 'destroyer'
 */
(function () {
  'use strict';
  var T = G.TILE;
  var MAX_SHOTS_PER_BODY = 3;

  class Shot extends G.Entity {
    constructor(props) {
      super(props);
      this.dir = props.dir || 1;
      this.owner = props.owner || null;
      this.gravity = 0; this.solid = false;
      this.alwaysActive = true; this.z = 9;
      this.life = 1.6;
    }
    // Returns true if the shot ran into a wall.
    hitsWall() {
      var map = G.level.map;
      return map.isSolid(Math.floor((this.dir > 0 ? this.x + this.w : this.x) / T), Math.floor(this.cy / T));
    }
    update(dt) {
      this.life -= dt;
      this.x += this.vx * dt;
      var cam = G.level.camera;
      if (this.life <= 0 || this.x < cam.x - 40 || this.x > cam.x + G.W + 40) { this.remove = true; return; }
      this.move(dt);
    }
    move() {}
  }

  class CloudShot extends Shot {
    constructor(props) {
      super(props);
      this.w = 10; this.h = 8;
      this.vx = 170 * this.dir;
    }
    move() {
      if (this.hitsWall()) { this.remove = true; return; }
      var self = this;
      G.level.enemies().forEach(function (e) {
        if (self.remove || !self.overlaps(e)) return;
        if (e.hitBy('cloud', self)) { self.remove = true; G.audio.sfx('hit'); }
      });
    }
    draw(ctx, cam) {
      var frame = G.sprites.frameAt('shot.cloud', this.age, 8);
      if (this.drawSprite(ctx, cam, 'shot.cloud', { frame: frame, flipX: this.dir < 0 })) return;
      var x = Math.round(this.cx) - cam.ox, y = Math.round(this.cy) - cam.oy;
      ctx.fillStyle = '#fff';
      ctx.fillRect(x - 5, y - 2, 10, 5); ctx.fillRect(x - 3, y - 4, 6, 8);
    }
  }

  class DestroyerShot extends Shot {
    constructor(props) {
      super(props);
      this.w = 12; this.h = 12;
      this.vx = 220 * this.dir;
      this.hit = [];
    }
    move() {
      var self = this, map = G.level.map;
      // Blocks in front: break them if we can, stop at things we can't (like ground).
      var tx = Math.floor((this.dir > 0 ? this.x + this.w : this.x) / T);
      for (var ty = Math.floor(this.y / T); ty <= Math.floor((this.y + this.h - 0.01) / T); ty++) {
        if (!map.isSolid(tx, ty)) continue;
        if (!G.level.breakTile(tx, ty, true)) { this.remove = true; return; }
      }
      G.level.enemies().forEach(function (e) {
        if (self.remove || self.hit.indexOf(e) >= 0 || !self.overlaps(e)) return;
        self.hit.push(e);
        e.hitBy('destroyer', self);
        if (e.isBoss) self.remove = true;     // a boss soaks up the blast
      });
    }
    draw(ctx, cam) {
      var frame = G.sprites.frameAt('shot.destroyer', this.age, 10);
      if (this.drawSprite(ctx, cam, 'shot.destroyer', { frame: frame, flipX: this.dir < 0 })) return;
      var x = Math.round(this.x) - cam.ox, y = Math.round(this.y) - cam.oy;
      ctx.fillStyle = '#101010'; ctx.fillRect(x, y, this.w, this.h);
      ctx.fillStyle = '#e02020'; ctx.fillRect(x + 3, y + 3, 6, 6);
    }
  }

  class LaserShot extends Shot {
    constructor(props) {
      super(props);
      this.w = 16; this.h = 6;
      this.vx = 300 * this.dir;
      this.hit = [];
      this.life = 1.2;
    }
    move() {
      if (this.hitsWall()) { this.remove = true; return; }
      var self = this;
      G.level.enemies().forEach(function (e) {
        if (self.remove || self.hit.indexOf(e) >= 0 || !self.overlaps(e)) return;
        self.hit.push(e);
        if (e.hitBy('laser', self)) G.audio.sfx('hit');
        if (e.isBoss) self.remove = true;
      });
    }
    draw(ctx, cam) {
      var frame = G.sprites.frameAt('shot.laser', this.age, 14);
      if (this.drawSprite(ctx, cam, 'shot.laser', { frame: frame, flipX: this.dir < 0 })) return;
      var x = Math.round(this.x) - cam.ox, y = Math.round(this.y) - cam.oy;
      ctx.fillStyle = '#38f8ff'; ctx.fillRect(x, y, this.w, this.h);
      ctx.fillStyle = '#fcfcfc'; ctx.fillRect(x + 2, y + 2, this.w - 4, 2);
    }
  }

  class FireShot extends Shot {
    constructor(props) {
      super(props);
      this.w = 8; this.h = 8;
      this.vx = 185 * this.dir;
      this.vy = 20;
      this.gravity = 920;
      this.solid = true;
      this.life = 2.8;
      this.bounces = 0;
    }
    pop() {
      this.remove = true;
      if (G.clones && G.clones.poof) {
        G.clones.poof({ x: this.x - 2, y: this.y - 2, w: 12, h: 12 });
      }
    }
    update(dt) {
      this.life -= dt;
      var cam = G.level.camera;
      if (this.life <= 0 || this.x < cam.x - 40 || this.x > cam.x + G.W + 40 || this.y > G.level.map.pxH + 32) {
        this.remove = true;
        return;
      }
      this.vx = 185 * this.dir;
      this.applyGravity(dt);
      this.moveAndCollide(dt);
      if (this.hitWall) {
        G.audio.sfx('bump');
        this.pop();
        return;
      }
      if (this.onGround) {
        this.vy = -215;
        this.bounces += 1;
        if (this.bounces > 5) { this.pop(); return; }
      }
      var self = this;
      G.level.enemies().forEach(function (e) {
        if (self.remove || !self.overlaps(e)) return;
        if (e.hitBy('fire', self)) {
          G.audio.sfx('hit');
          self.pop();
        }
      });
    }
    draw(ctx, cam) {
      var frame = G.sprites.frameAt('shot.fire', this.age, 16);
      if (this.drawSprite(ctx, cam, 'shot.fire', { frame: frame, flipX: this.dir < 0 })) return;
      var x = Math.round(this.cx) - cam.ox, y = Math.round(this.cy) - cam.oy;
      ctx.fillStyle = '#ff5818'; ctx.fillRect(x - 4, y - 4, 8, 8);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(x - 2, y - 2, 4, 4);
    }
  }

  class MegaShot extends Shot {
    constructor(props) {
      super(props);
      this.w = 12; this.h = 12;
      this.vx = 250 * this.dir;
      this.vy = props.vy || 0;
      this.hit = [];
      this.life = 1.5;
    }
    update(dt) {
      this.life -= dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      var cam = G.level.camera;
      if (this.life <= 0 || this.x < cam.x - 40 || this.x > cam.x + G.W + 40 || this.y < -20 || this.y > G.level.map.pxH + 32) {
        this.remove = true; return;
      }
      this.move(dt);
    }
    move() {
      var self = this, map = G.level.map;
      var tx = Math.floor((this.dir > 0 ? this.x + this.w : this.x) / T);
      var ty = Math.floor(this.cy / T);
      if (map.isSolid(tx, ty)) {
        if (!G.level.breakTile(tx, ty, true)) { this.remove = true; return; }
      }
      G.level.enemies().forEach(function (e) {
        if (self.remove || self.hit.indexOf(e) >= 0 || !self.overlaps(e)) return;
        self.hit.push(e);
        if (e.hitBy('destroyer', self)) G.audio.sfx('hit');
        if (e.isBoss) self.remove = true;
      });
    }
    draw(ctx, cam) {
      var frame = G.sprites.frameAt('shot.megaflower', this.age, 16);
      if (this.drawSprite(ctx, cam, 'shot.megaflower', { frame: frame })) return;
      var x = Math.round(this.cx) - cam.ox, y = Math.round(this.cy) - cam.oy;
      ctx.fillStyle = '#ff48b8'; ctx.fillRect(x - 5, y - 5, 10, 10);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(x - 2, y - 2, 4, 4);
    }
  }

  class IceShot extends Shot {
    constructor(props) {
      super(props);
      this.w = 8; this.h = 8;
      this.vx = 175 * this.dir;
      this.vy = 10;
      this.gravity = 880;
      this.solid = true;
      this.life = 3.0;
      this.bounces = 0;
    }
    pop() {
      this.remove = true;
      if (G.clones && G.clones.poof) G.clones.poof({ x: this.x - 2, y: this.y - 2, w: 12, h: 12 });
    }
    update(dt) {
      this.life -= dt;
      var cam = G.level.camera;
      if (this.life <= 0 || this.x < cam.x - 40 || this.x > cam.x + G.W + 40 || this.y > G.level.map.pxH + 32) {
        this.remove = true; return;
      }
      this.vx = 175 * this.dir;
      this.applyGravity(dt);
      this.moveAndCollide(dt);
      if (this.hitWall) { G.audio.sfx('bump'); this.pop(); return; }
      if (this.onGround) {
        this.vy = -210; this.bounces += 1;
        if (this.bounces > 6) { this.pop(); return; }
      }
      var self = this;
      G.level.enemies().forEach(function (e) {
        if (self.remove || !self.overlaps(e)) return;
        if (e.hitBy('cloud', self)) {
          G.audio.sfx('shieldpop');
          self.pop();
        }
      });
    }
    draw(ctx, cam) {
      var frame = G.sprites.frameAt('shot.iceflower', this.age, 14);
      if (this.drawSprite(ctx, cam, 'shot.iceflower', { frame: frame })) return;
      var x = Math.round(this.cx) - cam.ox, y = Math.round(this.cy) - cam.oy;
      ctx.fillStyle = '#40d8ff'; ctx.fillRect(x - 4, y - 4, 8, 8);
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, y - 2, 4, 4);
    }
  }

  G.entities.register('cloudshot', CloudShot);
  G.entities.register('destroyershot', DestroyerShot);
  G.entities.register('lasershot', LaserShot);
  G.entities.register('fireshot', FireShot);
  G.entities.register('megaflowershot', MegaShot);
  G.entities.register('iceflowershot', IceShot);

  G.shots = {
    fire: function (kind, body) {
      if (kind === 'megaflower') {
        var mineM = G.level.entities.filter(function (e) { return e.type === 'megaflowershot' && e.owner === body && !e.remove; });
        if (mineM.length >= 6) return false;
        var mdir = body.facing || 1;
        var sx = mdir > 0 ? body.x + body.w : body.x - 12;
        var sy = body.y + body.h / 2 - 6;
        [-75, 0, 75].forEach(function (vy) {
          G.level.spawn('megaflowershot', { x: sx, y: sy, dir: mdir, vy: vy, owner: body });
        });
        if (!body.isClone) G.audio.sfx('confetti');
        return true;
      }
      var type = kind + 'shot';
      var mine = G.level.entities.filter(function (e) { return e.type === type && e.owner === body && !e.remove; });
      if (mine.length >= MAX_SHOTS_PER_BODY) return false;
      var dir = body.facing || 1;
      var w = kind === 'laser' ? 16 : (kind === 'fire' || kind === 'iceflower') ? 8 : 12;
      var yOff = kind === 'laser' ? body.h / 2 - 3 : (kind === 'fire' || kind === 'iceflower') ? body.h / 2 - 4 : body.h / 2 - 5;
      var shot = G.level.spawn(type, {
        x: dir > 0 ? body.x + body.w : body.x - w,
        y: body.y + yOff,
        dir: dir, owner: body
      });
      if (shot && !body.isClone) G.audio.sfx(kind === 'iceflower' ? 'shieldpop' : kind);
      return !!shot;
    }
  };
})();
