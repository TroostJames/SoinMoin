/*
 * ohnojr.js  (TASK C owns this file)
 * ----------------------------------
 * Oh No Junior - level 2 mini-boss (32x32 art, faces LEFT).
 * The fight starts when the player walks INTO the 16-tile room (8 tiles each side
 * of where Junior was placed): camera locks, music 'ohno', roar.
 * Junior hops toward the player, sometimes with a big jump. 3 hp:
 * stomp / sword / cloud = 1, destroyer = 3. After a hit he flickers harmlessly.
 */
(function () {
  'use strict';
  var T = 16;
  var ROOM_HALF = 8;          // tiles either side
  var HP = 3;
  var HOP_VX = 60, HOP_VY = -230, BIG_VY = -340;
  var PAUSE = 0.7;            // rest between hops (seconds)
  var HURT_TIME = 1.2;        // flicker after a hit
  var BOOM_TIME = 1.0;

  class OhNoJr extends G.Enemy {
    constructor(props) {
      super(props);
      this.w = 26; this.h = 28;
      this.facing = -1;
      this.isBoss = true;
      this.hp = HP;
      this.color = '#f08020';
      this.awake = false;
      this.restT = 0.8;
      this.hops = 0;
      this.invuln = 0;
      this.boomT = 0;
      this.roomL = 0; this.roomR = 0;
      this.alwaysActive = false;
    }

    hitBy(how, source) {
      if (!this.alive || this.invuln > 0 || !this.awake) return false;
      this.invuln = HURT_TIME;
      this.hurtsPlayer = false;       // harmless while flickering
      this.vx = 0;
      return super.hitBy(how, source);
    }

    // Boss defeat: boom, unlock camera, tell the level.
    defeat(how, source) {
      this.alive = false;
      this.hurtsPlayer = false;
      this.defeatHow = how;
      this.boomT = 0;
      this.vx = 0; this.vy = 0;
      this.solid = false; this.gravity = 0;
      G.audio.sfx('boom');
      if (G.level) {
        G.level.camera.clearBounds();
        G.level.camera.shake(0.6, 3);
        G.level.bossDefeated(this);
      }
      G.events.emit('enemyDefeated', { enemy: this, how: how });
    }

    wakeUp() {
      this.awake = true;
      var cam = G.level.camera;
      this.roomL = (this.tx - ROOM_HALF) * T;
      this.roomR = this.roomL + 16 * T;
      cam.setBounds(this.roomL, this.roomL);
      G.audio.playMusic('ohno');
      G.audio.sfx('roar');
      cam.shake(0.5, 2);
    }

    update(dt) {
      this.age += dt;
      if (!this.alive) {                       // boom animation, then vanish
        this.boomT += dt;
        if (this.boomT > BOOM_TIME) this.remove = true;
        return;
      }
      this.think(dt);
    }

    think(dt) {
      var p = G.level && G.level.player;
      if (this.tx == null) this.tx = Math.floor(this.cx / T);
      if (!this.awake) {
        // only wake once the player is really inside the room
        var left = (this.tx - ROOM_HALF) * T, right = left + 16 * T;
        if (p && p.x > left + 8 && p.right < right - 8) this.wakeUp();
        this.applyGravity(dt); this.moveAndCollide(dt);
        return;
      }
      if (this.invuln > 0) {
        this.invuln -= dt;
        if (this.invuln <= 0) this.hurtsPlayer = true;
      }
      this.applyGravity(dt);
      this.moveAndCollide(dt);
      if (p) this.facing = p.cx < this.cx ? -1 : 1;
      if (this.onGround) {
        this.vx = 0;
        this.restT -= dt;
        if (this.restT <= 0) this.hop(p);
      }
      // stay inside the room
      if (this.x < this.roomL + 8) { this.x = this.roomL + 8; this.vx = Math.abs(this.vx); }
      if (this.right > this.roomR - 8) { this.x = this.roomR - 8 - this.w; this.vx = -Math.abs(this.vx); }
    }

    hop(p) {
      this.hops++;
      var big = this.hops % 3 === 0;           // every third hop is a big jump
      this.vy = big ? BIG_VY : HOP_VY;
      this.vx = this.facing * (big ? HOP_VX * 1.4 : HOP_VX);
      this.restT = PAUSE;
      G.audio.sfx('jump');
    }

    draw(ctx, cam) {
      var t = G.level ? G.level.time : 0;
      if (!this.alive) {
        var f = Math.min(2, Math.floor(this.boomT / BOOM_TIME * 3));
        if (!this.drawSprite(ctx, cam, 'fx.boom', { frame: f })) {
          ctx.fillStyle = '#ffd040';
          ctx.fillRect(Math.round(this.x) - cam.ox, Math.round(this.y) - cam.oy, this.w, this.h);
        }
        return;
      }
      if (this.invuln > 0 && Math.floor(this.invuln * 16) % 2) return;   // flicker
      var name = this.invuln > 0 ? 'ohnojr.hurt' : 'ohnojr.walk';
      var o = { frame: G.sprites.frameAt(name, t, 4), flipX: this.facing > 0 };
      if (!this.drawSprite(ctx, cam, name, o) && !this.drawSprite(ctx, cam, 'ohnojr.walk', o)) this.drawBox(ctx, cam);
    }
  }
  G.enemies.register('ohnojr', OhNoJr);
})();
