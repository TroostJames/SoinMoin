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

  var game = G.game = {
    hero: G.params.hero === 'moin' ? 'moin' : 'soin',
    lives: G.CONFIG.START_LIVES,
    big: false,
    shield: false,
    power: null,
    unlocked: 1,
    beaten: {},
    levelId: null,
    checkpoint: null,

    newGame: function (hero, startWorld) {
      var w = startWorld || 1;
      game.hero = hero || game.hero;
      game.lives = G.CONFIG.START_LIVES;
      game.big = false;
      game.shield = false;
      game.power = null;
      game.beaten = {};
      game.levelId = null;
      game.checkpoint = null;
      if (w === 2) {
        game.unlocked = 5;
        for (var i = 1; i <= 4; i++) game.beaten[String(i)] = true;
        G.scenes.go('map', { sel: 4 });
      } else if (w === 3) {
        game.unlocked = 9;
        for (var j = 1; j <= 8; j++) game.beaten[String(j)] = true;
        G.scenes.go('map', { sel: 8 });
      } else if (w === 4) {
        game.unlocked = 14;
        for (var k = 1; k <= 13; k++) game.beaten[String(k)] = true;
        G.scenes.go('map', { sel: 13 });
      } else {
        game.unlocked = 1;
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
      G.scenes.go('level', { id: id });
    },

    // Called by the level when the "Oh no, I died" jingle has finished.
    onPlayerDied: function () {
      game.lives -= 1;
      game.big = false;
      game.shield = false;
      game.power = null;
      if (game.lives <= 0) {
        G.events.emit('gameOver');
        G.scenes.go('gameover');
      } else {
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
      G.scenes.go('map', { justBeaten: id });
    },

    // Called after beating level 4 (rocket to space!), level 8 (crash into volcano!), or level 13 (victory!).
    winGame: function () {
      var id = game.levelId;
      game.beaten[id] = true;
      game.checkpoint = null;
      if (id === '4') {
        game.unlocked = Math.max(game.unlocked, 5);
        G.events.emit('rocketLaunch');
        G.scenes.go('rocket', { mode: 'space' });
        return;
      }
      if (id === '8') {
        game.unlocked = Math.max(game.unlocked, 9);
        G.events.emit('volcanoCrash');
        G.scenes.go('rocket', { mode: 'crash' });
        return;
      }
      if (id === '13') {
        game.unlocked = Math.max(game.unlocked, 14);
        G.events.emit('venusLaunch');
        G.scenes.go('rocket', { mode: 'venus' });
        return;
      }
      G.events.emit('victory');
      G.scenes.go('victory');
    },

    // Is this level id open on the map?
    isUnlocked: function (id) {
      var idx = G.levels.order.indexOf(String(id));
      return idx >= 0 && idx < game.unlocked;
    }
  };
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
    KINDS: ['grow', 'cloud', 'double', 'triple', 'destroyer', 'shield', 'laser', 'jet'],
    register: function (kind, def) { defs[kind] = def || {}; },
    get: function (kind) { return (kind && defs[kind]) || null; }
  };
})();
