/*
 * entity.js  (CORE)
 * -----------------
 * G.Entity  - base for everything that moves (player, enemies, items, shots, effects)
 * G.Enemy   - base for enemies & bosses (stomp / sword / cloud / destroyer hooks)
 * G.entities.register(type, Class) / G.entities.create(type, props)
 * G.enemies.register(type, Class)      (same registry, just reads nicer)
 *
 * Units: positions in PIXELS (world space, top-left of hitbox), speeds in
 * PIXELS PER SECOND, dt in SECONDS (always 1/60).
 */
(function () {
  'use strict';
  var T = G.TILE;
  var CFG = G.CONFIG;

  // =====================================================================
  // Entity
  // =====================================================================
  G.Entity = class Entity {
    constructor(props) {
      this.props = props || {};    // the spawn entry from the level ({type, x, y, ...})
      this.type = this.props.type || 'entity';
      this.x = 0; this.y = 0;      // top-left of hitbox, world pixels
      this.w = 16; this.h = 16;    // hitbox size
      this.vx = 0; this.vy = 0;    // pixels / second
      this.facing = 1;             // 1 = right, -1 = left
      this.onGround = false;
      this.hitWall = 0;            // -1 / 1 if we bumped a wall this step
      this.hitCeiling = false;
      this.solid = true;           // collides with tiles?
      this.gravity = CFG.GRAVITY;  // set 0 for flying things
      this.alive = true;           // false once defeated (may still be animating)
      this.remove = false;         // set true to delete at end of step
      this.active = false;         // becomes true once near the camera (set by the level)
      this.alwaysActive = false;   // true = update even when far off-screen
      this.z = 0;                  // draw order (higher = in front). Player is 10.
      this.age = 0;                // seconds since spawned
      this.color = '#f0f';         // placeholder box color
    }

    // ---- per-step logic: override in subclasses ----
    update(dt) {
      this.applyGravity(dt);
      this.moveAndCollide(dt);
    }

    // ---- drawing: override, or use drawSprite / drawBox ----
    draw(ctx, cam) { this.drawBox(ctx, cam); }

    // ---- helpers ----
    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }
    get bottom() { return this.y + this.h; }
    get right() { return this.x + this.w; }

    overlaps(other) { return G.util.overlap(this, other); }

    applyGravity(dt) {
      if (!this.gravity) return;
      this.vy = Math.min(this.vy + this.gravity * dt, CFG.MAX_FALL);
    }

    // Move by (vx, vy) * dt and stop at solid tiles. Sets onGround / hitWall / hitCeiling.
    // Calls this.onHeadBump(tx, ty) if it bonks a solid tile from below.
    moveAndCollide(dt) {
      var map = G.level && G.level.map;
      this.hitWall = 0; this.hitCeiling = false; this.onGround = false;
      if (!map || !this.solid) { this.x += this.vx * dt; this.y += this.vy * dt; return; }
      var tx, ty, top, bot, left, right;

      // --- horizontal ---
      var dx = this.vx * dt;
      if (dx !== 0) {
        this.x += dx;
        top = Math.floor(this.y / T); bot = Math.floor((this.y + this.h - 0.01) / T);
        if (dx > 0) {
          tx = Math.floor((this.x + this.w - 0.01) / T);
          for (ty = top; ty <= bot; ty++) if (map.isSolid(tx, ty)) { this.x = tx * T - this.w; this.vx = 0; this.hitWall = 1; break; }
        } else {
          tx = Math.floor(this.x / T);
          for (ty = top; ty <= bot; ty++) if (map.isSolid(tx, ty)) { this.x = (tx + 1) * T; this.vx = 0; this.hitWall = -1; break; }
        }
      }

      // --- vertical ---
      var dy = this.vy * dt;
      var oldBottom = this.y + this.h;
      this.y += dy;
      left = Math.floor(this.x / T); right = Math.floor((this.x + this.w - 0.01) / T);
      if (dy > 0) {
        ty = Math.floor((this.y + this.h - 0.01) / T);
        for (tx = left; tx <= right; tx++) {
          if (map.isSolid(tx, ty) || (map.isOneWay(tx, ty) && oldBottom <= ty * T + 0.5)) {
            this.y = ty * T - this.h; this.vy = 0; this.onGround = true; break;
          }
        }
      } else if (dy < 0) {
        ty = Math.floor(this.y / T);
        var hitTx = null, midTx = Math.floor(this.cx / T);
        for (tx = left; tx <= right; tx++) {
          if (map.isSolid(tx, ty) && (hitTx === null || tx === midTx)) hitTx = tx;
        }
        if (hitTx !== null) {
          this.y = (ty + 1) * T; this.vy = 0; this.hitCeiling = true;
          if (this.onHeadBump) this.onHeadBump(hitTx, ty);
        }
      }
    }

    // Is there floor just ahead of our front foot? (for enemies that turn at ledges)
    groundAhead() {
      var map = G.level && G.level.map; if (!map) return true;
      var fx = this.facing > 0 ? this.x + this.w + 1 : this.x - 1;
      return map.isGroundAt(fx, this.y + this.h + 1);
    }

    isOnScreen(cam, margin) {
      margin = margin || 0;
      return this.x + this.w > cam.x - margin && this.x < cam.x + G.W + margin &&
             this.y + this.h > cam.y - margin && this.y < cam.y + G.H + margin;
    }

    // Draw a sprite centred on the hitbox horizontally, feet on the hitbox bottom.
    // Returns false if the sprite doesn't exist (so you can fall back to drawBox).
    drawSprite(ctx, cam, name, opts) {
      opts = opts || {};
      var s = G.sprites.size(name);
      if (!s) return false;
      var scale = opts.scale || 1;
      var sx = Math.round(this.x + this.w / 2 - (s.w * scale) / 2) - cam.ox + (opts.dx || 0);
      var sy = Math.round(this.y + this.h - s.h * scale) - cam.oy + (opts.dy || 0);
      return G.sprites.draw(ctx, name, sx, sy, opts);
    }

    drawBox(ctx, cam, color) {
      ctx.fillStyle = color || this.color;
      ctx.fillRect(Math.round(this.x) - cam.ox, Math.round(this.y) - cam.oy, this.w, this.h);
    }
  };

  // =====================================================================
  // Enemy
  // =====================================================================
  // How the player side talks to enemies (B calls these, C implements/overrides):
  //   enemy.isEnemy      always true
  //   enemy.alive        false once defeated
  //   enemy.stompable    can be jumped on? (false = touching the top still hurts)
  //   enemy.hurtsPlayer  does touching it hurt the player?
  //   enemy.isBoss       bosses ignore one-hit defeats and use hp instead
  //   enemy.hitBy(how, source) -> true if the hit "counted"
  //        how: 'stomp' | 'sword' | 'cloud' | 'destroyer' | 'bump' | 'lava'
  G.Enemy = class Enemy extends G.Entity {
    constructor(props) {
      super(props);
      this.isEnemy = true;
      this.stompable = true;
      this.hurtsPlayer = true;
      this.isBoss = false;
      this.hp = 1;
      this.spriteBase = this.type;   // e.g. 'gomno' -> draws 'gomno.walk', 'gomno.squish'
      this.color = '#8c4a1c';
      this.defeatHow = null;
      this.defeatTime = 0;
    }

    hitBy(how, source) {
      if (!this.alive) return false;
      if (this.isBoss && how !== 'lava') {
        this.hp -= (how === 'destroyer' ? 3 : how === 'laser' ? 2 : 1);
        if (this.hp > 0) { G.audio.sfx('hit'); return true; }
      }
      this.defeat(how, source);
      return true;
    }

    // Default defeat animations. Override for something fancier.
    defeat(how, source) {
      this.alive = false;
      this.hurtsPlayer = false;
      this.defeatHow = how;
      this.defeatTime = 0;
      if (how === 'stomp') {
        this.vx = 0; this.vy = 0;
      } else if (how === 'cloud') {
        // "flies up into the sky then falls back down"
        this.solid = false; this.vx = 0; this.vy = -260; this.gravity = 0;
      } else {
        this.solid = false;
        this.vy = -220;
        this.vx = source ? G.util.sign(this.cx - source.cx) * 60 : 0;
      }
      G.events.emit('enemyDefeated', { enemy: this, how: how });
    }

    update(dt) {
      if (this.alive) { this.think(dt); return; }
      this.defeatTime += dt;
      if (this.defeatHow === 'stomp') {
        if (this.defeatTime > 0.5) this.remove = true;
        return;
      }
      if (this.defeatHow === 'cloud' && this.defeatTime > 0.8 && !this.gravity) this.gravity = CFG.GRAVITY;
      this.applyGravity(dt);
      this.x += this.vx * dt; this.y += this.vy * dt;
      var map = G.level && G.level.map;
      if (map && this.y > map.pxH + 32) this.remove = true;
    }

    // Alive behaviour. Default: walk, turn at walls.
    think(dt) {
      this.applyGravity(dt);
      this.moveAndCollide(dt);
      if (this.hitWall) { this.facing = -this.hitWall; }
    }

    draw(ctx, cam) {
      var t = G.level ? G.level.time : 0;
      var flipX = this.facing > 0;   // convention: enemy art faces LEFT
      if (!this.alive && this.defeatHow === 'stomp') {
        if (this.drawSprite(ctx, cam, this.spriteBase + '.squish', { flipX: flipX })) return;
        ctx.fillStyle = this.color;
        ctx.fillRect(Math.round(this.x) - cam.ox, Math.round(this.y + this.h - 6) - cam.oy, this.w, 6);
        return;
      }
      var name = this.spriteBase + '.walk';
      var flipY = !this.alive;
      if (this.drawSprite(ctx, cam, name, { frame: G.sprites.frameAt(name, t, 6), flipX: flipX, flipY: flipY })) {
        if (this.alive && G.christmas && G.christmas.enabled) {
          G.christmas.drawSantaHat(ctx, this.cx - cam.ox, this.y - cam.oy, {
            scale: Math.max(0.85, Math.min(2.2, this.w / 14)),
            flipX: flipX,
            t: t,
            phase: this.x * 0.05
          });
        }
        return;
      }
      this.drawBox(ctx, cam);
      if (this.alive && G.christmas && G.christmas.enabled) {
        G.christmas.drawSantaHat(ctx, this.cx - cam.ox, this.y - cam.oy, {
          scale: Math.max(0.85, Math.min(2.2, this.w / 14)),
          flipX: flipX,
          t: t,
          phase: this.x * 0.05
        });
      }
    }
  };

  // =====================================================================
  // Registry
  // =====================================================================
  var types = {};
  G.entities = {
    register: function (type, Ctor) {
      if (types[type]) G.warnOnce('dup:' + type, 'Entity type "' + type + '" registered twice; the last one wins.');
      types[type] = Ctor;
    },
    has: function (type) { return !!types[type]; },
    // Create an entity; returns null (and warns once) if the type isn't registered.
    create: function (type, props) {
      var Ctor = types[type];
      if (!Ctor) { G.warnOnce('missing:' + type, 'No entity type "' + type + '" registered (yet).'); return null; }
      props = Object.assign({}, props || {}, { type: type });
      try { var e = new Ctor(props); e.type = type; return e; }
      catch (err) { G.errorOnce('create ' + type, err); return null; }
    },
    types: function () { return Object.keys(types).sort(); }
  };
  G.enemies = { register: G.entities.register };
})();
