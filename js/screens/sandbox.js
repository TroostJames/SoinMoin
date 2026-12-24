/*
 * sandbox.js
 * ----------
 * Password-locked MOD SANDBOX playground!
 * Entering from the title screen opens a secret keypad gate.
 * Typing "soin" or "moin" (case-insensitive) unlocks the full creative sandbox:
 *   - Build & paint blocks, rainbow bricks, bounce pads, ? boxes, TNT, lava, ice
 *   - Spawn critters, bosses (Oh No Jr., King Oh No!), power-ups, coins & clone buddies
 *   - Trigger explosions, rainbow nukes, fireworks, meteors, lightning, tornados, rain & confetti
 *   - Live world mods: sky themes, gravity (low/norm/high/zero/flip), hero size, god mode,
 *     auto-boom, party disco, magnet, time freeze, weapon switcher & presets + save/load
 */
(function () {
  'use strict';

  var W = G.W, H = G.H, T = G.TILE;
  var COLS = 16, ROWS = 15;
  var SAVE_KEY = 'soinmoin.sandbox';
  var PASSWORDS = { soin: true, moin: true };
  var RAINBOW = ['#ff3868', '#ff9820', '#ffe838', '#40f080', '#38d8ff', '#a858ff'];

  // ---------- Lock Screen Keyboard Layout ----------
  var KB_ROWS = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL']
  ];
  var KEY_KEYS = [];
  (function buildKeys() {
    var kw = 22, kh = 19, gap = 2, y0 = 114;
    for (var r = 0; r < KB_ROWS.length; r++) {
      var row = KB_ROWS[r];
      var totalW = 0;
      for (var c = 0; c < row.length; c++) totalW += (row[c] === 'DEL' ? 38 : kw) + (c ? gap : 0);
      var x = Math.round((W - totalW) / 2);
      var y = y0 + r * (kh + 3);
      for (var i = 0; i < row.length; i++) {
        var lbl = row[i];
        var w = lbl === 'DEL' ? 38 : kw;
        KEY_KEYS.push({ label: lbl, x: x, y: y, w: w, h: kh });
        x += w + gap;
      }
    }
    var by = y0 + 3 * (kh + 3) + 4;
    KEY_KEYS.push({ label: 'BACK', x: 14, y: by, w: 60, h: 21, kind: 'back' });
    KEY_KEYS.push({ label: 'UNLOCK!', x: 80, y: by, w: 102, h: 21, kind: 'go' });
    KEY_KEYS.push({ label: 'CLR', x: 188, y: by, w: 54, h: 21, kind: 'clr' });
  })();

  // ---------- Sandbox Tool Definitions ----------
  var TABS = [
    { id: 'blk', label: 'BLK', col: '#ff9820' },
    { id: 'spn', label: 'MOB', col: '#ff4878' },
    { id: 'pwr', label: 'ITM', col: '#ffe840' },
    { id: 'fx',  label: 'FX!', col: '#40f0ff' },
    { id: 'mod', label: 'MOD', col: '#a858ff' },
    { id: 'clr', label: 'SET', col: '#40ff90' }
  ];

  // Tile ids: 0=air, 1=ground, 2=brick, 3=rainbow, 4=bounce, 5=qbox, 6=tnt, 7=ice, 8=lava, 9=pipe
  var PIPE_COLORS = ['#38d848', '#40f0ff', '#ff48b8', '#ffe840', '#a858ff'];
  var BLOCK_ITEMS = [
    { id: 'ground',  tile: 1, label: 'GRN', col: '#c86c2c' },
    { id: 'brick',   tile: 2, label: 'BRK', col: '#b84c1c' },
    { id: 'rainbow', tile: 3, label: 'RNB', col: '#ff48b8' },
    { id: 'bounce',  tile: 4, label: 'BNC', col: '#40ff80' },
    { id: 'qbox',    tile: 5, label: '?',   col: '#f8b800' },
    { id: 'tnt',     tile: 6, label: 'TNT', col: '#ff3020' },
    { id: 'ice',     tile: 7, label: 'ICE', col: '#60e8ff' },
    { id: 'lava',    tile: 8, label: 'LAV', col: '#ff5810' },
    { id: 'pipe',    tile: 9, label: 'PIP', col: '#30c848' },
    { id: 'erase',   tile: 0, label: 'ERA', col: '#506080' }
  ];

  var MOB_ITEMS = [
    { id: 'gomno',    label: 'GOM', spr: 'gomno.walk',    w: 14, h: 14, col: '#b86830', hp: 1, spd: 32 },
    { id: 'flapno',   label: 'FLP', spr: 'flapno.fly',    w: 14, h: 12, col: '#ff8820', hp: 1, spd: 44, fly: true },
    { id: 'spikeno',  label: 'SPK', spr: 'spikeno.walk',  w: 14, h: 14, col: '#9048c8', hp: 2, spd: 28 },
    { id: 'blorb',    label: 'BLB', spr: 'blorb.walk',    w: 14, h: 12, col: '#38d8ff', hp: 1, spd: 26 },
    { id: 'zapbot',   label: 'ZAP', spr: 'zapbot.walk',   w: 14, h: 15, col: '#ffe840', hp: 2, spd: 40 },
    { id: 'magmite',  label: 'MAG', spr: 'magmite.walk',  w: 14, h: 14, col: '#ff4818', hp: 2, spd: 36 },
    { id: 'crabbot',  label: 'CRB', spr: 'crabbot.walk',  w: 16, h: 12, col: '#ff3868', hp: 2, spd: 38 },
    { id: 'ohnojr',   label: 'JR',  spr: 'ohnojr.stand',  w: 22, h: 24, col: '#ff6830', hp: 5, spd: 46, boss: true },
    { id: 'kingohno', label: 'KNG', spr: 'ohno.stand',    w: 32, h: 34, col: '#ff2828', hp: 9, spd: 34, boss: true },
    { id: 'rock',     label: 'RCK', spr: 'rock',          w: 28, h: 32, col: '#788296', hp: 6, spd: 0,  rock: true }
  ];

  var PWR_ITEMS = [
    { id: 'coin',       label: 'CN',  spr: 'coin',            col: '#ffe840' },
    { id: 'oneup',      label: '1UP', spr: 'mush.oneup',      col: '#ff3838' },
    { id: 'fire',       label: 'FIR', spr: 'mush.fire',       col: '#ff6818' },
    { id: 'megaflower', label: 'MGA', spr: 'mush.megaflower', col: '#ff48b8' },
    { id: 'iceflower',  label: 'ICE', spr: 'mush.iceflower',  col: '#40f0ff' },
    { id: 'laser',      label: 'LSR', spr: 'mush.laser',      col: '#a858ff' },
    { id: 'starmush',   label: 'STR', spr: 'mush.starmush',   col: '#ffe840' },
    { id: 'speedmush',  label: 'SPD', spr: 'mush.speedmush',  col: '#fff040' },
    { id: 'clone',      label: '+ME', spr: 'soin.stand',      col: '#40ff90' },
    { id: 'flag',       label: 'FLG', spr: 'goal',            col: '#ffe840' }
  ];

  var FLAG_STYLES = [
    { id: 'star',    name: 'STAR FLAG',    col: '#e02828', trim: '#ffe840' },
    { id: 'rainbow', name: 'RAINBOW FLAG', col: '#ff48b8', trim: '#40f0ff' },
    { id: 'checker', name: 'FINISH FLAG',  col: '#fcfcfc', trim: '#000000' },
    { id: 'neon',    name: 'NEON FLAG',    col: '#40f0ff', trim: '#ff38c8' },
    { id: 'crown',   name: 'ROYAL FLAG',   col: '#9028e8', trim: '#ffe840' }
  ];

  var FX_ITEMS = [
    { id: 'boom',    label: 'BOM', col: '#ff5820' },
    { id: 'nuke',    label: 'NUK', col: '#ff38b8' },
    { id: 'firewk',  label: 'FWK', col: '#ffe840' },
    { id: 'meteor',  label: 'MTR', col: '#ff7818' },
    { id: 'rain',    label: 'RAN', col: '#ffd830' },
    { id: 'zap',     label: 'ZAP', col: '#80f8ff' },
    { id: 'vortex',  label: 'VTX', col: '#a858ff' },
    { id: 'confti',  label: 'PRT', col: '#40ff90' },
    { id: 'quake',   label: 'SHK', col: '#f0b840' }
  ];

  var THEMES = ['day', 'neon', 'space', 'volcano', 'ocean', 'venus', 'disco'];
  var GRAVS = [
    { id: 'norm', label: 'G:1x', val: 760 },
    { id: 'low',  label: 'G:LO', val: 260 },
    { id: 'zero', label: 'G:0',  val: 0   },
    { id: 'high', label: 'G:HI', val: 1300 },
    { id: 'flip', label: 'G:UP', val: -420 }
  ];
  var SIZES = [0.6, 1, 1.8, 2.6];
  var WEAPONS = ['fire', 'megaflower', 'iceflower', 'laser'];

  var CLR_ITEMS = [
    { id: 'playgrd', label: 'PRK', col: '#40ff90' },
    { id: 'castle',  label: 'TNT', col: '#ff5830' },
    { id: 'tower',   label: 'TWR', col: '#ff48b8' },
    { id: 'flat',    label: 'FLT', col: '#f8b800' },
    { id: 'empty',   label: 'SKY', col: '#40d8ff' },
    { id: 'clrmob',  label: 'KIL', col: '#ff3868' },
    { id: 'save',    label: 'SAV', col: '#60f0ff' },
    { id: 'load',    label: 'LOD', col: '#a888ff' },
    { id: 'exit',    label: 'EXT', col: '#ff2828' }
  ];

  // ---------- Helpers ----------
  function sfx(name) { if (G.audio && G.audio.sfx) G.audio.sfx(name); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function overlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function getPipes(s) {
    var list = [];
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        if (s.grid[r][c] === 9) {
          var idx = list.length;
          var pair = Math.floor(idx / 2);
          list.push({ r: r, c: c, idx: idx, pair: pair, color: PIPE_COLORS[pair % PIPE_COLORS.length] });
        }
      }
    }
    return list;
  }
  function canvasPoint(e) {
    var cv = document.getElementById('game');
    if (!cv) return null;
    var r = cv.getBoundingClientRect();
    var cx = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
    var cy = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
    return { x: (cx - r.left) * W / r.width, y: (cy - r.top) * H / r.height };
  }

  function makeEmptyGrid() {
    var g = [];
    for (var r = 0; r < ROWS; r++) {
      var row = [];
      for (var c = 0; c < COLS; c++) row.push(0);
      g.push(row);
    }
    return g;
  }

  function buildPreset(s, name) {
    var g = makeEmptyGrid();
    s.mobs = [];
    s.items = [];
    s.flags = [];
    s.shots = [];
    s.meteors = [];
    s.vortexes = [];
    s.rings = [];
    s.bolts = [];

    var c, r;
    if (name === 'playgrd') {
      for (c = 0; c < COLS; c++) { g[13][c] = 1; g[14][c] = 1; }
      g[12][2] = 4; g[12][13] = 4; // bounce pads on sides!
      g[10][5] = 3; g[10][6] = 5; g[10][7] = 3; g[10][8] = 5; g[10][9] = 3;
      g[7][10] = 6; g[7][11] = 6; g[8][10] = 2; g[8][11] = 2; // TNT tower!
      g[11][12] = 6;
      g[9][2] = 7; g[9][3] = 7;
      g[12][4] = 9; g[8][2] = 9; // matching green warp pipe pair!
      s.spawnItem('coin', 5 * T + 3, 8 * T);
      s.spawnItem('coin', 6 * T + 3, 7 * T + 6);
      s.spawnItem('coin', 7 * T + 3, 7 * T + 2);
      s.spawnItem('coin', 8 * T + 3, 7 * T + 6);
      s.spawnItem('coin', 9 * T + 3, 8 * T);
      s.spawnItem('megaflower', 12 * T + 1, 10 * T);
      s.spawnMob('gomno', 10 * T, 11 * T);
      s.spawnMob('blorb', 6 * T, 11 * T);
      s.spawnMob('flapno', 8 * T, 5 * T);
      s.spawnPop(W / 2, 70, 'PLAYGROUND!', '#ffe840', '#40f0ff');
    } else if (name === 'castle') {
      for (c = 0; c < COLS; c++) { g[13][c] = 1; g[14][c] = 1; }
      for (c = 5; c <= 12; c++) g[12][c] = (c % 2 === 0 ? 2 : 6);
      for (c = 6; c <= 11; c++) g[11][c] = (c % 2 === 1 ? 2 : 6);
      for (c = 7; c <= 10; c++) g[10][c] = 6;
      g[9][8] = 3; g[9][9] = 5;
      g[12][2] = 4; g[12][14] = 4;
      s.spawnMob('ohnojr', 9 * T, 7 * T);
      s.spawnMob('spikeno', 4 * T, 11 * T);
      s.spawnMob('crabbot', 13 * T, 11 * T);
      s.spawnPop(W / 2, 66, 'TNT CASTLE!', '#ff5830', '#ffe840');
    } else if (name === 'tower') {
      for (c = 0; c < COLS; c++) { g[13][c] = 1; g[14][c] = 1; }
      g[12][1] = 4; g[12][7] = 4; g[12][14] = 4;
      for (r = 5; r <= 12; r += 2) {
        g[r][4] = 3; g[r][5] = (r === 7 ? 4 : 3);
        g[r][10] = 3; g[r][11] = (r === 9 ? 4 : 3);
      }
      g[5][7] = 5; g[5][8] = 5;
      s.spawnItem('coin', 7 * T + 3, 4 * T);
      s.spawnItem('coin', 8 * T + 3, 4 * T);
      s.spawnMob('flapno', 5 * T, 4 * T);
      s.spawnMob('zapbot', 10 * T, 7 * T);
      s.spawnPop(W / 2, 66, 'BOUNCE TOWER!', '#ff48b8', '#40f0ff');
    } else if (name === 'flat') {
      for (c = 0; c < COLS; c++) { g[13][c] = 1; g[14][c] = 1; }
      s.spawnPop(W / 2, 70, 'FLAT WORLD!', '#f8d830', '#fff');
    } else if (name === 'empty') {
      g[12][7] = 3; g[12][8] = 3;
      s.spawnPop(W / 2, 70, 'SKY CANVAS!', '#40f0ff', '#fff');
    }
    s.grid = g;
    if (name === 'playgrd') {
      s.spawnFlag(14 * T + 8, 12 * T, 1);
    } else if (name === 'tower') {
      s.spawnFlag(8 * T, 4 * T, 0);
    }
    s.p.x = 32; s.p.y = 10 * T; s.p.vx = 0; s.p.vy = 0;
  }

  // ---------- Sandbox State Factory ----------
  function createSandbox() {
    var s = {
      mode: 'locked', // 'locked' | 'unlocking' | 'play'
      pw: '',
      pwFlash: 0,
      pwShake: 0,
      unlockT: 0,
      t: 0,
      barOpen: true,
      tab: 'blk',
      blkIdx: 5, // default TNT is so fun!
      mobIdx: 0,
      pwrIdx: 0,
      fxIdx: 0,
      themeIdx: 1, // neon cyber playground!
      gravIdx: 0,
      sizeIdx: 1,
      wpnIdx: 0,
      god: false,
      autoBoom: false,
      party: false,
      magnet: false,
      frozen: false,
      pauseWorld: false,
      coins: 0,
      booms: 0,
      shake: 0,
      hitStop: 0,
      dragging: false,
      cursorX: -99, cursorY: -99,
      lastPaintKey: '',
      grid: makeEmptyGrid(),
      p: {
        x: 32, y: 160, vx: 0, vy: 0, dir: 1,
        w: 12, h: 15, onGround: false, jumps: 0,
        slashT: 0, slashCd: 0, fireCd: 0, starT: 0, invT: 0, jetFx: 0, pipeCd: 0
      },
      clones: [],
      helpers: [],
      mobs: [],
      items: [],
      flags: [],
      shots: [],
      parts: [],
      pops: [],
      rings: [],
      meteors: [],
      vortexes: [],
      bolts: [],

      burst: function (x, y, n, cols, spd, grav) {
        cols = cols || RAINBOW;
        spd = spd || 110;
        grav = grav == null ? 240 : grav;
        for (var i = 0; i < n; i++) {
          if (s.parts.length >= 180) s.parts.shift();
          var a = Math.random() * Math.PI * 2;
          var sp = rnd(spd * 0.25, spd);
          s.parts.push({
            x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 25,
            sz: Math.random() < 0.4 ? 3 : 2, col: pick(cols),
            life: rnd(0.28, 0.85), maxLife: 0.85, g: grav
          });
        }
      },

      spawnPop: function (x, y, txt, col, alt) {
        if (s.pops.length > 24) s.pops.shift();
        s.pops.push({ x: x, y: y, txt: txt, col: col || '#fff', alt: alt || null, vy: -28, life: 0.9 });
      },

      spawnRing: function (x, y, maxR, col) {
        if (s.rings.length > 16) s.rings.shift();
        s.rings.push({ x: x, y: y, r: 4, maxR: maxR || 44, col: col || '#ffe840', life: 0.35, maxLife: 0.35 });
      },

      spawnMob: function (id, x, y) {
        if (s.mobs.length >= 32) s.mobs.shift();
        var def = MOB_ITEMS[0];
        for (var i = 0; i < MOB_ITEMS.length; i++) if (MOB_ITEMS[i].id === id) { def = MOB_ITEMS[i]; break; }
        s.mobs.push({
          def: def, x: clamp(x - def.w / 2, 2, W - def.w - 2), y: clamp(y - def.h / 2, 42, H - def.h - 2),
          vx: (Math.random() < 0.5 ? -1 : 1) * def.spd, vy: -60,
          hp: def.hp, flash: 0, dir: 1, baseY: y, age: 0, alive: true
        });
        s.burst(x, y, 6, [def.col, '#fff'], 60, 80);
      },

      spawnFlag: function (x, y, style) {
        // If tapping near an existing flag, cycle its cool design instead of stacking!
        if (style == null) {
          for (var i = 0; i < s.flags.length; i++) {
            var ef = s.flags[i];
            if (Math.abs(x - ef.x) < 14 && y >= ef.baseY - ef.h - 14 && y <= ef.baseY + 8) {
              ef.style = (ef.style + 1) % FLAG_STYLES.length;
              s.burst(ef.x + 12, ef.baseY - ef.h + 12, 12, [FLAG_STYLES[ef.style].col, '#ffe840', '#fff'], 80, 60);
              s.spawnPop(ef.x, ef.baseY - ef.h - 8, FLAG_STYLES[ef.style].name, FLAG_STYLES[ef.style].trim, '#fff');
              sfx('select');
              return ef;
            }
          }
        }
        if (s.flags.length >= 10) s.flags.shift();
        var tx = clamp(Math.floor(x / T), 0, COLS - 1);
        var ty = clamp(Math.floor(y / T), 0, ROWS - 1);
        var baseY = Math.min(H - 16, Math.round(y));
        for (var rr = ty; rr < ROWS; rr++) {
          if (s.solidAt(tx, rr)) { baseY = rr * T; break; }
        }
        var fl = {
          x: clamp(Math.round(x), 12, W - 26),
          baseY: baseY,
          h: 64,
          style: style != null ? (style % FLAG_STYLES.length) : (s.flags.length % FLAG_STYLES.length),
          raise: 1,
          cd: 0,
          celeb: 0
        };
        s.flags.push(fl);
        s.burst(fl.x, fl.baseY - 24, 14, ['#ffe840', FLAG_STYLES[fl.style].col, '#fff'], 95, 80);
        s.spawnRing(fl.x, fl.baseY - fl.h, 24, '#ffe840');
        s.spawnPop(fl.x, fl.baseY - fl.h - 8, FLAG_STYLES[fl.style].name, '#ffe840', '#fff');
        sfx('checkpoint');
        return fl;
      },

      spawnItem: function (id, x, y) {
        if (id === 'flag') {
          s.spawnFlag(x, y);
          return;
        }
        if (id === 'clone') {
          if (s.clones.length >= 12) s.clones.shift();
          s.clones.push({
            x: clamp(x - 6, 4, W - 16), y: clamp(y - 8, 42, H - 20),
            vx: rnd(-35, 35), vy: -120, dir: Math.random() < 0.5 ? -1 : 1,
            onGround: false, age: 0, phase: Math.random() * 6.28
          });
          s.burst(x, y, 10, ['#40ff90', '#ffe840', '#fff'], 90, 120);
          s.spawnPop(x, y - 6, 'BUDDY!', '#40ff90', '#fff');
          sfx('clone');
          return;
        }
        if (s.items.length >= 44) s.items.shift();
        var def = PWR_ITEMS[0];
        for (var i = 0; i < PWR_ITEMS.length; i++) if (PWR_ITEMS[i].id === id) { def = PWR_ITEMS[i]; break; }
        s.items.push({
          id: def.id, spr: def.spr, col: def.col,
          x: clamp(x - 7, 2, W - 16), y: clamp(y - 7, 40, H - 18),
          vx: def.id === 'coin' || def.id === 'megaflower' || def.id === 'iceflower' ? 0 : (Math.random() < 0.5 ? -40 : 40),
          vy: def.id === 'coin' ? -40 : -90,
          w: def.id === 'coin' ? 10 : 14, h: def.id === 'coin' ? 12 : 14,
          age: 0, phase: Math.random() * 6.28
        });
      },

      explode: function (x, y, radius, mega) {
        radius = radius || 38;
        s.booms++;
        s.shake = Math.max(s.shake, mega ? 10 : 5.5);
        s.hitStop = Math.max(s.hitStop, mega ? 0.045 : 0.02);
        sfx(mega ? 'megabomb' : 'boom');
        s.spawnRing(x, y, radius * (mega ? 1.45 : 1.15), mega ? '#ff48b8' : '#ffe840');
        s.spawnRing(x, y, radius * 0.85, '#fff');
        s.burst(x, y, mega ? 34 : 18, mega ? RAINBOW : ['#fff', '#ffe840', '#ff6818', '#ff2818'], mega ? 190 : 135, 190);
        if (mega) s.spawnPop(x, y - 8, 'KABOOM!!', '#ffe840', '#ff38b8');

        // Break nearby destructible blocks & chain-detonate TNT!
        var tntQueue = [];
        var rTiles = Math.ceil(radius / T);
        var cx = Math.floor(x / T), cy = Math.floor(y / T);
        for (var dr = -rTiles; dr <= rTiles; dr++) {
          for (var dc = -rTiles; dc <= rTiles; dc++) {
            var rr = cy + dr, cc = cx + dc;
            if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) continue;
            var tile = s.grid[rr][cc];
            if (tile === 0) continue;
            var bx = cc * T + 8, by = rr * T + 8;
            var dist = Math.hypot(bx - x, by - y);
            if (dist <= radius) {
              if (tile === 6) {
                s.grid[rr][cc] = 0;
                tntQueue.push({ x: bx, y: by });
              } else if (tile === 5) {
                s.grid[rr][cc] = 0;
                s.spawnItem(pick(['coin', 'fire', 'megaflower', 'iceflower', 'oneup', 'starmush', 'laser']), bx, by);
              } else if (tile !== 8 && (mega || tile === 2 || tile === 3 || tile === 7 || dist <= radius * 0.65)) {
                s.grid[rr][cc] = 0;
                s.burst(bx, by, 4, [tile === 3 ? pick(RAINBOW) : tile === 7 ? '#80f8ff' : '#d87830'], 100, 260);
              }
            }
          }
        }
        // Launch / damage critters
        for (var i = s.mobs.length - 1; i >= 0; i--) {
          var m = s.mobs[i];
          var mdx = (m.x + m.def.w / 2) - x, mdy = (m.y + m.def.h / 2) - y;
          var md = Math.hypot(mdx, mdy) || 1;
          if (md < radius + 24) {
            m.vx = (mdx / md) * (mega ? 220 : 150);
            m.vy = -170;
            m.hp -= mega ? 6 : 2;
            m.flash = 0.25;
            if (m.hp <= 0) {
              s.burst(m.x + m.def.w / 2, m.y + m.def.h / 2, 12, [m.def.col, '#ffe840', '#fff'], 120, 210);
              s.spawnItem('coin', m.x + m.def.w / 2, m.y + m.def.h / 2);
              s.mobs.splice(i, 1);
            }
          }
        }
        // Launch hero & clones slightly for silly ragdoll fun!
        var hdx = (s.p.x + s.p.w / 2) - x, hdy = (s.p.y + s.p.h / 2) - y;
        var hd = Math.hypot(hdx, hdy) || 1;
        if (hd < radius + 16) {
          s.p.vx += (hdx / hd) * 120;
          s.p.vy = Math.min(s.p.vy, -155);
        }
        // Chain TNT explosions!
        for (var q = 0; q < tntQueue.length; q++) {
          s.explode(tntQueue[q].x, tntQueue[q].y, 38, false);
        }
      },

      fireFX: function (id, x, y) {
        if (id === 'boom') {
          s.explode(x, y, 42, false);
        } else if (id === 'nuke') {
          s.explode(x, y, 86, true);
        } else if (id === 'firewk') {
          sfx('confetti');
          for (var f = 0; f < 3; f++) {
            var fx = clamp(x + rnd(-26, 26), 18, W - 18);
            var fy = clamp(y + rnd(-18, 18), 46, H - 30);
            var col = pick(RAINBOW);
            s.spawnRing(fx, fy, rnd(20, 38), col);
            s.burst(fx, fy, 16, [col, '#fff', '#ffe840'], rnd(70, 125), 55);
          }
        } else if (id === 'meteor') {
          sfx('launch');
          for (var m = 0; m < 3; m++) {
            s.meteors.push({ x: clamp(x + rnd(-60, 60), 12, W - 12), y: rnd(-40, -10), vx: rnd(-40, 40), vy: rnd(140, 210), r: rnd(6, 10) });
          }
        } else if (id === 'rain') {
          sfx('ring');
          for (var i = 0; i < 10; i++) {
            s.spawnItem(i % 4 === 0 ? pick(['fire', 'megaflower', 'iceflower', 'oneup', 'starmush']) : 'coin', rnd(16, W - 16), rnd(40, 68));
          }
          s.spawnPop(W / 2, 62, 'LOOT RAIN!', '#ffe840', '#fff');
        } else if (id === 'zap') {
          sfx('laser');
          s.bolts.push({ x: x, life: 0.25 });
          s.shake = Math.max(s.shake, 5);
          s.spawnRing(x, y, 36, '#80f8ff');
          s.burst(x, y, 16, ['#80f8ff', '#fff', '#ffe840'], 150, 90);
          for (var k = s.mobs.length - 1; k >= 0; k--) {
            var mb = s.mobs[k];
            if (Math.abs(mb.x + mb.def.w / 2 - x) < 28) {
              mb.hp -= 4; mb.flash = 0.3; mb.vy = -140;
              if (mb.hp <= 0) {
                s.burst(mb.x + mb.def.w / 2, mb.y + mb.def.h / 2, 10, ['#80f8ff', '#fff'], 110, 180);
                s.mobs.splice(k, 1);
              }
            }
          }
        } else if (id === 'vortex') {
          sfx('bumper');
          s.vortexes.push({ x: x, y: y, life: 3.5 });
          s.spawnPop(x, y - 8, 'SWIRL!', '#c868ff', '#40f0ff');
        } else if (id === 'confti') {
          sfx('confetti');
          s.burst(x, y, 32, RAINBOW, 150, 95);
          s.spawnPop(x, y - 6, 'PARTY!!', '#ffe840', '#ff48b8');
        } else if (id === 'quake') {
          sfx('crash');
          s.shake = 12;
          s.spawnPop(W / 2, 70, 'EARTHQUAKE!', '#ff9820', '#fff');
          s.mobs.forEach(function (mb) { mb.vy = -180; mb.vx += rnd(-90, 90); });
          s.items.forEach(function (it) { it.vy = -140; it.vx += rnd(-60, 60); });
        }
      },

      heroShoot: function () {
        var p = s.p, wp = WEAPONS[s.wpnIdx];
        var shooters = [p].concat(s.clones);
        if (wp === 'megaflower') sfx('confetti');
        else if (wp === 'laser') sfx('laser');
        else sfx('fire');
        for (var si = 0; si < shooters.length; si++) {
          var b = shooters[si];
          var cx = b.x + (b.w || p.w) / 2, cy = b.y + (b.h || p.h) / 2;
          var dir = b.dir || p.dir || 1;
          if (wp === 'megaflower') {
            [-55, 0, 55].forEach(function (vy) {
              s.shots.push({ kind: 'mega', x: cx, y: cy, vx: dir * 200, vy: vy, life: 2.2 });
            });
          } else if (wp === 'laser') {
            s.shots.push({ kind: 'laser', x: cx, y: cy, vx: dir * 280, vy: 0, life: 1.5 });
          } else if (wp === 'iceflower') {
            s.shots.push({ kind: 'ice', x: cx, y: cy, vx: dir * 160, vy: -40, life: 2.8, bounce: true });
          } else {
            s.shots.push({ kind: 'fire', x: cx, y: cy, vx: dir * 175, vy: -50, life: 2.6, bounce: true });
          }
        }
        if (s.verity && s.verity.active && G.verity && G.verity.say) {
          s.verity.waveT = 0.4;
          G.verity.say(s.verity, 'wave', { force: true, duration: 1.7, quiet: true });
        }
      },

      solidAt: function (tx, ty) {
        if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return false;
        var v = s.grid[ty][tx];
        return v === 1 || v === 2 || v === 3 || v === 4 || v === 5 || v === 6 || v === 7 || v === 9;
      },

      moveBody: function (b, dt, grav, bounceMul) {
        b.vy += grav * dt;
        b.vy = clamp(b.vy, -360, 360);
        // Horizontal
        b.x += b.vx * dt;
        if (b.x < 0) { b.x = 0; if (b.vx < 0) b.vx = bounceMul ? -b.vx * bounceMul : 0; }
        if (b.x + b.w > W) { b.x = W - b.w; if (b.vx > 0) b.vx = bounceMul ? -b.vx * bounceMul : 0; }
        var x0 = Math.floor(b.x / T), x1 = Math.floor((b.x + b.w - 0.01) / T);
        var y0 = Math.floor(b.y / T), y1 = Math.floor((b.y + b.h - 0.01) / T);
        for (var ry = y0; ry <= y1; ry++) {
          for (var cx = x0; cx <= x1; cx++) {
            if (!s.solidAt(cx, ry)) continue;
            if (b.vx > 0) { b.x = cx * T - b.w; b.vx = bounceMul ? -b.vx * bounceMul : 0; }
            else if (b.vx < 0) { b.x = (cx + 1) * T; b.vx = bounceMul ? -b.vx * bounceMul : 0; }
          }
        }
        // Vertical
        b.onGround = false;
        b.y += b.vy * dt;
        if (b.y < 0) { b.y = 0; if (b.vy < 0) b.vy = 0; }
        if (b.y + b.h > H) { b.y = H - b.h; if (b.vy > 0) { b.vy = 0; b.onGround = true; } }
        var bx0 = Math.floor(b.x / T), bx1 = Math.floor((b.x + b.w - 0.01) / T);
        var by0 = Math.floor(b.y / T), by1 = Math.floor((b.y + b.h - 0.01) / T);
        var hitBounce = false;
        for (var r2 = by0; r2 <= by1; r2++) {
          for (var c2 = bx0; c2 <= bx1; c2++) {
            if (!s.solidAt(c2, r2)) continue;
            var tile = s.grid[r2][c2];
            if (b.vy > 0) {
              b.y = r2 * T - b.h;
              if (tile === 4) { b.vy = -310; hitBounce = true; s.burst(b.x + b.w / 2, b.y + b.h, 5, ['#40ff90', '#ffe840'], 70, 120); }
              else { b.vy = 0; b.onGround = true; }
            } else if (b.vy < 0) {
              b.y = (r2 + 1) * T;
              b.vy = 0;
              if ((b === s.p || b.isHelper) && tile === 5) {
                s.grid[r2][c2] = 2;
                s.spawnItem(pick(['coin', 'fire', 'megaflower', 'iceflower', 'oneup', 'starmush', 'laser', 'speedmush']), c2 * T + 1, r2 * T - 14);
                sfx('powerup_appear');
              } else if (b === s.p && tile === 6) {
                s.explode(c2 * T + 8, r2 * T + 8, 40, false);
              }
            }
          }
        }
        return hitBounce;
      }
    };

    buildPreset(s, 'playgrd');
    return s;
  }

  // ---------- Lock Screen Logic & Drawing ----------
  function submitPw(s) {
    var val = String(s.pw || '').trim().toLowerCase();
    if (PASSWORDS[val]) {
      s.mode = 'unlocking';
      s.unlockT = 0.85;
      sfx('confetti');
      sfx('oneup');
      s.burst(W / 2, 100, 38, RAINBOW, 160, 110);
      s.spawnRing(W / 2, 100, 90, '#40ff90');
    } else {
      s.pw = '';
      s.pwFlash = 0.45;
      s.pwShake = 0.35;
      sfx('hurt');
    }
  }

  function handleLockTap(s, pt) {
    if (s.mode !== 'locked') return;
    for (var i = 0; i < KEY_KEYS.length; i++) {
      var k = KEY_KEYS[i];
      if (pt.x >= k.x && pt.x <= k.x + k.w && pt.y >= k.y && pt.y <= k.y + k.h) {
        if (k.kind === 'back') {
          sfx('select');
          G.scenes.go('title');
        } else if (k.kind === 'clr') {
          s.pw = '';
          sfx('select');
        } else if (k.kind === 'go') {
          submitPw(s);
        } else if (k.label === 'DEL') {
          s.pw = s.pw.slice(0, -1);
          sfx('select');
        } else if (s.pw.length < 10) {
          s.pw += k.label.toLowerCase();
          sfx('beep');
        }
        return;
      }
    }
  }

  function drawLock(s, ctx) {
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#061a18');
    grad.addColorStop(0.55, '#0c2838');
    grad.addColorStop(1, '#10142c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle floating tech grid
    ctx.fillStyle = 'rgba(64, 240, 180, 0.08)';
    for (var gx = 0; gx < W; gx += 16) ctx.fillRect(gx, 0, 1, H);
    for (var gy = 0; gy < H; gy += 16) ctx.fillRect(0, gy, W, 1);

    // Sparkles
    for (var i = 0; i < 20; i++) {
      ctx.fillStyle = RAINBOW[(i + Math.floor(s.t * 4)) % RAINBOW.length];
      ctx.fillRect((i * 47 + Math.round(s.t * 6)) % W, (i * 31) % H, 2, 2);
    }

    var sx = s.pwShake > 0 ? Math.round((Math.random() - 0.5) * 8) : 0;
    ctx.save();
    ctx.translate(sx, 0);

    // Padlock icon
    var lx = W / 2, ly = 34;
    ctx.fillStyle = s.mode === 'unlocking' ? '#40ff90' : '#ffe840';
    ctx.fillRect(lx - 8, ly - 8, 16, 12);
    ctx.fillStyle = '#0c2838';
    ctx.fillRect(lx - 5, ly - 5, 10, 9);
    ctx.fillStyle = s.mode === 'unlocking' ? '#40ff90' : (s.pwFlash > 0 ? '#ff3848' : '#ffe840');
    ctx.fillRect(lx - 11, ly + 2 + (s.mode === 'unlocking' ? -3 : 0), 22, 16);
    ctx.fillStyle = '#061a18';
    ctx.fillRect(lx - 2, ly + 7, 4, 4);
    ctx.fillRect(lx - 1, ly + 11, 2, 4);

    G.text(ctx, 'MOD SANDBOX', W / 2, 56, s.mode === 'unlocking' ? '#40ff90' : '#ffe840', { align: 'center', scale: 2, shadow: '#000' });
    if (s.mode === 'unlocking') {
      G.text(ctx, 'ACCESS GRANTED!', W / 2, 92, '#40ff90', { align: 'center', scale: 1, shadow: '#000' });
      // Draw celebratory particles
      s.parts.forEach(function (pt) {
        ctx.fillStyle = pt.col;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.sz, pt.sz);
      });
      ctx.restore();
      return;
    }

    var msg = s.pwFlash > 0 ? 'NOPE! TRY AGAIN!' : 'ENTER PASSWORD';
    G.text(ctx, msg, W / 2, 74, s.pwFlash > 0 ? '#ff5868' : '#80f8ff', { align: 'center', shadow: '#000' });

    // Input display box
    var boxW = 196, boxH = 22, boxX = Math.round((W - boxW) / 2), boxY = 85;
    ctx.fillStyle = s.pwFlash > 0 ? '#ff3848' : '#40ff90';
    ctx.fillRect(boxX - 2, boxY - 2, boxW + 4, boxH + 4);
    ctx.fillStyle = '#060c18';
    ctx.fillRect(boxX, boxY, boxW, boxH);

    var show = s.pw.toUpperCase() + (Math.floor(s.t * 4) % 2 === 0 ? '_' : '');
    G.text(ctx, show, W / 2, boxY + 6, '#fff', { align: 'center', scale: 2, shadow: '#000' });

    // Draw on-screen keyboard
    for (var ki = 0; ki < KEY_KEYS.length; ki++) {
      var k = KEY_KEYS[ki];
      var border = k.kind === 'go' ? '#40ff90' : k.kind === 'back' ? '#ff6868' : k.kind === 'clr' ? '#ffe840' : k.label === 'DEL' ? '#ff9840' : '#48b8d8';
      var fill = k.kind === 'go' ? '#104c2c' : k.kind === 'back' ? '#4c1420' : '#142444';
      ctx.fillStyle = border;
      ctx.fillRect(k.x, k.y, k.w, k.h);
      ctx.fillStyle = fill;
      ctx.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);
      G.text(ctx, k.label, k.x + k.w / 2, k.y + Math.floor((k.h - 7) / 2), '#fff', { align: 'center', shadow: '#000' });
    }

    G.text(ctx, 'TAP KEYS OR TYPE  ENTER=GO', W / 2, 229, '#80a8c0', { align: 'center' });
    ctx.restore();
  }

  // ---------- Sandbox Toolbar Drawing & Hit Testing ----------
  function barHeight(s) { return s.barOpen ? 40 : 19; }

  function subMetrics(count) {
    var gap = 1;
    var w = Math.floor((W - 4 - (count - 1) * gap) / count);
    return { w: w, gap: gap, x0: Math.round((W - (count * w + (count - 1) * gap)) / 2) };
  }

  function getSubItems(s) {
    if (s.tab === 'blk') return BLOCK_ITEMS;
    if (s.tab === 'spn') return MOB_ITEMS;
    if (s.tab === 'pwr') return PWR_ITEMS;
    if (s.tab === 'fx')  return FX_ITEMS;
    if (s.tab === 'clr') return CLR_ITEMS;
    return null; // 'mod' has custom toggle row
  }

  function modButtons(s) {
    var g = GRAVS[s.gravIdx];
    return [
      { id: 'theme',   lbl: THEMES[s.themeIdx].slice(0, 3).toUpperCase(), on: true, col: '#40f0ff' },
      { id: 'grav',    lbl: g.label, on: s.gravIdx !== 0, col: '#ffe840' },
      { id: 'size',    lbl: 'SZ' + (s.sizeIdx + 1), on: s.sizeIdx !== 1, col: '#ff48b8' },
      { id: 'wpn',     lbl: WEAPONS[s.wpnIdx].slice(0, 3).toUpperCase(), on: true, col: '#ff9820' },
      { id: 'god',     lbl: 'GOD', on: s.god, col: '#ffe840' },
      { id: 'boom',    lbl: 'XPL', on: s.autoBoom, col: '#ff4848' },
      { id: 'party',   lbl: 'DSC', on: s.party, col: '#ff48ff' },
      { id: 'magnet',  lbl: 'MAG', on: s.magnet, col: '#40f0ff' },
      { id: 'freeze',  lbl: 'FRZ', on: s.frozen, col: '#80d8ff' }
    ];
  }

  function handleBarTap(s, pt) {
    var bh = barHeight(s);
    if (pt.y > bh) return false;

    // Row 1: Tabs (6 tabs x 34px + toggle + exit)
    if (pt.y <= 19) {
      if (pt.x >= 237) {
        sfx('select');
        G.scenes.go('title');
        return true;
      }
      if (pt.x >= 216 && pt.x <= 235) {
        s.barOpen = !s.barOpen;
        sfx('select');
        return true;
      }
      var tw = 34, gap = 2, tx = 2;
      for (var i = 0; i < TABS.length; i++) {
        if (pt.x >= tx && pt.x <= tx + tw) {
          s.tab = TABS[i].id;
          s.barOpen = true;
          sfx('select');
          return true;
        }
        tx += tw + gap;
      }
      return true;
    }

    // Row 2: Sub-items (y 20..40)
    if (s.tab === 'mod') {
      var btns = modButtons(s);
      var bw = 27, bgap = 1, bx = 2;
      for (var mi = 0; mi < btns.length; mi++) {
        if (pt.x >= bx && pt.x <= bx + bw) {
          var b = btns[mi];
          if (b.id === 'theme') { s.themeIdx = (s.themeIdx + 1) % THEMES.length; s.spawnPop(W / 2, 62, THEMES[s.themeIdx].toUpperCase() + '!', '#40f0ff', '#fff'); }
          else if (b.id === 'grav') { s.gravIdx = (s.gravIdx + 1) % GRAVS.length; s.spawnPop(W / 2, 62, GRAVS[s.gravIdx].label, '#ffe840', '#fff'); }
          else if (b.id === 'size') {
            s.sizeIdx = (s.sizeIdx + 1) % SIZES.length;
            var sc = SIZES[s.sizeIdx];
            var nw = Math.round(12 * sc), nh = Math.round(15 * sc);
            s.p.y = s.p.y + s.p.h - nh;
            s.p.w = nw; s.p.h = nh;
            s.burst(s.p.x + s.p.w / 2, s.p.y + s.p.h / 2, 10, RAINBOW, 90, 90);
          }
          else if (b.id === 'wpn') { s.wpnIdx = (s.wpnIdx + 1) % WEAPONS.length; s.spawnPop(W / 2, 62, WEAPONS[s.wpnIdx].toUpperCase(), '#ff9820', '#ffe840'); }
          else if (b.id === 'god') s.god = !s.god;
          else if (b.id === 'boom') s.autoBoom = !s.autoBoom;
          else if (b.id === 'party') { s.party = !s.party; if (s.party) s.burst(W / 2, H / 2, 24, RAINBOW, 140, 60); }
          else if (b.id === 'magnet') s.magnet = !s.magnet;
          else if (b.id === 'freeze') s.frozen = !s.frozen;
          sfx('confirm');
          return true;
        }
        bx += bw + bgap;
      }
      return true;
    }

    var list = getSubItems(s);
    if (!list) return true;
    var m = subMetrics(list.length);
    var sx = m.x0;
    for (var j = 0; j < list.length; j++) {
      if (pt.x >= sx && pt.x <= sx + m.w) {
        var item = list[j];
        if (s.tab === 'blk') { s.blkIdx = j; sfx('select'); }
        else if (s.tab === 'spn') { s.mobIdx = j; sfx('select'); }
        else if (s.tab === 'pwr') { s.pwrIdx = j; sfx('select'); }
        else if (s.tab === 'fx')  { s.fxIdx = j; sfx('select'); }
        else if (s.tab === 'clr') {
          if (item.id === 'exit') { sfx('select'); G.scenes.go('title'); }
          else if (item.id === 'clrmob') { s.mobs = []; s.items = []; s.clones = []; s.flags = []; s.burst(W / 2, H / 2, 18, RAINBOW, 130, 80); sfx('boom'); }
          else if (item.id === 'save') {
            try { localStorage.setItem(SAVE_KEY, JSON.stringify({ grid: s.grid, themeIdx: s.themeIdx, flags: s.flags })); s.spawnPop(W / 2, 62, 'SAVED!', '#60f0ff', '#fff'); sfx('confirm'); }
            catch (e) { sfx('hurt'); }
          } else if (item.id === 'load') {
            try {
              var raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
              if (raw && Array.isArray(raw.grid) && raw.grid.length === ROWS) {
                s.grid = raw.grid;
                if (typeof raw.themeIdx === 'number') s.themeIdx = raw.themeIdx % THEMES.length;
                s.flags = Array.isArray(raw.flags) ? raw.flags : [];
                s.spawnPop(W / 2, 62, 'LOADED!', '#a888ff', '#fff');
                sfx('confirm');
              } else { sfx('hurt'); }
            } catch (e) { sfx('hurt'); }
          } else {
            buildPreset(s, item.id);
            sfx('confetti');
          }
        }
        return true;
      }
      sx += m.w + m.gap;
    }
    return true;
  }

  function applyWorldTool(s, pt, isDrag) {
    var bh = barHeight(s);
    if (pt.y <= bh) return;
    var tx = Math.floor(pt.x / T), ty = Math.floor(pt.y / T);
    if (s.tab === 'blk') {
      if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return;
      var key = tx + ',' + ty + ':' + s.blkIdx;
      if (isDrag && key === s.lastPaintKey) return;
      s.lastPaintKey = key;
      var b = BLOCK_ITEMS[s.blkIdx];
      s.grid[ty][tx] = b.tile;
      s.burst(tx * T + 8, ty * T + 8, 5, [b.col, '#fff'], 65, 130);
      sfx(b.tile === 0 ? 'select' : 'bump');
    } else if (s.tab === 'spn') {
      if (isDrag) return;
      s.spawnMob(MOB_ITEMS[s.mobIdx].id, pt.x, pt.y);
      sfx('stomp');
    } else if (s.tab === 'pwr') {
      var pid = PWR_ITEMS[s.pwrIdx].id;
      if (isDrag && pid !== 'coin') return;
      s.spawnItem(pid, pt.x, pt.y);
      if (pid === 'coin') sfx('coin');
      else if (pid !== 'clone' && pid !== 'flag') sfx('powerup_appear');
    } else if (s.tab === 'fx') {
      var fx = FX_ITEMS[s.fxIdx];
      if (isDrag && fx.id !== 'firewk' && fx.id !== 'confti') return;
      s.fireFX(fx.id, pt.x, pt.y);
    }
  }

  // ---------- Sandbox Update ----------
  function updatePlay(s, dt) {
    if (s.hitStop > 0) { s.hitStop -= dt; return; }
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 26);

    var grav = GRAVS[s.gravIdx].val;
    var p = s.p;
    if (p.slashT > 0) p.slashT -= dt;
    if (p.slashCd > 0) p.slashCd -= dt;
    if (p.fireCd > 0) p.fireCd -= dt;
    if (p.starT > 0) p.starT -= dt;
    if (p.invT > 0) p.invT -= dt;
    if (p.jetFx > 0) p.jetFx -= dt;
    if (p.pipeCd > 0) p.pipeCd -= dt;

    // Player controls
    var ax = G.input.axisX();
    var spd = (p.starT > 0 ? 155 : 112);
    if (ax !== 0) { p.vx = ax * spd; p.dir = ax; }
    else p.vx *= 0.72;

    if (grav === 0 || grav < 0) {
      if (G.input.down('up')) p.vy = grav < 0 ? -135 : -115;
      else if (G.input.down('down')) p.vy = grav < 0 ? 135 : 115;
      else if (grav === 0) p.vy *= 0.85;
    }

    if (G.input.pressed('jump')) {
      if (grav < 0) { p.vy = 210; sfx('jump'); }
      else { p.vy = -245; p.jetFx = 0.16; sfx('jump'); if (s.autoBoom) s.explode(p.x + p.w / 2, p.y + p.h, 30, false); }
    }
    if (G.input.pressed('sword') && p.slashCd <= 0) {
      p.slashT = 0.2; p.slashCd = 0.24; sfx('sword');
      var sx = p.dir > 0 ? p.x + p.w : p.x - 18;
      var sy = p.y - 2, sw = 18, sh = p.h + 4;
      for (var i = s.mobs.length - 1; i >= 0; i--) {
        var m = s.mobs[i];
        if (overlap(sx, sy, sw, sh, m.x, m.y, m.def.w, m.def.h)) {
          m.hp -= 2; m.flash = 0.2; m.vx = p.dir * 130; m.vy = -120;
          s.burst(m.x + m.def.w / 2, m.y + m.def.h / 2, 7, ['#ffe840', '#fff'], 90, 140);
          sfx('hit');
          if (m.hp <= 0) {
            s.spawnItem('coin', m.x + m.def.w / 2, m.y);
            s.mobs.splice(i, 1);
          }
        }
      }
      // Slash TNT!
      var stx = clamp(Math.floor((sx + sw / 2) / T), 0, COLS - 1);
      var sty = clamp(Math.floor((sy + sh / 2) / T), 0, ROWS - 1);
      if (s.grid[sty][stx] === 6) s.explode(stx * T + 8, sty * T + 8, 42, false);
    }
    if (G.input.pressed('power') && p.fireCd <= 0) {
      p.fireCd = 0.22;
      s.heroShoot();
      if (s.autoBoom) s.explode(p.x + p.w / 2 + p.dir * 18, p.y + p.h / 2, 28, false);
    }

    s.moveBody(p, dt, grav, 0);
    // Lava check (bounces hero sky-high in sandbox so it's silly and fun!)
    var ptx = clamp(Math.floor((p.x + p.w / 2) / T), 0, COLS - 1);
    var pty = clamp(Math.floor((p.y + p.h - 2) / T), 0, ROWS - 1);
    if (s.grid[pty][ptx] === 8) {
      p.vy = -270;
      s.burst(p.x + p.w / 2, p.y + p.h, 8, ['#ff5810', '#ffe840'], 90, 150);
      sfx('fire');
    }

    // Paired warp pipe teleport when pressing DOWN on a pipe tile!
    if (p.pipeCd <= 0 && (G.input.pressed('down') || G.input.down('down'))) {
      var feetR = Math.floor((p.y + p.h + 2) / T);
      var feetC = clamp(Math.floor((p.x + p.w / 2) / T), 0, COLS - 1);
      if (feetR >= 0 && feetR < ROWS && s.grid[feetR][feetC] === 9) {
        var pipes = getPipes(s);
        var src = null, dst = null;
        for (var pi = 0; pi < pipes.length; pi++) {
          if (pipes[pi].r === feetR && pipes[pi].c === feetC) { src = pipes[pi]; break; }
        }
        if (src) {
          for (var pj = 0; pj < pipes.length; pj++) {
            if (pipes[pj].pair === src.pair && (pipes[pj].r !== src.r || pipes[pj].c !== src.c)) {
              dst = pipes[pj]; break;
            }
          }
          p.pipeCd = 0.45;
          if (dst) {
            sfx('pipe');
            s.burst(src.c * T + 8, src.r * T + 4, 12, [src.color, '#fff'], 90, 100);
            p.x = dst.c * T + (T - p.w) / 2;
            p.y = dst.r * T - p.h;
            p.vx = 0; p.vy = -170;
            for (var pcl = 0; pcl < s.clones.length; pcl++) {
              s.clones[pcl].x = p.x; s.clones[pcl].y = p.y; s.clones[pcl].vy = -170;
            }
            s.burst(dst.c * T + 8, dst.r * T + 4, 14, [dst.color, '#ffe840', '#fff'], 110, 90);
            s.spawnPop(dst.c * T + 8, dst.r * T - 10, 'WARP!', dst.color, '#fff');
          } else {
            sfx('pipe'); sfx('confetti');
            s.burst(src.c * T + 8, src.r * T + 4, 18, RAINBOW, 130, 80);
            for (var sc = 0; sc < 4; sc++) s.spawnItem('coin', clamp(src.c * T + rnd(-12, 20), 8, W - 8), 46);
            p.y = 44; p.vy = -90;
            s.spawnPop(p.x + p.w / 2, 58, 'SKY WARP!', '#ffe840', '#40f0ff');
          }
        }
      }
    }

    // Party mode auto-confetti!
    if (s.party && Math.random() < dt * 4) {
      s.burst(rnd(16, W - 16), rnd(44, 140), 4, RAINBOW, 75, 45);
    }

    // Clones match the hero's exact movement, jump height, size, and gravity!
    for (var ci = 0; ci < s.clones.length; ci++) {
      var cl = s.clones[ci];
      cl.age += dt;
      cl.w = p.w; cl.h = p.h;
      if (ax !== 0) { cl.vx = ax * spd; cl.dir = ax; } else cl.vx *= 0.72;
      if (grav === 0 || grav < 0) {
        if (G.input.down('up')) cl.vy = grav < 0 ? -135 : -115;
        else if (G.input.down('down')) cl.vy = grav < 0 ? 135 : 115;
        else if (grav === 0) cl.vy *= 0.85;
      }
      if (G.input.pressed('jump')) {
        cl.vy = grav < 0 ? 210 : -245;
      }
      s.moveBody(cl, dt, grav, 0);
    }

    // Vortex swirls
    for (var vi = s.vortexes.length - 1; vi >= 0; vi--) {
      var vx = s.vortexes[vi];
      vx.life -= dt;
      if (Math.random() < 0.6) s.burst(vx.x + rnd(-10, 10), vx.y + rnd(-10, 10), 1, ['#a858ff', '#40f0ff'], 40, -10);
      s.mobs.forEach(function (mb) {
        var dx = vx.x - (mb.x + mb.def.w / 2), dy = vx.y - (mb.y + mb.def.h / 2);
        var d = Math.hypot(dx, dy) || 1;
        if (d < 90) { mb.vx += (-dy / d * 360 + dx / d * 240) * dt; mb.vy += (dx / d * 360 + dy / d * 240) * dt; }
      });
      s.items.forEach(function (it) {
        var dx = vx.x - it.x, dy = vx.y - it.y;
        var d = Math.hypot(dx, dy) || 1;
        if (d < 90) { it.vx += (-dy / d * 340 + dx / d * 240) * dt; it.vy += (dx / d * 340 + dy / d * 240) * dt; }
      });
      if (vx.life <= 0) s.vortexes.splice(vi, 1);
    }

    // Meteors!
    for (var mt = s.meteors.length - 1; mt >= 0; mt--) {
      var mtr = s.meteors[mt];
      mtr.x += mtr.vx * dt; mtr.y += mtr.vy * dt;
      if (Math.random() < 0.7) s.burst(mtr.x, mtr.y, 1, ['#ff6818', '#ffe840'], 25, -20);
      var mtx = Math.floor(mtr.x / T), mty = Math.floor(mtr.y / T);
      if (mtr.y > H - 6 || (mty >= 0 && mty < ROWS && mtx >= 0 && mtx < COLS && s.solidAt(mtx, mty))) {
        s.explode(mtr.x, mtr.y, 44, false);
        s.meteors.splice(mt, 1);
      }
    }

    // Autonomous AI Helper Squad (chases mobs, collects coins/power-ups, never breaks custom TNT)
    var hWant = (G.helpers && G.helpers.activeCount) ? G.helpers.activeCount() : 0;
    if (!s.helpers) s.helpers = [];
    while (s.helpers.length < hWant) {
      var hi0 = s.helpers.length;
      var shx = clamp(p.x + (hi0 % 2 === 0 ? -18 : 18) * (1 + Math.floor(hi0 / 2) * 0.5), 4, W - 16);
      var shy = Math.max(barHeight(s) + 4, p.y + (p.h || 15) - 15);
      if (s.solidAt(Math.floor(shx / T), Math.floor((shy + 14) / T)) || s.solidAt(Math.floor((shx + 11) / T), Math.floor((shy + 14) / T))) {
        shx = p.x;
        shy = Math.max(barHeight(s) + 4, p.y + (p.h || 15) - 15);
      }
      s.helpers.push({
        idx: hi0,
        isHelper: true,
        x: shx,
        y: shy,
        vx: 0, vy: 0, w: 12, h: 15, dir: p.dir,
        power: null, speedT: 0, starT: 0,
        wanderX: clamp(p.x + (Math.random() * 2 - 1) * 90, 12, W - 24),
        wanderT: 0.7 + hi0 * 0.5,
        hopT: 1.4 + hi0 * 0.45,
        onGround: false, slashT: 0, slashCd: 0, shotCd: 0.25 + hi0 * 0.14, jumpCd: 0, jetFx: 0, age: hi0 * 0.4
      });
    }
    if (s.helpers.length > hWant) s.helpers.length = hWant;
    // Gather unopened ? blocks (tile === 5) so helpers can bump them!
    var sbBlocks = [];
    for (var bry = 1; bry < ROWS - 1; bry++) {
      for (var brx = 0; brx < COLS; brx++) {
        if (s.grid[bry][brx] === 5 && !s.solidAt(brx, bry + 1)) {
          sbBlocks.push({ tx: brx, ty: bry, x: brx * T + 2, y: (bry + 1) * T + 2 });
        }
      }
    }
    for (var hi = 0; hi < s.helpers.length; hi++) {
      var hlp = s.helpers[hi];
      hlp.age += dt;
      if (hlp.slashT > 0) hlp.slashT -= dt;
      if (hlp.slashCd > 0) hlp.slashCd -= dt;
      if (hlp.shotCd > 0) hlp.shotCd -= dt;
      if (hlp.jumpCd > 0) hlp.jumpCd -= dt;
      if (hlp.jetFx > 0) hlp.jetFx -= dt;
      if (hlp.speedT > 0) hlp.speedT -= dt;
      if (hlp.starT > 0) hlp.starT -= dt;
      hlp.wanderT -= dt;
      hlp.hopT -= dt;
      if (hlp.wanderT <= 0) {
        hlp.wanderT = 1.4 + Math.random() * 1.9;
        hlp.wanderX = clamp(p.x + (Math.random() * 2 - 1) * 110, 12, W - 24);
      }

      var target = null, tKind = 'roam', bestD = Infinity;
      for (var ti = 0; ti < s.items.length; ti++) {
        var tit = s.items[ti];
        var td = Math.hypot(tit.x - hlp.x, tit.y - hlp.y) + (tit.id === 'coin' ? 24 : 0);
        if (td < bestD) { bestD = td; target = tit; tKind = 'item'; }
      }
      if (!target && sbBlocks.length > 0) {
        for (var sbi = 0; sbi < sbBlocks.length; sbi++) {
          var sbl = sbBlocks[sbi];
          var sbd = Math.hypot(sbl.x - hlp.x, sbl.y - hlp.y) + ((sbi % Math.max(1, hWant) === hi) ? 0 : 28);
          if (sbd < bestD) { bestD = sbd; target = sbl; tKind = 'block'; }
        }
      }
      if (!target || (tKind === 'item' && target.id === 'coin')) {
        for (var tm = 0; tm < s.mobs.length; tm++) {
          var tmb = s.mobs[tm];
          var md2 = Math.hypot(tmb.x - hlp.x, tmb.y - hlp.y);
          if (md2 < (target ? bestD - 10 : 190)) { bestD = md2; target = tmb; tKind = 'mob'; }
        }
      }
      var fSide = hi % 2 === 0 ? -1 : 1;
      var htx = target ? target.x : hlp.wanderX;
      var hty = target ? target.y : p.y;
      var hdx = htx - hlp.x, hdy = hty - hlp.y;
      hlp.dir = Math.abs(hdx) > 3 ? (hdx >= 0 ? 1 : -1) : p.dir;
      var hSpd = (tKind === 'roam' ? 114 : 148) * (hlp.speedT > 0 ? 1.3 : 1);
      hlp.vx += (clamp(hdx * 5.2, -hSpd, hSpd) - hlp.vx) * Math.min(1, dt * 10);
      if (grav === 0) {
        hlp.vy += (clamp(hdy * 4.5, -120, 120) - hlp.vy) * Math.min(1, dt * 10);
      } else {
        var sbUnderBlock = tKind === 'block' && target && Math.abs(hdx) < 12 && hlp.y > (target.ty + 1) * T - 2;
        var sbHop = tKind === 'roam' && hlp.onGround && hlp.hopT <= 0;
        var sbWall = hlp.hitWall && Math.abs(hdx) > 6;
        if (sbHop) hlp.hopT = 1.6 + Math.random() * 2.0;
        if ((sbUnderBlock || sbWall || hdy < -18 || sbHop) && hlp.onGround && hlp.jumpCd <= 0) {
          hlp.vy = grav < 0 ? 200 : (sbHop ? -205 : -290); hlp.onGround = false; hlp.jumpCd = 0.22;
        }
        // Only engage jetpack when target is genuinely high up (so helpers don't bob mid-air before jumping)
        if ((sbUnderBlock || sbWall || hdy < -38) && hlp.vy > -140) {
          hlp.vy -= (Math.abs(grav) + 340) * dt; hlp.jetFx = 0.16;
        }
      }
      var preVx = hlp.vx;
      s.moveBody(hlp, dt, grav, 0);
      hlp.hitWall = Math.abs(preVx) > 20 && Math.abs(hlp.vx) < 2;
      hlp.x = clamp(hlp.x, 2, W - hlp.w - 2);
      if (hlp.y > H + 12 || hlp.y < barHeight(s) - 24) {
        hlp.x = clamp(p.x + fSide * 18, 4, W - 16);
        hlp.y = Math.max(barHeight(s) + 4, p.y - 8);
        hlp.vy = 0; hlp.jetFx = 0.35;
      }
      // Helper slashes & shoots mobs (no custom TNT destruction)
      if (tKind === 'mob' && target) {
        var edx = (target.x + target.def.w / 2) - (hlp.x + hlp.w / 2);
        var edy = (target.y + target.def.h / 2) - (hlp.y + hlp.h / 2);
        if (hlp.slashCd <= 0 && Math.abs(edx) < 28 && Math.abs(edy) < 22) {
          hlp.slashT = 0.18; hlp.slashCd = 0.34;
          target.hp -= (hlp.starT > 0 ? 5 : 2); target.flash = 0.2; target.vy = -100;
          sfx('sword');
          s.burst(target.x + target.def.w / 2, target.y + target.def.h / 2, 6, [G.helpers.colors[hi % 4], '#fff'], 90, 120);
          var rmIdx = s.mobs.indexOf(target);
          if (target.hp <= 0 && rmIdx >= 0) {
            s.spawnItem('coin', target.x + target.def.w / 2, target.y);
            s.mobs.splice(rmIdx, 1);
          }
        } else if (hlp.shotCd <= 0 && Math.abs(edx) < 165 && Math.abs(edy) < 42) {
          hlp.shotCd = 0.65 + (hi % 2) * 0.12;
          var hw = hlp.power || WEAPONS[s.wpnIdx] || 'fire';
          var hk = hw === 'megaflower' ? 'mega' : hw === 'iceflower' ? 'ice' : hw;
          s.shots.push({
            x: hlp.x + hlp.w / 2 + hlp.dir * 6,
            y: hlp.y + hlp.h / 2,
            vx: hlp.dir * (hk === 'laser' ? 270 : 185),
            vy: hk === 'fire' ? -55 : 0,
            kind: hk, bounce: hk === 'fire', life: 1.5, fromHelper: true
          });
        }
      }
    }

    // Player shots
    for (var si = s.shots.length - 1; si >= 0; si--) {
      var sh = s.shots[si];
      sh.life -= dt;
      if (sh.bounce) sh.vy += 420 * dt;
      sh.x += sh.vx * dt; sh.y += sh.vy * dt;
      var stx2 = Math.floor(sh.x / T), sty2 = Math.floor(sh.y / T);
      if (stx2 >= 0 && stx2 < COLS && sty2 >= 0 && sty2 < ROWS && s.solidAt(stx2, sty2)) {
        if (s.grid[sty2][stx2] === 6 && !sh.fromHelper) {
          s.explode(stx2 * T + 8, sty2 * T + 8, 42, false);
          s.shots.splice(si, 1); continue;
        }
        if (sh.bounce) { sh.vy = -170; sh.y = sty2 * T - 2; }
        else { s.burst(sh.x, sh.y, 5, [sh.kind === 'mega' ? pick(RAINBOW) : '#40f0ff'], 80, 60); s.shots.splice(si, 1); continue; }
      }
      var hitMob = false;
      for (var mi = s.mobs.length - 1; mi >= 0; mi--) {
        var mb2 = s.mobs[mi];
        if (overlap(sh.x - 4, sh.y - 4, 8, 8, mb2.x, mb2.y, mb2.def.w, mb2.def.h)) {
          mb2.hp -= sh.kind === 'mega' ? 3 : 2;
          mb2.flash = 0.2;
          mb2.vy = -110;
          if (s.autoBoom) s.explode(sh.x, sh.y, 26, false);
          else s.burst(sh.x, sh.y, 8, [sh.kind === 'ice' ? '#80f8ff' : sh.kind === 'mega' ? pick(RAINBOW) : '#ff9820'], 100, 120);
          sfx('hit');
          if (mb2.hp <= 0) {
            s.spawnItem('coin', mb2.x + mb2.def.w / 2, mb2.y);
            s.mobs.splice(mi, 1);
          }
          hitMob = true; break;
        }
      }
      if (hitMob || sh.life <= 0 || sh.x < -12 || sh.x > W + 12 || sh.y > H + 12) s.shots.splice(si, 1);
    }

    // Mobs
    if (!s.frozen) {
      for (var k = s.mobs.length - 1; k >= 0; k--) {
        var mob = s.mobs[k];
        mob.age += dt;
        if (mob.flash > 0) mob.flash -= dt;
        var mv = { x: mob.x, y: mob.y, w: mob.def.w, h: mob.def.h, vx: mob.vx, vy: mob.vy, onGround: false };
        if (mob.def.rock) {
          if (mob.homeY == null) mob.homeY = Math.max(barHeight(s) + 4, Math.min(mob.y, 96));
          if (!mob.rState) mob.rState = 'wait';
          mob.lookDx = (p.x + p.w / 2) - (mob.x + mob.def.w / 2);
          var nearP = Math.abs(mob.lookDx) < 44 && (p.y + p.h) > mob.y;
          if (mob.rState === 'wait') {
            mv.y = mob.homeY + Math.sin(mob.age * 2.5) * 1.5;
            mv.vx = 0; mv.vy = 0;
            if (nearP) { mob.rState = 'warn'; mob.rTimer = 0.28; mv.y = mob.homeY; }
          } else if (mob.rState === 'warn') {
            mv.vx = 0; mv.vy = 0; mob.rTimer -= dt;
            if (mob.rTimer <= 0) { mob.rState = 'drop'; mv.vy = 110; }
          } else if (mob.rState === 'drop') {
            mv.vx = 0;
            s.moveBody(mv, dt, 980, 0);
            if (mv.onGround) {
              mob.rState = 'slam'; mob.rTimer = 0.55;
              s.shake = Math.max(s.shake, 3);
              s.burst(mv.x + mv.w / 2, mv.y + mv.h, 8, ['#a4aec4', '#788296'], 95, 160);
              sfx('bump');
            }
          } else if (mob.rState === 'slam') {
            mv.vx = 0; mv.vy = 0; mob.rTimer -= dt;
            if (mob.rTimer <= 0) mob.rState = 'rise';
          } else if (mob.rState === 'rise') {
            mv.vx = 0; mv.vy = 0; mv.y -= 52 * dt;
            if (mv.y <= mob.homeY) { mv.y = mob.homeY; mob.rState = 'wait'; }
          }
        } else if (mob.def.fly) {
          mv.x += mv.vx * dt;
          if (mv.x < 2 || mv.x + mv.w > W - 2) mv.vx = -mv.vx;
          mv.y += Math.sin(mob.age * 4) * 32 * dt;
        } else {
          s.moveBody(mv, dt, grav, 1);
          if (Math.abs(mv.vx) < 8) mv.vx = (Math.random() < 0.5 ? -1 : 1) * mob.def.spd;
          if (mob.def.boss && mv.onGround && Math.random() < dt * 0.9) mv.vy = -210;
        }
        mob.x = mv.x; mob.y = mv.y; mob.vx = mv.vx; mob.vy = mv.vy;
        mob.dir = mob.vx >= 0 ? 1 : -1;

        // Hero, clone, or helper stomp / god-mode smash!
        var bodiesM = [p].concat(s.clones, s.helpers || []);
        for (var bm = 0; bm < bodiesM.length; bm++) {
          var mbBody = bodiesM[bm];
          var mw = mbBody.w || p.w, mh = mbBody.h || p.h;
          if (overlap(mbBody.x, mbBody.y, mw, mh, mob.x, mob.y, mob.def.w, mob.def.h)) {
            if (s.god || p.starT > 0 || (mbBody.vy > 20 && mbBody.y + mh < mob.y + mob.def.h * 0.65)) {
              mob.hp -= (s.god || p.starT > 0) ? 5 : 2;
              mob.flash = 0.25;
              mbBody.vy = -210;
              sfx('stomp');
              s.burst(mob.x + mob.def.w / 2, mob.y + mob.def.h / 2, 8, [mob.def.col, '#ffe840'], 90, 150);
              if (mob.hp <= 0) { s.spawnItem('coin', mob.x + mob.def.w / 2, mob.y); s.mobs.splice(k, 1); }
              break;
            }
          }
        }
      }
    }

    // Items & coins (hero, clones, or helpers can grab them for you!)
    var allBodies = [p].concat(s.clones, s.helpers || []);
    for (var ii = s.items.length - 1; ii >= 0; ii--) {
      var it = s.items[ii];
      it.age += dt;
      if (s.magnet) {
        var bestD = 120, bestDx = 0, bestDy = 0, found = false;
        for (var mg = 0; mg < allBodies.length; mg++) {
          var mb = allBodies[mg];
          var mdx = (mb.x + (mb.w || p.w) / 2) - (it.x + it.w / 2);
          var mdy = (mb.y + (mb.h || p.h) / 2) - (it.y + it.h / 2);
          var md = Math.hypot(mdx, mdy) || 1;
          if (md < bestD) { bestD = md; bestDx = mdx; bestDy = mdy; found = true; }
        }
        if (found) { it.x += bestDx / bestD * 190 * dt; it.y += bestDy / bestD * 190 * dt; }
      }
      if (it.id === 'coin') {
        it.vy *= 0.92;
        it.y += (it.vy + Math.sin(it.age * 5 + it.phase) * 14) * dt;
        it.y = clamp(it.y, 40, H - 18);
      } else {
        s.moveBody(it, dt, grav * 0.7, 0.95);
      }
      var collector = null;
      for (var bi = 0; bi < allBodies.length; bi++) {
        var bd = allBodies[bi];
        if (overlap(bd.x, bd.y, bd.w || p.w, bd.h || p.h, it.x, it.y, it.w, it.h)) {
          collector = bd;
          break;
        }
      }
      if (collector) {
        if (it.id === 'coin') {
          s.coins++;
          sfx('coin');
          s.burst(it.x + 5, it.y + 6, 5, ['#ffe840', '#fff'], 60, 80);
        } else {
          sfx(it.id === 'megaflower' ? 'confetti' : 'powerup');
          if (it.id === 'fire') { s.wpnIdx = 0; if (collector.isHelper) collector.power = 'fire'; }
          else if (it.id === 'megaflower') { s.wpnIdx = 1; if (collector.isHelper) collector.power = 'megaflower'; }
          else if (it.id === 'iceflower') { s.wpnIdx = 2; if (collector.isHelper) collector.power = 'iceflower'; }
          else if (it.id === 'laser') { s.wpnIdx = 3; if (collector.isHelper) collector.power = 'laser'; }
          else if (it.id === 'starmush') {
            p.starT = 8;
            for (var sc = 0; sc < s.clones.length; sc++) s.clones[sc].starT = 8;
            if (s.helpers) for (var sh = 0; sh < s.helpers.length; sh++) s.helpers[sh].starT = 8;
          }
          else if (it.id === 'speedmush') {
            if (collector.isHelper) collector.speedT = 10;
            s.spawnPop(collector.x, collector.y - 6, 'ZOOM!', '#ffe840', '#fff');
          }
          else if (it.id === 'oneup') s.spawnPop(collector.x, collector.y - 6, '1UP!', '#ff4848', '#fff');
          s.burst(it.x + 7, it.y + 7, 12, [it.col, '#fff'], 100, 100);
        }
        s.items.splice(ii, 1);
      }
    }

    // Friendly Verity companion orb in Mod Sandbox (controlled by Title Screen ON/OFF toggle!)
    if (G.verity && G.verity.enabled) {
      if (!s.verity || !s.verity.active) {
        s.verity = {
          active: true, age: 0, talkText: '', talkT: 0, happyT: 0, waveT: 0.35,
          idleTimer: 6.5, orbs: []
        };
        G.verity.say(s.verity, 'greet', { force: true, duration: 2.5, quiet: true });
      }
      var vst = s.verity;
      vst.age += dt;
      if (vst.talkT > 0) vst.talkT -= dt;
      if (vst.happyT > 0) vst.happyT -= dt;
      if (vst.waveT > 0) vst.waveT -= dt;
      var vbodies = [p].concat(s.clones);
      while (vst.orbs.length < vbodies.length) {
        var vtb = vbodies[vst.orbs.length] || p;
        vst.orbs.push({ x: vtb.x + vtb.w + 8, y: vtb.y - 4 });
      }
      if (vst.orbs.length > vbodies.length) vst.orbs.length = vbodies.length;
      for (var vi = 0; vi < vbodies.length; vi++) {
        var vb = vbodies[vi];
        var vbw = vb.w || p.w;
        var vorb = vst.orbs[vi];
        var vdir = (vb.dir || p.dir || 1) >= 0 ? -1 : 1;
        var vtx = vb.x + vbw / 2 + vdir * (vbw * 0.5 + 11);
        var vty = vb.y + 2 + Math.sin(vst.age * 3.8 + vi * 1.4) * 3;
        var vk = Math.min(1, dt * 7.5);
        vorb.x += (vtx - vorb.x) * vk;
        vorb.y += (vty - vorb.y) * vk;
        for (var vci = 0; vci < s.items.length; vci++) {
          var vit = s.items[vci];
          if (vit.id !== 'coin') continue;
          var vdx = (vb.x + vbw / 2) - (vit.x + vit.w / 2);
          var vdy = (vb.y + (vb.h || p.h) / 2) - (vit.y + vit.h / 2);
          var vd = Math.hypot(vdx, vdy);
          if (vd > 2 && vd < 46) { vit.x += (vdx / vd) * 105 * dt; vit.y += (vdy / vd) * 105 * dt; }
        }
      }
      vst.idleTimer -= dt;
      if (vst.idleTimer <= 0 && vst.talkT <= 0) {
        G.verity.say(vst, 'idle', { duration: 2.2, quiet: true });
        vst.idleTimer = 7.0 + Math.random() * 3.0;
      }
    } else if (s.verity) {
      s.verity.active = false;
    }

    // Goal Flags! Touching raises the pennant & launches a celebration without ending the sandbox!
    for (var fi = 0; fi < s.flags.length; fi++) {
      var fl = s.flags[fi];
      if (fl.cd > 0) fl.cd -= dt;
      if (fl.celeb > 0) {
        fl.celeb -= dt;
        fl.raise = Math.min(1, fl.raise + dt * 1.4);
        if (Math.random() < dt * 14) {
          s.burst(fl.x + rnd(-18, 22), fl.baseY - fl.h + rnd(-14, 18), 2, RAINBOW, 95, 70);
        }
      }
      if (fl.cd <= 0) {
        var hitFlag = overlap(p.x, p.y, p.w, p.h, fl.x - 5, fl.baseY - fl.h, 12, fl.h);
        if (!hitFlag) {
          for (var cfi = 0; cfi < s.clones.length; cfi++) {
            var clf = s.clones[cfi];
            if (overlap(clf.x, clf.y, clf.w || p.w, clf.h || p.h, fl.x - 5, fl.baseY - fl.h, 12, fl.h)) { hitFlag = true; break; }
          }
        }
        if (hitFlag) {
          fl.cd = 2.6;
          fl.celeb = 1.6;
          fl.raise = 0.08;
          s.shake = Math.max(s.shake, 4);
          sfx('confetti');
          sfx('ring');
          sfx('oneup');
          s.spawnRing(fl.x, fl.baseY - fl.h, 48, '#ffe840');
          s.spawnRing(fl.x, fl.baseY - fl.h / 2, 34, FLAG_STYLES[fl.style].col);
          s.burst(fl.x + 8, fl.baseY - fl.h + 10, 32, RAINBOW, 150, 95);
          s.spawnPop(W / 2, 66, 'GOAL! YOU WIN!', '#ffe840', '#ff48b8');
        }
      }
    }

    // Particles, rings, bolts, popups
    for (var pi = s.parts.length - 1; pi >= 0; pi--) {
      var pt = s.parts[pi];
      pt.life -= dt;
      pt.vy += pt.g * dt;
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.life <= 0) s.parts.splice(pi, 1);
    }
    for (var ri = s.rings.length - 1; ri >= 0; ri--) {
      var rg = s.rings[ri];
      rg.life -= dt;
      rg.r = rg.maxR * (1 - rg.life / rg.maxLife);
      if (rg.life <= 0) s.rings.splice(ri, 1);
    }
    for (var bi = s.bolts.length - 1; bi >= 0; bi--) {
      s.bolts[bi].life -= dt;
      if (s.bolts[bi].life <= 0) s.bolts.splice(bi, 1);
    }
    for (var po = s.pops.length - 1; po >= 0; po--) {
      var pop = s.pops[po];
      pop.life -= dt; pop.y += pop.vy * dt;
      if (pop.life <= 0) s.pops.splice(po, 1);
    }
  }

  // ---------- Sandbox Drawing ----------
  function drawSky(s, ctx) {
    var th = THEMES[s.themeIdx];
    if (th === 'neon' || (s.party && th === 'disco')) {
      var ng = ctx.createLinearGradient(0, 0, 0, H);
      ng.addColorStop(0, '#100428'); ng.addColorStop(0.6, '#380e68'); ng.addColorStop(1, '#c82078');
      ctx.fillStyle = ng; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(80, 240, 255, 0.14)';
      for (var gx = 0; gx < W; gx += 16) ctx.fillRect(gx, 0, 1, H);
      for (var gy = 0; gy < H; gy += 16) ctx.fillRect(0, gy, W, 1);
    } else if (th === 'disco' || s.party) {
      var dc = RAINBOW[Math.floor(s.t * 6) % RAINBOW.length];
      var dg = ctx.createLinearGradient(0, 0, 0, H);
      dg.addColorStop(0, '#180838'); dg.addColorStop(1, dc);
      ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);
    } else if (th === 'space') {
      ctx.fillStyle = '#080c24'; ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < 36; i++) {
        ctx.fillStyle = i % 3 ? '#fff' : '#80e8ff';
        ctx.fillRect((i * 53 + 7) % W, (i * 29 + 41) % H, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
      }
    } else if (th === 'volcano') {
      var vg = ctx.createLinearGradient(0, 0, 0, H);
      vg.addColorStop(0, '#280608'); vg.addColorStop(1, '#9c2810');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    } else if (th === 'ocean') {
      var og = ctx.createLinearGradient(0, 0, 0, H);
      og.addColorStop(0, '#083878'); og.addColorStop(1, '#20a8d8');
      ctx.fillStyle = og; ctx.fillRect(0, 0, W, H);
    } else if (th === 'venus') {
      var veg = ctx.createLinearGradient(0, 0, 0, H);
      veg.addColorStop(0, '#683410'); veg.addColorStop(1, '#f0a830');
      ctx.fillStyle = veg; ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#5c94fc'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      for (var c = 0; c < 3; c++) {
        var cx = ((c * 98 + s.t * 10) % (W + 50)) - 30;
        ctx.fillRect(Math.round(cx), 58 + c * 18, 28, 8);
        ctx.fillRect(Math.round(cx) + 6, 53 + c * 18, 16, 6);
      }
    }
  }

  function drawTile(s, ctx, tile, x, y, pipeCol) {
    if (tile === 1) {
      if (!G.sprites.draw(ctx, 'tile.ground.top', x, y)) { ctx.fillStyle = '#c86c2c'; ctx.fillRect(x, y, T, T); ctx.fillStyle = '#38b838'; ctx.fillRect(x, y, T, 4); }
    } else if (tile === 2) {
      if (!G.sprites.draw(ctx, 'tile.brick', x, y)) { ctx.fillStyle = '#b84c1c'; ctx.fillRect(x, y, T, T); }
    } else if (tile === 3) {
      var rc = RAINBOW[(Math.floor(s.t * 5) + (x + y) / 16) % RAINBOW.length | 0];
      ctx.fillStyle = '#000'; ctx.fillRect(x, y, T, T);
      ctx.fillStyle = rc; ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x + 2, y + 2, T - 4, 3);
    } else if (tile === 4) {
      ctx.fillStyle = '#000'; ctx.fillRect(x, y, T, T);
      ctx.fillStyle = '#18a858'; ctx.fillRect(x + 1, y + 4, T - 2, T - 5);
      ctx.fillStyle = '#40ff90'; ctx.fillRect(x + 1, y + 1, T - 2, 5);
      ctx.fillStyle = '#ffe840';
      ctx.fillRect(x + 7, y + 7, 2, 2);
      ctx.fillRect(x + 5, y + 9, 2, 2); ctx.fillRect(x + 9, y + 9, 2, 2);
      ctx.fillRect(x + 4, y + 11, 2, 2); ctx.fillRect(x + 10, y + 11, 2, 2);
    } else if (tile === 5) {
      if (!G.sprites.draw(ctx, 'tile.question', x, y, { frame: Math.floor(s.t * 4) % 2 })) {
        ctx.fillStyle = '#f8b800'; ctx.fillRect(x, y, T, T);
        G.text(ctx, '?', x + 5, y + 4, '#603000');
      }
    } else if (tile === 6) {
      ctx.fillStyle = '#000'; ctx.fillRect(x, y, T, T);
      ctx.fillStyle = '#e02818'; ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
      ctx.fillStyle = '#fcfcfc'; ctx.fillRect(x + 1, y + 5, T - 2, 6);
      ctx.fillStyle = '#000';
      ctx.fillRect(x + 2, y + 6, 4, 1); ctx.fillRect(x + 3, y + 7, 2, 3);
      ctx.fillRect(x + 7, y + 6, 1, 4); ctx.fillRect(x + 8, y + 7, 1, 1); ctx.fillRect(x + 9, y + 6, 1, 4);
      ctx.fillRect(x + 11, y + 6, 3, 1); ctx.fillRect(x + 12, y + 7, 1, 3);
    } else if (tile === 7) {
      ctx.fillStyle = '#1868a8'; ctx.fillRect(x, y, T, T);
      ctx.fillStyle = '#60e8ff'; ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
      ctx.fillStyle = '#fcfcfc'; ctx.fillRect(x + 2, y + 2, 6, 2); ctx.fillRect(x + 3, y + 5, 3, 2);
    } else if (tile === 8) {
      ctx.fillStyle = Math.floor(s.t * 6 + x) % 2 === 0 ? '#ff4810' : '#ff8818';
      ctx.fillRect(x, y, T, T);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(x + 2, y + 1, 6, 2); ctx.fillRect(x + 10, y + 3, 4, 2);
    } else if (tile === 9) {
      var pc = pipeCol || '#38d848';
      // Pipe body
      ctx.fillStyle = '#000'; ctx.fillRect(x + 2, y + 6, T - 4, T - 6);
      ctx.fillStyle = pc; ctx.fillRect(x + 3, y + 7, T - 6, T - 7);
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x + 4, y + 7, 3, T - 7);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + T - 5, y + 7, 2, T - 7);
      // Pipe lip / rim
      ctx.fillStyle = '#000'; ctx.fillRect(x, y, T, 7);
      ctx.fillStyle = pc; ctx.fillRect(x + 1, y + 1, T - 2, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x + 2, y + 1, 4, 5);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + T - 3, y + 1, 2, 5);
    }
  }

  function drawToolbar(s, ctx) {
    ctx.fillStyle = 'rgba(8, 12, 28, 0.92)';
    ctx.fillRect(0, 0, W, 19);
    ctx.fillStyle = '#40f0ff';
    ctx.fillRect(0, 19, W, 1);

    var tw = 34, gap = 2, tx = 2;
    for (var i = 0; i < TABS.length; i++) {
      var tab = TABS[i];
      var on = s.tab === tab.id && s.barOpen;
      ctx.fillStyle = on ? tab.col : '#384868';
      ctx.fillRect(tx, 2, tw, 15);
      ctx.fillStyle = on ? '#181038' : '#101830';
      ctx.fillRect(tx + 1, 3, tw - 2, 13);
      G.text(ctx, tab.label, tx + tw / 2, 6, on ? '#fff' : tab.col, { align: 'center', shadow: '#000' });
      tx += tw + gap;
    }
    // Collapse toggle & exit X
    ctx.fillStyle = '#506088'; ctx.fillRect(216, 2, 19, 15);
    ctx.fillStyle = '#141c38'; ctx.fillRect(217, 3, 17, 13);
    G.text(ctx, s.barOpen ? '-' : '+', 225, 6, '#ffe840', { align: 'center' });

    ctx.fillStyle = '#ff4858'; ctx.fillRect(237, 2, 17, 15);
    ctx.fillStyle = '#48101c'; ctx.fillRect(238, 3, 15, 13);
    G.text(ctx, 'X', 246, 6, '#fff', { align: 'center' });

    if (!s.barOpen) return;

    ctx.fillStyle = 'rgba(10, 14, 34, 0.88)';
    ctx.fillRect(0, 20, W, 20);
    ctx.fillStyle = '#283860';
    ctx.fillRect(0, 39, W, 1);

    if (s.tab === 'mod') {
      var btns = modButtons(s);
      var bw = 27, bgap = 1, bx = 2;
      for (var mi = 0; mi < btns.length; mi++) {
        var b = btns[mi];
        ctx.fillStyle = b.on ? b.col : '#384868';
        ctx.fillRect(bx, 22, bw, 15);
        ctx.fillStyle = b.on ? '#281858' : '#101628';
        ctx.fillRect(bx + 1, 23, bw - 2, 13);
        G.text(ctx, b.lbl, bx + bw / 2, 26, b.on ? '#fff' : '#8090b0', { align: 'center' });
        bx += bw + bgap;
      }
      return;
    }

    var list = getSubItems(s);
    if (!list) return;
    var activeIdx = s.tab === 'blk' ? s.blkIdx : s.tab === 'spn' ? s.mobIdx : s.tab === 'pwr' ? s.pwrIdx : s.tab === 'fx' ? s.fxIdx : -1;
    var m = subMetrics(list.length);
    var sx = m.x0;
    for (var j = 0; j < list.length; j++) {
      var it = list[j];
      var act = j === activeIdx;
      ctx.fillStyle = act ? '#ffe840' : it.col;
      ctx.fillRect(sx, 22, m.w, 15);
      ctx.fillStyle = act ? '#382068' : '#101830';
      ctx.fillRect(sx + 1, 23, m.w - 2, 13);
      G.text(ctx, it.label, sx + m.w / 2, 26, act ? '#ffe840' : '#fff', { align: 'center' });
      sx += m.w + m.gap;
    }
  }

  function drawPlay(s, ctx) {
    ctx.save();
    if (s.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * s.shake), Math.round((Math.random() - 0.5) * s.shake));
    drawSky(s, ctx);

    // Draw grid blocks (with colored pipe pairing!)
    var pipeList = getPipes(s);
    var pipeMap = {};
    for (var pm = 0; pm < pipeList.length; pm++) pipeMap[pipeList[pm].r + ',' + pipeList[pm].c] = pipeList[pm];
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var tv = s.grid[r][c];
        if (tv) {
          var pinfo = tv === 9 ? pipeMap[r + ',' + c] : null;
          drawTile(s, ctx, tv, c * T, r * T, pinfo ? pinfo.color : null);
        }
      }
    }
    // Bobbing 'v' indicator when standing on a warp pipe!
    var fr = Math.floor((s.p.y + s.p.h + 2) / T);
    var fc = clamp(Math.floor((s.p.x + s.p.w / 2) / T), 0, COLS - 1);
    if (fr >= 0 && fr < ROWS && s.grid[fr][fc] === 9) {
      var hp = pipeMap[fr + ',' + fc];
      var hy = fr * T - 24 + Math.round(Math.sin(s.t * 9) * 2);
      G.text(ctx, 'v', fc * T + 8, hy, hp ? hp.color : '#ffe840', { align: 'center', shadow: '#000' });
    }

    // Draw custom Goal Flags!
    s.flags.forEach(function (fl) {
      var topY = fl.baseY - fl.h;
      var st = FLAG_STYLES[fl.style] || FLAG_STYLES[0];
      // Base pedestal block
      ctx.fillStyle = '#000'; ctx.fillRect(fl.x - 6, fl.baseY - 6, 14, 6);
      ctx.fillStyle = '#b85c18'; ctx.fillRect(fl.x - 5, fl.baseY - 5, 12, 4);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(fl.x - 5, fl.baseY - 5, 12, 1);
      // Pole with shiny highlight
      ctx.fillStyle = '#000'; ctx.fillRect(fl.x - 1, topY, 4, fl.h - 5);
      ctx.fillStyle = '#e8f0ff'; ctx.fillRect(fl.x, topY + 1, 1, fl.h - 6);
      ctx.fillStyle = '#ffe840'; ctx.fillRect(fl.x + 1, topY + 1, 1, fl.h - 6);
      // Glowing golden ball finial on top
      var pulse = Math.floor(s.t * 8) % 2 === 0;
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(fl.x + 1, topY - 1, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pulse ? '#ffe840' : '#fcfcfc'; ctx.beginPath(); ctx.arc(fl.x + 1, topY - 1, 3.2, 0, Math.PI * 2); ctx.fill();
      // Animated waving pennant!
      var flagY = Math.round(topY + 4 + (1 - fl.raise) * (fl.h - 26));
      var fw = 22, fh = 14;
      for (var px = 0; px < fw; px++) {
        var wave = Math.round(Math.sin(s.t * 10 - px * 0.45) * 1.4);
        var sliceH = Math.max(2, Math.round(fh - (st.id === 'star' || st.id === 'neon' ? px * 0.25 : 0)));
        var sy = flagY + wave + Math.floor((fh - sliceH) / 2);
        var col = st.col;
        if (st.id === 'rainbow') {
          col = RAINBOW[(Math.floor(s.t * 7) + Math.floor(px / 3)) % RAINBOW.length];
        } else if (st.id === 'checker') {
          col = ((Math.floor(px / 4) + 0) % 2 === 0) ? '#fcfcfc' : '#181820';
          ctx.fillStyle = '#000'; ctx.fillRect(fl.x + 3 + px, sy - 1, 1, sliceH + 2);
          ctx.fillStyle = col; ctx.fillRect(fl.x + 3 + px, sy, 1, Math.floor(sliceH / 2));
          ctx.fillStyle = col === '#fcfcfc' ? '#181820' : '#fcfcfc';
          ctx.fillRect(fl.x + 3 + px, sy + Math.floor(sliceH / 2), 1, Math.ceil(sliceH / 2));
          continue;
        } else if (st.id === 'neon') {
          col = px < 11 ? '#40f0ff' : '#ff38c8';
        }
        ctx.fillStyle = '#000'; ctx.fillRect(fl.x + 3 + px, sy - 1, 1, sliceH + 2);
        ctx.fillStyle = col; ctx.fillRect(fl.x + 3 + px, sy, 1, sliceH);
      }
      // Emblem on pennant (star or crown!)
      var wy = flagY + Math.round(Math.sin(s.t * 10 - 3) * 1.4);
      if (st.id === 'star') {
        ctx.fillStyle = '#ffe840';
        ctx.fillRect(fl.x + 9, wy + 4, 3, 5);
        ctx.fillRect(fl.x + 7, wy + 5, 7, 2);
      } else if (st.id === 'crown') {
        ctx.fillStyle = '#ffe840';
        ctx.fillRect(fl.x + 7, wy + 6, 8, 4);
        ctx.fillRect(fl.x + 7, wy + 3, 2, 3);
        ctx.fillRect(fl.x + 10, wy + 3, 2, 3);
        ctx.fillRect(fl.x + 13, wy + 3, 2, 3);
      }
    });

    // Vortex swirls
    s.vortexes.forEach(function (vx) {
      for (var ri = 0; ri < 3; ri++) {
        ctx.strokeStyle = RAINBOW[(Math.floor(s.t * 10) + ri) % RAINBOW.length];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(vx.x, vx.y, 10 + ri * 9, s.t * 8 + ri, s.t * 8 + ri + 4.2);
        ctx.stroke();
      }
    });

    // Items
    s.items.forEach(function (it) {
      var fr = G.sprites.frameAt(it.spr, it.age, 8);
      if (!G.sprites.draw(ctx, it.spr, Math.round(it.x), Math.round(it.y), { frame: fr })) {
        ctx.fillStyle = it.col; ctx.fillRect(Math.round(it.x), Math.round(it.y), it.w, it.h);
      }
    });

    // Mobs
    s.mobs.forEach(function (mb) {
      if (mb.def.rock && G.drawRock) {
        G.drawRock(ctx, mb.x, mb.y, mb.def.w, mb.def.h, mb.rState || 'wait', mb.age, mb.lookDx || 0);
      } else if (mb.flash > 0 && Math.floor(s.t * 30) % 2 === 0) {
        ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(mb.x), Math.round(mb.y), mb.def.w, mb.def.h);
      } else {
        var fr = G.sprites.frameAt(mb.def.spr, mb.age, 6);
        var ok = G.sprites.draw(ctx, mb.def.spr, Math.round(mb.x), Math.round(mb.y), { flipX: mb.dir < 0, frame: fr });
        if (!ok) { ctx.fillStyle = mb.def.col; ctx.fillRect(Math.round(mb.x), Math.round(mb.y), mb.def.w, mb.def.h); }
        if (G.christmas && G.christmas.enabled) {
          G.christmas.drawSantaHat(ctx, mb.x + mb.def.w / 2, mb.y + 1, { scale: Math.max(0.85, Math.min(2.2, mb.def.w / 14)), flipX: mb.dir < 0, t: s.t });
        }
      }
      if (s.frozen) {
        ctx.fillStyle = 'rgba(128, 240, 255, 0.35)';
        ctx.fillRect(Math.round(mb.x), Math.round(mb.y), mb.def.w, mb.def.h);
      }
    });

    // Clones
    var hero = G.game.hero || 'soin';
    s.clones.forEach(function (cl) {
      var nm = hero + (Math.abs(cl.vx) > 8 ? '.walk' : '.stand');
      if (!G.sprites.draw(ctx, nm, Math.round(cl.x), Math.round(cl.y), { flipX: cl.dir < 0, alpha: 0.85, frame: Math.floor(cl.age * 8) % 2 })) {
        ctx.fillStyle = '#40ff90'; ctx.fillRect(Math.round(cl.x), Math.round(cl.y), 12, 15);
      }
      if (G.christmas && G.christmas.enabled) {
        G.christmas.drawSantaHat(ctx, cl.x + 6, cl.y + 1, { scale: 0.9, flipX: cl.dir < 0, t: s.t });
      }
    });
    if (s.helpers && G.helpers && G.helpers.drawBuddy) {
      s.helpers.forEach(function (h) {
        G.helpers.drawBuddy(ctx, h.x, h.y, h.idx, {
          w: h.w, h: h.h, t: s.t, flipX: h.dir < 0, slashT: h.slashT, jet: h.jetFx > 0, starT: h.starT,
          pose: !h.onGround ? '.jump' : (Math.abs(h.vx) > 8 ? '.walk' : '.stand')
        });
      });
    }

    // Player
    var p = s.p, sc = SIZES[s.sizeIdx];
    var pName = hero + (p.slashT > 0 ? '.swing' : !p.onGround ? '.jump' : Math.abs(p.vx) > 8 ? '.walk' : '.stand');
    if (s.god || p.starT > 0) {
      ctx.strokeStyle = RAINBOW[Math.floor(s.t * 16) % RAINBOW.length];
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x + p.w / 2, p.y + p.h / 2, Math.max(p.w, p.h) * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (!G.sprites.draw(ctx, pName, Math.round(p.x), Math.round(p.y), { flipX: p.dir < 0, scale: sc, frame: Math.floor(s.t * 10) % 2 })) {
      ctx.fillStyle = '#f8d830'; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.w, p.h);
    }
    if (G.christmas && G.christmas.enabled) {
      G.christmas.drawSantaHat(ctx, p.x + p.w / 2, p.y + 1, { scale: Math.max(0.9, sc * 0.9), flipX: p.dir < 0, t: s.t });
    }
    if (p.slashT > 0) {
      var slx = p.dir > 0 ? p.x + p.w : p.x - 16 * sc;
      G.sprites.draw(ctx, 'fx.sword', Math.round(slx), Math.round(p.y), { flipX: p.dir < 0, scale: sc });
    }

    // Friendly Verity companion orb(s) + speech bubble
    if (s.verity && s.verity.active && G.drawVerity) {
      var vs = s.verity;
      var vbs = [p].concat(s.clones);
      for (var voi = 0; voi < vs.orbs.length; voi++) {
        var vo = vs.orbs[voi];
        var vbd = vbs[voi] || p;
        G.drawVerity(ctx, vo.x, vo.y, {
          r: voi === 0 ? 7 : 6,
          age: vs.age + voi * 0.6,
          talking: voi === 0 && vs.talkT > 0,
          happy: vs.happyT > 0,
          waveT: vs.waveT,
          lookX: (vbd.dir || 1) * 20
        });
      }
      if (vs.talkT > 0 && vs.talkText && vs.orbs[0] && G.drawVerityBubble) {
        G.drawVerityBubble(ctx, vs.orbs[0].x, vs.orbs[0].y - 8, vs.talkText);
      }
    }

    // Shots & meteors
    s.shots.forEach(function (sh) {
      ctx.fillStyle = sh.kind === 'mega' ? pick(RAINBOW) : sh.kind === 'ice' ? '#80f8ff' : sh.kind === 'laser' ? '#40f0ff' : '#ff6818';
      ctx.fillRect(Math.round(sh.x - 4), Math.round(sh.y - 4), sh.kind === 'laser' ? 12 : 8, sh.kind === 'laser' ? 4 : 8);
    });
    s.meteors.forEach(function (mt) {
      ctx.fillStyle = '#ff4818'; ctx.beginPath(); ctx.arc(mt.x, mt.y, mt.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe840'; ctx.beginPath(); ctx.arc(mt.x, mt.y, mt.r * 0.55, 0, Math.PI * 2); ctx.fill();
    });

    // Lightning bolts
    s.bolts.forEach(function (b) {
      ctx.fillStyle = '#fff';
      var bx = b.x;
      for (var y = barHeight(s); y < H; y += 14) {
        var nx = bx + rnd(-10, 10);
        ctx.fillRect(Math.min(bx, nx), y, Math.max(4, Math.abs(nx - bx)), 16);
        bx = nx;
      }
    });

    // Shockwave rings
    s.rings.forEach(function (rg) {
      ctx.strokeStyle = rg.col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); ctx.stroke();
    });

    // Particles & popups
    s.parts.forEach(function (pt) {
      ctx.fillStyle = pt.col;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.sz, pt.sz);
    });
    s.pops.forEach(function (pop) {
      var col = (pop.alt && Math.floor(s.t * 12) % 2) ? pop.alt : pop.col;
      G.text(ctx, pop.txt, Math.round(pop.x), Math.round(pop.y), col, { align: 'center', shadow: '#000' });
    });

    // Block grid placement cursor
    if (s.tab === 'blk' && s.cursorY > barHeight(s)) {
      var cx = Math.floor(s.cursorX / T) * T, cy = Math.floor(s.cursorY / T) * T;
      ctx.strokeStyle = '#ffe840'; ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, cy + 0.5, T - 1, T - 1);
    }

    ctx.restore();
    if (G.christmas && G.christmas.enabled) {
      G.christmas.drawOverlay(ctx, s.t, { snowCount: 28, lightsY: barHeight(s) - 1 });
    }
    drawToolbar(s, ctx);

    // Tiny status chips at bottom-left
    if (s.coins > 0 || s.booms > 0) {
      G.text(ctx, 'O' + s.coins + '  *' + s.booms, 4, H - 9, '#ffe840', { shadow: '#000' });
    }
  }

  // ---------- Scene Registration ----------
  G.scenes.register('sandbox', {
    enter: function () {
      this.s = createSandbox();
      var self = this;
      if (G.touch && G.touch.setMode) G.touch.setMode(true, { jump: 'JUMP', sword: 'SLASH', power: 'BLAST' }, { dpad: true });
      G.audio.playMusic('overworld');

      this._onDown = function (e) {
        if (G.scenes.current !== self || G.scenes.currentName !== 'sandbox') return;
        if (G.audio && G.audio.unlock) G.audio.unlock();
        var pt = canvasPoint(e);
        if (!pt) return;
        var s = self.s;
        s.cursorX = pt.x; s.cursorY = pt.y;
        if (s.mode === 'locked') {
          handleLockTap(s, pt);
        } else if (s.mode === 'play') {
          if (!handleBarTap(s, pt)) {
            s.dragging = true;
            s.lastPaintKey = '';
            applyWorldTool(s, pt, false);
          }
        }
        if (e.preventDefault) e.preventDefault();
      };
      this._onMove = function (e) {
        if (G.scenes.current !== self || G.scenes.currentName !== 'sandbox') return;
        var pt = canvasPoint(e);
        if (!pt) return;
        var s = self.s;
        s.cursorX = pt.x; s.cursorY = pt.y;
        if (s.mode === 'play' && s.dragging) applyWorldTool(s, pt, true);
      };
      this._onUp = function () {
        if (self.s) { self.s.dragging = false; self.s.lastPaintKey = ''; }
      };
      this._onKey = function (e) {
        if (G.scenes.current !== self || G.scenes.currentName !== 'sandbox') return;
        var s = self.s;
        if (s.mode !== 'locked') return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); sfx('select'); G.scenes.go('title'); }
        else if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); s.pw = s.pw.slice(0, -1); sfx('select'); }
        else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submitPw(s); }
        else if (/^[a-zA-Z]$/.test(e.key) && s.pw.length < 10) {
          e.preventDefault(); e.stopPropagation();
          s.pw += e.key.toLowerCase();
          sfx('beep');
        }
      };

      var cv = document.getElementById('game');
      if (cv) {
        cv.addEventListener('pointerdown', this._onDown);
        cv.addEventListener('pointermove', this._onMove);
      }
      window.addEventListener('pointerup', this._onUp);
      window.addEventListener('keydown', this._onKey, true);
    },

    exit: function () {
      var cv = document.getElementById('game');
      if (cv) {
        if (this._onDown) cv.removeEventListener('pointerdown', this._onDown);
        if (this._onMove) cv.removeEventListener('pointermove', this._onMove);
      }
      if (this._onUp) window.removeEventListener('pointerup', this._onUp);
      if (this._onKey) window.removeEventListener('keydown', this._onKey, true);
      if (G.touch && G.touch.reset) G.touch.reset();
    },

    update: function (dt) {
      var s = this.s;
      s.t += dt;
      if (s.mode === 'locked') {
        if (s.pwFlash > 0) s.pwFlash -= dt;
        if (s.pwShake > 0) s.pwShake -= dt;
      } else if (s.mode === 'unlocking') {
        s.unlockT -= dt;
        for (var i = s.parts.length - 1; i >= 0; i--) {
          var pt = s.parts[i];
          pt.life -= dt; pt.vy += pt.g * dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
          if (pt.life <= 0) s.parts.splice(i, 1);
        }
        if (s.unlockT <= 0) { s.mode = 'play'; s.parts = []; }
      } else {
        updatePlay(s, dt);
      }
    },

    draw: function (ctx) {
      if (this.s.mode === 'play') drawPlay(this.s, ctx);
      else drawLock(this.s, ctx);
    }
  });
})();
