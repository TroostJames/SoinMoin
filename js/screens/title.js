/*
 * title.js  (TASK E owns this file)
 * ---------------------------------
 * Title + Soin/Moin & World pick screen (scene 'title').
 * Left/Right choose hero, Up/Down (or Power/Z, or tap/click) choose starting world:
 *   1: EARTH   2: SPACE   3: VOLCANO   4: VENUS   5: OCEAN
 * Enter or Space starts -> G.game.newGame(hero, world).
 */
(function () {
  'use strict';
  var HEROES = ['soin', 'moin'];
  var BOOT_COLOR = ['#d82020', '#20a020'];
  var WORLDS = [
    { id: 1, label: 'EARTH',   color: '#38c040', bg: '#184c20', w: 38 },
    { id: 2, label: 'SPACE',   color: '#40d8ff', bg: '#102448', w: 38 },
    { id: 3, label: 'VOLCANO', color: '#ff5820', bg: '#581408', w: 49 },
    { id: 4, label: 'VENUS',   color: '#ffe048', bg: '#684010', w: 38 },
    { id: 5, label: 'OCEAN',   color: '#40f0ff', bg: '#0c4868', w: 38 },
    { id: 6, label: 'GALAXY',  color: '#e878ff', bg: '#320c5c', w: 43 }
  ];
  var TAB_H = 11, TAB_GAP = 2;
  var TAB_TOTAL_W = (WORLDS.length - 1) * TAB_GAP;
  for (var _tw = 0; _tw < WORLDS.length; _tw++) TAB_TOTAL_W += WORLDS[_tw].w;
  var TAB_X0 = Math.round((G.W - TAB_TOTAL_W) / 2);
  var TAB_Y = 157;
  function tabRect(i) {
    var x = TAB_X0;
    for (var k = 0; k < i; k++) x += WORLDS[k].w + TAB_GAP;
    return { x: x, w: WORLDS[i].w };
  }
  var CRAZY_X = 56, CRAZY_Y = 171, CRAZY_W = 144, CRAZY_H = 11;
  var MINI_X = 56, MINI_Y = 184, MINI_W = 144, MINI_H = 11;
  var BOSS_X = 56, BOSS_Y = 197, BOSS_W = 144, BOSS_H = 11;
  var MOD_X = 56, MOD_Y = 210, MOD_W = 144, MOD_H = 11;
  var SET_X = 185, SET_Y = 2, SET_W = 68, SET_H = 15;
  var RAINBOW = ['#ff3868', '#ff9820', '#ffe838', '#40f080', '#38d8ff', '#a858ff'];

  function drawHeroBox(ctx, i, x, y) {
    ctx.fillStyle = '#f8d830'; ctx.fillRect(x, y, 32, 32);
    ctx.fillStyle = '#f07818'; ctx.fillRect(x, y, 32, 10);
    ctx.fillStyle = BOOT_COLOR[i]; ctx.fillRect(x, y + 26, 32, 6);
  }

  function drawClouds(ctx, t) {
    ctx.fillStyle = '#fff';
    for (var i = 0; i < 3; i++) {
      var x = ((i * 110 + t * 8) % (G.W + 60)) - 40, y = 92 + i * 11;
      ctx.fillRect(x, y, 30, 8); ctx.fillRect(x + 6, y - 5, 18, 6);
    }
  }

  function canvasPoint(e) {
    var canvas = document.getElementById('game');
    if (!canvas) return null;
    var r = canvas.getBoundingClientRect();
    var cx = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
    var cy = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    return { x: (cx - r.left) * G.W / r.width, y: (cy - r.top) * G.H / r.height };
  }

  G.scenes.register('title', {
    enter: function () {
      if (G.game && G.game.clearSession) G.game.clearSession();
      if (G.touch && G.touch.reset) G.touch.reset();
      this.sel = HEROES.indexOf(G.game.hero);
      if (this.sel < 0) this.sel = 0;
      this.worldIdx = 0;
      this.focus = 'world'; // 'world' | 'crazy' | 'mini'
      this.confirmEarth = false;
      this.confirmSel = 1; // 0 = YES, 1 = NO
      this.settingsOpen = false;
      this.settingsRow = 0; // 0 = Verity, 1 = AI Helpers, 2 = Christmas Mode, 3 = Done
      this.t = 0;
      var self = this;
      this._confirmEarthChoice = function (yes) {
        self.confirmEarth = false;
        if (yes) {
          if (G.audio && G.audio.unlock) G.audio.unlock();
          G.audio.sfx('confirm');
          self.worldIdx = 0;
          self.focus = 'world';
          G.game.newGame(HEROES[self.sel], 1);
        } else {
          if (G.audio && G.audio.unlock) G.audio.unlock();
          G.audio.sfx('select');
        }
      };
      this._onPointer = function (e) {
        if (G.scenes.current !== self || G.scenes.currentName !== 'title') return;
        var pt = canvasPoint(e);
        if (!pt) return;
        if (self.confirmEarth) {
          // YES button: x 66..122, y 122..148; NO button: x 134..190, y 122..148
          if (pt.y >= 118 && pt.y <= 152) {
            if (pt.x >= 62 && pt.x <= 126) { self._confirmEarthChoice(true); return; }
            if (pt.x >= 130 && pt.x <= 194) { self._confirmEarthChoice(false); return; }
          }
          return;
        }
        if (self.settingsOpen) {
          if (G.audio && G.audio.unlock) G.audio.unlock();
          // Row 0: Verity toggle (y 62..88)
          if (pt.y >= 62 && pt.y <= 88 && pt.x >= 26 && pt.x <= 230) {
            self.settingsRow = 0;
            if (G.verity) { G.verity.toggle(); G.audio.sfx(G.verity.enabled ? 'powerup' : 'select'); }
            return;
          }
          // Row 1: AI Helpers toggle + [-] count [+] (y 94..122)
          if (pt.y >= 94 && pt.y <= 122 && pt.x >= 26 && pt.x <= 230) {
            self.settingsRow = 1;
            if (G.helpers) {
              if (pt.x >= 170 && pt.x <= 189) {
                G.helpers.setEnabled(true);
                G.helpers.setCount(G.helpers.count - 1);
                G.audio.sfx('select');
              } else if (pt.x >= 205 && pt.x <= 226) {
                G.helpers.setEnabled(true);
                G.helpers.setCount(G.helpers.count + 1);
                G.audio.sfx('powerup');
              } else {
                G.helpers.toggle();
                G.audio.sfx(G.helpers.enabled ? 'powerup' : 'select');
              }
            }
            return;
          }
          // Row 2: Christmas Mode toggle (y 128..154)
          if (pt.y >= 128 && pt.y <= 154 && pt.x >= 26 && pt.x <= 230) {
            self.settingsRow = 2;
            if (G.christmas) { G.christmas.toggle(); G.audio.sfx(G.christmas.enabled ? 'confetti' : 'select'); }
            return;
          }
          // Row 3: DONE button (y 166..198)
          if (pt.y >= 166 && pt.y <= 198 && pt.x >= 76 && pt.x <= 180) {
            self.settingsOpen = false;
            G.audio.sfx('confirm');
            return;
          }
          // Tap outside dialog closes Settings
          if (pt.x < 22 || pt.x > 234 || pt.y < 28 || pt.y > 212) {
            self.settingsOpen = false;
            G.audio.sfx('select');
          }
          return;
        }
        // Top-right SETTINGS button
        if (pt.y >= SET_Y - 2 && pt.y <= SET_Y + SET_H + 3 && pt.x >= SET_X - 3 && pt.x <= SET_X + SET_W + 3) {
          if (G.audio && G.audio.unlock) G.audio.unlock();
          self.settingsOpen = true;
          self.settingsRow = 0;
          G.audio.sfx('pause');
          return;
        }
        // Tap/click the glowing CRAZY LAND button -> jump right in!
        if (pt.y >= CRAZY_Y - 2 && pt.y <= CRAZY_Y + CRAZY_H + 1 && pt.x >= CRAZY_X - 4 && pt.x <= CRAZY_X + CRAZY_W + 4) {
          if (G.audio && G.audio.unlock) G.audio.unlock();
          G.audio.sfx('confirm');
          G.game.hero = HEROES[self.sel];
          G.scenes.go('crazyland');
          return;
        }
        // Tap/click the MINI GAMES button right under Crazy Land!
        if (pt.y >= MINI_Y - 1 && pt.y <= MINI_Y + MINI_H + 1 && pt.x >= MINI_X - 4 && pt.x <= MINI_X + MINI_W + 4) {
          if (G.audio && G.audio.unlock) G.audio.unlock();
          G.audio.sfx('confirm');
          G.game.hero = HEROES[self.sel];
          G.scenes.go('minigames');
          return;
        }
        // Tap/click the BOSS ARENA button right under Mini Games!
        if (pt.y >= BOSS_Y - 1 && pt.y <= BOSS_Y + BOSS_H + 1 && pt.x >= BOSS_X - 4 && pt.x <= BOSS_X + BOSS_W + 4) {
          if (G.audio && G.audio.unlock) G.audio.unlock();
          G.audio.sfx('roar');
          G.game.hero = HEROES[self.sel];
          G.scenes.go('bosses');
          return;
        }
        // Tap/click the locked MOD SANDBOX button right under Boss Arena!
        if (pt.y >= MOD_Y - 1 && pt.y <= MOD_Y + MOD_H + 2 && pt.x >= MOD_X - 4 && pt.x <= MOD_X + MOD_W + 4) {
          if (G.audio && G.audio.unlock) G.audio.unlock();
          G.audio.sfx('confirm');
          G.game.hero = HEROES[self.sel];
          G.scenes.go('sandbox');
          return;
        }
        // Click/tap a world tab
        if (pt.y >= TAB_Y - 2 && pt.y <= TAB_Y + TAB_H + 2) {
          for (var i = 0; i < WORLDS.length; i++) {
            var tr = tabRect(i);
            if (pt.x >= tr.x && pt.x <= tr.x + tr.w) {
              self.worldIdx = i;
              self.focus = 'world';
              if (G.audio && G.audio.unlock) G.audio.unlock();
              if (WORLDS[i].id === 1) {
                self.confirmEarth = true;
                self.confirmSel = 1;
                G.audio.sfx('pause');
              } else {
                G.audio.sfx('select');
              }
              return;
            }
          }
        }
        // Click/tap directly on Soin or Moin
        if (pt.y >= 104 && pt.y <= 178) {
          var hi = pt.x < G.W / 2 ? 0 : 1;
          self.sel = hi;
          if (G.audio && G.audio.unlock) G.audio.unlock();
          G.audio.sfx('select');
        }
      };
      this._onKeyDown = function (e) {
        if (G.scenes.current !== self || G.scenes.currentName !== 'title') return;
        if (self.confirmEarth) return;
        if (self.settingsOpen && e.key === 'Escape') {
          if (e.preventDefault) e.preventDefault();
          self.settingsOpen = false;
          if (G.audio && G.audio.sfx) G.audio.sfx('select');
          return;
        }
        if ((e.key === 'h' || e.key === 'H') && G.helpers) {
          if (e.preventDefault) e.preventDefault();
          G.helpers.toggle();
          if (G.audio && G.audio.unlock) G.audio.unlock();
          if (G.audio && G.audio.sfx) G.audio.sfx(G.helpers.enabled ? 'powerup' : 'select');
        } else if ((e.key === 'v' || e.key === 'V') && G.verity) {
          if (e.preventDefault) e.preventDefault();
          G.verity.toggle();
          if (G.audio && G.audio.unlock) G.audio.unlock();
          if (G.audio && G.audio.sfx) G.audio.sfx(G.verity.enabled ? 'powerup' : 'select');
        } else if ((e.key === 'c' || e.key === 'C') && G.christmas) {
          if (e.preventDefault) e.preventDefault();
          G.christmas.toggle();
          if (G.audio && G.audio.unlock) G.audio.unlock();
          if (G.audio && G.audio.sfx) G.audio.sfx(G.christmas.enabled ? 'confetti' : 'select');
        }
      };
      var canvas = document.getElementById('game');
      if (canvas) canvas.addEventListener('pointerdown', this._onPointer);
      window.addEventListener('keydown', this._onKeyDown);
      G.audio.playMusic('title');
    },
    exit: function () {
      var canvas = document.getElementById('game');
      if (canvas && this._onPointer) canvas.removeEventListener('pointerdown', this._onPointer);
      if (this._onKeyDown) window.removeEventListener('keydown', this._onKeyDown);
    },
    update: function (dt) {
      this.t += dt;
      if (this.settingsOpen) {
        if (G.input.pressed('up')) { this.settingsRow = (this.settingsRow + 3) % 4; G.audio.sfx('select'); return; }
        if (G.input.pressed('down')) { this.settingsRow = (this.settingsRow + 1) % 4; G.audio.sfx('select'); return; }
        if (G.input.pressed('left') || G.input.pressed('right')) {
          var delta = G.input.pressed('right') ? 1 : -1;
          if (this.settingsRow === 0 && G.verity) {
            G.verity.toggle(); G.audio.sfx(G.verity.enabled ? 'powerup' : 'select');
          } else if (this.settingsRow === 1 && G.helpers) {
            G.helpers.setEnabled(true); G.helpers.setCount(G.helpers.count + delta); G.audio.sfx('select');
          } else if (this.settingsRow === 2 && G.christmas) {
            G.christmas.toggle(); G.audio.sfx(G.christmas.enabled ? 'confetti' : 'select');
          }
          return;
        }
        if (G.input.pressed('jump') || G.input.pressed('sword') || G.input.pressed('start')) {
          if (this.settingsRow === 0 && G.verity) {
            G.verity.toggle(); G.audio.sfx(G.verity.enabled ? 'powerup' : 'select');
          } else if (this.settingsRow === 1 && G.helpers) {
            G.helpers.toggle(); G.audio.sfx(G.helpers.enabled ? 'powerup' : 'select');
          } else if (this.settingsRow === 2 && G.christmas) {
            G.christmas.toggle(); G.audio.sfx(G.christmas.enabled ? 'confetti' : 'select');
          } else {
            this.settingsOpen = false; G.audio.sfx('confirm');
          }
        }
        return;
      }
      if (this.confirmEarth) {
        if (G.input.pressed('left') || G.input.pressed('right') ||
            G.input.pressed('up') || G.input.pressed('down') ||
            G.input.pressed('power')) {
          this.confirmSel = 1 - this.confirmSel;
          G.audio.sfx('select');
          return;
        }
        if (G.input.pressed('jump') || G.input.pressed('sword') || G.input.pressed('start')) {
          this._confirmEarthChoice(this.confirmSel === 0);
        }
        return;
      }
      if (G.input.pressed('left') || G.input.pressed('right')) { this.sel = 1 - this.sel; G.audio.sfx('select'); }
      if (G.input.pressed('down') || G.input.pressed('power')) {
        if (this.focus === 'sandbox') { this.focus = 'world'; this.worldIdx = 0; }
        else if (this.focus === 'boss') this.focus = 'sandbox';
        else if (this.focus === 'mini') this.focus = 'boss';
        else if (this.focus === 'crazy') this.focus = 'mini';
        else if (this.worldIdx === WORLDS.length - 1) this.focus = 'crazy';
        else this.worldIdx++;
        G.audio.sfx('select');
      }
      if (G.input.pressed('up')) {
        if (this.focus === 'sandbox') this.focus = 'boss';
        else if (this.focus === 'boss') this.focus = 'mini';
        else if (this.focus === 'mini') this.focus = 'crazy';
        else if (this.focus === 'crazy') { this.focus = 'world'; this.worldIdx = WORLDS.length - 1; }
        else if (this.worldIdx === 0) this.focus = 'sandbox';
        else this.worldIdx--;
        G.audio.sfx('select');
      }
      if (G.input.anyPressed()) {
        if (this.focus === 'crazy') {
          G.audio.sfx('confirm');
          G.game.hero = HEROES[this.sel];
          G.scenes.go('crazyland');
        } else if (this.focus === 'mini') {
          G.audio.sfx('confirm');
          G.game.hero = HEROES[this.sel];
          G.scenes.go('minigames');
        } else if (this.focus === 'boss') {
          G.audio.sfx('roar');
          G.game.hero = HEROES[this.sel];
          G.scenes.go('bosses');
        } else if (this.focus === 'sandbox') {
          G.audio.sfx('confirm');
          G.game.hero = HEROES[this.sel];
          G.scenes.go('sandbox');
        } else if (WORLDS[this.worldIdx].id === 1) {
          this.confirmEarth = true;
          this.confirmSel = 1;
          G.audio.sfx('pause');
        } else {
          G.audio.sfx('confirm');
          G.game.newGame(HEROES[this.sel], WORLDS[this.worldIdx].id);
        }
      }
    },
    draw: function (ctx) {
      var w = WORLDS[this.worldIdx];
      // Subtle themed sky tint behind title depending on selected starting world
      if (this.focus === 'crazy') {
        var cg = ctx.createLinearGradient(0, 0, 0, G.H);
        cg.addColorStop(0, '#14042e'); cg.addColorStop(0.55, '#581078'); cg.addColorStop(1, '#ff3898');
        ctx.fillStyle = cg; ctx.fillRect(0, 0, G.W, G.H);
        for (var ki = 0; ki < 30; ki++) {
          ctx.fillStyle = RAINBOW[(ki + Math.floor(this.t * 8)) % RAINBOW.length];
          ctx.fillRect((ki * 53 + 9) % G.W, (ki * 29 + 5) % 180, 2, 2);
        }
      } else if (this.focus === 'mini') {
        var mg = ctx.createLinearGradient(0, 0, 0, G.H);
        mg.addColorStop(0, '#081440'); mg.addColorStop(0.6, '#143078'); mg.addColorStop(1, '#2868b8');
        ctx.fillStyle = mg; ctx.fillRect(0, 0, G.W, G.H);
        for (var mi = 0; mi < 26; mi++) {
          ctx.fillStyle = mi % 2 ? '#80f8ff' : '#ffe840';
          ctx.fillRect((mi * 49 + 7) % G.W, (mi * 31 + 5) % 180, 2, 2);
        }
      } else if (this.focus === 'boss') {
        var bg = ctx.createLinearGradient(0, 0, 0, G.H);
        bg.addColorStop(0, '#280408'); bg.addColorStop(0.6, '#701018'); bg.addColorStop(1, '#c83010');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, G.W, G.H);
        for (var bi = 0; bi < 24; bi++) {
          ctx.fillStyle = bi % 2 ? '#ffe840' : '#ff5820';
          ctx.fillRect((bi * 53 + Math.round(this.t * 14)) % G.W, (G.H - ((bi * 29 + Math.round(this.t * 32)) % G.H)), 2, 2);
        }
      } else if (this.focus === 'sandbox') {
        var sg = ctx.createLinearGradient(0, 0, 0, G.H);
        sg.addColorStop(0, '#041c18'); sg.addColorStop(0.6, '#0c3c48'); sg.addColorStop(1, '#146048');
        ctx.fillStyle = sg; ctx.fillRect(0, 0, G.W, G.H);
        ctx.fillStyle = 'rgba(64, 255, 160, 0.12)';
        for (var gx = 0; gx < G.W; gx += 16) ctx.fillRect(gx, 0, 1, G.H);
        for (var gy = 0; gy < G.H; gy += 16) ctx.fillRect(0, gy, G.W, 1);
        for (var si2 = 0; si2 < 24; si2++) {
          ctx.fillStyle = RAINBOW[(si2 + Math.floor(this.t * 6)) % RAINBOW.length];
          ctx.fillRect((si2 * 47 + Math.round(this.t * 10)) % G.W, (si2 * 31) % 180, 2, 2);
        }
      } else if (w.id === 2) {
        ctx.fillStyle = '#080c28'; ctx.fillRect(0, 0, G.W, G.H);
        for (var si = 0; si < 32; si++) {
          if (Math.sin(this.t * 3 + si) < -0.5) continue;
          ctx.fillStyle = si % 4 === 0 ? '#88e8ff' : '#fcfcfc';
          ctx.fillRect((si * 53 + 9) % G.W, (si * 29 + 5) % 180, 1, 1);
        }
        ctx.fillStyle = '#383c5c'; ctx.fillRect(0, 180, G.W, 60);
        ctx.fillStyle = '#80b0ff'; ctx.fillRect(0, 180, G.W, 4);
      } else if (w.id === 3) {
        var vg = ctx.createLinearGradient(0, 0, 0, 180);
        vg.addColorStop(0, '#2a0808'); vg.addColorStop(1, '#9c2810');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, G.W, 180);
        // distant volcano triangle silhouette
        ctx.fillStyle = '#3a100c';
        ctx.beginPath(); ctx.moveTo(40, 180); ctx.lineTo(128, 78); ctx.lineTo(216, 180); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ff6818'; ctx.fillRect(118, 78, 20, 6);
        for (var ei = 0; ei < 14; ei++) {
          var ex = (ei * 37 + Math.round(this.t * 14)) % G.W;
          var ey = 178 - ((ei * 23 + Math.round(this.t * 28)) % 140);
          ctx.fillStyle = ei % 2 ? '#ffd040' : '#ff5820';
          ctx.fillRect(ex, ey, 2, 2);
        }
        ctx.fillStyle = '#281414'; ctx.fillRect(0, 180, G.W, 60);
        ctx.fillStyle = '#ff4810'; ctx.fillRect(0, 180, G.W, 4);
      } else if (w.id === 4) {
        var veg = ctx.createLinearGradient(0, 0, 0, 180);
        veg.addColorStop(0, '#683410'); veg.addColorStop(0.55, '#d88820'); veg.addColorStop(1, '#ffe068');
        ctx.fillStyle = veg; ctx.fillRect(0, 0, G.W, 180);
        // glowing hazy Venus sun
        ctx.fillStyle = '#fff4b0';
        ctx.beginPath(); ctx.arc(192, 66, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,228,120,0.45)';
        for (var ci = 0; ci < 3; ci++) {
          var vx = ((ci * 105 + this.t * 10) % (G.W + 70)) - 50;
          ctx.fillRect(Math.round(vx), 88 + ci * 20, 62, 10);
        }
        ctx.fillStyle = '#783814'; ctx.fillRect(0, 180, G.W, 60);
        ctx.fillStyle = '#c8f830'; ctx.fillRect(0, 180, G.W, 4);
      } else if (w.id === 6) {
        var ggg = ctx.createLinearGradient(0, 0, 0, 180);
        ggg.addColorStop(0, '#07031c'); ggg.addColorStop(0.5, '#260b58'); ggg.addColorStop(1, '#581888');
        ctx.fillStyle = ggg; ctx.fillRect(0, 0, G.W, 180);
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.fillStyle = '#e048ff'; ctx.beginPath(); ctx.arc(54, 86, 42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#40e8ff'; ctx.beginPath(); ctx.arc(204, 70, 38, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        var tgc = ['#fcfcfc', '#70f8ff', '#ff88ee', '#ffe878'];
        for (var gsi = 0; gsi < 38; gsi++) {
          if (Math.sin(this.t * 3 + gsi) < -0.5) continue;
          ctx.fillStyle = tgc[gsi % tgc.length];
          ctx.fillRect((gsi * 53 + 9) % G.W, (gsi * 29 + 5) % 176, gsi % 6 === 0 ? 2 : 1, gsi % 6 === 0 ? 2 : 1);
        }
        // tiny ringed planet floating behind the title
        ctx.fillStyle = '#ff78e8'; ctx.fillRect(184, 118, 44, 3);
        ctx.fillStyle = '#7030d8'; ctx.beginPath(); ctx.arc(206, 119, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe878'; ctx.fillRect(184, 120, 44, 2);
        // glowing amethyst cosmic horizon
        ctx.fillStyle = '#281658'; ctx.fillRect(0, 180, G.W, 60);
        ctx.fillStyle = '#b868ff'; ctx.fillRect(0, 180, G.W, 4);
        ctx.fillStyle = '#70f8ff'; ctx.fillRect(0, 180, G.W, 2);
      } else if (w.id === 5) {
        var ogg = ctx.createLinearGradient(0, 0, 0, 180);
        ogg.addColorStop(0, '#1878e0'); ogg.addColorStop(0.65, '#68d0ff'); ogg.addColorStop(1, '#c0f8ff');
        ctx.fillStyle = ogg; ctx.fillRect(0, 0, G.W, 180);
        drawClouds(ctx, this.t);
        // tropical ocean horizon & sandy shore
        ctx.fillStyle = '#1078d8'; ctx.fillRect(0, 152, G.W, 28);
        for (var ow = 0; ow < 8; ow++) {
          var ox = ((ow * 38 + Math.round(this.t * 14)) % (G.W + 20)) - 10;
          ctx.fillStyle = '#a0f0ff'; ctx.fillRect(ox, 160 + (ow % 2) * 8, 12, 2);
        }
        ctx.fillStyle = '#d8a860'; ctx.fillRect(0, 180, G.W, 60);
        ctx.fillStyle = '#fff0b8'; ctx.fillRect(0, 180, G.W, 4);
      } else {
        ctx.fillStyle = '#5c94fc'; ctx.fillRect(0, 0, G.W, G.H);
        drawClouds(ctx, this.t);
        ctx.fillStyle = '#c84c0c'; ctx.fillRect(0, 180, G.W, 60);
        ctx.fillStyle = '#38a038'; ctx.fillRect(0, 180, G.W, 6);
      }

      var bob = Math.round(Math.sin(this.t * 3) * 2);
      G.text(ctx, 'SOIN & MOIN', G.W / 2, 22 + bob, '#f8d830', { align: 'center', scale: 3, shadow: '#000' });
      var xmasOn = G.christmas && G.christmas.enabled;
      if (xmasOn) {
        G.christmas.drawTree(ctx, 26, 224, this.t);
        G.christmas.drawLights(ctx, this.t, 0, { spacing: 18 });
        G.text(ctx, '* MERRY CHRISTMAS! *', G.W / 2, 16, Math.floor(this.t * 4) % 2 === 0 ? '#ffe840' : '#ff4850', { align: 'center', shadow: '#000' });
      }
      G.text(ctx, 'ADVENTURES', G.W / 2, 52, '#fff', { align: 'center', scale: 2, shadow: '#000' });
      G.text(ctx, xmasOn ? 'HAPPY HOLIDAYS! SAVE OIN!' : 'OH NO TOOK OIN! GO SAVE HER!', G.W / 2, 74, xmasOn ? '#98ffc8' : '#fff', { align: 'center', shadow: '#000' });

      for (var i = 0; i < 2; i++) {
        var cx = 80 + i * 96, y = 136;
        var picked = this.sel === i;
        var hop = picked ? -Math.abs(Math.round(Math.sin(this.t * 6) * 4)) : 0;
        var name = HEROES[i];
        var ok = G.sprites.draw(ctx, name + (picked ? '.walk' : '.stand'), cx - 24, y - 48 + hop, { scale: 3, frame: Math.floor(this.t * 6) % 2 });
        if (!ok) ok = G.sprites.draw(ctx, name + '.stand', cx - 24, y - 48 + hop, { scale: 3 });
        if (!ok) drawHeroBox(ctx, i, cx - 16, y - 32 + hop);
        if (xmasOn) {
          G.christmas.drawSantaHat(ctx, cx, y - 44 + hop, { scale: 2.6, t: this.t, phase: i * 1.4 });
        }
        G.text(ctx, name.toUpperCase(), cx, 140, picked ? '#fff' : '#b0b0b0', { align: 'center', shadow: '#000' });
        if (picked && Math.floor(this.t * 3) % 2 === 0) G.text(ctx, '>', cx - 34, 140, '#fff', { shadow: '#000' });
      }

      // World selector bar
      G.text(ctx, 'START WORLD', G.W / 2, 148, '#f8d830', { align: 'center', shadow: '#000' });
      for (var wi = 0; wi < WORLDS.length; wi++) {
        var wd = WORLDS[wi];
        var tr = tabRect(wi);
        var active = this.focus === 'world' && wi === this.worldIdx;
        ctx.fillStyle = active ? wd.color : '#000';
        ctx.fillRect(tr.x - 1, TAB_Y - 1, tr.w + 2, TAB_H + 2);
        ctx.fillStyle = active ? wd.bg : '#1c1c28';
        ctx.fillRect(tr.x, TAB_Y, tr.w, TAB_H);
        G.text(ctx, wd.label, tr.x + Math.round(tr.w / 2), TAB_Y + 2, active ? '#fff' : '#909098', { align: 'center', shadow: '#000' });
      }

      // Glowing rainbow CRAZY LAND button!
      var rCol = RAINBOW[Math.floor(this.t * 8) % RAINBOW.length];
      var czOn = this.focus === 'crazy';
      ctx.fillStyle = czOn ? '#fff' : rCol;
      ctx.fillRect(CRAZY_X - 2, CRAZY_Y - 1, CRAZY_W + 4, CRAZY_H + 2);
      ctx.fillStyle = czOn ? '#601090' : '#240840';
      ctx.fillRect(CRAZY_X, CRAZY_Y, CRAZY_W, CRAZY_H);
      G.text(ctx, '* CRAZY LAND! *', G.W / 2, CRAZY_Y + 2, czOn ? '#ffe840' : rCol, { align: 'center', shadow: '#000' });

      // MINI GAMES button right under Crazy Land!
      var mnOn = this.focus === 'mini';
      ctx.fillStyle = mnOn ? '#fff' : '#40f0ff';
      ctx.fillRect(MINI_X - 2, MINI_Y - 1, MINI_W + 4, MINI_H + 2);
      ctx.fillStyle = mnOn ? '#104090' : '#0c1c44';
      ctx.fillRect(MINI_X, MINI_Y, MINI_W, MINI_H);
      G.text(ctx, '* MINI GAMES *', G.W / 2, MINI_Y + 2, mnOn ? '#ffe840' : '#80f8ff', { align: 'center', shadow: '#000' });

      // BOSS ARENA button right under Mini Games!
      var bsOn = this.focus === 'boss';
      ctx.fillStyle = bsOn ? '#fff' : '#ff4848';
      ctx.fillRect(BOSS_X - 2, BOSS_Y - 1, BOSS_W + 4, BOSS_H + 2);
      ctx.fillStyle = bsOn ? '#881018' : '#380810';
      ctx.fillRect(BOSS_X, BOSS_Y, BOSS_W, BOSS_H);
      G.text(ctx, '* BOSS ARENA *', G.W / 2, BOSS_Y + 2, bsOn ? '#ffe840' : '#ff9860', { align: 'center', shadow: '#000' });

      // MOD SANDBOX locked button right under Boss Arena!
      var mdOn = this.focus === 'sandbox';
      ctx.fillStyle = mdOn ? '#fff' : '#40ff90';
      ctx.fillRect(MOD_X - 2, MOD_Y - 1, MOD_W + 4, MOD_H + 2);
      ctx.fillStyle = mdOn ? '#145838' : '#082824';
      ctx.fillRect(MOD_X, MOD_Y, MOD_W, MOD_H);
      // Tiny golden padlock icon on left side of button
      ctx.fillStyle = '#ffe840';
      ctx.fillRect(MOD_X + 6, MOD_Y + 2, 4, 3);
      ctx.fillStyle = '#082824';
      ctx.fillRect(MOD_X + 7, MOD_Y + 3, 2, 2);
      ctx.fillStyle = '#ffe840';
      ctx.fillRect(MOD_X + 5, MOD_Y + 4, 6, 5);
      G.text(ctx, 'MOD SANDBOX', G.W / 2 + 3, MOD_Y + 2, mdOn ? '#ffe840' : '#80ffb8', { align: 'center', shadow: '#000' });

      G.text(ctx, G.input.touch ? 'TAP A MODE TO PLAY!' : 'UP/DOWN=MODE  ENTER=START', G.W / 2 - 6, 229, '#fff', { align: 'center', shadow: '#000' });
      G.text(ctx, 'V9', G.W - 5, G.H - 11, '#f8d830', { align: 'right', shadow: '#000' });

      // Gentle falling snow across the title screen when Christmas Mode is ON
      if (xmasOn) G.christmas.drawSnow(ctx, this.t, { count: 36 });

      // Single crisp top-right SETTINGS button (houses Verity, AI Helpers, and Christmas Mode!)
      ctx.fillStyle = '#000';
      ctx.fillRect(SET_X, SET_Y, SET_W, SET_H);
      ctx.fillStyle = xmasOn ? '#ff4850' : '#f8d830';
      ctx.fillRect(SET_X + 1, SET_Y + 1, SET_W - 2, SET_H - 2);
      ctx.fillStyle = xmasOn ? '#184424' : '#182040';
      ctx.fillRect(SET_X + 2, SET_Y + 2, SET_W - 4, SET_H - 4);
      // Tiny golden gear icon
      ctx.fillStyle = '#ffe840';
      ctx.fillRect(SET_X + 6, SET_Y + 5, 5, 5);
      ctx.fillRect(SET_X + 8, SET_Y + 4, 1, 7);
      ctx.fillRect(SET_X + 5, SET_Y + 7, 7, 1);
      ctx.fillStyle = xmasOn ? '#184424' : '#182040';
      ctx.fillRect(SET_X + 7, SET_Y + 6, 3, 3);
      G.text(ctx, 'SETTINGS', SET_X + 41, SET_Y + 4, '#fcfcfc', { align: 'center', shadow: '#000' });

      if (this.settingsOpen) {
        ctx.fillStyle = 'rgba(0,0,0,0.68)'; ctx.fillRect(0, 0, G.W, G.H);
        ctx.fillStyle = '#000'; ctx.fillRect(22, 28, 212, 184);
        ctx.fillStyle = xmasOn ? '#e02028' : '#f8d830'; ctx.fillRect(24, 30, 208, 180);
        ctx.fillStyle = xmasOn ? '#102818' : '#141830'; ctx.fillRect(26, 32, 204, 176);
        if (xmasOn) G.christmas.drawLights(ctx, this.t, 30, { x0: 26, w: 204, spacing: 18 });

        G.text(ctx, 'SETTINGS', G.W / 2, 42, '#ffe840', { align: 'center', scale: 2, shadow: '#000' });

        // Row 0: Verity ON/OFF
        var vOn = !!(G.verity && G.verity.enabled);
        var r0 = this.settingsRow === 0;
        ctx.fillStyle = r0 ? '#ffe838' : '#404868'; ctx.fillRect(34, 64, 188, 24);
        ctx.fillStyle = vOn ? '#2c2408' : '#181c30'; ctx.fillRect(35, 65, 186, 22);
        if (G.drawVerity) G.drawVerity(ctx, 49, 76, { r: 6, age: this.t, happy: vOn, noAura: true });
        G.text(ctx, 'VERITY', 62, 72, '#fff', { shadow: '#000' });
        ctx.fillStyle = vOn ? '#20a038' : '#582028'; ctx.fillRect(172, 68, 44, 16);
        G.text(ctx, vOn ? 'ON' : 'OFF', 194, 72, vOn ? '#ffe840' : '#d0c0c8', { align: 'center', shadow: '#000' });

        // Row 1: AI Helpers ON/OFF + 1..4 count
        var hOn = !!(G.helpers && G.helpers.enabled);
        var hCnt = (G.helpers && G.helpers.count) || 1;
        var r1 = this.settingsRow === 1;
        ctx.fillStyle = r1 ? '#40f0ff' : '#404868'; ctx.fillRect(34, 95, 188, 24);
        ctx.fillStyle = hOn ? '#0c2c34' : '#181c30'; ctx.fillRect(35, 96, 186, 22);
        ctx.fillStyle = '#40f0ff'; ctx.fillRect(44, 102, 10, 10);
        ctx.fillStyle = '#101828'; ctx.fillRect(46, 105, 2, 2); ctx.fillRect(50, 105, 2, 2);
        G.text(ctx, 'AI HELPERS', 62, 103, '#fff', { shadow: '#000' });
        if (hOn) {
          ctx.fillStyle = '#146848'; ctx.fillRect(138, 99, 28, 16);
          G.text(ctx, 'ON', 152, 103, '#80ffb8', { align: 'center', shadow: '#000' });
          ctx.fillStyle = '#283858'; ctx.fillRect(170, 99, 17, 16);
          G.text(ctx, '-', 178, 103, '#fff', { align: 'center', shadow: '#000' });
          ctx.fillStyle = '#101828'; ctx.fillRect(189, 99, 16, 16);
          G.text(ctx, String(hCnt), 197, 103, '#ffe840', { align: 'center', shadow: '#000' });
          ctx.fillStyle = '#283858'; ctx.fillRect(207, 99, 17, 16);
          G.text(ctx, '+', 215, 103, '#fff', { align: 'center', shadow: '#000' });
        } else {
          ctx.fillStyle = '#582028'; ctx.fillRect(172, 99, 44, 16);
          G.text(ctx, 'OFF', 194, 103, '#d0c0c8', { align: 'center', shadow: '#000' });
        }

        // Row 2: Christmas Mode ON/OFF
        var r2 = this.settingsRow === 2;
        ctx.fillStyle = r2 ? '#ff4850' : '#404868'; ctx.fillRect(34, 126, 188, 24);
        ctx.fillStyle = xmasOn ? '#381018' : '#181c30'; ctx.fillRect(35, 127, 186, 22);
        // Tiny Santa hat icon (always shown so players recognize the row!)
        ctx.fillStyle = '#e02028'; ctx.fillRect(43, 134, 10, 5); ctx.fillRect(45, 131, 6, 3);
        ctx.fillStyle = '#fcfcfc'; ctx.fillRect(42, 139, 12, 2); ctx.fillRect(52, 133, 3, 3);
        G.text(ctx, 'CHRISTMAS', 62, 134, xmasOn ? '#ffe840' : '#fff', { shadow: '#000' });
        ctx.fillStyle = xmasOn ? '#c81c28' : '#582028'; ctx.fillRect(172, 130, 44, 16);
        G.text(ctx, xmasOn ? 'ON' : 'OFF', 194, 134, xmasOn ? '#ffe840' : '#d0c0c8', { align: 'center', shadow: '#000' });

        // Row 3: DONE button
        var r3 = this.settingsRow === 3;
        ctx.fillStyle = r3 ? '#60ff80' : '#000'; ctx.fillRect(82, 168, 92, 26);
        ctx.fillStyle = r3 ? '#186838' : '#244030'; ctx.fillRect(84, 170, 88, 22);
        G.text(ctx, 'DONE', G.W / 2, 177, '#fff', { align: 'center', shadow: '#000' });

        G.text(ctx, 'H=AI  V=VERITY  C=XMAS', G.W / 2, 198, '#98b8a8', { align: 'center', shadow: '#000' });
      }

      if (this.confirmEarth) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, G.W, G.H);
        ctx.fillStyle = '#000'; ctx.fillRect(46, 62, 164, 114);
        ctx.fillStyle = '#f8d830'; ctx.fillRect(48, 64, 160, 110);
        ctx.fillStyle = '#141830'; ctx.fillRect(50, 66, 156, 106);

        G.text(ctx, 'EARTH', G.W / 2, 78, '#38c040', { align: 'center', scale: 2, shadow: '#000' });
        G.text(ctx, 'ARE YOU SURE?', G.W / 2, 101, '#fff', { align: 'center', shadow: '#000' });

        var yesOn = this.confirmSel === 0;
        ctx.fillStyle = yesOn ? '#60ff80' : '#000'; ctx.fillRect(66, 122, 56, 26);
        ctx.fillStyle = yesOn ? '#144828' : '#242840'; ctx.fillRect(68, 124, 52, 22);
        G.text(ctx, 'YES', 94, 131, yesOn ? '#fff' : '#b0b4c8', { align: 'center', shadow: '#000' });

        var noOn = this.confirmSel === 1;
        ctx.fillStyle = noOn ? '#ff6040' : '#000'; ctx.fillRect(134, 122, 56, 26);
        ctx.fillStyle = noOn ? '#681c18' : '#242840'; ctx.fillRect(136, 124, 52, 22);
        G.text(ctx, 'NO', 162, 131, noOn ? '#fff' : '#b0b4c8', { align: 'center', shadow: '#000' });

        G.text(ctx, 'TAP OR JUMP=OK', G.W / 2, 158, '#a0a8c0', { align: 'center' });
      }
    }
  });
})();
