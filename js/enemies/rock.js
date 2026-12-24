/*
 * rock.js
 * -------
 * Rock: a big chunky Thwomp-like stone stomper that hovers high in the sky,
 * telegraphs with shaking + glowing red eyes when the player gets near,
 * rockets straight down to stomp, rests briefly with a dust burst, then
 * slowly grinds back up into the sky.
 *
 * Exposes G.drawRock(ctx, x, y, w, h, state, age, lookDx) so Mod Sandbox
 * can render the exact same spiky grumpy Rock character.
 */
(function () {
  'use strict';
  var T = G.TILE || 16;

  function drawRock(ctx, x, y, w, h, state, age, lookDx) {
    var shake = state === 'warn' ? Math.round(Math.sin(age * 70) * 2) : 0;
    var rx = Math.round(x) + shake;
    var ry = Math.round(y);
    var angry = state === 'warn' || state === 'drop' || state === 'slam';

    // Speed lines above when stomping down fast!
    if (state === 'drop') {
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(rx + 4, ry - 14, 2, 12);
      ctx.fillRect(rx + w - 6, ry - 10, 2, 8);
      ctx.fillRect(rx + Math.floor(w / 2) - 1, ry - 18, 2, 14);
    }

    // Spiky stone points on all 4 sides
    ctx.fillStyle = '#484e5e';
    // Top spikes
    for (var tx = 3; tx < w - 4; tx += 8) {
      ctx.fillRect(rx + tx, ry - 3, 5, 3);
      ctx.fillStyle = '#9aa4b8';
      ctx.fillRect(rx + tx + 1, ry - 2, 2, 2);
      ctx.fillStyle = '#484e5e';
    }
    // Bottom spikes
    for (var bx = 3; bx < w - 4; bx += 8) {
      ctx.fillRect(rx + bx, ry + h, 5, 3);
    }
    // Side spikes
    for (var sy = 4; sy < h - 5; sy += 8) {
      ctx.fillRect(rx - 3, ry + sy, 3, 5);
      ctx.fillRect(rx + w, ry + sy, 3, 5);
    }

    // Main chunky stone block with retro bevel & cracks
    ctx.fillStyle = '#202430';
    ctx.fillRect(rx, ry, w, h);
    ctx.fillStyle = '#687082';
    ctx.fillRect(rx + 1, ry + 1, w - 2, h - 2);
    // Light top/left bevel
    ctx.fillStyle = '#a4aec4';
    ctx.fillRect(rx + 2, ry + 2, w - 4, 3);
    ctx.fillRect(rx + 2, ry + 2, 3, h - 4);
    // Dark bottom/right shadow bevel
    ctx.fillStyle = '#3e4454';
    ctx.fillRect(rx + 2, ry + h - 4, w - 4, 3);
    ctx.fillRect(rx + w - 4, ry + 2, 3, h - 4);
    // Inner face slab
    ctx.fillStyle = '#788296';
    ctx.fillRect(rx + 4, ry + 5, w - 8, h - 9);
    // Stone cracks
    ctx.fillStyle = '#383e4c';
    ctx.fillRect(rx + 5, ry + 6, 3, 1);
    ctx.fillRect(rx + 7, ry + 7, 1, 3);
    ctx.fillRect(rx + w - 8, ry + h - 9, 3, 1);
    ctx.fillRect(rx + w - 6, ry + h - 8, 1, 2);

    // Eyes tracking the player (glow bright red/orange when angry!)
    var eyeShift = Math.max(-1, Math.min(1, Math.round((lookDx || 0) / 36)));
    var eyeY = ry + Math.round(h * 0.36);
    var leftEyeX = rx + 6;
    var rightEyeX = rx + w - 12;

    // Eye sockets
    ctx.fillStyle = '#181c26';
    ctx.fillRect(leftEyeX, eyeY, 6, 6);
    ctx.fillRect(rightEyeX, eyeY, 6, 6);
    // Eye color
    ctx.fillStyle = angry ? (Math.floor(age * 16) % 2 ? '#ffe840' : '#ff2828') : '#eef4ff';
    ctx.fillRect(leftEyeX + 1, eyeY + 1, 4, 4);
    ctx.fillRect(rightEyeX + 1, eyeY + 1, 4, 4);
    // Pupils
    ctx.fillStyle = angry ? '#480000' : '#101828';
    ctx.fillRect(leftEyeX + 2 + eyeShift, eyeY + 2, 2, 2);
    ctx.fillRect(rightEyeX + 2 + eyeShift, eyeY + 2, 2, 2);

    // Heavy angry furrowed eyebrows
    ctx.fillStyle = '#202430';
    ctx.fillRect(leftEyeX - 1, eyeY - 2, 5, 2);
    ctx.fillRect(leftEyeX + 3, eyeY - 1, 3, 2);
    ctx.fillRect(rightEyeX + 2, eyeY - 2, 5, 2);
    ctx.fillRect(rightEyeX, eyeY - 1, 3, 2);

    // Grumpy stone mouth with chunky teeth
    var mY = ry + Math.round(h * 0.66);
    ctx.fillStyle = '#181c26';
    ctx.fillRect(rx + 6, mY, w - 12, angry ? 6 : 4);
    ctx.fillStyle = '#d8dce8';
    for (var tx2 = rx + 7; tx2 < rx + w - 8; tx2 += 4) {
      ctx.fillRect(tx2, mY + 1, 2, angry ? 2 : 1);
      if (angry) ctx.fillRect(tx2 + 1, mY + 3, 2, 2);
    }

    // Giant festive Santa hat on Rock during Christmas Mode!
    if (G.christmas && G.christmas.enabled) {
      G.christmas.drawSantaHat(ctx, rx + w / 2, ry - 1, { scale: Math.max(1.3, w / 13), t: age });
    }

    // Little warning "!" above head during telegraph shake
    if (state === 'warn' && G.text) {
      G.text(ctx, '!', rx + Math.round(w / 2), ry - 12, '#ffe840', { align: 'center', shadow: '#000' });
    }
  }

  G.drawRock = drawRock;

  class Rock extends G.Enemy {
    constructor(props) {
      super(props);
      this.type = 'rock';
      this.isRock = true;
      this.indestructible = true;
      this.w = 28;
      this.h = 32;
      this.gravity = 0;
      this.solid = false;
      this.stompable = false;     // Can't be squished like a Gom No!
      this.hurtsPlayer = true;
      this.homeY = null;
      this.state = 'wait';        // wait | warn | drop | slam | rise
      this.stateTimer = 0;
      this.triggerDist = (props && props.triggerDist) || 46;
      this.lookDx = 0;
      this.z = 6;
    }

    spawnDust(count) {
      if (!G.level || !G.level.spawn) return;
      for (var i = 0; i < count; i++) {
        var dir = i % 2 === 0 ? -1 : 1;
        G.level.spawn('debris', {
          x: this.cx + dir * (6 + Math.random() * 8),
          y: this.y + this.h - 4,
          vx: dir * (55 + Math.random() * 55),
          vy: -70 - Math.random() * 65
        });
      }
    }

    hitBy(kind, who) {
      if (!this.alive) return false;
      // Only super powers (destroyer / star / megaflower) shatter Rock!
      if (kind === 'destroyer' || kind === 'megaflower') {
        this.alive = false;
        this.remove = true;
        this.spawnDust(8);
        if (G.audio && G.audio.sfx) G.audio.sfx('break');
        if (G.level) {
          G.level.spawn('popup', { x: this.cx, y: this.y, text: 'SMASH!', color: '#ffe840', altColor: '#ff6818', life: 0.7 });
        }
        return true;
      }
      if (kind === 'stomp' && who) {
        who.vy = -210;
      }
      if (G.audio && G.audio.sfx) G.audio.sfx('bump');
      if (G.level) {
        G.level.spawn('popup', { x: this.cx, y: this.y - 6, text: 'CLINK!', color: '#c8d4f0', life: 0.4, vy: -28 });
      }
      return false;
    }

    checkSolidBelow(map, nextY) {
      if (!map) return false;
      var ty = Math.floor((nextY + this.h) / T);
      if (ty >= map.h) return false;
      var x0 = Math.floor((this.x + 2) / T);
      var x1 = Math.floor((this.x + this.w - 3) / T);
      for (var tx = x0; tx <= x1; tx++) {
        if (map.isSolid(tx, ty) || (map.isOneWay && map.isOneWay(tx, ty))) return { ty: ty };
      }
      return false;
    }

    think(dt) {
      if (this.homeY === null) this.homeY = this.y;
      var map = G.level && G.level.map;
      var p = G.level && G.level.player;
      if (p) this.lookDx = p.cx - this.cx;

      // Also check any clones so Rock reacts to whichever body runs underneath
      var nearTarget = false;
      if (p && !p.dead) {
        var bodies = p.bodies ? p.bodies() : [p];
        for (var i = 0; i < bodies.length; i++) {
          var b = bodies[i];
          if (Math.abs(b.cx - this.cx) <= this.triggerDist && b.y + b.h > this.y) {
            this.lookDx = b.cx - this.cx;
            nearTarget = true;
            break;
          }
        }
      }

      if (this.state === 'wait') {
        this.vx = 0; this.vy = 0;
        // Subtle menacing hover bob
        this.y = this.homeY + Math.sin(this.age * 2.5) * 1.5;
        if (nearTarget) {
          this.state = 'warn';
          this.stateTimer = 0.28;
          this.y = this.homeY;
          if (G.audio && G.audio.sfx) G.audio.sfx('select');
        }
      } else if (this.state === 'warn') {
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'drop';
          this.vy = 90;
        }
      } else if (this.state === 'drop') {
        this.vy = Math.min(350, this.vy + 980 * dt);
        var nextY = this.y + this.vy * dt;
        var hit = this.checkSolidBelow(map, nextY);
        if (hit) {
          this.y = hit.ty * T - this.h;
          this.vy = 0;
          this.state = 'slam';
          this.stateTimer = 0.6;
          this.spawnDust(6);
          if (G.audio && G.audio.sfx) G.audio.sfx('bump');
          if (G.level && G.level.camera && G.level.camera.shake) G.level.camera.shake(0.16, 3);
          if (G.level) {
            G.level.spawn('popup', { x: this.cx, y: this.y - 4, text: 'THUD!', color: '#ffe840', life: 0.45, vy: -26 });
          }
        } else if (map && nextY + this.h > map.pxH - 8) {
          this.y = map.pxH - 8 - this.h;
          this.vy = 0;
          this.state = 'slam';
          this.stateTimer = 0.5;
        } else {
          this.y = nextY;
        }
      } else if (this.state === 'slam') {
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'rise';
          this.vy = -52;
        }
      } else if (this.state === 'rise') {
        this.y -= 52 * dt;
        if (this.y <= this.homeY) {
          this.y = this.homeY;
          this.vy = 0;
          this.state = 'wait';
        }
      }
    }

    draw(ctx, cam) {
      drawRock(ctx, this.x - cam.ox, this.y - cam.oy, this.w, this.h, this.state, this.age, this.lookDx);
    }
  }

  G.enemies.register('rock', Rock);
})();
