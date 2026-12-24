/*
 * bosses.js
 * ---------
 * Extensible BOSS ARENA hub & action-platformer boss engine!
 * Supports dozens/hundreds of bosses via pagination (PER_PAGE = 10, 2x5 grid).
 * Any boss pack registers fights with:
 *   G.bosses.register(id, {
 *     title, sub, color, bg, floor, music, maxHp, platforms,
 *     icon(ctx, cx, cy, t), init(s), update(s, dt), drawBg(s, ctx), drawBoss(s, ctx)
 *   })
 * Player controls:
 *   LEFT/RIGHT = run, JUMP = jump + double jump + stomp boss,
 *   SWORD = wide slash arc, POWER = fireball (or MEGA NOVA when charge full!)
 */
(function () {
  'use strict';

  var W = G.W, H = G.H;
  var FLOOR_Y = 204;
  var SAVE_KEY = 'soinmoin.bosses';
  var PER_PAGE = 10;
  var RAINBOW = ['#ff3868', '#ff9820', '#ffe838', '#40f080', '#38d8ff', '#a858ff'];

  var list = [];
  var byId = {};

  G.bosses = {
    list: list,
    register: function (id, def) {
      def = def || {};
      def.id = id;
      def.title = String(def.title || id).toUpperCase();
      def.sub = def.sub || 'MEGA BOSS';
      def.color = def.color || '#ff4848';
      def.bg = def.bg || '#240818';
      def.floor = def.floor || '#582020';
      def.maxHp = def.maxHp || 12;
      def.platforms = def.platforms || [];
      if (!byId[id]) list.push(def);
      else {
        for (var i = 0; i < list.length; i++) if (list[i].id === id) list[i] = def;
      }
      byId[id] = def;
    },
    get: function (id) { return byId[id] || null; },
    count: function () { return list.length; }
  };

  var HUB_LABELS = { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', up: '\u25b2\ufe0e', down: '\u25bc\ufe0e', jump: 'FIGHT', sword: 'BACK', power: 'NEXT' };
  var FIGHT_LABELS = { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'JUMP', sword: 'SLASH', power: 'FIRE' };

  function loadSave() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function saveData(data) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); }
    catch (e) { /* ignore */ }
  }
  function sfx(name) { if (G.audio && G.audio.sfx) G.audio.sfx(name); }
  function music(name) { if (G.audio && G.audio.playMusic) G.audio.playMusic(name); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hit(ax, ay, aw, ah, bx, by, bw, bh) { return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by; }

  function canvasPoint(e) {
    var cv = document.getElementById('game');
    if (!cv) return null;
    var r = cv.getBoundingClientRect();
    var cx = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
    var cy = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    return { x: (cx - r.left) * W / r.width, y: (cy - r.top) * H / r.height };
  }
  function cardRect(slot) {
    var col = slot % 5, row = Math.floor(slot / 5);
    var cw = 46, ch = 58, gx = 4, gy = 8;
    var x0 = Math.round((W - (5 * cw + 4 * gx)) / 2);
    return { x: x0 + col * (cw + gx), y: 54 + row * (ch + gy), w: cw, h: ch };
  }

  function makeState(scene, def) {
    var st = {
      id: def.id,
      def: def,
      hero: G.game.hero || 'soin',
      floorY: FLOOR_Y,
      t: 0,
      fightT: 0,
      introT: 0.9,
      hitStop: 0,
      shake: 0,
      over: false,
      won: false,
      newBest: false,
      // Player physics
      p: {
        x: 42, y: FLOOR_Y, vx: 0, vy: 0, dir: 1,
        w: 14, h: 18, onGround: true, jumps: 0, coyote: 0,
        hp: 5, maxHp: 5, invT: 0,
        slashT: 0, slashCd: 0, fireCd: 0, charge: 0
      },
      // Boss state (customizable per boss init/update)
      boss: {
        x: 196, y: FLOOR_Y, vx: 0, vy: 0, w: 36, h: 36,
        hp: def.maxHp, maxHp: def.maxHp, shownHp: 0,
        phase: 1, dir: -1, flash: 0, stun: 0, state: 'idle', timer: 0, vuln: true
      },
      hazards: [],  // enemy projectiles / shockwaves: {x,y,vx,vy,w,h,r,col,kind,life,g,bnc}
      shots: [],    // player fireballs / novas
      pickups: [],  // heart drops on phase change
      parts: [],
      pops: [],
      sfx: sfx,
      clamp: clamp,
      hit: hit,
      burst: function (x, y, n, cols, grav) {
        n = n || 10;
        for (var i = 0; i < n; i++) {
          var a = Math.random() * Math.PI * 2;
          var sp = 34 + Math.random() * 105;
          st.parts.push({
            x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (grav ? 35 : 0),
            life: 0.28 + Math.random() * 0.45, sz: Math.random() < 0.35 ? 3 : 2,
            g: grav || 0, c: cols ? cols[i % cols.length] : RAINBOW[i % RAINBOW.length]
          });
        }
      },
      popup: function (x, y, txt, col) {
        st.pops.push({ x: x, y: y, txt: txt, col: col || '#ffe840', life: 0.85 });
      },
      spawnHazard: function (h) {
        h.life = h.life || 5;
        h.w = h.w || 10; h.h = h.h || 10;
        h.col = h.col || '#ff4848';
        st.hazards.push(h);
      },
      damageBoss: function (dmg, label, col) {
        if (st.over || st.introT > 0 || !st.boss.vuln) return false;
        st.boss.hp = Math.max(0, st.boss.hp - dmg);
        st.boss.flash = 0.14;
        st.hitStop = dmg >= 3 ? 0.08 : 0.04;
        st.shake = Math.max(st.shake, dmg >= 3 ? 7 : 4);
        st.p.charge = Math.min(100, st.p.charge + (dmg >= 3 ? 0 : 18));
        st.popup(st.boss.x, st.boss.y - st.boss.h - 4, label || ('-' + dmg), col || '#ffe840');
        st.burst(st.boss.x, st.boss.y - st.boss.h / 2, dmg >= 3 ? 18 : 8, ['#ffe840', '#ff4848', '#fff'], 90);
        sfx(dmg >= 3 ? 'megabomb' : 'hit');
        // Phase 2 drop & heart gift at half HP!
        if (st.boss.phase === 1 && st.boss.hp > 0 && st.boss.hp <= Math.ceil(st.boss.maxHp / 2)) {
          st.boss.phase = 2;
          st.boss.stun = Math.max(st.boss.stun, 0.5);
          st.popup(st.boss.x, st.boss.y - st.boss.h - 16, 'ANGRY!', '#ff4888');
          sfx('roar');
          st.pickups.push({ x: W / 2, y: 80, vy: 40, k: 'heart' });
        }
        if (st.boss.hp <= 0) {
          st.over = true; st.won = true;
          sfx('confetti');
          st.burst(st.boss.x, st.boss.y - st.boss.h / 2, 34, RAINBOW, 110);
          st.hazards = [];
          var prev = scene.save[def.id];
          var secs = Math.max(1, Math.round(st.fightT));
          if (!prev || secs < prev.bestTime) {
            scene.save[def.id] = { won: true, bestTime: secs };
            st.newBest = true;
            saveData(scene.save);
          }
        }
        return true;
      },
      damagePlayer: function (amt) {
        amt = amt || 1;
        if (st.over || st.p.invT > 0) return;
        st.p.hp = Math.max(0, st.p.hp - amt);
        st.p.invT = 1.4;
        st.p.vy = -170;
        st.p.vx = (st.p.x < st.boss.x ? -1 : 1) * 110;
        st.shake = 7;
        sfx('hurt');
        st.burst(st.p.x, st.p.y - 10, 10, ['#ff3868', '#fff'], 90);
        if (st.p.hp <= 0) {
          st.over = true; st.won = false;
        }
      }
    };
    return st;
  }

  function updateFx(st, dt) {
    if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 28);
    for (var i = st.parts.length - 1; i >= 0; i--) {
      var pt = st.parts[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += pt.g * dt; pt.life -= dt;
      if (pt.life <= 0) st.parts.splice(i, 1);
    }
    for (var j = st.pops.length - 1; j >= 0; j--) {
      var pp = st.pops[j];
      pp.y -= 28 * dt; pp.life -= dt;
      if (pp.life <= 0) st.pops.splice(j, 1);
    }
  }

  function updatePlayer(st, dt) {
    var p = st.p;
    if (p.invT > 0) p.invT -= dt;
    if (p.slashT > 0) p.slashT -= dt;
    if (p.slashCd > 0) p.slashCd -= dt;
    if (p.fireCd > 0) p.fireCd -= dt;

    var ax = G.input.axisX();
    if (ax !== 0) p.dir = ax;
    var targetVx = ax * 138;
    p.vx += (targetVx - p.vx) * Math.min(1, dt * 16);
    if (p.onGround) p.coyote = 0.1;
    else if (p.coyote > 0) p.coyote -= dt;

    if (G.input.pressed('jump')) {
      if (p.coyote > 0) {
        p.vy = -275; p.onGround = false; p.coyote = 0; p.jumps = 1; sfx('jump');
      } else if (p.jumps < 2) {
        p.vy = -245; p.jumps = 2; sfx('flip'); st.burst(p.x, p.y, 5, ['#fff', '#80f8ff']);
      }
    }
    p.vy = Math.min(340, p.vy + 700 * dt);

    var prevY = p.y;
    p.x = clamp(p.x + p.vx * dt, 10, W - 10);
    p.y += p.vy * dt;
    p.onGround = false;

    // Platform one-way landing
    var plats = st.def.platforms;
    if (p.vy >= 0) {
      for (var i = 0; i < plats.length; i++) {
        var pl = plats[i];
        if (p.x >= pl.x - 6 && p.x <= pl.x + pl.w + 6 && prevY <= pl.y + 4 && p.y >= pl.y) {
          p.y = pl.y; p.vy = 0; p.onGround = true; p.jumps = 0; break;
        }
      }
    }
    if (p.y >= FLOOR_Y) { p.y = FLOOR_Y; p.vy = 0; p.onGround = true; p.jumps = 0; }

    // Sword slash!
    if (G.input.pressed('sword') && p.slashCd <= 0) {
      p.slashT = 0.18; p.slashCd = 0.24; sfx('sword');
      var sx = p.dir > 0 ? p.x + 2 : p.x - 30;
      var sy = p.y - 22;
      var b = st.boss;
      if (hit(sx, sy, 28, 22, b.x - b.w / 2, b.y - b.h, b.w, b.h)) {
        st.damageBoss(1, 'SLASH!', '#80f8ff');
      }
      // Deflect/destroy shootable hazards with sword!
      for (var h = st.hazards.length - 1; h >= 0; h--) {
        var hz = st.hazards[h];
        if (hz.breakable && hit(sx, sy, 28, 22, hz.x - hz.w / 2, hz.y - hz.h / 2, hz.w, hz.h)) {
          st.burst(hz.x, hz.y, 6, [hz.col, '#fff']);
          st.hazards.splice(h, 1);
          sfx('bumper');
        }
      }
    }

    // Power button: Bouncing Fireball OR MEGA NOVA when charge hits 100!
    if (G.input.pressed('power') && p.fireCd <= 0) {
      if (p.charge >= 100) {
        p.charge = 0; p.fireCd = 0.45;
        st.shots.push({ x: p.x + p.dir * 10, y: p.y - 12, vx: p.dir * 220, vy: 0, mega: true, dmg: 3, life: 2.2 });
        st.shake = 5; sfx('fire'); st.popup(p.x, p.y - 24, 'MEGA!', '#ffe840');
      } else {
        p.fireCd = 0.28;
        st.shots.push({ x: p.x + p.dir * 9, y: p.y - 10, vx: p.dir * 195, vy: -80, mega: false, dmg: 1, life: 1.8 });
        sfx('fire');
      }
    }

    // Stomp check on boss top!
    var b2 = st.boss;
    if (p.vy > 10 && st.introT <= 0 && b2.vuln) {
      var bx = b2.x - b2.w / 2, by = b2.y - b2.h;
      if (hit(p.x - p.w / 2, p.y - p.h, p.w, p.h, bx + 2, by, b2.w - 4, 14) && prevY <= by + 16) {
        p.y = by; p.vy = -250; p.jumps = 1;
        st.damageBoss(1, 'STOMP!', '#40ff90');
      }
    }

    // Player shots update
    for (var k = st.shots.length - 1; k >= 0; k--) {
      var sh = st.shots[k];
      sh.life -= dt;
      sh.x += sh.vx * dt;
      if (!sh.mega) {
        sh.vy += 420 * dt; sh.y += sh.vy * dt;
        if (sh.y >= FLOOR_Y - 4) { sh.y = FLOOR_Y - 4; sh.vy = -175; }
      }
      var rad = sh.mega ? 12 : 5;
      if (hit(sh.x - rad, sh.y - rad, rad * 2, rad * 2, b2.x - b2.w / 2, b2.y - b2.h, b2.w, b2.h)) {
        if (st.damageBoss(sh.dmg, sh.mega ? 'BOOM!' : '-1', sh.mega ? '#ffe840' : '#ff9820')) {
          st.shots.splice(k, 1); continue;
        }
      }
      if (sh.life <= 0 || sh.x < -12 || sh.x > W + 12) st.shots.splice(k, 1);
    }

    // Heart pickups
    for (var m = st.pickups.length - 1; m >= 0; m--) {
      var pk = st.pickups[m];
      pk.vy = Math.min(180, pk.vy + 260 * dt);
      pk.y = Math.min(FLOOR_Y - 6, pk.y + pk.vy * dt);
      if (Math.abs(pk.x - p.x) < 16 && Math.abs(pk.y - (p.y - 9)) < 16) {
        p.hp = Math.min(p.maxHp, p.hp + 2);
        sfx('oneup'); st.popup(pk.x, pk.y - 10, '+2 HP!', '#40ff90');
        st.burst(pk.x, pk.y, 10, ['#ff4888', '#ffe840']);
        st.pickups.splice(m, 1);
      }
    }

    // Hazards update + player collision
    for (var q = st.hazards.length - 1; q >= 0; q--) {
      var z = st.hazards[q];
      z.life -= dt;
      if (z.g) z.vy += z.g * dt;
      z.x += (z.vx || 0) * dt;
      z.y += (z.vy || 0) * dt;
      if (z.bnc && z.y >= FLOOR_Y - z.h / 2) { z.y = FLOOR_Y - z.h / 2; z.vy = -Math.abs(z.vy) * z.bnc; }
      if (z.life <= 0 || z.x < -30 || z.x > W + 30 || z.y > H + 30) { st.hazards.splice(q, 1); continue; }
      if (hit(p.x - 5, p.y - 15, 10, 14, z.x - z.w / 2, z.y - z.h / 2, z.w, z.h)) {
        st.damagePlayer(1);
        if (!z.pierce) st.hazards.splice(q, 1);
      }
    }

    // Contact with boss body
    if (!b2.noContact && st.introT <= 0 && hit(p.x - 5, p.y - 15, 10, 14, b2.x - b2.w / 2 + 4, b2.y - b2.h + 8, b2.w - 8, b2.h - 10)) {
      st.damagePlayer(1);
    }
  }

  function drawPlayer(st, ctx) {
    var p = st.p;
    if (p.invT > 0 && Math.floor(st.t * 16) % 2 === 0) return;
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));
    ctx.scale(p.dir, 1);
    var drawn = G.sprites && G.sprites.draw(ctx, st.hero + (p.onGround ? '.walk' : '.jump'), -8, -16, { scale: 1, frame: Math.floor(st.t * 10) % 2 });
    if (!drawn) drawn = G.sprites && G.sprites.draw(ctx, st.hero + '.stand', -8, -16, { scale: 1 });
    if (!drawn) {
      ctx.fillStyle = st.hero === 'moin' ? '#20d050' : '#ff4040'; ctx.fillRect(-6, -15, 12, 15);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(-5, -12, 10, 6);
    }
    if (G.christmas && G.christmas.enabled) {
      G.christmas.drawSantaHat(ctx, 0, -15, { scale: 0.95, t: st.t });
    }
    if (p.slashT > 0) {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(6, -18, 22, 6);
      ctx.fillStyle = '#80f8ff'; ctx.fillRect(8, -20, 18, 12);
    }
    ctx.restore();
  }

  G.scenes.register('bosses', {
    enter: function (params) {
      params = params || {};
      this.save = loadSave();
      this.t = 0;
      this.page = 0;
      this.sel = 0;
      this.mode = 'hub';
      this.state = null;
      this.paused = false;
      this.pauseIdx = 0;
      this.confirm = null;
      this.confirmYes = false;

      var self = this;
      this._onPointer = function (e) {
        if (G.scenes.current !== self || G.scenes.currentName !== 'bosses') return;
        var pt = canvasPoint(e);
        if (!pt) return;
        if (self.paused) { self.handlePauseTap(pt); return; }
        if (self.mode === 'hub') {
          if (pt.x <= 48 && pt.y <= 22) { sfx('select'); self.exitToTitle(); return; }
          var pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
          if (pages > 1 && pt.y >= 200 && pt.y <= 232) {
            if (pt.x < 70) { self.page = (self.page + pages - 1) % pages; self.sel = self.page * PER_PAGE; sfx('select'); return; }
            if (pt.x > W - 70) { self.page = (self.page + 1) % pages; self.sel = self.page * PER_PAGE; sfx('select'); return; }
          }
          var base = self.page * PER_PAGE;
          for (var s = 0; s < PER_PAGE; s++) {
            var idx = base + s;
            if (idx >= list.length) break;
            var r = cardRect(s);
            if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
              if (self.sel === idx) self.startBoss(idx);
              else { self.sel = idx; sfx('select'); }
              return;
            }
          }
          return;
        }
        if (self.state && self.state.over) {
          if (pt.y >= 146 && pt.y <= 182) {
            if (pt.x < W / 2) self.startBoss(self.sel);
            else self.openHub();
          }
        }
      };
      var cv = document.getElementById('game');
      if (cv) cv.addEventListener('pointerdown', this._onPointer);

      if (params.boss && byId[params.boss]) {
        for (var i = 0; i < list.length; i++) if (list[i].id === params.boss) { this.startBoss(i); return; }
      }
      this.openHub();
    },

    exit: function () {
      var cv = document.getElementById('game');
      if (cv && this._onPointer) cv.removeEventListener('pointerdown', this._onPointer);
      if (G.touch && G.touch.reset) G.touch.reset();
    },

    exitToTitle: function () {
      if (G.touch && G.touch.reset) G.touch.reset();
      G.scenes.go('title');
    },

    openHub: function () {
      this.mode = 'hub';
      this.state = null;
      this.paused = false;
      this.confirm = null;
      this.page = Math.floor(this.sel / PER_PAGE);
      if (G.touch && G.touch.setMode) G.touch.setMode(true, HUB_LABELS, { dpad: true });
      music('volcano');
    },

    startBoss: function (idx) {
      if (!list.length) return;
      idx = Math.max(0, Math.min(list.length - 1, idx));
      this.sel = idx;
      this.page = Math.floor(idx / PER_PAGE);
      var def = list[idx];
      this.mode = 'play';
      this.paused = false;
      this.confirm = null;
      this.state = makeState(this, def);
      if (G.touch && G.touch.setMode) G.touch.setMode(true, FIGHT_LABELS, { dpad: false });
      music(def.music || 'crazyboss');
      sfx('roar');
      if (def.init) def.init(this.state);
    },

    handlePauseTap: function (pt) {
      if (this.confirm) {
        if (pt.y >= 130 && pt.y <= 156) {
          if (pt.x >= 56 && pt.x <= 122) { this.confirmYes = true; this.execConfirm(); }
          else if (pt.x >= 134 && pt.x <= 200) { this.confirm = null; sfx('select'); }
        }
        return;
      }
      var ys = [96, 120, 144];
      for (var i = 0; i < 3; i++) {
        if (pt.y >= ys[i] - 6 && pt.y <= ys[i] + 16) { this.pauseIdx = i; this.execPause(); return; }
      }
    },
    execPause: function () {
      if (this.pauseIdx === 0) { this.paused = false; sfx('select'); }
      else if (this.pauseIdx === 1) { this.confirm = 'hub'; this.confirmYes = false; sfx('select'); }
      else { this.confirm = 'title'; this.confirmYes = false; sfx('select'); }
    },
    execConfirm: function () {
      if (!this.confirmYes) { this.confirm = null; sfx('select'); return; }
      sfx('confirm');
      var tgt = this.confirm;
      this.confirm = null; this.paused = false;
      if (tgt === 'hub') this.openHub();
      else this.exitToTitle();
    },

    update: function (dt) {
      this.t += dt;
      if (this.mode === 'hub') {
        var n = list.length;
        if (!n) { if (G.input.pressed('sword')) this.exitToTitle(); return; }
        if (G.input.pressed('right')) { this.sel = (this.sel + 1) % n; this.page = Math.floor(this.sel / PER_PAGE); sfx('select'); }
        if (G.input.pressed('left'))  { this.sel = (this.sel + n - 1) % n; this.page = Math.floor(this.sel / PER_PAGE); sfx('select'); }
        if (G.input.pressed('down'))  { this.sel = (this.sel + 5) % n; this.page = Math.floor(this.sel / PER_PAGE); sfx('select'); }
        if (G.input.pressed('up'))    { this.sel = (this.sel + n - 5) % n; this.page = Math.floor(this.sel / PER_PAGE); sfx('select'); }
        if (G.input.pressed('power')) {
          var pages = Math.max(1, Math.ceil(n / PER_PAGE));
          this.page = (this.page + 1) % pages;
          this.sel = this.page * PER_PAGE; sfx('select');
        }
        if (G.input.pressed('sword')) { sfx('select'); this.exitToTitle(); return; }
        if (G.input.anyPressed(['jump', 'start'])) this.startBoss(this.sel);
        return;
      }

      if (this.paused) {
        if (this.confirm) {
          if (G.input.pressed('left') || G.input.pressed('right') || G.input.pressed('up') || G.input.pressed('down')) {
            this.confirmYes = !this.confirmYes; sfx('select');
          }
          if (G.input.pressed('start') || G.input.pressed('jump')) this.execConfirm();
          if (G.input.pressed('sword')) { this.confirm = null; sfx('select'); }
          return;
        }
        if (G.input.pressed('up')) { this.pauseIdx = (this.pauseIdx + 2) % 3; sfx('select'); }
        if (G.input.pressed('down')) { this.pauseIdx = (this.pauseIdx + 1) % 3; sfx('select'); }
        if (G.input.pressed('start') || G.input.pressed('jump')) this.execPause();
        return;
      }

      if (G.input.pressed('start')) {
        if (this.state && this.state.over) { this.startBoss(this.sel); return; }
        this.paused = true; this.pauseIdx = 0; this.confirm = null; sfx('pause'); return;
      }

      var st = this.state;
      if (!st) return;
      st.t += dt;
      updateFx(st, dt);

      if (st.over) {
        if (G.input.pressed('jump')) this.startBoss(this.sel);
        else if (G.input.pressed('sword')) this.openHub();
        return;
      }
      if (st.hitStop > 0) { st.hitStop -= dt; return; }
      if (st.boss.flash > 0) st.boss.flash -= dt;
      if (st.boss.stun > 0) st.boss.stun -= dt;

      if (st.introT > 0) {
        st.introT = Math.max(0, st.introT - dt);
        st.boss.shownHp = Math.min(st.boss.maxHp, st.boss.shownHp + dt * st.boss.maxHp * 1.4);
        return;
      }
      st.boss.shownHp = st.boss.hp;
      st.fightT += dt;
      updatePlayer(st, dt);
      if (!st.over && G.helpers && G.helpers.activeCount) {
        var bWant = G.helpers.activeCount();
        if (!st.helpers) st.helpers = [];
        while (st.helpers.length < bWant) {
          var bi0 = st.helpers.length;
          st.helpers.push({
            idx: bi0,
            x: clamp(st.p.x + (bi0 % 2 === 0 ? -20 : 20) * (1 + Math.floor(bi0 / 2) * 0.5), 14, W - 14),
            y: Math.max(46, st.p.y - 18 - (bi0 % 2) * 14),
            dir: st.p.dir,
            shotCd: 0.75 + bi0 * 0.25,
            slashT: 0,
            bolts: []
          });
        }
        if (st.helpers.length > bWant) st.helpers.length = bWant;
        for (var bh = 0; bh < st.helpers.length; bh++) {
          var h = st.helpers[bh];
          if (h.slashT > 0) h.slashT -= dt;
          h.shotCd -= dt;
          // Chase heart pickup if present, otherwise orbit protectively near player/boss
          var htx, hty;
          if (st.pickups.length > 0) {
            htx = st.pickups[0].x;
            hty = st.pickups[0].y;
          } else {
            var side = bh % 2 === 0 ? -1 : 1;
            htx = clamp(st.p.x + side * (22 + Math.floor(bh / 2) * 16) + Math.sin(st.t * 2.5 + bh) * 10, 14, W - 14);
            hty = clamp(st.p.y - 24 - Math.cos(st.t * 3 + bh) * 12, 46, FLOOR_Y - 10);
          }
          h.x += (htx - h.x) * Math.min(1, dt * 5.2);
          h.y += (hty - h.y) * Math.min(1, dt * 5.2);
          h.dir = st.boss.x >= h.x ? 1 : -1;

          // Grab heart pickups for player!
          for (var pm = st.pickups.length - 1; pm >= 0; pm--) {
            var pk = st.pickups[pm];
            if (Math.abs(pk.x - h.x) < 16 && Math.abs(pk.y - h.y) < 16) {
              st.p.hp = Math.min(st.p.maxHp, st.p.hp + 2);
              sfx('oneup'); st.popup(pk.x, pk.y - 10, '+2 HP!', '#40ff90');
              st.burst(pk.x, pk.y, 10, ['#ff4888', '#ffe840']);
              st.pickups.splice(pm, 1);
            }
          }

          // Fire homing plasma bolt at boss!
          if (h.shotCd <= 0 && !st.over && !st.won) {
            h.shotCd = 1.25 + (bh % 2) * 0.22;
            h.slashT = 0.16;
            h.bolts.push({
              x: h.x + h.dir * 6,
              y: h.y - 6,
              col: G.helpers.colors[bh % G.helpers.colors.length],
              life: 2.0
            });
          }

          for (var bi2 = h.bolts.length - 1; bi2 >= 0; bi2--) {
            var bt = h.bolts[bi2];
            bt.life -= dt;
            var tbx = st.boss.x, tby = st.boss.y - st.boss.h / 2;
            var ddx = tbx - bt.x, ddy = tby - bt.y;
            var dd = Math.hypot(ddx, ddy) || 1;
            bt.x += (ddx / dd) * 200 * dt;
            bt.y += (ddy / dd) * 200 * dt;
            if (dd < Math.max(14, st.boss.w * 0.42)) {
              st.damageBoss(1, 'AI!', bt.col);
              st.burst(bt.x, bt.y, 6, [bt.col, '#fff'], 75);
              h.bolts.splice(bi2, 1);
            } else if (bt.life <= 0) {
              h.bolts.splice(bi2, 1);
            }
          }
        }
      }
      if (st.def.update && !st.over) st.def.update(st, dt);
    },

    draw: function (ctx) {
      if (this.mode === 'hub') { this.drawHub(ctx); return; }
      var st = this.state;
      if (!st) return;
      ctx.save();
      if (st.shake > 0.2) ctx.translate(Math.round((Math.random() * 2 - 1) * st.shake), Math.round((Math.random() * 2 - 1) * st.shake));

      if (st.def.drawBg) st.def.drawBg(st, ctx);
      else { ctx.fillStyle = st.def.bg; ctx.fillRect(0, 0, W, H); }

      // Floor & platforms
      ctx.fillStyle = st.def.floor; ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
      ctx.fillStyle = st.def.color; ctx.fillRect(0, FLOOR_Y, W, 3);
      for (var i = 0; i < st.def.platforms.length; i++) {
        var pl = st.def.platforms[i];
        ctx.fillStyle = st.def.floor; ctx.fillRect(pl.x, pl.y, pl.w, 8);
        ctx.fillStyle = st.def.color; ctx.fillRect(pl.x, pl.y, pl.w, 3);
      }

      // Boss
      if (!st.won && st.def.drawBoss) st.def.drawBoss(st, ctx);

      // Pickups & hazards & shots
      for (var m = 0; m < st.pickups.length; m++) {
        var pk = st.pickups[m];
        G.text(ctx, '@', Math.round(pk.x), Math.round(pk.y - 6), '#ff3878', { align: 'center', shadow: '#000' });
      }
      for (var h = 0; h < st.hazards.length; h++) {
        var hz = st.hazards[h], hx = Math.round(hz.x), hy = Math.round(hz.y);
        ctx.fillStyle = hz.col;
        if (hz.round) { ctx.beginPath(); ctx.arc(hx, hy, hz.w / 2, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(hx - hz.w / 2, hy - hz.h / 2, hz.w, hz.h);
        ctx.fillStyle = '#fff'; ctx.fillRect(hx - 2, hy - 2, 3, 3);
      }
      for (var k = 0; k < st.shots.length; k++) {
        var sh = st.shots[k];
        if (sh.mega) {
          ctx.fillStyle = RAINBOW[Math.floor(st.t * 16) % RAINBOW.length];
          ctx.beginPath(); ctx.arc(Math.round(sh.x), Math.round(sh.y), 11, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(Math.round(sh.x), Math.round(sh.y), 6, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = Math.floor(st.t * 18) % 2 ? '#ffe840' : '#ff5818';
          ctx.beginPath(); ctx.arc(Math.round(sh.x), Math.round(sh.y), 5, 0, Math.PI * 2); ctx.fill();
        }
      }

      drawPlayer(st, ctx);
      if (st.helpers && G.helpers && G.helpers.drawBuddy) {
        for (var dhi = 0; dhi < st.helpers.length; dhi++) {
          var dh = st.helpers[dhi];
          G.helpers.drawBuddy(ctx, dh.x - 6, dh.y - 15, dh.idx, {
            t: st.t, flipX: dh.dir < 0, hover: true, slashT: dh.slashT, pose: '.jump'
          });
          for (var dbi = 0; dbi < dh.bolts.length; dbi++) {
            var dbt = dh.bolts[dbi];
            ctx.fillStyle = dbt.col;
            ctx.beginPath(); ctx.arc(Math.round(dbt.x), Math.round(dbt.y), 4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(dbt.x - 1), Math.round(dbt.y - 1), 2, 2);
          }
        }
      }

      // FX
      for (var pi = 0; pi < st.parts.length; pi++) {
        var pt = st.parts[pi];
        ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / 0.35));
        ctx.fillStyle = pt.c; ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.sz, pt.sz);
        ctx.restore();
      }
      for (var po = 0; po < st.pops.length; po++) {
        var pp = st.pops[po];
        G.text(ctx, pp.txt, Math.round(pp.x), Math.round(pp.y), pp.col, { align: 'center', shadow: '#000' });
      }

      // HUD bar (player hearts + charge + Boss HP bar)
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, 28);
      for (var hi = 0; hi < st.p.maxHp; hi++) {
        G.text(ctx, '@', 6 + hi * 9, 4, hi < st.p.hp ? '#ff3878' : '#301828', { shadow: '#000' });
      }
      // Power charge meter
      ctx.fillStyle = '#201838'; ctx.fillRect(6, 17, 46, 5);
      ctx.fillStyle = st.p.charge >= 100 ? RAINBOW[Math.floor(st.t * 12) % RAINBOW.length] : '#ffe840';
      ctx.fillRect(6, 17, Math.round(46 * st.p.charge / 100), 5);
      if (st.p.charge >= 100) G.text(ctx, 'POW!', 56, 15, '#ffe840', { shadow: '#000' });

      // Boss HP bar
      G.text(ctx, st.def.title, W - 8, 3, st.def.color, { align: 'right', shadow: '#000' });
      var bw = 136, bx = W - bw - 8;
      ctx.fillStyle = '#301020'; ctx.fillRect(bx - 1, 14, bw + 2, 9);
      ctx.fillStyle = st.boss.phase === 2 ? '#ff3868' : st.def.color;
      ctx.fillRect(bx, 15, Math.round(bw * st.boss.shownHp / st.boss.maxHp), 7);

      if (st.introT > 0) {
        G.text(ctx, st.def.title, W / 2, 86, '#ffe840', { align: 'center', scale: 2, shadow: '#000' });
        G.text(ctx, 'FIGHT!', W / 2, 114, '#ff4888', { align: 'center', scale: 2, shadow: '#000' });
      }

      if (st.over) {
        ctx.fillStyle = 'rgba(10, 4, 24, 0.78)'; ctx.fillRect(0, 0, W, H);
        G.text(ctx, st.won ? 'BOSS KO!' : 'TRY AGAIN!', W / 2, 56, st.won ? '#ffe840' : '#ff4868', { align: 'center', scale: 2, shadow: '#000' });
        if (st.won) {
          G.text(ctx, 'TIME: ' + Math.max(1, Math.round(st.fightT)) + 'S', W / 2, 92, '#80f8ff', { align: 'center', scale: 2, shadow: '#000' });
          if (st.newBest) G.text(ctx, '* NEW BEST TIME! *', W / 2, 118, '#40ff90', { align: 'center', shadow: '#000' });
        } else {
          G.text(ctx, 'BOSS HP LEFT: ' + st.boss.hp, W / 2, 98, '#ff9898', { align: 'center', shadow: '#000' });
        }
        ctx.fillStyle = '#40f080'; ctx.fillRect(36, 150, 84, 24);
        G.text(ctx, st.won ? 'REMATCH' : 'RETRY', 78, 158, '#000', { align: 'center' });
        ctx.fillStyle = '#ff9820'; ctx.fillRect(136, 150, 84, 24);
        G.text(ctx, 'ARENA', 178, 158, '#000', { align: 'center' });
      }
      if (G.christmas && G.christmas.enabled) {
        G.christmas.drawOverlay(ctx, st.t, { snowCount: 26, lightsY: 0 });
      }
      if (this.paused) this.drawPause(ctx);
      ctx.restore();
    },

    drawHub: function (ctx) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#280610'); g.addColorStop(0.55, '#581020'); g.addColorStop(1, '#180414');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (var em = 0; em < 24; em++) {
        ctx.fillStyle = em % 2 ? '#ffe840' : '#ff4820';
        ctx.fillRect((em * 53 + Math.round(this.t * 16)) % W, (H - ((em * 31 + Math.round(this.t * 28)) % H)), 2, 2);
      }

      var wonCnt = 0;
      for (var k = 0; k < list.length; k++) if (this.save[list[k].id] && this.save[list[k].id].won) wonCnt++;

      G.text(ctx, 'TITLE', 6, 6, '#fff', { shadow: '#000' });
      G.text(ctx, 'BOSS ARENA', W / 2, 14, '#ffe840', { align: 'center', scale: 2, shadow: '#000' });
      G.text(ctx, 'BEATEN ' + wonCnt + '/' + list.length + ' BOSSES!', W / 2, 36, '#ff9860', { align: 'center', shadow: '#000' });

      var base = this.page * PER_PAGE;
      for (var slot = 0; slot < PER_PAGE; slot++) {
        var idx = base + slot;
        if (idx >= list.length) break;
        var def = list[idx], r = cardRect(slot), on = idx === this.sel;
        var sv = this.save[def.id];
        var lift = on ? 2 : 0;
        ctx.fillStyle = on ? '#ffe840' : def.color;
        ctx.fillRect(r.x - 1, r.y - 1 - lift, r.w + 2, r.h + 2);
        ctx.fillStyle = def.bg;
        ctx.fillRect(r.x, r.y - lift, r.w, r.h);

        if (def.icon) def.icon(ctx, r.x + r.w / 2, r.y + 22 - lift, this.t);
        G.text(ctx, def.title.slice(0, 7), r.x + r.w / 2, r.y + 42 - lift, '#fff', { align: 'center', shadow: '#000' });
        if (sv && sv.won) G.text(ctx, '*', r.x + r.w - 6, r.y + 4 - lift, '#ffe840', { align: 'center', shadow: '#000' });
      }

      var cur = list[this.sel];
      if (cur) {
        G.text(ctx, cur.title, W / 2, 186, '#ffe840', { align: 'center', shadow: '#000' });
        G.text(ctx, cur.sub, W / 2, 198, '#ffd0a0', { align: 'center', shadow: '#000' });
        var csv = this.save[cur.id];
        if (csv && csv.won) G.text(ctx, 'KO BEST: ' + csv.bestTime + 'S', W / 2, 210, '#40ff90', { align: 'center', shadow: '#000' });
      }
      var pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
      if (pages > 1) {
        G.text(ctx, '< PREV', 8, 224, '#ffd080', { shadow: '#000' });
        G.text(ctx, 'PAGE ' + (this.page + 1) + '/' + pages, W / 2, 224, '#fff', { align: 'center', shadow: '#000' });
        G.text(ctx, 'NEXT >', W - 8, 224, '#ffd080', { align: 'right', shadow: '#000' });
      } else {
        G.text(ctx, G.input.touch ? 'TAP A BOSS TO FIGHT!' : 'ARROWS + ENTER TO FIGHT', W / 2, 224, '#ff9840', { align: 'center', shadow: '#000' });
      }
      if (G.christmas && G.christmas.enabled) {
        G.christmas.drawOverlay(ctx, this.t, { snowCount: 24, lightsY: 0 });
      }
    },

    drawPause: function (ctx) {
      ctx.fillStyle = 'rgba(18, 4, 12, 0.78)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ff5840'; ctx.fillRect(36, 54, W - 72, 128);
      ctx.fillStyle = '#240814'; ctx.fillRect(38, 56, W - 76, 124);
      if (this.confirm) {
        G.text(ctx, 'ARE YOU SURE?', W / 2, 78, '#ffe840', { align: 'center', shadow: '#000' });
        G.text(ctx, this.confirm === 'hub' ? 'GO TO BOSS ARENA' : 'GO TO TITLE', W / 2, 96, '#ffd080', { align: 'center', shadow: '#000' });
        ctx.fillStyle = this.confirmYes ? '#40f080' : '#301828'; ctx.fillRect(62, 132, 56, 22);
        G.text(ctx, 'YES', 90, 140, this.confirmYes ? '#000' : '#fff', { align: 'center' });
        ctx.fillStyle = !this.confirmYes ? '#ff4888' : '#301828'; ctx.fillRect(138, 132, 56, 22);
        G.text(ctx, 'NO', 166, 140, !this.confirmYes ? '#000' : '#fff', { align: 'center' });
        return;
      }
      G.text(ctx, 'PAUSED', W / 2, 68, '#ffe840', { align: 'center', scale: 2, shadow: '#000' });
      var opts = ['RESUME', 'BOSS ARENA', 'TITLE SCREEN'];
      for (var i = 0; i < opts.length; i++) {
        var on = i === this.pauseIdx;
        G.text(ctx, (on ? '> ' : '  ') + opts[i], W / 2, 100 + i * 22, on ? '#ffe840' : '#d0a0a8', { align: 'center', shadow: '#000' });
      }
    }
  });
})();
