/*
 * tools-fun.js  (PLAY TOGETHER - more helper tools for the hosting player)
 * ------------------------------------------------------------------------
 * Extra tools for the toolbar in js/net/tools.js (read its header first).
 *
 * TAP tools (pick, then tap the game):
 *   SPRING     a bounce pad that launches the hero sky-high (tap it again to remove it)
 *   BOOM       a blast: knocks out nearby enemies and smashes nearby bricks
 *   BADDIE     drops a Gom No from the sky for the hero to stomp
 *   WARP       zips the hero to where you tap
 *   FIREWORK   just for fun
 *
 * INSTANT tools (happen as soon as you press the button):
 *   RESCUE     pops the hero back to the last safe ground he stood on
 *   FREEZE     turns the enemies on screen to ice for a few seconds (harmless, still stompable)
 *   SLOW-MO    slows the whole level down for five seconds
 *   COIN RAIN  six seconds of coins falling from the sky
 *   BUDDY      calls in a helper buddy: 1, then 2, then none (the game's own AI helpers)
 *   FLAG       plants a checkpoint where the hero last stood safely
 *
 * Everything here only does work when a tool is used (or while its effect is on screen).
 */
(function () {
  'use strict';

  var K = G.tools;
  if (!K) return;
  var T = G.TILE;
  var say = K.say, puff = K.puff, isAir = K.isAir;

  var SPRING_SPEED = 520;        // how hard a spring throws the hero up (a normal jump is 365)
  var MAX_SPRINGS = 8;
  var BOOM_RADIUS = 46;          // pixels
  var MAX_BADDIES_ON_SCREEN = 10;
  var FREEZE_SECONDS = 6;
  var SLOW_SECONDS = 5, SLOW_SPEED = 0.4;
  var RAIN_SECONDS = 6, MAX_RAIN_COINS = 40;
  var BRIGHT = ['#ff3868', '#ff9820', '#ffe838', '#40f080', '#38d8ff', '#a858ff', '#fcfcfc'];

  // ------------------------------------------------------------------
  // small helpers
  // ------------------------------------------------------------------
  function hero(L) { var p = L.player; return p && !p.dead ? p : null; }

  function bodiesOf(L) {
    var p = hero(L);
    return p ? (p.bodies ? p.bodies() : [p]) : [];
  }

  function countType(L, type) {
    var n = 0;
    for (var i = 0; i < L.entities.length; i++) if (L.entities[i].type === type && !L.entities[i].remove) n++;
    return n;
  }

  // Is this pixel rectangle clear of solid and deadly tiles?
  function roomFor(L, x, y, w, h) {
    var map = L.map;
    if (x < 0 || y < 0 || x + w > map.pxW || y + h > map.pxH) return false;
    for (var ty = Math.floor(y / T); ty <= Math.floor((y + h - 0.01) / T); ty++) {
      for (var tx = Math.floor(x / T); tx <= Math.floor((x + w - 0.01) / T); tx++) {
        if (map.isSolid(tx, ty)) return false;
      }
    }
    return !map.rectIsDeadly(x, y, w, h);
  }

  // Move the hero (and any clones) somewhere, with a puff at both ends.
  function moveHero(L, p, x, y, safeSeconds) {
    if (G.clones && G.clones.poof) G.clones.poof(p);
    p.x = x; p.y = y; p.vx = 0; p.vy = 0;
    p.invuln = Math.max(p.invuln || 0, safeSeconds);
    (p.clones || []).forEach(function (c) { c.x = x; c.y = y + p.h - c.h; c.vx = 0; c.vy = 0; c.invuln = Math.max(c.invuln || 0, safeSeconds); });
    if (G.clones && G.clones.poof) G.clones.poof(p);
  }

  var lastSound = {};
  function soundOnce(name, everyMs) {
    var now = performance.now();
    if (lastSound[name] && now - lastSound[name] < everyMs) return;
    lastSound[name] = now;
    G.audio.sfx(name);
  }

  // ------------------------------------------------------------------
  // SPRING
  // ------------------------------------------------------------------
  class ToolSpring extends G.Entity {
    constructor(props) {
      super(props);
      this.w = 16; this.h = 8;
      this.solid = false; this.gravity = 0; this.alwaysActive = true; this.z = 3;
      this.squish = 0;
    }
    update(dt) {
      if (this.squish > 0) this.squish -= dt;
      var L = G.level;
      if (!L) return;
      var list = bodiesOf(L);
      for (var i = 0; i < list.length; i++) {
        var b = list[i];
        // coming down (or walking) onto the pad
        if (b.vy >= 0 && G.util.overlap(this, b) && b.y + b.h <= this.y + this.h + 6) {
          b.vy = -SPRING_SPEED;
          b.onGround = false;
          b.jumping = false;       // so letting go of JUMP does not cut the bounce short
          b.coyote = 0;
          this.squish = 0.18;
          soundOnce('bumper', 120);
        }
      }
    }
    draw(ctx, cam) {
      var x = Math.round(this.x) - cam.ox, y = Math.round(this.y) - cam.oy;
      var s = this.squish > 0 ? 3 : 0;
      ctx.fillStyle = '#303848'; ctx.fillRect(x + 1, y + 6, 14, 2);            // base plate
      ctx.fillStyle = '#c0c8d8';                                                 // coil
      ctx.fillRect(x + 4, y + 3 + s, 8, 1);
      if (!s) ctx.fillRect(x + 5, y + 5, 6, 1);
      ctx.fillStyle = '#000'; ctx.fillRect(x, y + s, 16, 3);                     // pad outline
      ctx.fillStyle = '#ff3868'; ctx.fillRect(x + 1, y + s, 14, 2);              // pad
      ctx.fillStyle = '#ffb0c8'; ctx.fillRect(x + 2, y + s, 12, 1);              // shine
    }
  }
  G.entities.register('toolspring', ToolSpring);

  K.tap.spring = function (L, x, y, tx, ty, first) {
    if (!first) return;
    var map = L.map, i;
    // Tapping a spring takes it away again.
    var tapBox = { x: x - 6, y: y - 8, w: 12, h: 16 };
    for (i = 0; i < L.entities.length; i++) {
      var old = L.entities[i];
      if (old.type === 'toolspring' && !old.remove && G.util.overlap(tapBox, old)) {
        old.remove = true;
        puff(L, Math.floor(old.x / T), Math.floor(old.y / T));
        G.audio.sfx('bump');
        return;
      }
    }
    if (!isAir(map, tx, ty)) return;
    // Let it drop to the floor below, if there is one close by.
    var drop = 0;
    while (drop < 8 && isAir(map, tx, ty + 1)) { ty++; drop++; }
    if (drop >= 8) ty -= drop;                       // no floor nearby: leave it floating where tapped
    var springs = L.entities.filter(function (e) { return e.type === 'toolspring' && !e.remove; });
    if (springs.length >= MAX_SPRINGS) springs[0].remove = true;       // oldest one makes way
    L.spawn('toolspring', { x: tx * T, y: ty * T + 8 });
    puff(L, tx, ty);
    G.audio.sfx('bumper');
  };

  // ------------------------------------------------------------------
  // BOOM
  // ------------------------------------------------------------------
  class ToolBoom extends G.Entity {
    constructor(props) {
      super(props);
      this.w = 1; this.h = 1;
      this.solid = false; this.gravity = 0; this.alwaysActive = true; this.z = 35;
      this.life = 0.45;
    }
    update() { if (this.age >= this.life) this.remove = true; }
    draw(ctx, cam) {
      var x = Math.round(this.x) - cam.ox, y = Math.round(this.y) - cam.oy;
      var k = Math.min(1, this.age / this.life);
      var cols = ['#fcfcfc', '#ffe840', '#ff9820', '#ff3020'];
      ctx.save();
      ctx.lineWidth = 3;
      for (var i = 0; i < 3; i++) {
        var r = BOOM_RADIUS * k - i * 9;
        if (r <= 2) continue;
        ctx.strokeStyle = cols[(i + Math.floor(this.age * 30)) % cols.length];
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      }
      if (k < 0.3) {
        ctx.fillStyle = '#fcfcfc';
        ctx.beginPath(); ctx.arc(x, y, 14 * (1 - k), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }
  G.entities.register('toolboom', ToolBoom);

  var lastBoom = 0;
  K.tap.boom = function (L, x, y, tx, ty, first) {
    if (!first) return;
    var now = performance.now();
    if (now - lastBoom < 250) return;
    lastBoom = now;
    L.enemies().forEach(function (e) {
      var dx = e.cx - x, dy = e.cy - y;
      if (dx * dx + dy * dy <= BOOM_RADIUS * BOOM_RADIUS) e.hitBy('destroyer', { cx: x, cy: y });
    });
    for (var dy2 = -2; dy2 <= 2; dy2++) {
      for (var dx2 = -2; dx2 <= 2; dx2++) {
        if (dx2 * dx2 + dy2 * dy2 > 5) continue;
        if (L.map.get(tx + dx2, ty + dy2) === 'B') L.breakTile(tx + dx2, ty + dy2);    // ordinary bricks only
      }
    }
    L.spawn('toolboom', { x: x, y: y });
    if (L.camera && L.camera.shake) L.camera.shake(0.3, 3);
    G.audio.sfx('boom');
    say(L, x, y - 14, 'BOOM!', '#ff9820');
  };

  // ------------------------------------------------------------------
  // BADDIE
  // ------------------------------------------------------------------
  K.tap.baddie = function (L, x, y, tx, ty, first) {
    if (!first || !G.entities.has('gomno')) return;
    var p = hero(L);
    var onScreen = L.enemies().filter(function (e) { return e.isOnScreen(L.camera, 16); }).length;
    if (onScreen >= MAX_BADDIES_ON_SCREEN) { say(L, x, y - 8, 'TOO MANY!', '#ff9060'); return; }
    if (p && Math.abs(x - p.cx) < 24 && Math.abs(y - p.cy) < 40) { say(L, x, y - 20, 'TOO CLOSE!', '#ff9060'); return; }
    var bx = G.util.clamp(x - 7, 0, L.map.pxW - 14), by = y - 7, tries = 0;
    while (tries < 6 && !roomFor(L, bx, by, 14, 14)) { by -= T; tries++; }
    if (!roomFor(L, bx, by, 14, 14)) return;
    var e = L.spawn('gomno', { x: bx, y: by });
    if (!e) return;
    if (p) e.facing = p.cx < x ? -1 : 1;             // waddle towards the hero
    G.audio.sfx('roar');
    say(L, x, by - 8, 'UH OH!', '#ff4848');
  };

  // ------------------------------------------------------------------
  // WARP
  // ------------------------------------------------------------------
  K.tap.warp = function (L, x, y, tx, ty, first) {
    if (!first) return;
    var p = hero(L);
    if (!p) return;
    var nx = G.util.clamp(x - p.w / 2, 0, L.map.pxW - p.w), ny = y - p.h / 2, tries = 0;
    while (tries < 7 && !roomFor(L, nx, ny, p.w, p.h)) { ny -= 8; tries++; }     // nudge up out of floors
    if (!roomFor(L, nx, ny, p.w, p.h)) { say(L, x, y - 8, 'NO ROOM!', '#ff9060'); return; }
    moveHero(L, p, nx, ny, 1);
    G.audio.sfx('pipe');
    say(L, p.cx, p.y - 6, 'ZOOP!', '#40f0ff');
  };

  // ------------------------------------------------------------------
  // FIREWORK
  // ------------------------------------------------------------------
  class ToolFirework extends G.Entity {
    constructor(props) {
      super(props);
      this.w = 1; this.h = 1;
      this.solid = false; this.gravity = 0; this.alwaysActive = true; this.z = 36;
      this.life = 1.1;
      this.bits = [];
      var main = G.util.choose(BRIGHT), other = G.util.choose(BRIGHT);
      for (var i = 0; i < 26; i++) {
        var a = (i / 26) * Math.PI * 2 + Math.random() * 0.3;
        var sp = 45 + Math.random() * 85;
        this.bits.push({ x: 0, y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, c: i % 3 === 0 ? other : main });
      }
    }
    update(dt) {
      for (var i = 0; i < this.bits.length; i++) {
        var b = this.bits[i];
        b.vy += 150 * dt;
        b.vx *= 0.985; b.vy *= 0.985;
        b.x += b.vx * dt; b.y += b.vy * dt;
      }
      if (this.age >= this.life) this.remove = true;
    }
    draw(ctx, cam) {
      var x = Math.round(this.x) - cam.ox, y = Math.round(this.y) - cam.oy;
      var fading = this.age > this.life * 0.6;
      for (var i = 0; i < this.bits.length; i++) {
        var b = this.bits[i];
        if (fading && (i + Math.floor(this.age * 30)) % 2) continue;          // twinkle out
        ctx.fillStyle = b.c;
        var s = fading ? 1 : 2;
        ctx.fillRect(Math.round(x + b.x), Math.round(y + b.y), s, s);
      }
    }
  }
  G.entities.register('toolfirework', ToolFirework);

  K.tap.firework = function (L, x, y) {
    if (countType(L, 'toolfirework') >= 8) return;
    L.spawn('toolfirework', { x: x, y: y });
    soundOnce('confetti', 150);
  };

  // ------------------------------------------------------------------
  // RESCUE
  // ------------------------------------------------------------------
  K.instant.rescue = function (L) {
    var p = hero(L);
    var cx = L.camera.ox + G.W / 2, cy = L.camera.oy + 80;
    if (!p) { say(L, cx, cy, 'TOO LATE!', '#ff9060'); return; }
    var spot = L.lastSafe;
    if (!spot) return;
    var x = spot.x * T + (T - p.w) / 2, y = (spot.y + 1) * T - p.h;
    moveHero(L, p, x, y, 2);
    G.audio.sfx('powerup_appear');
    say(L, p.cx, p.y - 6, 'SAVED!', '#40ff90');
  };

  // ------------------------------------------------------------------
  // FREEZE
  // ------------------------------------------------------------------
  function freeze(L, e) {
    if (e._iced) return false;
    var proto = Object.getPrototypeOf(e);
    var wasHurting = e.hurtsPlayer;
    var until = L.time + FREEZE_SECONDS;
    e._iced = true;
    e.hurtsPlayer = false;
    function thaw() {
      delete e.update; delete e.draw;        // back to the enemy's own behaviour
      e._iced = false;
      if (e.alive) e.hurtsPlayer = wasHurting;
    }
    // While iced it simply stands still. If it gets stomped, or time is up, it thaws.
    e.update = function (dt) {
      if (!this.alive || !G.level || G.level.time >= until) { thaw(); return proto.update.call(this, dt); }
    };
    e.draw = function (ctx, cam) {
      proto.draw.call(this, ctx, cam);
      var x = Math.round(this.x) - cam.ox, y = Math.round(this.y) - cam.oy;
      var melting = until - G.level.time < 1.2 && Math.floor(G.level.time * 10) % 2 === 0;
      ctx.fillStyle = melting ? 'rgba(160,236,255,0.25)' : 'rgba(120,220,255,0.5)';
      ctx.fillRect(x - 1, y - 1, this.w + 2, this.h + 2);
      ctx.fillStyle = '#fcfcfc';
      ctx.fillRect(x, y, 2, 1); ctx.fillRect(x, y, 1, 2);
      ctx.fillRect(x + this.w - 3, y + this.h - 2, 2, 1);
    };
    return true;
  }

  K.instant.freeze = function (L) {
    var n = 0;
    L.enemies().forEach(function (e) {
      if (e.isBoss || typeof e.wakeUp === 'function') return;      // bosses run their own show
      if (!e.isOnScreen(L.camera, 24)) return;
      if (freeze(L, e)) n++;
    });
    var p = hero(L);
    var x = p ? p.cx : L.camera.ox + G.W / 2, y = p ? p.y - 6 : L.camera.oy + 80;
    if (!n) { say(L, x, y, 'NOBODY HERE', '#98a0c0'); return; }
    G.audio.sfx('ring');
    say(L, x, y, 'FREEZE!', '#80f8ff');
  };

  // ------------------------------------------------------------------
  // SLOW-MO
  // ------------------------------------------------------------------
  K.instant.slowmo = function (L) {
    if (L._slow) return;
    var proto = G.Level.prototype;
    var stepsLeft = Math.round(SLOW_SECONDS * 60);
    L._slow = true;
    L.update = function (dt) {
      if (!this.paused && --stepsLeft <= 0) {
        delete this.update; delete this.draw;      // back to normal speed
        this._slow = false;
        return proto.update.call(this, dt);
      }
      return proto.update.call(this, dt * SLOW_SPEED);
    };
    L.draw = function (ctx) {
      proto.draw.call(this, ctx);
      ctx.fillStyle = 'rgba(40,80,200,0.14)';
      ctx.fillRect(0, 0, G.W, G.H);
      if (Math.floor(stepsLeft / 15) % 2 === 0) {
        G.text(ctx, 'SLOW MOTION', G.W / 2, G.H - 14, '#80f8ff', { align: 'center', shadow: '#000' });
      }
    };
    G.audio.sfx('flip');
  };

  // ------------------------------------------------------------------
  // COIN RAIN
  // ------------------------------------------------------------------
  class ToolRainCoin extends G.Entity {
    constructor(props) {
      super(props);
      this.w = 10; this.h = 12;
      this.solid = false; this.gravity = 0; this.alwaysActive = true; this.z = 12;
      this.vy = 60 + Math.random() * 50;
      this.sway = Math.random() * 6;
      this.rest = 0;          // seconds spent lying on the ground
    }
    update(dt) {
      var L = G.level;
      if (!L) return;
      var list = bodiesOf(L);
      for (var i = 0; i < list.length; i++) {
        if (this.overlaps(list[i])) {
          this.remove = true;
          var oneUp = G.game.addCoin ? G.game.addCoin(1) : false;
          if (oneUp) {
            G.audio.sfx('oneup');
            L.spawn('popup', { x: this.cx, y: this.y - 4, text: '100! 1UP', color: '#ffe840', altColor: '#ff4848', life: 1.1 });
          } else {
            soundOnce('coin', 60);
          }
          return;
        }
      }
      if (this.rest > 0) {
        this.rest += dt;
        if (this.rest > 3) this.remove = true;
        return;
      }
      this.y += this.vy * dt;
      this.x += Math.sin(this.age * 5 + this.sway) * 10 * dt;
      // landed on something solid?
      var map = L.map;
      if (map.isSolid(Math.floor(this.cx / T), Math.floor((this.y + this.h) / T))) {
        this.y = Math.floor((this.y + this.h) / T) * T - this.h;
        this.rest = 0.01;
      } else if (this.y > map.pxH + 20) {
        this.remove = true;
      }
    }
    draw(ctx, cam) {
      if (this.rest > 2.2 && Math.floor(this.rest * 12) % 2) return;       // blink before vanishing
      var frame = G.sprites.frameAt('coin', this.age + this.sway, 10);
      if (this.drawSprite(ctx, cam, 'coin', { frame: frame })) return;
      ctx.fillStyle = '#ffe840';
      ctx.fillRect(Math.round(this.x) - cam.ox, Math.round(this.y) - cam.oy, this.w, this.h);
    }
  }
  G.entities.register('toolraincoin', ToolRainCoin);

  // Invisible "cloud" that drops the coins for a while.
  class ToolRain extends G.Entity {
    constructor(props) {
      super(props);
      this.w = 1; this.h = 1;
      this.solid = false; this.gravity = 0; this.alwaysActive = true;
      this.left = RAIN_SECONDS;
      this.next = 0;
    }
    update(dt) {
      var L = G.level;
      this.left -= dt;
      if (!L || this.left <= 0) { this.remove = true; return; }
      this.next -= dt;
      if (this.next > 0) return;
      this.next = 0.11;
      if (countType(L, 'toolraincoin') >= MAX_RAIN_COINS) return;
      var cam = L.camera;
      L.spawn('toolraincoin', { x: cam.ox + 8 + Math.random() * (G.W - 26), y: cam.oy - 14 });
      // keep the cloud itself inside the level so it is never cleaned up early
      this.x = cam.ox; this.y = cam.oy;
    }
    draw() {}
  }
  G.entities.register('toolrain', ToolRain);

  K.instant.coinrain = function (L) {
    var cloud = null;
    for (var i = 0; i < L.entities.length; i++) if (L.entities[i].type === 'toolrain' && !L.entities[i].remove) cloud = L.entities[i];
    if (cloud) { cloud.left = RAIN_SECONDS; }                      // already raining: keep it going
    else L.spawn('toolrain', { x: L.camera.ox, y: L.camera.oy });
    G.audio.sfx('confetti');
    say(L, L.camera.ox + G.W / 2, L.camera.oy + 60, 'COIN RAIN!', '#ffe840');
  };

  // ------------------------------------------------------------------
  // BUDDY  (the game's own AI helper squad, see js/core/helpers.js)
  // ------------------------------------------------------------------
  function buddyLabel(button) {
    if (button && G.helpers) button.textContent = 'BUDDY ' + G.helpers.activeCount();
  }

  K.instant.buddy = function (L, button) {
    var H = G.helpers;
    if (!H) return;
    var next = (H.activeCount() + 1) % 3;        // none -> 1 -> 2 -> none
    if (next === 0) H.setEnabled(false);
    else { H.setEnabled(true); H.setCount(next); }
    buddyLabel(button);
    var p = hero(L);
    var x = p ? p.cx : L.camera.ox + G.W / 2, y = p ? p.y - 6 : L.camera.oy + 80;
    G.audio.sfx(next ? 'powerup' : 'select');
    say(L, x, y, next ? 'BUDDY x' + next + '!' : 'BYE BUDDY', '#40ff90');
  };
  buddyLabel(document.querySelector('#tools [data-do="buddy"]'));

  // ------------------------------------------------------------------
  // FLAG
  // ------------------------------------------------------------------
  K.instant.flag = function (L) {
    var p = hero(L), spot = L.lastSafe;
    if (!p || !spot) return;
    L.entities.forEach(function (e) { if (e._toolFlag) e.remove = true; });      // only one planted flag at a time
    G.game.checkpoint = { levelId: L.id, x: spot.x, y: spot.y };
    var flag = L.spawnAtTile('checkpoint', spot.x, spot.y, {});
    if (flag) { flag._toolFlag = true; flag.reached = true; flag.active = true; }
    if (G.game.saveSession) G.game.saveSession();
    G.audio.sfx('checkpoint');
    say(L, spot.x * T + 8, spot.y * T - 20, 'CHECKPOINT!', '#40ff90');
  };
})();
