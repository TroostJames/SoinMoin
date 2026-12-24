/*
 * game.js  (CORE)
 * ---------------
 * The "save state" of one play-through and the flow between screens.
 *
 *   G.game.hero        'soin' | 'moin'
 *   G.game.lives       starts at 10
 *   G.game.big         true after a Grow mushroom (player is twice as big)
 *   G.game.power       null | 'cloud' | 'double' | 'triple' | 'destroyer'
 *   G.game.unlocked    highest level index (1-based, in G.levels.order) you may enter
 *   G.game.beaten      { '1': true, ... }
 *   G.game.levelId     the level being played
 *   G.game.checkpoint  { levelId, x, y } tile position to restart from, or null
 *
 * Flow:   title --newGame--> map --startLevel--> level
 *         level --completeLevel--> map          (or victory after level 4)
 *         level --onPlayerDied--> level again   (or gameover when lives run out)
 *         gameover --> title
 */
(function () {
  'use strict';

  var SAVE_KEY = 'soinmoin.session';
  var MAX_RESUME_MS = 5 * 60 * 1000;

  var SELECTABLE_POWERS = [
    'cloud', 'double', 'triple', 'quadruple', 'destroyer',
    'laser', 'jet', 'fire', 'megaflower', 'iceflower', 'speedmush', 'magnetmush'
  ];

  var CLONE_POWERS = { double: 1, triple: 2, quadruple: 3 };

  var game = G.game = {
    hero: G.params.hero === 'moin' ? 'moin' : 'soin',
    lives: G.CONFIG.START_LIVES,
    coins: 0,
    big: false,
    shield: false,
    power: null,
    cloneCount: 0,
    inventory: [],
    unlocked: 1,
    beaten: {},
    levelId: null,
    checkpoint: null,

    saveSession: function (sceneName, extra) {
      var name = sceneName || (G.scenes && G.scenes.currentName) || '';
      if (name !== 'level' && name !== 'map') return;
      extra = extra || {};
      var sel = extra.sel != null
        ? extra.sel
        : (G.scenes && G.scenes.current && typeof G.scenes.current.sel === 'number' ? G.scenes.current.sel : 0);
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({
          hero: game.hero,
          lives: game.lives,
          coins: game.coins || 0,
          big: !!game.big,
          shield: !!game.shield,
          power: game.power || null,
          cloneCount: Math.max(0, Math.min(3, Number(game.cloneCount) || 0)),
          inventory: Array.isArray(game.inventory) ? game.inventory.slice() : [],
          unlocked: game.unlocked,
          beaten: game.beaten || {},
          levelId: game.levelId || null,
          checkpoint: game.checkpoint || null,
          scene: name,
          sel: sel,
          ts: Date.now()
        }));
      } catch (e) { /* storage unavailable */ }
    },

    clearSession: function () {
      try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    },

    tryResume: function () {
      var raw = null;
      try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
      if (!raw) return false;
      var s;
      try { s = JSON.parse(raw); } catch (e) { game.clearSession(); return false; }
      if (!s || typeof s.ts !== 'number' || (Date.now() - s.ts) > MAX_RESUME_MS) {
        game.clearSession();
        return false;
      }
      if (s.scene !== 'level' && s.scene !== 'map') return false;
      game.hero = s.hero === 'moin' ? 'moin' : 'soin';
      game.lives = Math.max(1, Number(s.lives) || G.CONFIG.START_LIVES);
      game.coins = Math.max(0, Math.min(99, Number(s.coins) || 0));
      game.big = !!s.big;
      game.shield = !!s.shield;
      game.power = (s.power && s.power !== 'verity') ? s.power : null;
      game.cloneCount = typeof s.cloneCount === 'number'
        ? Math.max(0, Math.min(3, s.cloneCount))
        : (CLONE_POWERS[game.power] || 0);
      game.inventory = Array.isArray(s.inventory)
        ? s.inventory.filter(function (k, i, arr) { return SELECTABLE_POWERS.indexOf(k) >= 0 && arr.indexOf(k) === i; })
        : [];
      game.unlocked = Math.max(1, Number(s.unlocked) || 1);
      game.beaten = (s.beaten && typeof s.beaten === 'object') ? s.beaten : {};
      game.levelId = s.levelId ? String(s.levelId) : null;
      game.checkpoint = s.checkpoint || null;
      if (s.scene === 'level' && game.levelId && G.levels.has(game.levelId)) {
        G.scenes.go('level', { id: game.levelId });
        return true;
      }
      if (s.scene === 'map') {
        G.scenes.go('map', { sel: typeof s.sel === 'number' ? s.sel : 0 });
        return true;
      }
      return false;
    },

    newGame: function (hero, startWorld) {
      var w = startWorld || 1;
      game.hero = hero || game.hero;
      game.lives = G.CONFIG.START_LIVES;
      game.coins = 0;
      game.big = false;
      game.shield = false;
      game.power = null;
      game.cloneCount = 0;
      game.inventory = [];
      game.beaten = {};
      game.levelId = null;
      game.checkpoint = null;
      if (w === 2) {
        game.unlocked = 5;
        for (var i = 1; i <= 4; i++) game.beaten[String(i)] = true;
        game.saveSession('map', { sel: 4 });
        G.scenes.go('map', { sel: 4 });
      } else if (w === 3) {
        game.unlocked = 9;
        for (var j = 1; j <= 8; j++) game.beaten[String(j)] = true;
        game.saveSession('map', { sel: 8 });
        G.scenes.go('map', { sel: 8 });
      } else if (w === 4) {
        game.unlocked = 14;
        for (var k = 1; k <= 13; k++) game.beaten[String(k)] = true;
        game.saveSession('map', { sel: 13 });
        G.scenes.go('map', { sel: 13 });
      } else if (w === 5) {
        game.unlocked = 19;
        for (var m = 1; m <= 18; m++) game.beaten[String(m)] = true;
        game.saveSession('map', { sel: 18 });
        G.scenes.go('map', { sel: 18 });
      } else if (w === 6) {
        game.unlocked = 24;
        for (var g = 1; g <= 23; g++) game.beaten[String(g)] = true;
        game.saveSession('map', { sel: 23 });
        G.scenes.go('map', { sel: 23 });
      } else {
        game.unlocked = 1;
        game.saveSession('map', { sel: 0 });
        G.scenes.go('map', { sel: 0 });
      }
    },

    startLevel: function (id) {
      id = String(id);
      if (!G.levels.has(id)) {
        G.warnOnce('nolevel:' + id, 'Level "' + id + '" is not built yet - playing the test level instead.');
        id = 'test';
      }
      if (game.checkpoint && game.checkpoint.levelId !== id) game.checkpoint = null;
      game.levelId = id;
      game.saveSession('level');
      G.scenes.go('level', { id: id });
    },

    // Called by the level when the "Oh no, I died" jingle has finished.
    onPlayerDied: function () {
      game.lives -= 1;
      game.big = false;
      game.shield = false;
      game.power = null;
      game.cloneCount = 0;
      if (game.lives <= 0) {
        game.clearSession();
        G.events.emit('gameOver');
        G.scenes.go('gameover');
      } else {
        game.saveSession('level');
        G.scenes.go('level', { id: game.levelId });
      }
    },

    // Called by the level after the level-clear jingle.
    completeLevel: function () {
      var id = game.levelId;
      game.beaten[id] = true;
      game.checkpoint = null;
      var idx = G.levels.order.indexOf(id);
      if (idx >= 0) game.unlocked = Math.max(game.unlocked, idx + 2);
      game.saveSession('map', { sel: Math.max(0, Math.min(game.unlocked, G.levels.order.length) - 1) });
      G.scenes.go('map', { justBeaten: id });
    },

    // Called after beating level 4 (rocket to space!), level 8 (crash into volcano!), or level 13 (venus!).
    winGame: function () {
      var id = game.levelId;
      game.beaten[id] = true;
      game.checkpoint = null;
      if (id === '4') {
        game.unlocked = Math.max(game.unlocked, 5);
        game.saveSession('map', { sel: 4 });
        G.events.emit('rocketLaunch');
        G.scenes.go('rocket', { mode: 'space' });
        return;
      }
      if (id === '8') {
        game.unlocked = Math.max(game.unlocked, 9);
        game.saveSession('map', { sel: 8 });
        G.events.emit('volcanoCrash');
        G.scenes.go('rocket', { mode: 'crash' });
        return;
      }
      if (id === '13') {
        game.unlocked = Math.max(game.unlocked, 14);
        game.saveSession('map', { sel: 13 });
        G.events.emit('venusLaunch');
        G.scenes.go('rocket', { mode: 'venus' });
        return;
      }
      if (id === '18') {
        game.unlocked = Math.max(game.unlocked, 19);
        game.saveSession('map', { sel: 18 });
        G.events.emit('oceanSplashdown');
        G.scenes.go('rocket', { mode: 'ocean' });
        return;
      }
      if (id === '23') {
        game.unlocked = Math.max(game.unlocked, 24);
        game.saveSession('map', { sel: 23 });
        G.events.emit('galaxyLaunch');
        G.scenes.go('rocket', { mode: 'galaxy' });
        return;
      }
      game.clearSession();
      G.events.emit('victory');
      G.scenes.go('victory');
    },

    // Add coins; every 100 coins grants a free 1-UP life.
    addCoin: function (n) {
      var add = n == null ? 1 : n;
      game.coins = (game.coins || 0) + add;
      var gotOneUp = false;
      while (game.coins >= 100) {
        game.coins -= 100;
        game.lives += 1;
        gotOneUp = true;
      }
      if (gotOneUp) G.events.emit('oneUp', { lives: game.lives, fromCoins: true });
      G.events.emit('coinChanged', { coins: game.coins, oneUp: gotOneUp });
      return gotOneUp;
    },

    isSelectablePower: function (kind) {
      return SELECTABLE_POWERS.indexOf(kind) >= 0;
    },

    addToInventory: function (kind) {
      if (SELECTABLE_POWERS.indexOf(kind) < 0) return false;
      if (!Array.isArray(game.inventory)) game.inventory = [];
      if (game.inventory.indexOf(kind) >= 0) return false;
      game.inventory.push(kind);
      return true;
    },

    selectPower: function (kind) {
      if (!Array.isArray(game.inventory)) game.inventory = [];
      if (kind !== null && game.inventory.indexOf(kind) < 0) return false;
      var p = G.level && G.level.player;
      if (kind && CLONE_POWERS[kind]) {
        var want = CLONE_POWERS[kind];
        var changed = game.cloneCount !== want;
        game.cloneCount = want;
        if (!game.power || CLONE_POWERS[game.power]) {
          if (game.power !== kind) changed = true;
          game.power = kind;
        }
        if (!changed) return false;
        if (p && !p.dead && p.syncClones) {
          p.syncClones(false);
          if (G.level) {
            var clbl = kind === 'quadruple' ? 'QUAD x4!' : kind === 'triple' ? 'TRIPLE x3!' : 'DOUBLE x2!';
            G.level.spawn('popup', { x: p.cx, y: p.y - 6, text: clbl, color: '#ffe840', altColor: '#fcfcfc', life: 0.55 });
          }
        }
        G.audio.sfx('select');
        G.events.emit('powerChanged', { power: game.power, big: game.big, shield: game.shield, cloneCount: game.cloneCount });
        game.saveSession();
        return true;
      }
      if (game.power === kind) return false;
      game.power = kind;
      if (kind === 'megaflower') game.big = true;
      if (p && !p.dead) {
        if (kind === 'jet') { p.airJumps = 1; p.jetFuel = 2; }
        if (p.syncSize) p.syncSize();
        if (p.syncClones) p.syncClones(false);
        if (G.level && kind) {
          var def = G.powerups.get(kind);
          var label = (def && def.name) ? def.name : kind.toUpperCase();
          G.level.spawn('popup', { x: p.cx, y: p.y - 6, text: label, color: '#ffe840', altColor: '#fcfcfc', life: 0.55 });
        }
      }
      G.audio.sfx('select');
      G.events.emit('powerChanged', { power: game.power, big: game.big, shield: game.shield, cloneCount: game.cloneCount });
      game.saveSession();
      return true;
    },

    cyclePower: function () {
      if (!Array.isArray(game.inventory) || game.inventory.length === 0) return false;
      if (game.inventory.length === 1) {
        if (game.power !== game.inventory[0]) return game.selectPower(game.inventory[0]);
        return false;
      }
      var idx = game.inventory.indexOf(game.power);
      var next = game.inventory[(idx + 1) % game.inventory.length];
      return game.selectPower(next);
    },

    // Is this level id open on the map?
    isUnlocked: function (id) {
      var idx = G.levels.order.indexOf(String(id));
      return idx >= 0 && idx < game.unlocked;
    }
  };

  // Persist current mid-game progress immediately before a charger-triggered reload or hide.
  function flushSession() { game.saveSession(); }
  window.addEventListener('pagehide', flushSession);
  window.addEventListener('beforeunload', flushSession);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) flushSession();
  });
})();

/*
 * Power-up registry (definitions come from the player task, js/player/powerups.js).
 *   G.powerups.register(kind, { name: 'CLOUD', onCollect(player) {}, onUse(player) {} })
 *   G.powerups.get(kind) -> definition or null
 *   G.powerups.KINDS     -> the five kinds, in order
 */
(function () {
  'use strict';
  var defs = {};
  G.powerups = {
    KINDS: ['grow', 'cloud', 'double', 'triple', 'quadruple', 'destroyer', 'shield', 'laser', 'jet', 'fire', 'megaflower', 'iceflower', 'speedmush', 'magnetmush', 'starmush'],
    register: function (kind, def) { defs[kind] = def || {}; },
    get: function (kind) { return (kind && defs[kind]) || null; }
  };
})();
