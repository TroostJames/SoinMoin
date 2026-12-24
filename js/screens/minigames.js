/*
 * minigames.js
 * ------------
 * Scalable MINI GAMES hub & arcade runner (supports hundreds of games via pagination!).
 * Any pack file registers games with:
 *   G.miniGames.register(id, { title, color, bg, hint, labels, icon(ctx,cx,cy,t), init(s), update(s,dt), draw(s,ctx), onTap(s,pt) })
 * Inside a game, helpers live on s (the active game state):
 *   s.t, s.score, s.over, s.overText, s.addScore(pts,x,y,txt), s.end(text), s.burst(x,y,n,col), s.sfx(name), s.hero
 */
(function () {
  'use strict';

  var W = G.W, H = G.H;
  var SAVE_KEY = 'soinmoin.minigames';
  var PER_PAGE = 10; // 2 rows x 5 columns
  var RAINBOW = ['#ff3868', '#ff9820', '#ffe838', '#40f080', '#38d8ff', '#a858ff'];

  var list = [];
  var byId = {};

  G.miniGames = {
    list: list,
    register: function (id, def) {
      def = def || {};
      def.id = id;
      def.title = String(def.title || id).toUpperCase();
      def.color = def.color || '#40f0ff';
      def.bg = def.bg || '#181040';
      def.hint = def.hint || 'HAVE FUN!';
      def.labels = def.labels || { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'GO!', sword: 'ACT', power: 'POW' };
      if (!byId[id]) list.push(def);
      else {
        for (var i = 0; i < list.length; i++) if (list[i].id === id) list[i] = def;
      }
      byId[id] = def;
    },
    get: function (id) { return byId[id] || null; },
    count: function () { return list.length; }
  };

  var HUB_LABELS = { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', jump: 'PLAY', sword: 'BACK', power: 'NEXT' };

  function loadBest() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function saveBest(data) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); }
    catch (e) { /* ignore */ }
  }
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
  function sfx(name) { if (G.audio && G.audio.sfx) G.audio.sfx(name); }
  function music(name) { if (G.audio && G.audio.playMusic) G.audio.playMusic(name); }

  function makeState(scene, def) {
    var st = {
      id: def.id,
      def: def,
      hero: G.game.hero || 'soin',
      t: 0,
      score: 0,
      over: false,
      overText: 'NICE TRY!',
      newBest: false,
      parts: [],
      pops: [],
      shake: 0,
      sfx: sfx,
      burst: function (x, y, n, colors, grav) {
        n = n || 10;
        for (var i = 0; i < n; i++) {
          var a = Math.random() * Math.PI * 2;
          var sp = 28 + Math.random() * 88;
          st.parts.push({
            x: x, y: y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - (grav ? 30 : 0),
            life: 0.3 + Math.random() * 0.45,
            sz: Math.random() < 0.35 ? 3 : 2,
            g: grav || 0,
            c: colors ? colors[i % colors.length] : RAINBOW[i % RAINBOW.length]
          });
        }
      },
      popup: function (x, y, txt, col) {
        st.pops.push({ x: x, y: y, txt: txt, col: col || '#ffe840', life: 0.85 });
      },
      addScore: function (pts, x, y, txt) {
        st.score += pts;
        if (x != null && y != null) st.popup(x, y, txt || ('+' + pts), '#ffe840');
      },
      end: function (label) {
        if (st.over) return;
        st.over = true;
        st.overText = label || 'GAME OVER!';
        var prev = scene.best[def.id] || 0;
        if (st.score > prev) {
          scene.best[def.id] = st.score;
          st.newBest = true;
          saveBest(scene.best);
          sfx('confetti');
        }
      }
    };
    return st;
  }

  function updateFx(st, dt) {
    if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 28);
    for (var i = st.parts.length - 1; i >= 0; i--) {
      var p = st.parts[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt;
      if (p.life <= 0) st.parts.splice(i, 1);
    }
    for (var j = st.pops.length - 1; j >= 0; j--) {
      var pp = st.pops[j];
      pp.y -= 26 * dt; pp.life -= dt;
      if (pp.life <= 0) st.pops.splice(j, 1);
    }
  }
  function drawFx(st, ctx) {
    for (var i = 0; i < st.parts.length; i++) {
      var p = st.parts[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.35));
      ctx.fillStyle = p.c;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.sz, p.sz);
      ctx.restore();
    }
    for (var j = 0; j < st.pops.length; j++) {
      var pp = st.pops[j];
      G.text(ctx, pp.txt, Math.round(pp.x), Math.round(pp.y), pp.col, { align: 'center', shadow: '#000' });
    }
  }

  G.scenes.register('minigames', {
    enter: function (params) {
      params = params || {};
      this.best = loadBest();
      this.t = 0;
      this.page = 0;
      this.sel = 0;
      this.mode = 'hub'; // 'hub' | 'play'
      this.state = null;
      this.paused = false;
      this.pauseIdx = 0;
      this.confirm = null;
      this.confirmYes = false;

      var self = this;
      this._onPointer = function (e) {
        if (G.scenes.current !== self || G.scenes.currentName !== 'minigames') return;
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
              if (self.sel === idx) self.startGame(idx);
              else { self.sel = idx; sfx('select'); }
              return;
            }
          }
          if (pt.y >= 180 && pt.y <= 212 && pt.x >= 70 && pt.x <= 186) {
            self.startGame(self.sel);
          }
          return;
        }
        // Inside a mini-game
        if (self.state && self.state.over) {
          if (pt.y >= 146 && pt.y <= 180) {
            if (pt.x < W / 2) self.startGame(self.sel);
            else self.openHub();
          }
          return;
        }
        if (self.state && self.state.def.onTap) {
          self.state.def.onTap(self.state, pt);
        }
      };
      var cv = document.getElementById('game');
      if (cv) cv.addEventListener('pointerdown', this._onPointer);

      if (params.game && byId[params.game]) {
        for (var i = 0; i < list.length; i++) if (list[i].id === params.game) { this.startGame(i); return; }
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
      music('crazy');
    },

    startGame: function (idx) {
      if (!list.length) return;
      idx = Math.max(0, Math.min(list.length - 1, idx));
      this.sel = idx;
      this.page = Math.floor(idx / PER_PAGE);
      var def = list[idx];
      this.mode = 'play';
      this.paused = false;
      this.confirm = null;
      this.state = makeState(this, def);
      if (G.touch && G.touch.setMode) G.touch.setMode(true, def.labels, { dpad: !!def.dpad });
      music(def.music || 'overworld');
      sfx('confirm');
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
        if (pt.y >= ys[i] - 6 && pt.y <= ys[i] + 16) {
          this.pauseIdx = i; this.execPause(); return;
        }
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
        if (G.input.pressed('left')) { this.sel = (this.sel + n - 1) % n; this.page = Math.floor(this.sel / PER_PAGE); sfx('select'); }
        if (G.input.pressed('down')) { this.sel = (this.sel + 5) % n; this.page = Math.floor(this.sel / PER_PAGE); sfx('select'); }
        if (G.input.pressed('up')) { this.sel = (this.sel + n - 5) % n; this.page = Math.floor(this.sel / PER_PAGE); sfx('select'); }
        if (G.input.pressed('power')) {
          var pages = Math.max(1, Math.ceil(n / PER_PAGE));
          this.page = (this.page + 1) % pages;
          this.sel = this.page * PER_PAGE;
          sfx('select');
        }
        if (G.input.pressed('sword')) { sfx('select'); this.exitToTitle(); return; }
        if (G.input.anyPressed(['jump', 'start'])) this.startGame(this.sel);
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
        if (this.state && this.state.over) { this.startGame(this.sel); return; }
        this.paused = true; this.pauseIdx = 0; this.confirm = null; sfx('pause'); return;
      }

      var st = this.state;
      if (!st) return;
      st.t += dt;
      updateFx(st, dt);
      if (st.over) {
        if (G.input.pressed('jump')) this.startGame(this.sel);
        else if (G.input.pressed('sword')) this.openHub();
        return;
      }
      if (st.def.update) st.def.update(st, dt);
      if (!st.over && G.helpers && G.helpers.activeCount) {
        var mWant = G.helpers.activeCount();
        if (!st.helpers) st.helpers = [];
        while (st.helpers.length < mWant) {
          var mi0 = st.helpers.length;
          st.helpers.push({ idx: mi0, x: 24 + mi0 * 18, y: 36, cd: 2.2 + mi0 * 0.65 });
        }
        if (st.helpers.length > mWant) st.helpers.length = mWant;
        for (var mh = 0; mh < st.helpers.length; mh++) {
          var h = st.helpers[mh];
          var ang = st.t * 1.6 + (mh * Math.PI * 2) / Math.max(1, mWant);
          var tx = (mh % 2 === 0 ? 22 : W - 22) + Math.cos(ang) * 10;
          var ty = 42 + Math.floor(mh / 2) * 26 + Math.sin(ang * 1.4) * 8;
          h.x += (tx - h.x) * Math.min(1, dt * 4);
          h.y += (ty - h.y) * Math.min(1, dt * 4);
          h.cd -= dt;
          if (h.cd <= 0) {
            h.cd = 2.6 + (mh % 2) * 0.5;
            if (st.addScore) st.addScore(1);
            else st.score = (st.score || 0) + 1;
            if (st.burst) st.burst(h.x, h.y, 4, [G.helpers.colors[mh % 4], '#ffe840'], 50);
            if (st.popup) st.popup(h.x, h.y - 10, '+1', G.helpers.colors[mh % 4]);
          }
        }
      }
    },

    draw: function (ctx) {
      if (this.mode === 'hub') { this.drawHub(ctx); return; }
      var st = this.state;
      if (!st) return;
      ctx.save();
      if (st.shake > 0.2) ctx.translate(Math.round((Math.random() * 2 - 1) * st.shake), Math.round((Math.random() * 2 - 1) * st.shake));
      if (st.def.draw) st.def.draw(st, ctx);
      if (st.helpers && G.helpers && G.helpers.drawBuddy) {
        for (var dmh = 0; dmh < st.helpers.length; dmh++) {
          var dh = st.helpers[dmh];
          G.helpers.drawBuddy(ctx, dh.x - 6, dh.y - 8, dh.idx, { t: st.t, hover: true, pose: '.jump' });
        }
      }
      drawFx(st, ctx);

      // Compact arcade top bar
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, 0, W, 16);
      G.text(ctx, st.def.title, 6, 4, st.def.color, { shadow: '#000' });
      G.text(ctx, 'PTS ' + st.score, W - 6, 4, '#ffe840', { align: 'right', shadow: '#000' });

      if (st.over) {
        ctx.fillStyle = 'rgba(10, 6, 28, 0.78)';
        ctx.fillRect(0, 0, W, H);
        G.text(ctx, st.overText, W / 2, 56, '#ffe840', { align: 'center', scale: 2, shadow: '#000' });
        G.text(ctx, 'SCORE: ' + st.score, W / 2, 92, '#fff', { align: 'center', scale: 2, shadow: '#000' });
        var b = this.best[st.id] || 0;
        G.text(ctx, st.newBest ? '* NEW BEST! *' : 'BEST: ' + b, W / 2, 118, st.newBest ? '#40ff90' : '#80f8ff', { align: 'center', shadow: '#000' });
        ctx.fillStyle = '#40f080'; ctx.fillRect(36, 150, 84, 24);
        G.text(ctx, 'RETRY', 78, 158, '#000', { align: 'center' });
        ctx.fillStyle = '#40d8ff'; ctx.fillRect(136, 150, 84, 24);
        G.text(ctx, 'MENU', 178, 158, '#000', { align: 'center' });
      }
      if (G.christmas && G.christmas.enabled) {
        G.christmas.drawOverlay(ctx, st.t, { snowCount: 24, lightsY: 0 });
      }
      if (this.paused) this.drawPause(ctx);
      ctx.restore();
    },

    drawHub: function (ctx) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0a1038'); g.addColorStop(0.55, '#182868'); g.addColorStop(1, '#281050');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      for (var s = 0; s < 32; s++) {
        if (Math.sin(this.t * 3 + s) < -0.5) continue;
        ctx.fillStyle = RAINBOW[s % RAINBOW.length];
        ctx.fillRect((s * 49 + 9) % W, (s * 29 + 5) % H, 2, 2);
      }

      G.text(ctx, 'TITLE', 6, 6, '#fff', { shadow: '#000' });
      G.text(ctx, 'MINI GAMES', W / 2, 14, '#ffe840', { align: 'center', scale: 2, shadow: '#000' });
      G.text(ctx, list.length + ' GAMES READY!', W / 2, 36, '#80f8ff', { align: 'center', shadow: '#000' });

      var base = this.page * PER_PAGE;
      for (var slot = 0; slot < PER_PAGE; slot++) {
        var idx = base + slot;
        if (idx >= list.length) break;
        var def = list[idx], r = cardRect(slot), on = idx === this.sel;
        var best = this.best[def.id] || 0;
        var lift = on ? 2 : 0;
        ctx.fillStyle = on ? RAINBOW[Math.floor(this.t * 10) % RAINBOW.length] : def.color;
        ctx.fillRect(r.x - 1, r.y - 1 - lift, r.w + 2, r.h + 2);
        ctx.fillStyle = def.bg;
        ctx.fillRect(r.x, r.y - lift, r.w, r.h);

        if (def.icon) def.icon(ctx, r.x + r.w / 2, r.y + 22 - lift, this.t);
        else G.text(ctx, String(idx + 1), r.x + r.w / 2, r.y + 18 - lift, '#fff', { align: 'center', scale: 2 });

        var shortTitle = def.title.slice(0, 7);
        G.text(ctx, shortTitle, r.x + r.w / 2, r.y + 42 - lift, '#fff', { align: 'center', shadow: '#000' });
        if (best > 0) G.text(ctx, '*', r.x + r.w - 6, r.y + 4 - lift, '#ffe840', { align: 'center', shadow: '#000' });
      }

      var cur = list[this.sel];
      if (cur) {
        G.text(ctx, cur.title, W / 2, 186, '#ffe840', { align: 'center', scale: 1, shadow: '#000' });
        G.text(ctx, cur.hint, W / 2, 198, '#c0f8ff', { align: 'center', shadow: '#000' });
        var cb = this.best[cur.id] || 0;
        if (cb > 0) G.text(ctx, 'BEST: ' + cb, W / 2, 210, '#40ff90', { align: 'center', shadow: '#000' });
      }
      var pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
      if (pages > 1) {
        G.text(ctx, '< PREV', 8, 224, '#80f8ff', { shadow: '#000' });
        G.text(ctx, 'PAGE ' + (this.page + 1) + '/' + pages, W / 2, 224, '#fff', { align: 'center', shadow: '#000' });
        G.text(ctx, 'NEXT >', W - 8, 224, '#80f8ff', { align: 'right', shadow: '#000' });
      } else {
        G.text(ctx, G.input.touch ? 'TAP A GAME TO PLAY!' : 'ARROWS + ENTER TO PLAY', W / 2, 224, '#40ff90', { align: 'center', shadow: '#000' });
      }
      if (G.christmas && G.christmas.enabled) {
        G.christmas.drawOverlay(ctx, this.t, { snowCount: 22, lightsY: 0 });
      }
    },

    drawPause: function (ctx) {
      ctx.fillStyle = 'rgba(10, 4, 28, 0.78)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#40f0ff';
      ctx.fillRect(36, 54, W - 72, 128);
      ctx.fillStyle = '#141038';
      ctx.fillRect(38, 56, W - 76, 124);
      if (this.confirm) {
        G.text(ctx, 'ARE YOU SURE?', W / 2, 78, '#ffe840', { align: 'center', shadow: '#000' });
        G.text(ctx, this.confirm === 'hub' ? 'GO TO MINI GAMES' : 'GO TO TITLE', W / 2, 96, '#80f8ff', { align: 'center', shadow: '#000' });
        ctx.fillStyle = this.confirmYes ? '#40f080' : '#301848';
        ctx.fillRect(62, 132, 56, 22);
        G.text(ctx, 'YES', 90, 140, this.confirmYes ? '#000' : '#fff', { align: 'center' });
        ctx.fillStyle = !this.confirmYes ? '#ff4888' : '#301848';
        ctx.fillRect(138, 132, 56, 22);
        G.text(ctx, 'NO', 166, 140, !this.confirmYes ? '#000' : '#fff', { align: 'center' });
        return;
      }
      G.text(ctx, 'PAUSED', W / 2, 68, '#ffe840', { align: 'center', scale: 2, shadow: '#000' });
      var opts = ['RESUME', 'MINI GAMES', 'TITLE SCREEN'];
      for (var i = 0; i < opts.length; i++) {
        var on = i === this.pauseIdx;
        G.text(ctx, (on ? '> ' : '  ') + opts[i], W / 2, 100 + i * 22, on ? '#40f8ff' : '#c0b0e0', { align: 'center', shadow: '#000' });
      }
    }
  });
})();
