/*
 * ohno.js  (TASK C owns this file)
 * --------------------------------
 * Three entity types for the final fight:
 *   ohno     - the big boss (48x48 art, faces LEFT). ~6 hp. Paces on the bridge, hops,
 *              throws slow fireballs. Gentle and readable on purpose.
 *   fireball - his projectile (not stompable; a sword swing pops it).
 *   axe      - stands just right of the bridge. Touch it: the bridge drops from the
 *              axe side, Oh No falls into the lava, BOOM, level's bossDefeated().
 *
 * Bridge rule (agreed with the level task): one row of '=' tiles; the axe stands on
 * solid ground right after its right end, at the bridge-top height (axe.ty = row - 1),
 * so the bridge is row axe.ty + 1, found by scanning left from axe.tx.
 */
(function () {
  'use strict';
  var T = 16;
  var HP = 6;
  var WALK = 35;                 // px/s pacing speed
  var HURT_TIME = 1.2;
  var THROW_EVERY = 2.6;         // seconds between fireballs
  var HOP_EVERY = 3.2;
  var BRIDGE_STEP = 0.15;        // seconds per bridge tile removed
  var BOOM_TIME = 1.2;

  function findAxe() {
    var list = (G.level && G.level.entities) || [];
    for (var i = 0; i < list.length; i++) if (list[i].type === 'axe') return list[i];
    return null;
  }

  // ================================================================= Fireball
  class Fireball extends G.Enemy {
    constructor(props) {
      super(props);
      this.w = 8; this.h = 8;
      this.stompable = false;
      this.solid = false;
      this.gravity = props && props.lob ? 380 : 0;
      this.vx = (props && props.vx) || -70;
      this.vy = (props && props.vy) || 0;
      this.alwaysActive = true;
      this.color = '#ff6000';
    }
    hitBy(how, source) {            // any hit pops it
      if (!this.alive) return false;
      this.alive = false; this.remove = true;
      G.audio.sfx('hit');
      return true;
    }
    think(dt) {
      this.applyGravity(dt);
      this.x += this.vx * dt; this.y += this.vy * dt;
      var map = G.level && G.level.map;
      if (this.age > 8 || (map && (this.y > map.pxH + 16 || this.x < -16 || this.x > map.pxW + 16))) this.remove = true;
      if (map && map.isSolid(Math.floor(this.cx / T), Math.floor(this.cy / T))) this.remove = true;
    }
    update(dt) { this.age += dt; super.update(dt); }
    draw(ctx, cam) {
      var t = G.level ? G.level.time : 0;
      var o = { frame: G.sprites.frameAt('fx.fireball', t, 10) };
      if (!this.drawSprite(ctx, cam, 'fx.fireball', o)) {
        this.drawBox(ctx, cam);
      }
    }
  }
  G.enemies.register('fireball', Fireball);

  // ===================================================================== Oh No
  class OhNo extends G.Enemy {
    constructor(props) {
      super(props);
      this.w = 36; this.h = 44;
      this.facing = -1;
      this.isBoss = true;
      this.hp = HP;
      this.color = '#f07010';
      this.state = 'sleep';      // sleep | fight | doomed | dead
      this.invuln = 0;
      this.throwT = 2.0;
      this.hopT = 2.5;
      this.throws = 0;
      this.boomT = 0;
      this.doomT = 0;
      this.roomL = 0; this.roomR = 0;
      this.paceL = 0; this.paceR = 0;
      this.dir = -1;
      this.axe = null;
    }

    hitBy(how, source) {
      if (!this.alive) return false;
      if (how === 'lava') { this.defeat('lava', source); return true; }
      if (this.state !== 'fight' || this.invuln > 0) return false;
      this.hp -= (how === 'destroyer' ? 3 : how === 'laser' ? 2 : 1);
      this.invuln = HURT_TIME;
      this.hurtsPlayer = false;
      G.audio.sfx('hit');
      if (this.hp <= 0) this.goDoomed();
      return true;
    }

    // Out of hp: he's stunned and harmless. The player must still reach the AXE
    // (walk past him) - dropping the bridge here would dump the hero in the lava too.
    goDoomed() {
      if (this.state === 'doomed') return;
      this.state = 'doomed';
      this.hurtsPlayer = false;
      this.vx = 0;
      this.doomT = 0;
      if (!(this.axe || findAxe())) this.solid = false;   // no axe/bridge: just fall
    }

    defeat(how, source) {
      this.alive = false;
      this.state = 'dead';
      this.hurtsPlayer = false;
      this.defeatHow = how;
      this.boomT = 0;
      this.vx = 0; this.vy = 0; this.gravity = 0; this.solid = false;
      G.audio.sfx('boom');
      if (G.level) {
        G.level.camera.shake(1.0, 4);
        G.level.camera.clearBounds();
        G.level.bossDefeated(this);
        G.level.lockInput = false;       // let the hero walk to Oin
      }
      G.events.emit('enemyDefeated', { enemy: this, how: how });
    }

    wakeUp() {
      var map = G.level.map;
      this.axe = findAxe();
      var tx = Math.floor(this.cx / T);
      var rightEdge = this.axe ? (this.axe.tx + 2) * T : (tx + 8) * T;   // arena = 16 tiles
      this.roomR = Math.min(rightEdge, map.pxW);
      this.roomL = this.roomR - 16 * T;
      this.paceR = this.roomR - 5 * T;
      this.paceL = this.roomL + 3 * T;
      this.state = 'fight';
      G.level.camera.setBounds(this.roomL, this.roomL);
      G.audio.playMusic('ohno');
      G.audio.sfx('roar');
      G.level.camera.shake(0.6, 2);
    }

    update(dt) {
      this.age += dt;
      if (this.state === 'dead') {
        this.boomT += dt;
        if (this.boomT > BOOM_TIME) this.remove = true;
        return;
      }
      this.think(dt);
    }

    think(dt) {
      var p = G.level && G.level.player;
      if (this.state === 'sleep') {
        this.applyGravity(dt); this.moveAndCollide(dt);
        var tx = Math.floor(this.cx / T);
        var rightEdge = (findAxe() ? (findAxe().tx + 2) : tx + 8) * T;
        if (p && p.x > rightEdge - 16 * T + 8 && p.right < rightEdge - 8) this.wakeUp();
        return;
      }
      if (this.invuln > 0) {
        this.invuln -= dt;
        if (this.invuln <= 0 && this.state === 'fight') this.hurtsPlayer = true;
      }
      this.applyGravity(dt);
      this.moveAndCollide(dt);

      if (this.state === 'doomed') {
        this.doomT += dt;
        this.vx = 0;
        var map = G.level.map;
        // wait for the floor to disappear; then lava gets him
        if (map.rectIsDeadly(this.x, this.y, this.w, this.h + 2)) this.hitBy('lava');
        else if (this.doomT > 25) { this.solid = false; this.gravity = 900; }   // safety net
        return;
      }

      // ---- fight behaviour ----
      if (p) this.facing = p.cx < this.cx ? -1 : 1;
      if (this.onGround) {
        this.vx = this.dir * WALK;
        if (this.x < this.paceL) this.dir = 1;
        if (this.right > this.paceR) this.dir = -1;
      }
      this.throwT -= dt;
      if (this.throwT <= 0 && this.onGround) this.throwFire();
      this.hopT -= dt;
      if (this.hopT <= 0 && this.onGround) {
        this.vy = -300; this.hopT = HOP_EVERY;
        G.audio.sfx('jump');
      }
    }

    throwFire() {
      this.throws++;
      this.throwT = THROW_EVERY;
      var lob = this.throws % 3 === 0;      // every third one is a gentle arc
      var dirX = this.facing;
      G.audio.sfx('roar');
      G.level.spawn('fireball', {
        x: this.cx + dirX * 20 - 4,
        y: lob ? this.y + 8 : this.bottom - 12,    // low ones: hop over them
        vx: dirX * (lob ? 55 : 70),
        vy: lob ? -150 : 0,
        lob: lob
      });
    }

    draw(ctx, cam) {
      var t = G.level ? G.level.time : 0;
      var flipX = this.facing > 0;
      if (this.state === 'dead') {
        var f = Math.min(2, Math.floor(this.boomT / BOOM_TIME * 3));
        var o2 = { frame: f, scale: 1.5 };
        if (!this.drawSprite(ctx, cam, 'fx.boom', o2)) {
          ctx.fillStyle = '#ffd040';
          ctx.fillRect(Math.round(this.x) - cam.ox, Math.round(this.y) - cam.oy, this.w, this.h);
        }
        return;
      }
      if (this.invuln > 0 && this.state === 'fight' && Math.floor(this.invuln * 16) % 2) return;
      var name = 'ohno.idle';
      if (this.state === 'doomed' || this.invuln > 0) name = 'ohno.hurt';
      if (this.state === 'doomed' && !this.onGround) name = 'ohno.fall';
      else if (!this.onGround && this.state === 'fight') name = 'ohno.jump';
      var o = { frame: G.sprites.frameAt(name, t, 4), flipX: flipX };
      if (!this.drawSprite(ctx, cam, name, o) && !this.drawSprite(ctx, cam, 'ohno.idle', o)) this.drawBox(ctx, cam);
    }
  }
  G.enemies.register('ohno', OhNo);

  // ======================================================================= Axe
  class Axe extends G.Entity {
    constructor(props) {
      super(props);
      this.w = 16; this.h = 16;
      this.color = '#c0c0d0';
      this.gravity = 0;
      this.used = false;
    }
    update(dt) {
      if (this.used) return;
      var p = G.level && G.level.player;
      if (!p || p.dead) return;
      var bodies = p.bodies ? p.bodies() : [p];
      for (var i = 0; i < bodies.length; i++) {
        if (this.overlaps(bodies[i])) { this.trigger(); return; }
      }
    }

    // Drop the bridge tile by tile, starting next to the axe.
    trigger() {
      if (this.used) return;
      this.used = true;
      var L = G.level, map = L.map;
      L.lockInput = true;
      G.audio.sfx('axe');
      var row = this.ty + 1, tx = this.tx - 1, tiles = [];
      while (tx >= 0 && map.get(tx, row) === '=') { tiles.push(tx); tx--; }
      var boss = L.entities.filter(function (e) { return e.type === 'ohno' && e.alive; })[0];
      if (boss && boss.state !== 'doomed') { boss.state = 'doomed'; boss.hurtsPlayer = false; boss.vx = 0; boss.doomT = 0; }
      if (!boss) { L.lockInput = false; }
      tiles.forEach(function (x, i) {
        L.after(0.4 + i * BRIDGE_STEP, function () {
          map.set(x, row, '.');
          G.audio.sfx('break');
        });
      });
      this.remove = false;
    }

    draw(ctx, cam) {
      if (this.used) return;      // the axe is spent... it vanishes with the bridge
      var bob = Math.round(Math.sin((G.level ? G.level.time : 0) * 4) * 1);
      if (!this.drawSprite(ctx, cam, 'axe', { dy: bob })) this.drawBox(ctx, cam);
    }
  }
  G.entities.register('axe', Axe);
})();
