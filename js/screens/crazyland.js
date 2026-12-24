/*
 * crazyland.js
 * ------------
 * CRAZY LAND: a bespoke 5-stage neon arcade showcase inside Soin & Moin Adventures!
 *   hub     - Animated glowing Portal Selector (all 5 stages open immediately!)
 *   flip    - Stage 1: Gravity Flip Runner (Rainbow Highway)
 *   pinball - Stage 2: Jetpack Pinball Sky (Bouncy Cloud Carnival)
 *   blaster - Stage 3: Star Blaster (Cosmic Alien Wave)
 *   coaster - Stage 4: Rainbow Slide (Super Bounce Hoverboard Coaster)
 *   boss    - Stage 5: DJ Oh No! (Mega Disco Boss Battle)
 */
(function () {
  'use strict';

  var W = G.W, H = G.H;
  var SAVE_KEY = 'soinmoin.crazy';
  var RAINBOW = ['#ff3868', '#ff9820', '#ffe838', '#40f080', '#38d8ff', '#a858ff'];

  var STAGES = [
    {
      id: 'flip', title: 'FLIP', name: 'GRAVITY FLIP', color: '#ff48a8', bg: '#280838',
      hint: 'JUMP=FLIP  SWORD=SLASH',
      labels: { left: 'SLOW', right: 'FAST', jump: 'FLIP', sword: 'SLASH', power: 'BLAST' }
    },
    {
      id: 'pinball', title: 'PINBALL', name: 'PINBALL SKY', color: '#40f0ff', bg: '#0c2858',
      hint: 'HOLD JUMP=JET  SWORD=DASH',
      labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'JET!', sword: 'DASH', power: 'POP' }
    },
    {
      id: 'blaster', title: 'BLASTER', name: 'STAR BLASTER', color: '#ffe840', bg: '#181040',
      hint: 'JUMP=FIRE  POWER=BOMB',
      labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'FIRE', sword: 'DASH', power: 'BOMB' }
    },
    {
      id: 'coaster', title: 'COASTER', name: 'RAINBOW SLIDE', color: '#40ff90', bg: '#0c3038',
      hint: 'JUMP=HOP  SWORD=SPIN',
      labels: { left: 'BACK', right: 'FAST', jump: 'JUMP', sword: 'SPIN', power: 'BOOST' }
    },
    {
      id: 'boss', title: 'DJ BOSS', name: 'DJ OH NO!', color: '#b858ff', bg: '#280840',
      hint: 'JUMP/STOMP  POWER=FIRE',
      labels: { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'JUMP', sword: 'DASH', power: 'FIRE' }
    }
  ];

  var HUB_LABELS = { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'PLAY', sword: 'BACK', power: 'NEXT' };

  function loadBest() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (raw) return JSON.parse(raw) || {};
    } catch (e) { /* ignore */ }
    return {};
  }
  function saveBest(data) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
  }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function rc(i) { return RAINBOW[((Math.floor(i) % RAINBOW.length) + RAINBOW.length) % RAINBOW.length]; }
  function sfx(name) { if (G.audio && G.audio.sfx) G.audio.sfx(name); }
  function music(name) { if (G.audio && G.audio.playMusic) G.audio.playMusic(name); }

  function canvasPoint(e) {
    var cv = document.getElementById('game');
    if (!cv) return null;
    var r = cv.getBoundingClientRect();
    var cx = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
    var cy = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    return { x: (cx - r.left) * W / r.width, y: (cy - r.top) * H / r.height };
  }

  // ---- Shared VFX helpers ----
  function addBurst(self, x, y, n, speed, colors, grav) {
    for (var i = 0; i < n; i++) {
      var a = rnd(0, Math.PI * 2);
      var sp = rnd(speed * 0.35, speed);
      self.parts.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (grav ? 30 : 0),
        life: rnd(0.28, 0.72), max: 0.72,
        sz: Math.random() < 0.35 ? 3 : 2,
        g: grav || 0,
        c: colors ? colors[i % colors.length] : rc(i + Math.floor(self.t * 10))
      });
    }
  }
  function addConfetti(self, x, y, n) {
    for (var i = 0; i < n; i++) {
      self.parts.push({
        x: x + rnd(-10, 10), y: y + rnd(-6, 6),
        vx: rnd(-110, 110), vy: rnd(-170, -40),
        life: rnd(0.7, 1.5), max: 1.5,
        sz: Math.random() < 0.5 ? 3 : 2,
        g: 180,
        c: rc(i)
      });
    }
  }
  function addPopup(self, x, y, text, color) {
    self.pops.push({ x: x, y: y, text: text, color: color || '#ffe840', life: 0.9 });
  }
  function updateFx(self, dt) {
    if (self.shake > 0) self.shake = Math.max(0, self.shake - dt * 28);
    if (self.flash > 0) self.flash = Math.max(0, self.flash - dt * 4);
    for (var i = self.parts.length - 1; i >= 0; i--) {
      var p = self.parts[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
      p.life -= dt;
      if (p.life <= 0) self.parts.splice(i, 1);
    }
    for (var j = self.pops.length - 1; j >= 0; j--) {
      var pp = self.pops[j];
      pp.y -= 28 * dt; pp.life -= dt;
      if (pp.life <= 0) self.pops.splice(j, 1);
    }
    for (var k = self.trail.length - 1; k >= 0; k--) {
      var tr = self.trail[k];
      tr.life -= dt;
      if (tr.life <= 0) self.trail.splice(k, 1);
    }
  }
  function drawFx(self, ctx) {
    for (var k = 0; k < self.trail.length; k++) {
      var tr = self.trail[k];
      ctx.save();
      ctx.globalAlpha = Math.max(0, tr.life / tr.max) * 0.72;
      ctx.fillStyle = tr.c;
      var s = tr.sz || 4;
      ctx.fillRect(Math.round(tr.x - s / 2), Math.round(tr.y - s / 2), s, s);
      ctx.restore();
    }
    for (var i = 0; i < self.parts.length; i++) {
      var p = self.parts[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.35));
      ctx.fillStyle = p.c;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz);
      ctx.restore();
    }
    for (var j = 0; j < self.pops.length; j++) {
      var pp = self.pops[j];
      G.text(ctx, pp.text, Math.round(pp.x), Math.round(pp.y), pp.color, { align: 'center', shadow: '#000' });
    }
    if (self.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = self.flash * 0.55;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  // Synthwave perspective grid backdrop shared by hub / flip / coaster
  function drawSynthBackdrop(ctx, t, scroll, hueBase) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, hueBase ? '#120428' : '#0c0828');
    g.addColorStop(0.5, hueBase ? '#3a0858' : '#281068');
    g.addColorStop(1, hueBase ? '#ff3898' : '#1888d8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // twinkling neon stars
    for (var s = 0; s < 30; s++) {
      if (Math.sin(t * 3 + s * 1.7) < -0.45) continue;
      ctx.fillStyle = rc(s);
      ctx.fillRect((s * 53 + 11) % W, (s * 29 + 5) % 108, s % 7 === 0 ? 2 : 1, s % 7 === 0 ? 2 : 1);
    }

    // giant glowing retro striped sun
    var sunY = 92;
    var sg = ctx.createLinearGradient(0, sunY - 36, 0, sunY + 36);
    sg.addColorStop(0, '#fff478');
    sg.addColorStop(0.5, '#ff7840');
    sg.addColorStop(1, '#ff2898');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(W / 2, sunY, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hueBase ? '#3a0858' : '#281068';
    for (var sl = 0; sl < 5; sl++) {
      ctx.fillRect(W / 2 - 36, sunY + 4 + sl * 6, 72, 1 + Math.floor(sl / 2));
    }

    // scrolling perspective horizon grid
    var hy = 132;
    ctx.fillStyle = '#0d0424';
    ctx.fillRect(0, hy, W, H - hy);
    ctx.strokeStyle = 'rgba(70, 235, 255, 0.45)';
    ctx.lineWidth = 1;
    var off = (scroll * 0.6) % 24;
    for (var gy = 0; gy < 8; gy++) {
      var u = (gy + off / 24) / 8;
      var py = hy + u * u * (H - hy);
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
    }
    for (var gx = -5; gx <= 5; gx++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + gx * 12, hy);
      ctx.lineTo(W / 2 + gx * 48, H);
      ctx.stroke();
    }
    // glowing horizon line
    ctx.fillStyle = '#ff68d8';
    ctx.fillRect(0, hy - 1, W, 2);
  }

  function drawHero(ctx, x, y, opts) {
    opts = opts || {};
    var name = G.game.hero || 'soin';
    if (opts.inv > 0 && Math.floor(opts.t * 16) % 2 === 0) return;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (opts.rot) ctx.rotate(opts.rot);
    if (opts.flipY) ctx.scale(1, -1);
    if (opts.flipX) ctx.scale(-1, 1);
    var sprite = name + (opts.pose || '.walk');
    var fr = Math.floor((opts.t || 0) * 10) % 2;
    if (!G.sprites.draw(ctx, sprite, -8, -8, { frame: fr })) {
      ctx.fillStyle = '#ffe840'; ctx.fillRect(-6, -6, 12, 12);
    }
    ctx.restore();
  }

  function drawHearts(ctx, hp, maxHp, x, y) {
    for (var i = 0; i < maxHp; i++) {
      var col = i < hp ? '#ff3878' : '#301838';
      G.text(ctx, '@', x + i * 9, y, col, { shadow: '#000' });
    }
  }

  function rectHit(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function drawStarShape(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x - r), Math.round(y - 1), r * 2, 2);
    ctx.fillRect(Math.round(x - 1), Math.round(y - r), 2, r * 2);
    ctx.fillStyle = '#fff';
    ctx.fillRect(Math.round(x - 1), Math.round(y - 1), 2, 2);
  }

  // ---- Portal card bounds on Hub screen ----
  function portalRect(i) {
    var cw = 44, ch = 56, gap = 5;
    var x0 = Math.round((W - (STAGES.length * cw + (STAGES.length - 1) * gap)) / 2);
    return { x: x0 + i * (cw + gap), y: 98, w: cw, h: ch };
  }

  // =========================================================================
  // SCENE DEFINITION
  // =========================================================================
  G.scenes.register('crazyland', {
    enter: function (params) {
      params = params || {};
      this.best = loadBest();
      this.t = 0;
      this.parts = [];
      this.pops = [];
      this.trail = [];
      this.shake = 0;
      this.flash = 0;
      this.hitstop = 0;
      this.paused = false;
      this.pauseIdx = 0;
      this.confirm = null; // null | 'hub' | 'title'
      this.confirmYes = false;
      this.hubSel = 0;
      this.score = 0;
      this.combo = 1;
      this.comboT = 0;
      this.clearT = 0;
      this.failT = 0;
      this.phase = 'hub';
      this.stageIdx = -1;

      var self = this;
      this._onPointer = function (e) {
        if (G.scenes.current !== self || G.scenes.currentName !== 'crazyland') return;
        var pt = canvasPoint(e);
        if (!pt) return;
        if (self.paused) {
          self.handlePauseTap(pt);
          return;
        }
        if (self.phase === 'hub') {
          if (pt.x <= 48 && pt.y <= 22) {
            sfx('select');
            self.exitToTitle();
            return;
          }
          for (var i = 0; i < STAGES.length; i++) {
            var r = portalRect(i);
            if (pt.x >= r.x - 2 && pt.x <= r.x + r.w + 2 && pt.y >= r.y - 2 && pt.y <= r.y + r.h + 12) {
              if (self.hubSel === i) self.startStage(i);
              else { self.hubSel = i; sfx('select'); }
              return;
            }
          }
          // Tap PLAY banner
          if (pt.y >= 170 && pt.y <= 204 && pt.x >= 60 && pt.x <= 196) {
            self.startStage(self.hubSel);
          }
        }
      };
      var cv = document.getElementById('game');
      if (cv) cv.addEventListener('pointerdown', this._onPointer);

      if (typeof params.stage === 'number') this.startStage(params.stage);
      else this.openHub();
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
      this.phase = 'hub';
      this.paused = false;
      this.confirm = null;
      this.parts = [];
      this.pops = [];
      this.trail = [];
      this.shake = 0;
      this.flash = 0;
      if (G.touch && G.touch.setMode) G.touch.setMode(true, HUB_LABELS);
      music('crazy');
    },

    startStage: function (idx) {
      idx = clamp(idx, 0, STAGES.length - 1);
      var st = STAGES[idx];
      this.stageIdx = idx;
      this.phase = st.id;
      this.paused = false;
      this.confirm = null;
      this.clearT = 0;
      this.failT = 0;
      this.parts = [];
      this.pops = [];
      this.trail = [];
      this.score = 0;
      this.combo = 1;
      this.comboT = 0;
      this.hp = 5;
      this.maxHp = 5;
      this.inv = 0;
      this.shake = 0;
      this.flash = 0;
      this.hitstop = 0;
      if (G.touch && G.touch.setMode) G.touch.setMode(true, st.labels);
      music(st.id === 'boss' ? 'crazyboss' : 'crazy');
      sfx('ring');

      this.helpers = [];
      if (st.id === 'flip') this.initFlip();
      else if (st.id === 'pinball') this.initPinball();
      else if (st.id === 'blaster') this.initBlaster();
      else if (st.id === 'coaster') this.initCoaster();
      else if (st.id === 'boss') this.initBoss();
    },

    hurt: function (amount) {
      if (this.inv > 0 || this.clearT > 0 || this.failT > 0) return;
      this.hp = Math.max(0, this.hp - (amount || 1));
      this.inv = 1.2;
      this.combo = 1;
      this.shake = 7;
      this.flash = 0.7;
      sfx('hurt');
      if (this.hp <= 0) {
        this.failT = 1.8;
        this.shake = 10;
      }
    },

    addScore: function (pts, x, y, label) {
      var gain = pts * this.combo;
      this.score += gain;
      this.comboT = 2.6;
      if (label) addPopup(this, x, y, label, rc(this.combo));
      else addPopup(this, x, y, '+' + gain, '#ffe840');
    },

    bumpCombo: function () {
      this.combo = Math.min(5, this.combo + 1);
      this.comboT = 2.8;
    },

    winStage: function () {
      if (this.clearT > 0) return;
      this.clearT = this.phase === 'boss' ? 4.2 : 2.6;
      this.flash = 0.9;
      this.shake = 8;
      var st = STAGES[this.stageIdx];
      this.best[st.id] = Math.max(this.best[st.id] || 0, this.score);
      this.best['won_' + st.id] = true;
      saveBest(this.best);
      sfx('confetti');
      if (this.phase === 'boss') sfx('boom');
      for (var i = 0; i < 4; i++) addConfetti(this, rnd(40, W - 40), rnd(40, 120), 20);
    },

    // ---- Pause Menu ----
    handlePauseTap: function (pt) {
      if (this.confirm) {
        if (pt.y >= 130 && pt.y <= 156) {
          if (pt.x >= 56 && pt.x <= 122) { this.confirmYes = true; this.executeConfirm(); }
          else if (pt.x >= 134 && pt.x <= 200) { this.confirm = null; sfx('select'); }
        }
        return;
      }
      var ys = [96, 120, 144];
      for (var i = 0; i < 3; i++) {
        if (pt.y >= ys[i] - 6 && pt.y <= ys[i] + 16) {
          this.pauseIdx = i;
          this.executePause();
          return;
        }
      }
    },
    executePause: function () {
      if (this.pauseIdx === 0) { this.paused = false; sfx('select'); }
      else if (this.pauseIdx === 1) { this.confirm = 'hub'; this.confirmYes = false; sfx('select'); }
      else { this.confirm = 'title'; this.confirmYes = false; sfx('select'); }
    },
    executeConfirm: function () {
      if (!this.confirmYes) { this.confirm = null; sfx('select'); return; }
      sfx('confirm');
      var target = this.confirm;
      this.confirm = null;
      this.paused = false;
      if (target === 'hub') this.openHub();
      else this.exitToTitle();
    },
    updatePause: function () {
      if (this.confirm) {
        if (G.input.pressed('left') || G.input.pressed('right') || G.input.pressed('up') || G.input.pressed('down')) {
          this.confirmYes = !this.confirmYes; sfx('select');
        }
        if (G.input.pressed('start') || G.input.pressed('jump')) this.executeConfirm();
        if (G.input.pressed('sword')) { this.confirm = null; sfx('select'); }
        return;
      }
      if (G.input.pressed('up')) { this.pauseIdx = (this.pauseIdx + 2) % 3; sfx('select'); }
      if (G.input.pressed('down')) { this.pauseIdx = (this.pauseIdx + 1) % 3; sfx('select'); }
      if (G.input.pressed('start') || G.input.pressed('jump')) this.executePause();
    },
    drawPause: function (ctx) {
      ctx.fillStyle = 'rgba(10, 4, 28, 0.78)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ff48d8';
      ctx.fillRect(36, 54, W - 72, 128);
      ctx.fillStyle = '#180834';
      ctx.fillRect(38, 56, W - 76, 124);
      if (this.confirm) {
        G.text(ctx, 'ARE YOU SURE?', W / 2, 78, '#ffe840', { align: 'center', shadow: '#000' });
        G.text(ctx, this.confirm === 'hub' ? 'GO TO CRAZY MAP' : 'GO TO TITLE', W / 2, 96, '#80f8ff', { align: 'center', shadow: '#000' });
        ctx.fillStyle = this.confirmYes ? '#40f080' : '#301848';
        ctx.fillRect(62, 132, 56, 22);
        G.text(ctx, 'YES', 90, 140, this.confirmYes ? '#000' : '#fff', { align: 'center' });
        ctx.fillStyle = !this.confirmYes ? '#ff4888' : '#301848';
        ctx.fillRect(138, 132, 56, 22);
        G.text(ctx, 'NO', 166, 140, !this.confirmYes ? '#000' : '#fff', { align: 'center' });
        return;
      }
      G.text(ctx, 'PAUSED', W / 2, 68, '#ffe840', { align: 'center', scale: 2, shadow: '#000' });
      var opts = ['RESUME', 'CRAZY MAP', 'TITLE SCREEN'];
      for (var i = 0; i < opts.length; i++) {
        var on = i === this.pauseIdx;
        G.text(ctx, (on ? '> ' : '  ') + opts[i], W / 2, 100 + i * 22, on ? '#40f8ff' : '#c0b0e0', { align: 'center', shadow: '#000' });
      }
    },

    // =========================================================================
    // MAIN UPDATE / DRAW
    // =========================================================================
    update: function (dt) {
      this.t += dt;
      if (this.phase === 'hub') {
        updateFx(this, dt);
        if (Math.random() < 0.09) addConfetti(this, rnd(12, W - 12), 20, 1);
        if (G.input.pressed('left')) { this.hubSel = (this.hubSel + STAGES.length - 1) % STAGES.length; sfx('select'); }
        if (G.input.pressed('right') || G.input.pressed('power')) { this.hubSel = (this.hubSel + 1) % STAGES.length; sfx('select'); }
        if (G.input.pressed('sword')) { sfx('select'); this.exitToTitle(); return; }
        if (G.input.anyPressed(['jump', 'start'])) this.startStage(this.hubSel);
        return;
      }

      if (this.paused) { this.updatePause(); return; }
      if (G.input.pressed('start') && this.clearT <= 0 && this.failT <= 0) {
        this.paused = true; this.pauseIdx = 0; this.confirm = null; sfx('pause'); return;
      }

      if (this.hitstop > 0) { this.hitstop -= dt; updateFx(this, dt); return; }
      if (this.inv > 0) this.inv -= dt;
      if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 1; }

      updateFx(this, dt);

      if (this.clearT > 0) {
        this.clearT -= dt;
        if (Math.random() < 0.35) addConfetti(this, rnd(24, W - 24), rnd(20, 90), 5);
        if (this.clearT <= 0 || (this.clearT < 1.8 && G.input.pressed('jump'))) {
          if (this.stageIdx < STAGES.length - 1 && this.phase !== 'boss') this.startStage(this.stageIdx + 1);
          else this.openHub();
        }
        return;
      }

      if (this.failT > 0) {
        this.failT -= dt;
        if (this.failT <= 0 || (this.failT < 1.2 && G.input.pressed('jump'))) this.startStage(this.stageIdx);
        return;
      }

      if (this.phase === 'flip') this.updateFlip(dt);
      else if (this.phase === 'pinball') this.updatePinball(dt);
      else if (this.phase === 'blaster') this.updateBlaster(dt);
      else if (this.phase === 'coaster') this.updateCoaster(dt);
      else if (this.phase === 'boss') this.updateBoss(dt);
      if (this.clearT <= 0 && this.failT <= 0) this.updateHelpers(dt);
    },

    updateHelpers: function (dt) {
      var want = (G.helpers && G.helpers.activeCount) ? G.helpers.activeCount() : 0;
      if (!this.helpers) this.helpers = [];
      while (this.helpers.length < want) {
        var idx = this.helpers.length;
        this.helpers.push({ idx: idx, x: 52 + idx * 14, y: 120, cd: 0.7 + idx * 0.25, slashT: 0, bolts: [] });
      }
      if (this.helpers.length > want) this.helpers.length = want;
      if (!want) return;

      for (var i = 0; i < this.helpers.length; i++) {
        var h = this.helpers[i];
        h.cd -= dt;
        if (h.slashT > 0) h.slashT -= dt;
        var side = i % 2 === 0 ? -1 : 1;
        var rank = Math.floor(i / 2);

        if (this.phase === 'flip' && this.fl) {
          var fl = this.fl;
          var tx = 54 + side * (18 + rank * 14);
          var ty = clamp(fl.y - 12 + Math.sin(this.t * 4 + i * 1.5) * 14, 46, 190);
          h.x += (tx - h.x) * Math.min(1, dt * 6);
          h.y += (ty - h.y) * Math.min(1, dt * 6);
          for (var oi = fl.objs.length - 1; oi >= 0; oi--) {
            var o = fl.objs[oi];
            if (o.t === 'star' && Math.abs(o.x - h.x) < 26 && Math.abs(o.y - h.y) < 34) {
              this.addScore(50, o.x, o.y);
              addBurst(this, o.x, o.y, 4, 50, ['#ffe840', G.helpers.colors[i % 4]], 0);
              fl.objs.splice(oi, 1);
            } else if (o.t === 'pinata' && Math.abs(o.x - h.x) < 36) {
              h.slashT = 0.2;
              this.addScore(150, o.x, o.y, 'AI!');
              addConfetti(this, o.x, o.y, 10);
              fl.objs.splice(oi, 1);
            }
          }
        } else if (this.phase === 'pinball' && this.pb) {
          var pb = this.pb;
          var ptx = clamp(pb.x + side * (18 + rank * 14), 14, W - 14);
          var pty = clamp(pb.y - 10 + Math.cos(this.t * 4 + i) * 16, 40, H - 24);
          h.x += (ptx - h.x) * Math.min(1, dt * 5);
          h.y += (pty - h.y) * Math.min(1, dt * 5);
          for (var pi = pb.items.length - 1; pi >= 0; pi--) {
            var it = pb.items[pi];
            var sx = it.x - pb.scroll;
            if (Math.abs(sx - h.x) < 28 && Math.abs(it.y - h.y) < 34) {
              if (it.t === 'key') {
                pb.keys++;
                this.addScore(300, sx, it.y, 'KEY!');
                sfx('oneup');
                pb.items.splice(pi, 1);
                if (pb.keys >= pb.need) { this.winStage(); return; }
              } else {
                this.addScore(50, sx, it.y);
                pb.items.splice(pi, 1);
              }
            }
          }
        } else if (this.phase === 'blaster' && this.bl) {
          var bl = this.bl;
          var btx = clamp(bl.x + side * (20 + rank * 14), 14, W - 14);
          var bty = clamp(bl.y + rank * 8, 58, 212);
          h.x += (btx - h.x) * Math.min(1, dt * 7);
          h.y += (bty - h.y) * Math.min(1, dt * 7);
          if (h.cd <= 0 && bl.foes.length > 0) {
            h.cd = 0.55 + (i % 2) * 0.14;
            bl.shots.push({ x: h.x, y: h.y - 8, vy: -300, c: G.helpers.colors[i % 4] });
          }
        } else if (this.phase === 'coaster' && this.co) {
          var co = this.co;
          var ctx2 = 60 + side * (18 + rank * 12);
          var cty2 = clamp(co.y - 16 + Math.sin(this.t * 5 + i) * 14, 38, H - 24);
          h.x += (ctx2 - h.x) * Math.min(1, dt * 6);
          h.y += (cty2 - h.y) * Math.min(1, dt * 6);
          for (var ci = co.stars.length - 1; ci >= 0; ci--) {
            var st = co.stars[ci];
            var csx = st.x - co.dist;
            if (Math.abs(csx - h.x) < 28 && Math.abs(st.y - h.y) < 36) {
              this.addScore(75, csx, st.y);
              addBurst(this, csx, st.y, 4, 55, ['#ffe840', G.helpers.colors[i % 4]], 0);
              co.stars.splice(ci, 1);
            }
          }
        } else if (this.phase === 'boss' && this.bs) {
          var bs = this.bs;
          var dstx = clamp(bs.px + side * (22 + rank * 14), 14, W - 14);
          var dsty = clamp(bs.py - 20 + Math.sin(this.t * 4 + i) * 10, 44, 186);
          h.x += (dstx - h.x) * Math.min(1, dt * 5.5);
          h.y += (dsty - h.y) * Math.min(1, dt * 5.5);
          if (h.cd <= 0 && bs.bhp > 0) {
            h.cd = 1.45 + (i % 2) * 0.25;
            h.slashT = 0.16;
            h.bolts.push({ x: h.x, y: h.y - 6, c: G.helpers.colors[i % 4], life: 2.0 });
          }
          for (var bj = h.bolts.length - 1; bj >= 0; bj--) {
            var bt = h.bolts[bj];
            bt.life -= dt;
            var ddx = bs.bx - bt.x, ddy = bs.by - bt.y;
            var dd = Math.hypot(ddx, ddy) || 1;
            bt.x += (ddx / dd) * 210 * dt;
            bt.y += (ddy / dd) * 210 * dt;
            if (dd < 20) {
              this.hitBoss(1, bs.bx, bs.by, 'AI!');
              h.bolts.splice(bj, 1);
            } else if (bt.life <= 0) h.bolts.splice(bj, 1);
          }
        }
      }
    },

    drawHelpers: function (ctx) {
      if (!this.helpers || !this.helpers.length || this.phase === 'hub') return;
      if (!G.helpers || !G.helpers.drawBuddy) return;
      for (var i = 0; i < this.helpers.length; i++) {
        var h = this.helpers[i];
        G.helpers.drawBuddy(ctx, h.x - 6, h.y - 8, h.idx, {
          t: this.t, hover: true, slashT: h.slashT, pose: '.jump'
        });
        for (var j = 0; j < h.bolts.length; j++) {
          var bt = h.bolts[j];
          ctx.fillStyle = bt.c;
          ctx.beginPath(); ctx.arc(Math.round(bt.x), Math.round(bt.y), 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(bt.x - 1), Math.round(bt.y - 1), 2, 2);
        }
      }
    },

    draw: function (ctx) {
      ctx.save();
      if (this.shake > 0.2) {
        ctx.translate(Math.round(rnd(-this.shake, this.shake)), Math.round(rnd(-this.shake, this.shake)));
      }
      if (this.phase === 'hub') this.drawHub(ctx);
      else if (this.phase === 'flip') this.drawFlip(ctx);
      else if (this.phase === 'pinball') this.drawPinball(ctx);
      else if (this.phase === 'blaster') this.drawBlaster(ctx);
      else if (this.phase === 'coaster') this.drawCoaster(ctx);
      else if (this.phase === 'boss') this.drawBoss(ctx);

      this.drawHelpers(ctx);
      drawFx(this, ctx);

      if (this.phase !== 'hub') {
        // Shared neon arcade HUD
        drawHearts(ctx, this.hp, this.maxHp, 6, 6);
        G.text(ctx, String(this.score), W - 6, 6, '#ffe840', { align: 'right', shadow: '#000' });
        if (this.combo > 1) {
          G.text(ctx, 'X' + this.combo + '!', W / 2, 6, rc(Math.floor(this.t * 10)), { align: 'center', shadow: '#000' });
        }
      }

      if (this.clearT > 0) {
        ctx.fillStyle = 'rgba(10, 4, 30, 0.45)';
        ctx.fillRect(0, 0, W, H);
        G.text(ctx, this.phase === 'boss' ? 'CRAZY CHAMPION!' : 'AWESOME CLEAR!', W / 2, 68, rc(Math.floor(this.t * 12)), { align: 'center', scale: 2, shadow: '#000' });
        G.text(ctx, 'SCORE ' + this.score, W / 2, 102, '#ffe840', { align: 'center', scale: 2, shadow: '#000' });
        if (this.phase === 'boss') {
          drawHero(ctx, W / 2 - 22, 152, { t: this.t, pose: '.jump' });
          G.sprites.draw(ctx, 'oin.cheer', W / 2 + 14, 144, { frame: Math.floor(this.t * 6) % 2, flipX: true });
          G.text(ctx, 'YOU BEAT DJ OH NO!', W / 2, 182, '#80f8ff', { align: 'center', shadow: '#000' });
        } else {
          G.text(ctx, 'NEXT STAGE COMING UP!', W / 2, 134, '#80f8ff', { align: 'center', shadow: '#000' });
        }
      }
      if (this.failT > 0) {
        ctx.fillStyle = 'rgba(20, 4, 24, 0.6)';
        ctx.fillRect(0, 0, W, H);
        G.text(ctx, 'WHOA! TRY AGAIN!', W / 2, 102, '#ff68a8', { align: 'center', scale: 2, shadow: '#000' });
      }
      if (G.christmas && G.christmas.enabled) {
        G.christmas.drawOverlay(ctx, this.t, { snowCount: 26, lightsY: 0 });
      }
      if (this.paused) this.drawPause(ctx);
      ctx.restore();
    },

    // =========================================================================
    // HUB: CRAZY LAND PORTAL SELECTOR
    // =========================================================================
    drawHub: function (ctx) {
      drawSynthBackdrop(ctx, this.t, this.t * 50, true);
      G.text(ctx, 'TITLE', 6, 6, '#fff', { shadow: '#000' });

      // Animated glowing marquee banner
      var bob = Math.round(Math.sin(this.t * 4) * 2);
      G.text(ctx, 'CRAZY LAND', W / 2, 24 + bob, rc(Math.floor(this.t * 8)), { align: 'center', scale: 3, shadow: '#000' });
      G.text(ctx, 'PICK ANY WILD STAGE!', W / 2, 58, '#80f8ff', { align: 'center', shadow: '#000' });

      // Hero cheering under the marquee
      drawHero(ctx, W / 2, 79 + Math.round(Math.sin(this.t * 6) * 2), { t: this.t, pose: '.jump' });

      for (var i = 0; i < STAGES.length; i++) {
        var st = STAGES[i], r = portalRect(i), on = i === this.hubSel;
        var won = !!this.best['won_' + st.id];
        var pulse = on ? Math.round(Math.sin(this.t * 8) * 2) : 0;
        ctx.fillStyle = on ? rc(Math.floor(this.t * 10) + i) : st.color;
        ctx.fillRect(r.x - 2, r.y - 2 - pulse, r.w + 4, r.h + 4);
        ctx.fillStyle = st.bg;
        ctx.fillRect(r.x, r.y - pulse, r.w, r.h);

        // Mini live icon inside each portal!
        var cx = r.x + r.w / 2, cy = r.y + 22 - pulse;
        if (st.id === 'flip') {
          ctx.fillStyle = '#ff48a8'; ctx.fillRect(r.x + 6, r.y + 8 - pulse, r.w - 12, 3);
          ctx.fillStyle = '#40f0ff'; ctx.fillRect(r.x + 6, r.y + 34 - pulse, r.w - 12, 3);
          drawStarShape(ctx, cx, cy, 5, '#ffe840');
        } else if (st.id === 'pinball') {
          ctx.fillStyle = '#ff48a8'; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#40f0ff'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.fillRect(cx - 2, cy - 2, 4, 4);
        } else if (st.id === 'blaster') {
          ctx.fillStyle = '#ffe840';
          ctx.beginPath(); ctx.moveTo(cx, cy - 10); ctx.lineTo(cx + 8, cy + 8); ctx.lineTo(cx - 8, cy + 8); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#40f0ff'; ctx.fillRect(cx - 2, cy - 2, 4, 5);
        } else if (st.id === 'coaster') {
          ctx.strokeStyle = '#40ff90'; ctx.lineWidth = 3;
          ctx.beginPath();
          for (var wx = 0; wx <= 28; wx += 4) {
            var wy = cy + Math.sin(wx * 0.25 + this.t * 4) * 6;
            if (wx === 0) ctx.moveTo(r.x + 8 + wx, wy); else ctx.lineTo(r.x + 8 + wx, wy);
          }
          ctx.stroke();
        } else {
          // DJ Oh No shades icon
          ctx.fillStyle = '#ff9020'; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#000'; ctx.fillRect(cx - 8, cy - 4, 16, 4);
          ctx.fillStyle = '#40f0ff'; ctx.fillRect(cx - 6, cy - 3, 4, 2); ctx.fillRect(cx + 2, cy - 3, 4, 2);
        }
        G.text(ctx, String(i + 1), cx, r.y + 42 - pulse, '#fff', { align: 'center', shadow: '#000' });
        if (won) G.text(ctx, '*', cx + 14, r.y + 4 - pulse, '#ffe840', { align: 'center', shadow: '#000' });
      }

      var cur = STAGES[this.hubSel];
      G.text(ctx, cur.name, W / 2, 174, '#ffe840', { align: 'center', scale: 2, shadow: '#000' });
      G.text(ctx, cur.hint, W / 2, 196, '#fff', { align: 'center', shadow: '#000' });
      if (Math.floor(this.t * 3) % 2 === 0) {
        G.text(ctx, G.input.touch ? 'TAP PORTAL OR PLAY!' : 'PRESS ENTER TO PLAY!', W / 2, 214, '#40ff90', { align: 'center', shadow: '#000' });
      }
    },

    // =========================================================================
    // STAGE 1: GRAVITY FLIP RUNNER ('flip')
    // =========================================================================
    initFlip: function () {
      this.fl = {
        y: 192, vy: 0, grav: 1, dist: 0, goal: 2200, spd: 128,
        dashT: 0, slashT: 0, blastCd: 0,
        objs: [], nextX: 280
      };
      this.spawnFlipChunk(260);
    },
    spawnFlipChunk: function (x) {
      var kind = Math.floor(Math.random() * 4);
      var f = this.fl;
      if (kind === 0) {
        // Star arc
        for (var i = 0; i < 4; i++) f.objs.push({ t: 'star', x: x + i * 22, y: 184 - (i % 2 ? 40 : 0), r: 7 });
        f.objs.push({ t: 'spike', x: x + 44, y: 190, h: 16, onTop: false });
      } else if (kind === 1) {
        // Ceiling spike + high stars
        f.objs.push({ t: 'spike', x: x + 20, y: 40, h: 18, onTop: true });
        for (var j = 0; j < 3; j++) f.objs.push({ t: 'star', x: x + j * 22, y: 66, r: 7 });
      } else if (kind === 2) {
        // Smashable Neon Pinata + Speed Ring!
        f.objs.push({ t: 'pinata', x: x + 30, y: Math.random() < 0.5 ? 182 : 58, hp: 1 });
        f.objs.push({ t: 'ring', x: x + 80, y: 120 });
      } else {
        // Flip tunnel
        f.objs.push({ t: 'spike', x: x, y: 186, h: 16, onTop: false });
        f.objs.push({ t: 'spike', x: x + 70, y: 40, h: 16, onTop: true });
        f.objs.push({ t: 'star', x: x + 35, y: 120, r: 7 });
      }
      f.nextX = x + 135;
    },
    updateFlip: function (dt) {
      var f = this.fl;
      var spdMul = G.input.down('right') ? 1.35 : G.input.down('left') ? 0.72 : 1;
      var spd = f.spd * spdMul * (f.dashT > 0 ? 1.55 : 1);
      f.dist += spd * dt;
      f.dashT = Math.max(0, f.dashT - dt);
      f.slashT = Math.max(0, f.slashT - dt);
      f.blastCd = Math.max(0, f.blastCd - dt);

      if (G.input.pressed('jump')) {
        f.grav = -f.grav;
        f.vy = f.grav * 160;
        sfx('flip');
        addBurst(this, 60, f.y, 10, 80, ['#ff48a8', '#40f0ff', '#ffe840'], 0);
      }
      if (G.input.pressed('sword')) {
        f.slashT = 0.22;
        sfx('sword');
      }
      if (G.input.pressed('power') && f.blastCd <= 0) {
        f.blastCd = 0.75;
        f.dashT = 0.35;
        f.slashT = 0.28;
        this.shake = 5;
        sfx('megabomb');
        addBurst(this, 78, f.y, 20, 140, RAINBOW, 0);
      }

      f.vy += f.grav * 980 * dt;
      f.y += f.vy * dt;
      if (f.y > 192) { f.y = 192; f.vy = 0; }
      if (f.y < 48) { f.y = 48; f.vy = 0; }

      // Glowing rainbow runner ribbon
      this.trail.push({ x: 56, y: f.y + (Math.sin(this.t * 20) * 3), c: rc(Math.floor(this.t * 14)), sz: f.dashT > 0 ? 9 : 6, life: 0.32, max: 0.32 });

      f.nextX -= spd * dt;
      if (f.nextX < W + 40 && f.dist < f.goal - 200) this.spawnFlipChunk(W + 60);

      for (var i = f.objs.length - 1; i >= 0; i--) {
        var o = f.objs[i];
        o.x -= spd * dt;
        if (o.x < -30) { f.objs.splice(i, 1); continue; }

        if (o.t === 'star' && rectHit(48, f.y - 8, 16, 16, o.x - 8, o.y - 8, 16, 16)) {
          sfx('star');
          this.bumpCombo();
          this.addScore(50, o.x, o.y);
          addBurst(this, o.x, o.y, 6, 65, ['#ffe840', '#fff'], 0);
          f.objs.splice(i, 1);
        } else if (o.t === 'ring' && rectHit(48, f.y - 8, 16, 16, o.x - 12, o.y - 20, 24, 40)) {
          sfx('ring');
          f.dashT = 1.1;
          this.bumpCombo();
          this.addScore(150, o.x, o.y, 'TURBO!');
          addBurst(this, o.x, o.y, 14, 110, RAINBOW, 0);
          f.objs.splice(i, 1);
        } else if (o.t === 'pinata') {
          var slashHit = (f.slashT > 0 || f.dashT > 0) && rectHit(52, f.y - 16, 42, 32, o.x - 12, o.y - 12, 24, 24);
          var bodyHit = rectHit(50, f.y - 8, 16, 16, o.x - 10, o.y - 10, 20, 20);
          if (slashHit || bodyHit) {
            sfx('confetti');
            this.shake = 5;
            this.bumpCombo();
            this.addScore(200, o.x, o.y, 'BOOM!');
            addConfetti(this, o.x, o.y, 18);
            f.objs.splice(i, 1);
          }
        } else if (o.t === 'spike') {
          var hit = rectHit(52, f.y - 6, 12, 12, o.x - 6, o.y, 12, o.h - 2);
          if (hit) {
            if (f.dashT > 0) {
              sfx('bumper');
              addBurst(this, o.x, o.y + 8, 10, 90, RAINBOW, 100);
              this.addScore(100, o.x, o.y, 'SMASH!');
              f.objs.splice(i, 1);
            } else {
              this.hurt(1);
              f.objs.splice(i, 1);
            }
          }
        }
      }

      if (f.dist >= f.goal) this.winStage();
    },
    drawFlip: function (ctx) {
      var f = this.fl;
      drawSynthBackdrop(ctx, this.t, f.dist, true);

      // Glowing rainbow floor & ceiling highway
      for (var s = 0; s < 6; s++) {
        ctx.fillStyle = rc(s + Math.floor(f.dist / 40));
        ctx.fillRect(0, 200 + s * 2, W, 2);
        ctx.fillRect(0, 38 - s * 2, W, 2);
      }

      // Objects
      for (var i = 0; i < f.objs.length; i++) {
        var o = f.objs[i];
        if (o.t === 'star') drawStarShape(ctx, o.x, o.y, 5 + Math.round(Math.sin(this.t * 10 + i)), '#ffe840');
        else if (o.t === 'ring') {
          ctx.strokeStyle = rc(Math.floor(this.t * 12));
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(o.x, o.y, 6, 18, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (o.t === 'pinata') {
          ctx.fillStyle = rc(Math.floor(this.t * 12) + i);
          ctx.fillRect(Math.round(o.x - 9), Math.round(o.y - 9), 18, 18);
          ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(o.x - 4), Math.round(o.y - 4), 3, 3);
          ctx.fillRect(Math.round(o.x + 2), Math.round(o.y - 4), 3, 3);
        } else if (o.t === 'spike') {
          ctx.fillStyle = '#ff2868';
          ctx.beginPath();
          if (o.onTop) { ctx.moveTo(o.x - 8, o.y); ctx.lineTo(o.x + 8, o.y); ctx.lineTo(o.x, o.y + o.h); }
          else { ctx.moveTo(o.x - 8, o.y + o.h); ctx.lineTo(o.x + 8, o.y + o.h); ctx.lineTo(o.x, o.y); }
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(o.x - 1), Math.round(o.onTop ? o.y + 4 : o.y + 8), 2, 4);
        }
      }

      // Hyper Portal approaching at the finish!
      var px = 60 + (f.goal - f.dist);
      if (px < W + 40) {
        ctx.strokeStyle = rc(Math.floor(this.t * 16));
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(px, 120, 16, 68, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath(); ctx.ellipse(px, 120, 8, 52, 0, 0, Math.PI * 2); ctx.fill();
      }

      if (f.slashT > 0) {
        ctx.strokeStyle = rc(Math.floor(this.t * 20));
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(68, f.y, 22, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
      }

      drawHero(ctx, 60, f.y, { t: this.t, flipY: f.grav < 0, inv: this.inv, pose: f.dashT > 0 ? '.jump' : '.walk' });

      // Progress bar
      var pct = clamp(f.dist / f.goal, 0, 1);
      ctx.fillStyle = '#180830'; ctx.fillRect(68, 226, 120, 6);
      ctx.fillStyle = rc(Math.floor(this.t * 10)); ctx.fillRect(69, 227, Math.round(118 * pct), 4);
      G.text(ctx, 'PORTAL', 194, 225, '#80f8ff', { shadow: '#000' });
    },

    // =========================================================================
    // STAGE 2: JETPACK PINBALL SKY ('pinball')
    // =========================================================================
    initPinball: function () {
      this.pb = {
        x: 56, y: 120, vx: 0, vy: 0, scroll: 0, keys: 0, need: 5,
        dashT: 0, popCd: 0,
        bumpers: [], saws: [], items: [], nextX: 160
      };
      this.spawnPinballChunk(170);
      this.spawnPinballChunk(310);
    },
    spawnPinballChunk: function (wx) {
      var pb = this.pb;
      // Giant glowing pinball bumper pair!
      pb.bumpers.push({ x: wx, y: rnd(70, 165), r: 16, hit: 0, c: rc(wx / 40) });
      pb.bumpers.push({ x: wx + 72, y: rnd(56, 172), r: 14, hit: 0, c: rc(wx / 40 + 3) });
      // Golden key or star cluster
      if (Math.random() < 0.72) {
        pb.items.push({ t: 'key', x: wx + 36, y: rnd(58, 170) });
      }
      for (var i = 0; i < 3; i++) pb.items.push({ t: 'star', x: wx + 22 + i * 24, y: rnd(56, 175) });
      // Gentle spinning candy sawblade
      pb.saws.push({ x: wx + 106, y: rnd(66, 166), r: 10, phase: Math.random() * 6 });
      pb.nextX = wx + 146;
    },
    updatePinball: function (dt) {
      var pb = this.pb;
      var flySpd = 68;
      pb.scroll += flySpd * dt;
      pb.dashT = Math.max(0, pb.dashT - dt);
      pb.popCd = Math.max(0, pb.popCd - dt);

      var ax = G.input.axisX();
      pb.vx += ax * 420 * dt;
      pb.vx *= 0.92;
      if (G.input.down('jump')) {
        pb.vy -= 560 * dt;
        if (Math.random() < 0.7) {
          this.trail.push({ x: pb.x - 2, y: pb.y + 8, c: rc(Math.floor(this.t * 16)), sz: 5, life: 0.25, max: 0.25 });
        }
      } else {
        pb.vy += 320 * dt;
      }
      if (G.input.pressed('sword')) {
        pb.dashT = 0.28;
        pb.vx = (ax || 1) * 210;
        sfx('flip');
        addBurst(this, pb.x, pb.y, 8, 70, ['#40f0ff', '#fff'], 0);
      }
      if (G.input.pressed('power') && pb.popCd <= 0) {
        pb.popCd = 0.8;
        pb.vy = -190;
        sfx('bumper');
        addBurst(this, pb.x, pb.y, 16, 120, RAINBOW, 0);
      }

      pb.vx = clamp(pb.vx, -140, 170);
      pb.vy = clamp(pb.vy, -195, 195);
      pb.x = clamp(pb.x + pb.vx * dt, 22, W - 26);
      pb.y += pb.vy * dt;
      if (pb.y < 32) { pb.y = 32; pb.vy = Math.abs(pb.vy) * 0.5; }
      if (pb.y > H - 22) { pb.y = H - 22; pb.vy = -180; sfx('bumper'); }

      if (pb.scroll + W + 80 > pb.nextX) this.spawnPinballChunk(pb.nextX);

      // Pinball Bumpers!
      for (var i = pb.bumpers.length - 1; i >= 0; i--) {
        var b = pb.bumpers[i];
        var sx = b.x - pb.scroll;
        if (b.hit > 0) b.hit = Math.max(0, b.hit - dt * 4);
        if (sx < -40) { pb.bumpers.splice(i, 1); continue; }
        var dx = pb.x - sx, dy = pb.y - b.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < b.r + 8) {
          var nx = d > 0.1 ? dx / d : 1, ny = d > 0.1 ? dy / d : -1;
          pb.vx = nx * 185; pb.vy = ny * 195;
          b.hit = 1;
          this.shake = 4;
          sfx('bumper');
          this.bumpCombo();
          this.addScore(100, sx, b.y, 'BOING!');
          addBurst(this, sx + nx * b.r, b.y + ny * b.r, 12, 110, RAINBOW, 80);
        }
      }

      // Items
      for (var j = pb.items.length - 1; j >= 0; j--) {
        var it = pb.items[j];
        var ix = it.x - pb.scroll;
        if (ix < -30) { pb.items.splice(j, 1); continue; }
        if (rectHit(pb.x - 10, pb.y - 10, 20, 20, ix - 9, it.y - 9, 18, 18)) {
          if (it.t === 'key') {
            pb.keys++;
            sfx('ring');
            this.bumpCombo();
            this.addScore(300, ix, it.y, 'KEY ' + pb.keys + '/' + pb.need);
            addConfetti(this, ix, it.y, 14);
            if (pb.keys >= pb.need) this.winStage();
          } else {
            sfx('star');
            this.addScore(50, ix, it.y);
            addBurst(this, ix, it.y, 6, 60, ['#ffe840', '#fff'], 0);
          }
          pb.items.splice(j, 1);
        }
      }

      // Saws
      for (var k = pb.saws.length - 1; k >= 0; k--) {
        var sw = pb.saws[k];
        var swx = sw.x - pb.scroll;
        var swy = sw.y + Math.sin(this.t * 2.5 + sw.phase) * 18;
        if (swx < -30) { pb.saws.splice(k, 1); continue; }
        var sd = Math.sqrt(Math.pow(pb.x - swx, 2) + Math.pow(pb.y - swy, 2));
        if (sd < sw.r + 6 && pb.dashT <= 0) this.hurt(1);
      }
    },
    drawPinball: function (ctx) {
      var pb = this.pb;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#ff78c8'); g.addColorStop(0.5, '#7058ff'); g.addColorStop(1, '#28b8ff');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // Dreamy parallax clouds
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      for (var c = 0; c < 6; c++) {
        var cx = ((c * 68 - pb.scroll * 0.25) % (W + 80) + (W + 80)) % (W + 80) - 40;
        var cy = 38 + (c % 3) * 58;
        ctx.fillRect(Math.round(cx), cy, 42, 12);
        ctx.fillRect(Math.round(cx + 8), cy - 6, 26, 8);
      }

      // Bumpers
      for (var i = 0; i < pb.bumpers.length; i++) {
        var b = pb.bumpers[i], sx = Math.round(b.x - pb.scroll);
        var rad = b.r + b.hit * 5;
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(sx, b.y, rad + 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = b.hit > 0.3 ? '#fff' : b.c;
        ctx.beginPath(); ctx.arc(sx, b.y, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe840'; ctx.beginPath(); ctx.arc(sx, b.y, rad * 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(sx - 4, b.y - 4, 4, 4);
      }

      // Saws
      for (var k = 0; k < pb.saws.length; k++) {
        var sw = pb.saws[k], swx = Math.round(sw.x - pb.scroll);
        var swy = Math.round(sw.y + Math.sin(this.t * 2.5 + sw.phase) * 18);
        ctx.fillStyle = '#ff2858';
        ctx.beginPath(); ctx.arc(swx, swy, sw.r + 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(swx, swy, sw.r - 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff2858';
        var a = this.t * 10;
        ctx.fillRect(Math.round(swx + Math.cos(a) * 4) - 2, Math.round(swy + Math.sin(a) * 4) - 2, 4, 4);
      }

      // Items
      for (var j = 0; j < pb.items.length; j++) {
        var it = pb.items[j], ix = Math.round(it.x - pb.scroll);
        if (it.t === 'key') {
          var kb = Math.round(Math.sin(this.t * 6 + j) * 3);
          ctx.fillStyle = '#000'; ctx.fillRect(ix - 7, it.y - 7 + kb, 14, 14);
          ctx.fillStyle = '#ffe840'; ctx.fillRect(ix - 5, it.y - 5 + kb, 10, 10);
          ctx.fillStyle = '#fff'; ctx.fillRect(ix - 3, it.y - 3 + kb, 3, 3);
        } else drawStarShape(ctx, ix, it.y, 4, '#fff8a0');
      }

      // Bouncy rainbow floor trampoline
      for (var fx = 0; fx < W; fx += 16) {
        ctx.fillStyle = rc(Math.floor(fx / 16 + this.t * 6));
        ctx.fillRect(fx, H - 10, 16, 10);
      }

      drawHero(ctx, pb.x, pb.y, { t: this.t, inv: this.inv, pose: '.jump' });
      G.text(ctx, 'KEYS ' + pb.keys + '/' + pb.need, W / 2, 224, '#ffe840', { align: 'center', shadow: '#000' });
    },

    // =========================================================================
    // STAGE 3: STAR BLASTER ('blaster')
    // =========================================================================
    initBlaster: function () {
      this.bl = {
        x: W / 2, y: 190, kills: 0, goal: 22, fireCd: 0, bomb: 100, dashT: 0,
        shots: [], foes: [], eShots: [], spawnT: 0.4, stars: []
      };
      for (var i = 0; i < 45; i++) this.bl.stars.push({ x: rnd(0, W), y: rnd(0, H), s: i % 5 === 0 ? 2 : 1, sp: 40 + (i % 4) * 35 });
    },
    updateBlaster: function (dt) {
      var bl = this.bl;
      for (var s = 0; s < bl.stars.length; s++) {
        var st = bl.stars[s];
        st.y += st.sp * dt;
        if (st.y > H) { st.y -= H; st.x = rnd(0, W); }
      }
      var ax = G.input.axisX();
      var ay = (G.input.down('down') ? 1 : 0) - (G.input.down('up') ? 1 : 0);
      var spd = bl.dashT > 0 ? 240 : 148;
      bl.x = clamp(bl.x + ax * spd * dt, 18, W - 18);
      bl.y = clamp(bl.y + ay * 115 * dt, 58, 212);
      bl.dashT = Math.max(0, bl.dashT - dt);
      bl.fireCd = Math.max(0, bl.fireCd - dt);
      bl.bomb = Math.min(100, bl.bomb + dt * 10);

      if (G.input.pressed('sword')) {
        bl.dashT = 0.3;
        sfx('flip');
        addBurst(this, bl.x, bl.y, 10, 90, ['#40f0ff', '#fff'], 0);
      }

      // Twin rapid rainbow lasers (auto-fire gently when holding Jump OR auto-tapping)
      if ((G.input.down('jump') || G.input.pressed('jump')) && bl.fireCd <= 0) {
        bl.fireCd = 0.13;
        bl.shots.push({ x: bl.x - 6, y: bl.y - 10, vy: -310, c: rc(Math.floor(this.t * 16)) });
        bl.shots.push({ x: bl.x + 6, y: bl.y - 10, vy: -310, c: rc(Math.floor(this.t * 16) + 2) });
        sfx('laser');
      }

      // MEGA RAINBOW BOMB!
      if (G.input.pressed('power') && bl.bomb >= 100) {
        bl.bomb = 0;
        this.flash = 1;
        this.shake = 10;
        sfx('megabomb');
        bl.eShots = [];
        for (var bi = bl.foes.length - 1; bi >= 0; bi--) {
          var bf = bl.foes[bi];
          bl.kills++;
          this.addScore(150, bf.x, bf.y, 'ZAP!');
          addConfetti(this, bf.x, bf.y, 12);
        }
        bl.foes = [];
        if (bl.kills >= bl.goal) { this.winStage(); return; }
      }

      // Trail
      if (Math.random() < 0.7) {
        this.trail.push({ x: bl.x + rnd(-3, 3), y: bl.y + 12, c: rc(Math.floor(this.t * 18)), sz: 4, life: 0.2, max: 0.2 });
      }

      // Spawn waves of goofy space foes!
      bl.spawnT -= dt;
      if (bl.spawnT <= 0 && bl.foes.length < 7) {
        bl.spawnT = Math.max(0.42, 0.9 - bl.kills * 0.015);
        var kinds = ['donut', 'ufo', 'crab'];
        bl.foes.push({
          k: kinds[Math.floor(Math.random() * kinds.length)],
          x: rnd(26, W - 26), y: -16,
          vx: rnd(-38, 38), vy: rnd(38, 66),
          hp: Math.random() < 0.35 ? 2 : 1,
          shotT: rnd(0.9, 2.1),
          phase: rnd(0, 6)
        });
      }

      // Player lasers
      for (var i = bl.shots.length - 1; i >= 0; i--) {
        var sh = bl.shots[i];
        sh.y += sh.vy * dt;
        if (sh.y < -12) { bl.shots.splice(i, 1); continue; }
        var hit = false;
        for (var j = bl.foes.length - 1; j >= 0; j--) {
          var fo = bl.foes[j];
          if (rectHit(sh.x - 3, sh.y - 6, 6, 12, fo.x - 10, fo.y - 10, 20, 20)) {
            fo.hp--;
            hit = true;
            addBurst(this, sh.x, sh.y, 5, 65, [sh.c, '#fff'], 0);
            if (fo.hp <= 0) {
              bl.kills++;
              bl.bomb = Math.min(100, bl.bomb + 14);
              this.bumpCombo();
              this.shake = 2.5;
              sfx('bumper');
              this.addScore(100, fo.x, fo.y);
              addConfetti(this, fo.x, fo.y, 10);
              bl.foes.splice(j, 1);
              if (bl.kills >= bl.goal) { this.winStage(); return; }
            }
            break;
          }
        }
        if (hit) bl.shots.splice(i, 1);
      }

      // Foes & enemy shots
      for (var m = bl.foes.length - 1; m >= 0; m--) {
        var f = bl.foes[m];
        f.y += f.vy * dt;
        f.x += Math.sin(this.t * 3 + f.phase) * 42 * dt;
        f.x = clamp(f.x, 16, W - 16);
        f.shotT -= dt;
        if (f.shotT <= 0 && f.y > 16 && f.y < 140) {
          f.shotT = rnd(1.5, 2.5);
          bl.eShots.push({ x: f.x, y: f.y + 8, vy: 112 });
        }
        if (f.y > H + 20) { bl.foes.splice(m, 1); continue; }
        if (bl.dashT <= 0 && rectHit(bl.x - 8, bl.y - 8, 16, 16, f.x - 8, f.y - 8, 16, 16)) {
          this.hurt(1);
          bl.foes.splice(m, 1);
        }
      }
      for (var n = bl.eShots.length - 1; n >= 0; n--) {
        var es = bl.eShots[n];
        es.y += es.vy * dt;
        if (es.y > H + 10) { bl.eShots.splice(n, 1); continue; }
        if (bl.dashT <= 0 && rectHit(bl.x - 6, bl.y - 6, 12, 12, es.x - 3, es.y - 3, 6, 6)) {
          this.hurt(1);
          bl.eShots.splice(n, 1);
        }
      }
    },
    drawBlaster: function (ctx) {
      var bl = this.bl;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#040418'); g.addColorStop(1, '#1e0844');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (var s = 0; s < bl.stars.length; s++) {
        var st = bl.stars[s];
        ctx.fillStyle = rc(s); ctx.fillRect(Math.round(st.x), Math.round(st.y), st.s, st.s);
      }
      // Glowing neon planet drifting behind
      ctx.fillStyle = '#481888'; ctx.beginPath(); ctx.arc(198, 56, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff48c8'; ctx.fillRect(164, 52, 68, 4);

      // Foes
      for (var m = 0; m < bl.foes.length; m++) {
        var f = bl.foes[m], fx = Math.round(f.x), fy = Math.round(f.y);
        if (f.k === 'donut') {
          ctx.fillStyle = '#ff68b8'; ctx.beginPath(); ctx.arc(fx, fy, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#180838'; ctx.beginPath(); ctx.arc(fx, fy, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffe840'; ctx.fillRect(fx - 6, fy - 6, 2, 2); ctx.fillRect(fx + 4, fy + 4, 2, 2);
        } else if (f.k === 'ufo') {
          ctx.fillStyle = '#40f0ff'; ctx.beginPath(); ctx.arc(fx, fy - 2, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#c8d8f0'; ctx.fillRect(fx - 10, fy, 20, 5);
          ctx.fillStyle = rc(Math.floor(this.t * 10)); ctx.fillRect(fx - 6, fy + 2, 4, 2); ctx.fillRect(fx + 2, fy + 2, 4, 2);
        } else {
          ctx.fillStyle = '#ff4838'; ctx.fillRect(fx - 9, fy - 6, 18, 12);
          ctx.fillStyle = '#fff'; ctx.fillRect(fx - 5, fy - 2, 3, 3); ctx.fillRect(fx + 2, fy - 2, 3, 3);
        }
      }

      // Shots
      for (var i = 0; i < bl.shots.length; i++) {
        var sh = bl.shots[i];
        ctx.fillStyle = sh.c; ctx.fillRect(Math.round(sh.x - 2), Math.round(sh.y - 6), 4, 12);
      }
      for (var n = 0; n < bl.eShots.length; n++) {
        var es = bl.eShots[n];
        ctx.fillStyle = '#ff3878'; ctx.beginPath(); ctx.arc(Math.round(es.x), Math.round(es.y), 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(es.x - 1), Math.round(es.y - 1), 2, 2);
      }

      // Player Turbo Rocket Ship + Hero head!
      ctx.save();
      ctx.translate(Math.round(bl.x), Math.round(bl.y));
      ctx.rotate(G.input.axisX() * 0.22);
      if (bl.inv <= 0 || Math.floor(this.t * 16) % 2 === 0) {
        ctx.fillStyle = bl.dashT > 0 ? '#40ff90' : '#ff48a8';
        ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(12, 10); ctx.lineTo(-12, 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#40f0ff'; ctx.beginPath(); ctx.arc(0, -1, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe840'; ctx.fillRect(-4, 10, 8, Math.floor(this.t * 20) % 2 ? 7 : 4);
      }
      ctx.restore();

      // Bomb gauge & wave progress
      ctx.fillStyle = '#180830'; ctx.fillRect(6, 226, 70, 6);
      ctx.fillStyle = bl.bomb >= 100 ? rc(Math.floor(this.t * 14)) : '#40f0ff';
      ctx.fillRect(7, 227, Math.round(68 * (bl.bomb / 100)), 4);
      G.text(ctx, bl.bomb >= 100 ? 'BOMB!' : 'BOMB', 82, 225, bl.bomb >= 100 ? '#ffe840' : '#80f8ff', { shadow: '#000' });
      G.text(ctx, 'WAVE ' + bl.kills + '/' + bl.goal, W - 6, 225, '#40ff90', { align: 'right', shadow: '#000' });
    },

    // =========================================================================
    // STAGE 4: RAINBOW SLIDE COASTER ('coaster')
    // =========================================================================
    coasterY: function (wx) {
      return 162 + Math.sin(wx * 0.017) * 32 + Math.sin(wx * 0.0085) * 18;
    },
    initCoaster: function () {
      this.co = {
        dist: 0, goal: 2400, spd: 145, y: 150, vy: 0, onGround: true,
        rot: 0, spins: 0, boostT: 0, stars: [], nextStar: 120
      };
      for (var i = 0; i < 6; i++) this.spawnCoasterArc(160 + i * 190);
    },
    spawnCoasterArc: function (wx) {
      for (var i = 0; i < 4; i++) {
        var x = wx + i * 26;
        this.co.stars.push({ x: x, y: this.coasterY(x) - 24 - Math.sin((i / 3) * Math.PI) * 36 });
      }
      this.co.nextStar = wx + 185;
    },
    updateCoaster: function (dt) {
      var co = this.co;
      if (G.input.pressed('power') && co.boostT <= 0) {
        co.boostT = 0.9;
        this.shake = 4;
        sfx('ring');
        addBurst(this, 60, co.y, 16, 120, RAINBOW, 0);
      }
      co.boostT = Math.max(0, co.boostT - dt);
      var target = (G.input.down('right') ? 215 : G.input.down('left') ? 95 : 150) * (co.boostT > 0 ? 1.38 : 1);
      co.spd += (target - co.spd) * 4 * dt;
      co.dist += co.spd * dt;

      var gy = this.coasterY(co.dist + 60);
      var slope = (this.coasterY(co.dist + 76) - gy) / 16;

      if (co.onGround) {
        if (co.spins > 0) {
          var pts = co.spins * 250;
          this.bumpCombo();
          sfx('fliptrick');
          this.addScore(pts, 60, co.y - 18, co.spins >= 2 ? 'MEGA SPIN!' : '360 FLIP!');
          addConfetti(this, 60, co.y, 16);
          co.spins = 0;
        }
        co.y = gy - 8;
        co.rot = Math.atan(slope);
        co.vy = 0;
        if (G.input.pressed('jump')) {
          co.onGround = false;
          co.vy = -250 + Math.min(0, slope * 65);
          sfx('jump');
          addBurst(this, 60, co.y + 8, 8, 65, RAINBOW, 100);
        }
      } else {
        co.vy += 580 * dt;
        co.y += co.vy * dt;
        if (G.input.down('sword') || G.input.down('left')) {
          co.rot += 13 * dt;
          if (co.rot >= Math.PI * 2) { co.rot -= Math.PI * 2; co.spins++; sfx('select'); }
        }
        if (co.y >= gy - 8 && co.vy > 0) {
          co.y = gy - 8;
          co.onGround = true;
        }
      }

      this.trail.push({ x: 56, y: co.y + 6, c: rc(Math.floor(this.t * 16)), sz: co.boostT > 0 ? 8 : 5, life: 0.28, max: 0.28 });

      if (co.dist + W + 160 > co.nextStar) this.spawnCoasterArc(co.nextStar);
      for (var i = co.stars.length - 1; i >= 0; i--) {
        var st = co.stars[i], sx = st.x - co.dist;
        if (sx < -30) { co.stars.splice(i, 1); continue; }
        if (rectHit(46, co.y - 14, 28, 28, sx - 9, st.y - 9, 18, 18)) {
          sfx('star');
          this.bumpCombo();
          this.addScore(60, sx, st.y);
          addBurst(this, sx, st.y, 7, 70, ['#ffe840', '#fff'], 0);
          co.stars.splice(i, 1);
        }
      }

      if (co.dist >= co.goal) this.winStage();
    },
    drawCoaster: function (ctx) {
      var co = this.co;
      drawSynthBackdrop(ctx, this.t, co.dist, false);

      // Glowing stacked rainbow rollercoaster track!
      for (var band = 0; band < 5; band++) {
        ctx.strokeStyle = rc(band + Math.floor(co.dist / 36));
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (var sx = 0; sx <= W; sx += 8) {
          var sy = this.coasterY(co.dist + sx) + band * 4;
          if (sx === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      // Star arcs
      for (var i = 0; i < co.stars.length; i++) {
        var st = co.stars[i], ix = st.x - co.dist;
        if (ix >= -10 && ix <= W + 10) drawStarShape(ctx, ix, st.y, 5, '#ffe840');
      }

      // Finish Rainbow Arch
      var ax = co.goal - co.dist + 60;
      if (ax < W + 40) {
        for (var r = 0; r < 6; r++) {
          ctx.fillStyle = rc(r);
          ctx.fillRect(Math.round(ax + r * 2), 48, 3, 140);
        }
        G.text(ctx, 'GOAL!', Math.round(ax), 38, '#ffe840', { align: 'center', shadow: '#000' });
      }

      // Hoverboard + Hero
      ctx.save();
      ctx.translate(60, Math.round(co.y));
      ctx.rotate(co.rot);
      ctx.fillStyle = rc(Math.floor(this.t * 14));
      ctx.fillRect(-11, 5, 22, 4);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-9, 6, 18, 2);
      ctx.restore();
      drawHero(ctx, 60, co.y - 3, { t: this.t, rot: co.rot, pose: co.onGround ? '.stand' : '.jump' });

      var pct = clamp(co.dist / co.goal, 0, 1);
      ctx.fillStyle = '#180830'; ctx.fillRect(68, 226, 120, 6);
      ctx.fillStyle = '#40ff90'; ctx.fillRect(69, 227, Math.round(118 * pct), 4);
      G.text(ctx, 'FINISH', 194, 225, '#ffe840', { shadow: '#000' });
    },

    // =========================================================================
    // STAGE 5: MEGA DISCO BOSS — "DJ OH NO!" ('boss')
    // =========================================================================
    initBoss: function () {
      this.bs = {
        px: 64, py: 186, pvx: 0, pvy: 0, facing: 1, onGround: true, dj: false, dashT: 0, fireCd: 0,
        bx: W / 2, by: 72, bhp: 18, bmax: 18, hurtT: 0, atkT: 1.4, atk: 'none', atkSub: 0,
        balls: [], shots: [], waves: [], laserY: 0, laserWarn: 0
      };
    },
    hitBoss: function (dmg, x, y, txt) {
      var bs = this.bs;
      if (this.clearT > 0) return;
      bs.bhp = Math.max(0, bs.bhp - dmg);
      bs.hurtT = 0.25;
      this.shake = dmg >= 2 ? 7 : 3;
      this.hitstop = dmg >= 2 ? 0.06 : 0;
      sfx(dmg >= 2 ? 'boom' : 'hit');
      this.addScore(dmg * 250, x, y, txt);
      addBurst(this, x, y, dmg >= 2 ? 20 : 8, 120, RAINBOW, 80);
      if (bs.bhp <= 0) this.winStage();
    },
    updateBoss: function (dt) {
      var bs = this.bs;
      var ax = G.input.axisX();
      if (ax !== 0) bs.facing = ax;
      bs.dashT = Math.max(0, bs.dashT - dt);
      bs.fireCd = Math.max(0, bs.fireCd - dt);
      bs.hurtT = Math.max(0, bs.hurtT - dt);

      // Player movement + double jump + dash + rainbow fire
      var spd = bs.dashT > 0 ? 220 : 128;
      bs.pvx = ax * spd;
      if (bs.dashT > 0 && ax === 0) bs.pvx = bs.facing * spd;
      if (G.input.pressed('sword')) {
        bs.dashT = 0.22;
        sfx('flip');
        addBurst(this, bs.px, bs.py, 8, 70, ['#40f0ff', '#fff'], 0);
      }
      if (G.input.pressed('jump')) {
        if (bs.onGround) { bs.pvy = -255; bs.onGround = false; bs.dj = true; sfx('jump'); }
        else if (bs.dj) { bs.pvy = -235; bs.dj = false; sfx('flip'); addBurst(this, bs.px, bs.py + 8, 8, 60, RAINBOW, 0); }
      }
      if (G.input.down('power') && bs.fireCd <= 0) {
        bs.fireCd = 0.19;
        var dx = bs.bx - bs.px, dy = bs.by - bs.py;
        var len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        bs.shots.push({ x: bs.px, y: bs.py - 4, vx: (dx / len) * 260, vy: (dy / len) * 260, c: rc(Math.floor(this.t * 16)) });
        sfx('fire');
      }

      bs.pvy += 620 * dt;
      bs.px = clamp(bs.px + bs.pvx * dt, 16, W - 16);
      bs.py += bs.pvy * dt;

      // Golden Bounce Pads on left/right edges launch you UP to stomp DJ Oh No!
      if (bs.py >= 194) {
        bs.py = 194; bs.onGround = true; bs.pvy = 0; bs.dj = true;
        if (bs.px < 42 || bs.px > W - 42) {
          bs.pvy = -345; bs.onGround = false; bs.dj = true;
          sfx('bumper');
          addBurst(this, bs.px, 198, 12, 90, ['#ffe840', '#fff'], 60);
          addPopup(this, bs.px, 174, 'BOING!', '#ffe840');
        }
      }

      // Stomp DJ Oh No's glowing crown!
      if (bs.pvy > 0 && rectHit(bs.px - 10, bs.py - 8, 20, 18, bs.bx - 24, bs.by - 24, 48, 24)) {
        bs.pvy = -255; bs.dj = true;
        this.hitBoss(2, bs.bx, bs.by - 20, 'STOMP!');
      }

      // DJ Oh No floats and grooves
      bs.bx = W / 2 + Math.sin(this.t * 1.45) * 76;
      bs.by = 68 + Math.sin(this.t * 3.2) * 10;

      // Attack cycle
      bs.atkT -= dt;
      if (bs.atkT <= 0) {
        bs.atkSub = (bs.atkSub + 1) % 3;
        if (bs.atkSub === 0) {
          bs.atkT = 2.6;
          for (var d = -1; d <= 1; d++) {
            bs.balls.push({ x: bs.bx, y: bs.by + 16, vx: d * 68 + rnd(-16, 16), vy: -60, r: 8, bounces: 0 });
          }
          sfx('confetti');
        } else if (bs.atkSub === 1) {
          bs.atkT = 2.4;
          bs.waves.push({ x: bs.bx, vx: -115 });
          bs.waves.push({ x: bs.bx, vx: 115 });
          this.shake = 5;
          sfx('boom');
        } else {
          bs.atkT = 2.2;
          bs.laserWarn = 0.85;
          bs.laserY = 186;
          sfx('beep');
        }
      }

      if (bs.laserWarn > 0) {
        bs.laserWarn -= dt;
        if (bs.laserWarn <= 0) {
          sfx('laser');
          this.shake = 4;
          if (bs.py > bs.laserY - 12 && bs.dashT <= 0) this.hurt(1);
        }
      }

      // Player shots -> Boss or Disco balls
      for (var i = bs.shots.length - 1; i >= 0; i--) {
        var sh = bs.shots[i];
        sh.x += sh.vx * dt; sh.y += sh.vy * dt;
        if (sh.x < -10 || sh.x > W + 10 || sh.y < -10 || sh.y > H + 10) { bs.shots.splice(i, 1); continue; }
        if (rectHit(sh.x - 4, sh.y - 4, 8, 8, bs.bx - 22, bs.by - 20, 44, 38)) {
          this.hitBoss(1, sh.x, sh.y);
          bs.shots.splice(i, 1);
          continue;
        }
        var hitBall = false;
        for (var j = bs.balls.length - 1; j >= 0; j--) {
          var bl = bs.balls[j];
          if (rectHit(sh.x - 4, sh.y - 4, 8, 8, bl.x - bl.r, bl.y - bl.r, bl.r * 2, bl.r * 2)) {
            sfx('star');
            addBurst(this, bl.x, bl.y, 6, 70, ['#fff', '#80f8ff'], 0);
            bs.balls.splice(j, 1); hitBall = true; break;
          }
        }
        if (hitBall) bs.shots.splice(i, 1);
      }

      // Bouncing disco balls
      for (var m = bs.balls.length - 1; m >= 0; m--) {
        var b = bs.balls[m];
        b.vy += 320 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < 10 || b.x > W - 10) b.vx = -b.vx;
        if (b.y > 192) { b.y = 192; b.vy = -195; b.bounces++; }
        if (b.bounces > 4) { bs.balls.splice(m, 1); continue; }
        if (bs.dashT <= 0 && rectHit(bs.px - 6, bs.py - 6, 12, 12, b.x - 6, b.y - 6, 12, 12)) {
          this.hurt(1); bs.balls.splice(m, 1);
        }
      }

      // Floor shockwave rings
      for (var w = bs.waves.length - 1; w >= 0; w--) {
        var wv = bs.waves[w];
        wv.x += wv.vx * dt;
        if (wv.x < -20 || wv.x > W + 20) { bs.waves.splice(w, 1); continue; }
        if (bs.dashT <= 0 && bs.py > 180 && Math.abs(bs.px - wv.x) < 12) this.hurt(1);
      }
    },
    drawBoss: function (ctx) {
      var bs = this.bs;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0a0420'); g.addColorStop(0.7, '#2c0850'); g.addColorStop(1, '#581078');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // Sweeping disco spotlights
      for (var sp = 0; sp < 3; sp++) {
        var sx = W / 2 + Math.sin(this.t * (1.5 + sp * 0.4) + sp * 2) * 90;
        ctx.fillStyle = sp === 0 ? 'rgba(255,70,200,0.16)' : sp === 1 ? 'rgba(60,235,255,0.16)' : 'rgba(255,230,60,0.14)';
        ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(sx - 28, 200); ctx.lineTo(sx + 28, 200); ctx.closePath(); ctx.fill();
      }

      // Bouncing background equalizer bars
      for (var eq = 0; eq < 16; eq++) {
        var h = 24 + Math.abs(Math.sin(this.t * 6 + eq * 0.7)) * 56;
        ctx.fillStyle = rc(eq + Math.floor(this.t * 6));
        ctx.globalAlpha = 0.25;
        ctx.fillRect(eq * 16 + 2, 200 - Math.round(h), 12, Math.round(h));
      }
      ctx.globalAlpha = 1;

      // Pulsing checkered disco floor
      for (var fx = 0; fx < 16; fx++) {
        ctx.fillStyle = rc(fx + Math.floor(this.t * 8));
        ctx.fillRect(fx * 16, 202, 15, 38);
      }
      // Golden Bounce Pads!
      ctx.fillStyle = '#ffe840';
      ctx.fillRect(6, 198, 36, 8); ctx.fillRect(W - 42, 198, 36, 8);
      G.text(ctx, '^', 24, 190, '#fff', { align: 'center', shadow: '#000' });
      G.text(ctx, '^', W - 24, 190, '#fff', { align: 'center', shadow: '#000' });

      // Telegraphed beat laser!
      if (bs.laserWarn > 0) {
        ctx.fillStyle = Math.floor(this.t * 20) % 2 ? '#ffe840' : '#ff3878';
        ctx.fillRect(0, bs.laserY - 2, W, 4);
        G.text(ctx, 'JUMP!', W / 2, bs.laserY - 16, '#ffe840', { align: 'center', shadow: '#000' });
      }

      // DJ Oh No!
      var bx = Math.round(bs.bx), by = Math.round(bs.by);
      var flash = bs.hurtT > 0 && Math.floor(this.t * 28) % 2 === 0;
      ctx.fillStyle = '#000'; ctx.fillRect(bx - 28, by + 12, 56, 10);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(bx - 26, by + 14, 52, 6); // golden turntable
      ctx.fillStyle = flash ? '#fff' : '#ff8820';
      ctx.beginPath(); ctx.arc(bx, by, 21, 0, Math.PI * 2); ctx.fill();
      // White horns
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(bx - 16, by - 12); ctx.lineTo(bx - 24, by - 28); ctx.lineTo(bx - 6, by - 18); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(bx + 16, by - 12); ctx.lineTo(bx + 24, by - 28); ctx.lineTo(bx + 6, by - 18); ctx.closePath(); ctx.fill();
      // Headphones + cool neon shades!
      ctx.fillStyle = '#40f0ff'; ctx.fillRect(bx - 25, by - 6, 6, 14); ctx.fillRect(bx + 19, by - 6, 6, 14);
      ctx.fillStyle = '#000'; ctx.fillRect(bx - 15, by - 8, 30, 8);
      ctx.fillStyle = rc(Math.floor(this.t * 12)); ctx.fillRect(bx - 13, by - 6, 11, 4); ctx.fillRect(bx + 2, by - 6, 11, 4);
      ctx.fillStyle = '#000'; ctx.fillRect(bx - 10, by + 5, 20, 4);
      ctx.fillStyle = '#fff'; ctx.fillRect(bx - 6, by + 5, 4, 2); ctx.fillRect(bx + 2, by + 5, 4, 2);

      // Disco balls
      for (var m = 0; m < bs.balls.length; m++) {
        var b = bs.balls[m];
        ctx.fillStyle = '#e0e8ff'; ctx.beginPath(); ctx.arc(Math.round(b.x), Math.round(b.y), b.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rc(m + Math.floor(this.t * 12));
        ctx.fillRect(Math.round(b.x - 3), Math.round(b.y - 3), 3, 3);
        ctx.fillRect(Math.round(b.x + 1), Math.round(b.y + 1), 3, 3);
      }

      // Shockwaves
      for (var w = 0; w < bs.waves.length; w++) {
        var wv = bs.waves[w];
        ctx.fillStyle = '#40f0ff'; ctx.fillRect(Math.round(wv.x - 8), 182, 16, 18);
        ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(wv.x - 4), 184, 8, 6);
      }

      // Rainbow shots
      for (var i = 0; i < bs.shots.length; i++) {
        var sh = bs.shots[i];
        ctx.fillStyle = sh.c; ctx.beginPath(); ctx.arc(Math.round(sh.x), Math.round(sh.y), 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(sh.x - 1), Math.round(sh.y - 1), 2, 2);
      }

      drawHero(ctx, bs.px, bs.py, { t: this.t, inv: this.inv, flipX: bs.facing < 0, pose: bs.onGround ? '.walk' : '.jump' });

      // Boss HP bar
      ctx.fillStyle = '#180830'; ctx.fillRect(58, 224, 140, 8);
      ctx.fillStyle = rc(Math.floor(this.t * 10));
      ctx.fillRect(59, 225, Math.round(138 * (bs.bhp / bs.bmax)), 6);
      G.text(ctx, 'DJ OH NO', W / 2, 214, '#ffe840', { align: 'center', shadow: '#000' });
    }
  });
})();
