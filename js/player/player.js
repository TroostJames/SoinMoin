/*
 * player.js  (TASK B owns this file)
 * ----------------------------------
 * The hero. Two classes live here:
 *
 *   G.PlayerBody  one running, jumping, sword-swinging body (movement, stomp, sword).
 *   G.Player      the real player = a PlayerBody that also reads the keyboard,
 *                 owns the clone bodies (clones.js) and handles getting hurt.
 *
 * Clones (Double / Triple power) are extra PlayerBodies fed the SAME commands, so
 * they mirror every move. PUBLIC CONTRACT (ARCHITECTURE section 7) is kept:
 *   new G.Player(props), update, draw, x y w h cx cy, dead, hurt(source),
 *   collectPowerup(kind), onHeadBump(tx, ty), respects G.level.lockInput,
 *   calls G.level.playerDied() exactly once.
 */
(function () {
  'use strict';
  var I = G.input;
  var T = G.TILE;

  // ---- feel numbers (pixels / second). Tweak these to change how he moves! ----
  var WALK_SPEED = 95, RUN_SPEED = 140;   // run kicks in after holding a direction a bit
  var RUN_AFTER = 0.45;                   // seconds of holding before running
  var GROUND_ACCEL = 800, AIR_ACCEL = 520;
  var GROUND_FRICTION = 900, AIR_FRICTION = 250;
  var SKID_DECEL = 1400;                  // turning around quickly
  var JUMP_SPEED = 365;                   // ~4.5 tiles when held
  var RUN_JUMP_BONUS = 25;
  var JUMP_CUT = 0.45;                    // let go of jump early = small hop
  var COYOTE = 0.1;                       // can still jump just after leaving a ledge
  var JUMP_BUFFER = 0.12;                 // jump pressed just before landing still counts
  var STOMP_BOUNCE = 230, STOMP_BOUNCE_HELD = 340;
  var SWORD_TIME = 0.2, SWORD_COOLDOWN = 0.25;
  var HURT_FLICKER = 2;                   // seconds of invulnerability after a hit
  var CORNER_FORGIVE = 5;                 // px: slide around a block corner when jumping

  // Tiny rising bubble particle emitted while swimming in underwater levels.
  class SwimBubble extends G.Entity {
    constructor(props) {
      super(props);
      this.solid = false; this.gravity = 0; this.z = 11; this.alwaysActive = true;
      this.w = 4; this.h = 4;
      this.life = 0.65 + Math.random() * 0.4;
      this.vy = -26 - Math.random() * 20;
      this.drift = Math.random() * Math.PI * 2;
    }
    update(dt) {
      this.y += this.vy * dt;
      this.x += Math.sin(this.age * 7 + this.drift) * 14 * dt;
      if (this.age >= this.life) this.remove = true;
    }
    draw(ctx, cam) {
      var x = Math.round(this.x) - cam.ox, y = Math.round(this.y) - cam.oy;
      ctx.strokeStyle = 'rgba(180,248,255,0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x + 2, y + 2, 2, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fcfcfc';
      ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  G.entities.register('swimbubble', SwimBubble);

  // Is any solid tile inside this pixel rectangle?
  function rectSolid(x, y, w, h) {
    var map = G.level && G.level.map; if (!map) return false;
    for (var ty = Math.floor(y / T); ty <= Math.floor((y + h - 0.01) / T); ty++)
      for (var tx = Math.floor(x / T); tx <= Math.floor((x + w - 0.01) / T); tx++)
        if (map.isSolid(tx, ty)) return true;
    return false;
  }

  function isUnderwater() {
    return !!(G.level && G.level.theme === 'underwater');
  }

  // =====================================================================
  class PlayerBody extends G.Entity {
    constructor(props) {
      super(props);
      this.z = 10;
      this.invuln = 0;        // seconds of flicker after getting hit
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.swordTime = 0;     // > 0 while the sword is out
      this.swordCool = 0;
      this.swordHit = [];     // enemies already hit by this swing
      this.stompGrace = 0;    // brief safety after a stomp bounce
      this.runTime = 0;
      this.prevBottom = 0;
      this.airJumps = 0;
      this.jetFuel = 0;
      this.jetCool = 0;
      this.jetFx = 0;
      this.starTimer = 0;
      this.bubbleTimer = 0;
      this.w = 12; this.h = 15;
      this.syncSize();
    }

    get owner() { return this.ownerPlayer || this; }

    // Scale multiplier: small = 1 (12x15), big mushroom = 2 (24x30), mega flower = 4 (48x60)!
    sizeScale() {
      if (G.game.power === 'megaflower') return 4;
      if (G.game.big) return 2;
      return 1;
    }

    // Small (1x), big mushroom (2x), or mega flower (4x)? Keeps feet in the same place.
    syncSize() {
      var sc = this.sizeScale();
      var w = 12 * sc, h = 15 * sc;
      if (w === this.w && h === this.h) return;
      var nx = this.x + (this.w - w) / 2, ny = this.y + this.h - h;
      if (w > this.w && G.level && G.level.map) {      // growing: don't get stuck in a wall or ceiling
        var shifts = sc >= 4
          ? [0, -6, 6, -12, 12, -18, 18, -24, 24]
          : [0, -3, 3, -6, 6, -9, 9, -12, 12];
        var placed = false;
        for (var i = 0; i < shifts.length; i++) {
          if (!rectSolid(nx + shifts[i], ny, w, h)) { nx += shifts[i]; placed = true; break; }
        }
        if (!placed) ny = Math.max(0, ny);
      }
      this.x = nx; this.y = ny; this.w = w; this.h = h;
    }

    applyGravity(dt) {
      if (isUnderwater()) {
        var maxSink = I.down('down') ? 145 : 92;
        this.vy = Math.min(this.vy + 195 * dt, maxSink);
        return;
      }
      super.applyGravity(dt);
    }

    // One step of movement + sword + contact with enemies.
    // cmd = { dir, jumpPressed, jumpHeld, jumpReleased, sword }  (all zero when locked)
    step(dt, cmd) {
      this.age += dt;
      if (this.invuln > 0) this.invuln -= dt;
      if (this.stompGrace > 0) this.stompGrace -= dt;
      if (this.swordCool > 0) this.swordCool -= dt;
      if (this.jetCool > 0) this.jetCool -= dt;
      if (this.jetFx > 0) this.jetFx -= dt;
      if (this.starTimer > 0) this.starTimer -= dt;
      this.syncSize();
      this.prevBottom = this.y + this.h;

      this.runAndJump(dt, cmd);
      this.cornerCorrection(dt);
      this.applyGravity(dt);
      this.moveAndCollide(dt);

      this.doSword(dt, cmd);
      this.touchEnemies();
      this.checkHazards();
    }

    runAndJump(dt, cmd) {
      var dir = cmd.dir;
      var fast = G.game.power === 'speedmush' || this.starTimer > 0;
      var spdMul = fast ? 1.38 : 1;
      var jmpMul = G.game.power === 'speedmush' ? 1.1 : 1;
      var underwater = isUnderwater();

      if (underwater) {
        // Dreamy, buoyant Mario-style swimming physics with water drag & unlimited swim kicks!
        var swimTop = (this.onGround ? 66 : 86) * spdMul;
        var swimAccel = this.onGround ? 300 : 240;
        var swimDrag = this.onGround ? 260 : 120;
        if (dir) {
          this.vx = G.util.approach(this.vx, dir * swimTop, swimAccel * dt);
          this.facing = dir;
        } else {
          this.vx = G.util.approach(this.vx, 0, swimDrag * dt);
        }
        if (this.onGround) { this.airJumps = 1; this.jetFuel = 2; }

        var upHeld = !G.level.lockInput && I.down('up');
        var downHeld = !G.level.lockInput && I.down('down');

        if (cmd.jumpPressed) {
          var kick = upHeld ? -168 : downHeld ? -112 : -144;
          this.vy = kick * (fast ? 1.08 : 1);
          this.jumping = false;
          this.onGround = false;
          if (!this.isClone) G.audio.sfx('jump');
          if (G.level) G.level.spawn('swimbubble', { x: this.cx - 2, y: this.y + 4 });
        } else if (upHeld) {
          this.vy = G.util.approach(this.vy, -95, 290 * dt);
        } else if (downHeld) {
          this.vy = G.util.approach(this.vy, 138, 250 * dt);
        }

        // Gentle vertical water drag so you glide smoothly rather than dropping fast.
        if (this.vy < -185) this.vy = G.util.approach(this.vy, -185, 420 * dt);
        if (this.y < 10) { this.y = 10; if (this.vy < 0) this.vy = 0; }

        // Ambient rising bubbles while swimming around!
        this.bubbleTimer -= dt;
        var moving = Math.abs(this.vx) > 20 || Math.abs(this.vy) > 20;
        if (this.bubbleTimer <= 0 && G.level) {
          this.bubbleTimer = moving ? 0.34 + Math.random() * 0.25 : 0.85 + Math.random() * 0.45;
          G.level.spawn('swimbubble', { x: this.cx + this.facing * 2 - 2, y: this.y + 2 });
        }
        return;
      }

      if (dir) {
        this.runTime = (Math.sign(this.vx) === dir || this.vx === 0) ? this.runTime + dt : 0;
        var top = (this.runTime > RUN_AFTER ? RUN_SPEED : WALK_SPEED) * spdMul;
        var turning = this.vx * dir < -40;                // moving the other way: skid
        var accel = turning && this.onGround ? SKID_DECEL : this.onGround ? GROUND_ACCEL : AIR_ACCEL;
        if (Math.abs(this.vx) > top && Math.sign(this.vx) === dir) accel = GROUND_FRICTION;  // slow down gently
        this.vx = G.util.approach(this.vx, dir * top, accel * dt);
        this.facing = dir;
      } else {
        this.runTime = 0;
        this.vx = G.util.approach(this.vx, 0, (this.onGround ? GROUND_FRICTION : AIR_FRICTION) * dt);
      }

      this.coyote = this.onGround ? COYOTE : this.coyote - dt;
      if (this.onGround) { this.airJumps = 1; this.jetFuel = 2; }
      this.jumpBuffer = cmd.jumpPressed ? JUMP_BUFFER : this.jumpBuffer - dt;
      if (this.jumpBuffer > 0 && this.coyote > 0) {
        this.vy = -Math.round((JUMP_SPEED + (Math.abs(this.vx) > WALK_SPEED + 5 ? RUN_JUMP_BONUS : 0)) * jmpMul);
        this.coyote = 0; this.jumpBuffer = 0;
        this.jumping = true;
        if (!this.isClone) G.audio.sfx('jump');
      } else if (cmd.jumpPressed && this.coyote <= 0 && G.game.power === 'jet' && this.airJumps > 0) {
        this.jetBoost(true);
      }
      if (this.jumping && !cmd.jumpHeld && this.vy < -120) { this.vy *= JUMP_CUT; this.jumping = false; }
      if (this.vy >= 0) this.jumping = false;
    }

    // Active jetpack boost (called by Jump in mid-air OR by the Power button Z / POWER!)
    jetBoost(fromJump) {
      if (fromJump) {
        if (this.airJumps <= 0) return false;
        this.airJumps -= 1;
        this.vy = -Math.round(JUMP_SPEED * 0.94);
      } else {
        if (this.jetCool > 0 || this.jetFuel <= 0) return false;
        this.jetFuel -= 1;
        this.jetCool = 0.25;
        this.vy = -Math.round(JUMP_SPEED * 1.02);
        var boostVx = Math.max(Math.abs(this.vx), 135);
        this.vx = (this.facing || 1) * boostVx;
      }
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.jumping = !!fromJump;
      this.jetFx = 0.28;
      if (!this.isClone) G.audio.sfx('jet');
      if (G.clones && G.clones.poof) {
        G.clones.poof({ x: this.x, y: this.y + this.h - 6, w: this.w, h: 10 });
      }
      return true;
    }

    // Bonked the very edge of a block while jumping? Slide around it instead of stopping.
    cornerCorrection(dt) {
      var map = G.level && G.level.map;
      if (!map || this.vy >= 0) return;
      var ty = Math.floor((this.y + this.vy * dt) / T);
      var lt = Math.floor(this.x / T), rt = Math.floor((this.x + this.w - 0.01) / T);
      if (rt - lt !== 1) return;
      var bodyRow = Math.floor(this.y / T);
      if (map.isSolid(lt, ty) && !map.isSolid(rt, ty) && !map.isSolid(rt, bodyRow)) {
        var d = (lt + 1) * T - this.x;
        if (d <= CORNER_FORGIVE) this.x += d;
      } else if (map.isSolid(rt, ty) && !map.isSolid(lt, ty) && !map.isSolid(lt, bodyRow)) {
        var d2 = this.x + this.w - rt * T;
        if (d2 <= CORNER_FORGIVE) this.x -= d2;
      }
    }

    swordBox() {
      var sc = this.sizeScale();
      var len = sc >= 4 ? 40 : sc >= 2 ? 24 : 16;
      return { x: this.facing > 0 ? this.x + this.w : this.x - len, y: this.y, w: len, h: this.h };
    }

    doSword(dt, cmd) {
      if (cmd.sword && this.swordCool <= 0) {
        this.swordTime = SWORD_TIME; this.swordCool = SWORD_COOLDOWN; this.swordHit = [];
        if (!this.isClone) G.audio.sfx('sword');
      }
      if (this.swordTime <= 0) return;
      this.swordTime -= dt;
      var box = this.swordBox(), self = this;
      G.level.enemies().forEach(function (e) {
        if (self.swordHit.indexOf(e) >= 0 || !G.util.overlap(box, e)) return;
        self.swordHit.push(e);
        e.hitBy('sword', self);
      });
    }

    // Stomp from above, otherwise get hurt.
    touchEnemies() {
      var self = this;
      G.level.enemies().forEach(function (e) {
        if (!self.overlaps(e) || self.owner.dead || self.removed) return;
        var fromAbove = self.vy > 0 && self.prevBottom <= e.y + 8;
        if (self.starTimer > 0) {
          e.hitBy('destroyer', self);
          if (!self.isClone) G.audio.sfx('star');
        } else if (fromAbove && e.stompable) {
          e.hitBy('stomp', self);
          self.vy = I.down('jump') ? -STOMP_BOUNCE_HELD : -STOMP_BOUNCE;
          self.stompGrace = 0.2;
          if (!self.isClone) G.audio.sfx('stomp');
        } else if (e.hurtsPlayer && self.stompGrace <= 0) {
          self.hurt(e);
        }
      });
    }

    checkHazards() {
      var map = G.level.map;
      var deadly = map.rectIsDeadly(this.x, this.y, this.w, this.h);
      var fellInPit = this.y > map.pxH + 16;
      if (fellInPit && !deadly && G.level && !G.level.isSecret && !G.level.warping) {
        var isLastBody = !this.owner.clones || this.owner.clones.length === 0;
        if (isLastBody && Math.random() < (G.CONFIG.SECRET_PIT_CHANCE || 0.28)) {
          if (G.level.enterSecretPit && G.level.enterSecretPit()) return;
        }
      }
      if (deadly || fellInPit) this.owner.killBody(this);
    }

    onHeadBump(tx, ty) { G.level.bumpTile(tx, ty, this); }

    hurt(source) { this.owner.hurtBody(this, source); }

    // Which sprite pose are we in?
    pose() {
      var hero = G.game.hero;
      var anim = this.swordTime > 0 && G.sprites.has(hero + '.swing') ? 'swing' :
                 !this.onGround ? 'jump' : Math.abs(this.vx) > 10 ? 'walk' : 'stand';
      return hero + '.' + anim;
    }

    draw(ctx, cam) {
      if (this.invuln > 0 && Math.floor(this.invuln * 20) % 2 === 0) return;   // flicker
      var hero = G.game.hero, sc = this.sizeScale(), name = this.pose();
      var opts = { flipX: this.facing < 0, scale: sc, frame: G.sprites.frameAt(name, this.age, 10) };
      if (this.isClone) opts.alpha = 0.8;
      if (!this.drawSprite(ctx, cam, name, opts)) {
        // Placeholder: orange hat, yellow overalls, boots colored per hero.
        var x = Math.round(this.x) - cam.ox, y = Math.round(this.y) - cam.oy, w = this.w, h = this.h;
        ctx.fillStyle = '#f8d830'; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#f07818'; ctx.fillRect(x, y, w, Math.ceil(h / 4));
        ctx.fillStyle = hero === 'moin' ? '#20a020' : '#d82020'; ctx.fillRect(x, y + h - Math.ceil(h / 5), w, Math.ceil(h / 5));
        ctx.fillStyle = '#000'; ctx.fillRect(this.facing > 0 ? x + w - 4 : x + 2, y + Math.ceil(h / 4) + 1, 2, 2);
      }
      if (this.jetFx > 0) {
        var fx = Math.round(this.cx) - cam.ox - 4;
        var fy = Math.round(this.y + this.h) - cam.oy;
        var fl = 6 + (Math.floor(this.age * 30) % 2) * 3;
        ctx.fillStyle = '#ff6818';
        ctx.fillRect(fx, fy, 8, fl);
        ctx.fillStyle = '#ffe840';
        ctx.fillRect(fx + 2, fy, 4, Math.max(2, fl - 2));
        ctx.fillStyle = '#fcfcfc';
        ctx.fillRect(fx + 3, fy, 2, 2);
      }
      if (this.swordTime > 0) this.drawSword(ctx, cam);
      if (this.starTimer > 0 || G.game.power === 'megaflower') {
        var cols = ['#ff3888', '#ffe840', '#40f0ff', '#40ff90', '#a858ff'];
        var ac = cols[Math.floor(this.age * (this.starTimer > 0 ? 18 : 8)) % cols.length];
        var ar = Math.max(this.w, this.h) * (this.starTimer > 0 ? 0.7 : 0.62);
        var ax = Math.round(this.cx) - cam.ox, ay = Math.round(this.cy) - cam.oy;
        ctx.save();
        ctx.strokeStyle = ac; ctx.lineWidth = this.starTimer > 0 ? 2 : 1;
        ctx.beginPath(); ctx.arc(ax, ay, ar, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (G.game.shield) {
        var r = Math.max(this.w, this.h) * 0.62 + Math.sin(this.age * 8) * 1;
        var sx = Math.round(this.cx) - cam.ox;
        var sy = Math.round(this.cy) - cam.oy;
        ctx.save();
        ctx.fillStyle = 'rgba(56, 240, 255, 0.16)';
        ctx.strokeStyle = Math.floor(this.age * 10) % 2 === 0 ? '#80ffff' : '#38d8ff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.fillRect(Math.round(sx - r * 0.45), Math.round(sy - r * 0.45), 2, 2);
        ctx.restore();
      }
      if (G.christmas && G.christmas.enabled) {
        G.christmas.drawSantaHat(ctx, this.cx - cam.ox, this.y - cam.oy + Math.round(sc), {
          scale: Math.max(0.9, sc * 0.9),
          flipX: this.facing < 0,
          t: this.age
        });
      }
    }

    drawSword(ctx, cam) {
      var scale = this.sizeScale(), len = 16 * scale;
      var sx = Math.round(this.facing > 0 ? this.x + this.w : this.x - len) - cam.ox;
      var sy = Math.round(this.y + this.h - len) - cam.oy;
      if (!G.sprites.draw(ctx, 'fx.sword', sx, sy, { flipX: this.facing < 0, scale: scale })) {
        ctx.fillStyle = '#e0e0ff';
        ctx.fillRect(sx, Math.round(this.y + this.h / 2 - 1) - cam.oy, len, 3);
      }
    }
  }
  G.PlayerBody = PlayerBody;

  // =====================================================================
  class Player extends PlayerBody {
    constructor(props) {
      super(props);
      this.dead = false;
      this.clones = [];          // extra bodies (clones.js)
      this.clonesSynced = false;
    }

    update(dt) {
      if (this.dead) {            // death hop: up, then fall off the screen
        this.age += dt;
        this.vy += G.CONFIG.GRAVITY * dt;
        this.y += this.vy * dt;
        return;
      }
      var locked = G.level.lockInput;
      var cmd = {
        dir: locked ? 0 : I.axisX(),
        jumpPressed: !locked && I.pressed('jump'),
        jumpHeld: !locked && I.down('jump'),
        sword: !locked && I.pressed('sword')
      };

      if (!this.clonesSynced) { this.clonesSynced = true; this.syncClones(true); }

      // Z = use power-up from ALL bodies (player + clones). If a clone power is selected, fire owned weapon fallback!
      if (!locked && I.pressed('power')) {
        var useKind = G.game.power;
        var def = useKind ? G.powerups.get(useKind) : null;
        if ((!def || !def.onUse) && Array.isArray(G.game.inventory)) {
          for (var pi = G.game.inventory.length - 1; pi >= 0; pi--) {
            var candDef = G.powerups.get(G.game.inventory[pi]);
            if (candDef && candDef.onUse) { useKind = G.game.inventory[pi]; def = candDef; break; }
          }
        }
        if (def && def.onUse) G.util.safe('power ' + useKind, def.onUse, def, [this]);
      }

      var prevRunTime = this.runTime;
      this.step(dt, cmd);
      var list = this.clones.slice();
      for (var i = 0; i < list.length; i++) {
        var cl = list[i];
        if (!cl.removed && !this.dead) {
          cl.gravity = this.gravity;
          cl.runTime = prevRunTime;
          if (this.starTimer > 0 && cl.starTimer < this.starTimer) cl.starTimer = this.starTimer;
          cl.stepClone(dt, cmd);
        }
      }
    }

    // --- all living bodies (the player first, then the clones) ---
    bodies() { return [this].concat(this.clones); }

    // --- getting hit ---
    hurt(source) { this.hurtBody(this, source); }

    hurtBody(body, source) {
      if (this.dead || body.invuln > 0 || body.starTimer > 0) return;
      if (G.game.shield) {
        G.game.shield = false;
        this.bodies().forEach(function (b) { b.invuln = 1.5; });
        if (G.clones && G.clones.poof) G.clones.poof(body);
        G.audio.sfx('shieldpop');
        if (G.level) {
          G.level.spawn('popup', { x: body.cx, y: body.y - 4, text: 'POP', color: '#80ffff', altColor: '#fcfcfc', life: 0.6 });
        }
        G.events.emit('powerChanged', { power: G.game.power, big: G.game.big, shield: false });
        G.events.emit('playerHurt', { shield: true });
        return;
      }
      if (this.clones.length > 0) {            // with clones, the hit body just vanishes
        this.loseBody(body);
      } else if (G.game.big || G.game.power) {
        G.game.big = false; G.game.power = null; G.game.cloneCount = 0;
        this.syncSize();
        this.invuln = HURT_FLICKER;
        G.audio.sfx('hurt');
        G.events.emit('powerChanged', { power: null, big: false, cloneCount: 0 });
        G.events.emit('playerHurt', { source: source });
      } else {
        this.die();
      }
    }

    // Lava or a pit got this body. Clones just vanish; the last body really dies.
    killBody(body) {
      if (this.dead) return;
      if (this.clones.length > 0) this.loseBody(body); else this.die();
    }

    // Remove one body. If it was the original, the first clone takes over its job.
    loseBody(body) {
      if (G.clones) G.clones.poof(body);
      G.audio.sfx('clone');
      if (body === this) {
        var c = this.clones.shift();
        this.x = c.x; this.y = c.y; this.vx = c.vx; this.vy = c.vy; this.facing = c.facing;
        this.onGround = c.onGround; this.swordTime = c.swordTime; this.coyote = c.coyote;
        this.jumping = c.jumping;
        c.removed = true; c.remove = true;
      } else {
        body.removed = true; body.remove = true;
        this.clones.splice(this.clones.indexOf(body), 1);
      }
      // Everyone gets a moment of safety so one enemy can't eat all the clones at once.
      this.bodies().forEach(function (b) { b.invuln = 1; });
      this.clonesNow = this.clones.length;
      G.game.cloneCount = this.clones.length;
      if (G.game.power === 'double' || G.game.power === 'triple' || G.game.power === 'quadruple') {
        G.game.power = this.clones.length === 0 ? null : this.clones.length === 1 ? 'double' : this.clones.length === 2 ? 'triple' : 'quadruple';
      }
      G.events.emit('powerChanged', { power: G.game.power, big: G.game.big, cloneCount: G.game.cloneCount });
      G.events.emit('playerHurt', { clone: true });
    }

    die() {
      if (this.dead) return;
      this.dead = true;
      this.vx = 0; this.vy = -330;
      this.clones.forEach(function (c) { c.removed = true; c.remove = true; });
      this.clones = [];
      G.game.cloneCount = 0;
      G.level.playerDied();
    }

    collectPowerup(kind) {
      if (kind === 'oneup') {
        G.game.lives += 1;
        G.audio.sfx('oneup');
        if (G.level) {
          G.level.spawn('popup', { x: this.cx, y: this.y - 4, text: '1UP', color: '#ff4848', altColor: '#fcfcfc' });
        }
        G.events.emit('oneUp', { lives: G.game.lives });
        return;
      }
      if (kind === 'shield') {
        G.game.shield = true;
        G.audio.sfx('powerup');
        if (G.level) {
          G.level.spawn('popup', { x: this.cx, y: this.y - 4, text: 'SHIELD', color: '#38f0ff', altColor: '#fcfcfc' });
        }
        G.events.emit('powerChanged', { power: G.game.power, big: G.game.big, shield: true });
        return;
      }
      if (kind === 'starmush') {
        this.starTimer = 10;
        this.bodies().forEach(function (b) { b.starTimer = 10; });
        G.audio.sfx('confetti');
        if (G.level) G.level.spawn('popup', { x: this.cx, y: this.y - 4, text: 'STAR POWER!', color: '#ffe840', altColor: '#ff48b8' });
        G.events.emit('powerChanged', { power: G.game.power, big: G.game.big, shield: G.game.shield });
        return;
      }
      var isClonePower = (kind === 'double' || kind === 'triple' || kind === 'quadruple');
      if (kind === 'grow') {
        G.game.big = true;
      } else if (isClonePower) {
        var want = kind === 'double' ? 1 : kind === 'triple' ? 2 : 3;
        G.game.cloneCount = Math.max(G.game.cloneCount || 0, want);
        if (!G.game.power || G.game.power === 'double' || G.game.power === 'triple' || G.game.power === 'quadruple') {
          G.game.power = kind;
        }
      } else if (kind === 'megaflower') {
        G.game.big = true; G.game.power = kind;
      } else {
        G.game.power = kind;
      }
      if (G.game.addToInventory) G.game.addToInventory(kind);
      if (kind === 'jet') {
        this.bodies().forEach(function (b) { b.airJumps = 1; b.jetFuel = 2; });
      }
      this.syncSize();
      var def = G.powerups.get(kind);
      if (def && def.onCollect) G.util.safe('collect ' + kind, def.onCollect, def, [this]);
      this.syncClones(false);
      G.audio.sfx(kind === 'megaflower' || kind === 'quadruple' ? 'confetti' : 'powerup');
      var labels = {
        laser: ['#38f8ff', 'LASER'],
        jet: ['#ff9820', 'JET'],
        fire: ['#ff6818', 'FIRE'],
        megaflower: ['#ffe840', 'MEGA FLOWER!'],
        iceflower: ['#80f8ff', 'ICE FLOWER!'],
        speedmush: ['#ffe830', 'SPEED UP!'],
        magnetmush: ['#ff4888', 'MAGNET!'],
        double: ['#40ff90', 'DOUBLE x2!'],
        triple: ['#60a0ff', 'TRIPLE x3!'],
        quadruple: ['#c868ff', 'QUAD x4!']
      };
      if (G.level && labels[kind]) {
        G.level.spawn('popup', { x: this.cx, y: this.y - 4, text: labels[kind][1], color: labels[kind][0], altColor: '#fcfcfc' });
      }
      G.events.emit('powerChanged', { power: G.game.power, big: G.game.big, cloneCount: G.game.cloneCount });
    }

    // Make the number of clones match G.game.cloneCount (double = 1, triple = 2, quadruple = 3).
    syncClones(quiet) {
      if (G.clones) G.clones.sync(this, quiet);
    }

    draw(ctx, cam) {
      this.clones.forEach(function (c) { c.draw(ctx, cam); });
      super.draw(ctx, cam);
    }
  }
  G.Player = Player;
})();
