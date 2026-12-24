/*
 * tools.js  (PLAY TOGETHER - helper tools for the hosting player)
 * ---------------------------------------------------------------
 * While one player plays the hero, the HOST can help (or tease) by tapping the game:
 *
 *   GIFT    drop a power-up where you tap (pick which one on the left)
 *   COINS   tap or drag to sprinkle coins
 *   ZAP     tap an enemy to knock it out (bosses just lose a bit of health)
 *   BRIDGE  tap or drag to place blocks; tap a placed block (or a brick) to remove it
 *   POINT   tap to flash a "GO HERE" arrow both players can see
 *
 * The toolbar is ordinary HTML on the host's device only (see index.html), so the other
 * player never sees it - only what the tools do in the game, because that is part of the
 * picture and sound that are already shared. Tools only do anything when the host taps,
 * so they cost nothing while nobody is using them.
 *
 * More tools live in js/net/tools-fun.js (springs, booms, coin rain ...).
 *
 * Two kinds of tool:
 *   TAP tools      pick the button, then tap (or drag on) the game screen.
 *                  index.html:  <button data-tool="name">   here: G.tools.tap.name =
 *                  function (level, x, y, tx, ty, first) { ... }   x,y = world pixels,
 *                  tx,ty = the tile, first = true for the tap itself (false while dragging).
 *   INSTANT tools  happen the moment the button is pressed.
 *                  index.html:  <button data-do="name">     here: G.tools.instant.name =
 *                  function (level, button) { ... }
 */
(function () {
  'use strict';

  var T = G.TILE;
  var net = G.net;
  var canvas = document.getElementById('game');
  var toggle = document.getElementById('toolbtn');
  var bar = document.getElementById('tools');
  var kindsBox = document.getElementById('toolkinds');
  var hint = document.getElementById('toolhint');
  if (!net || !canvas || !toggle || !bar || !kindsBox) return;

  var GIFTS = ['grow', 'fire', 'shield', 'starmush', 'jet', 'laser', 'iceflower', 'megaflower',
               'speedmush', 'magnetmush', 'double', 'oneup'];
  var GIFT_NAMES = {
    grow: 'GROW', fire: 'FIRE', shield: 'SHIELD', starmush: 'STAR', jet: 'JET', laser: 'LASER',
    iceflower: 'ICE', megaflower: 'MEGA', speedmush: 'SPEED', magnetmush: 'MAGNET', double: 'DOUBLE', oneup: '1UP'
  };
  var MAX_GIFTS_AT_ONCE = 8;      // power-ups lying around at the same time

  var on = false;                 // toolbar open?
  var tool = 'gift';
  var gift = 'grow';
  var dragId = null;              // the finger currently using a tool
  var dragX = 0, dragY = 0;       // ...and where it was last seen
  var lastTile = '';
  var bridgeMode = 'place';       // decided by the first tile of each drag: 'place' | 'erase'
  var placed = {};                // "tx,ty" -> true for blocks put down by BRIDGE in this level
  var placedLevel = null;
  var lastCoinSound = 0;

  // ------------------------------------------------------------------
  // POINT: a bouncing arrow with "GO HERE!" that both players see for a few seconds
  // ------------------------------------------------------------------
  class ToolPoint extends G.Entity {
    constructor(props) {
      super(props);
      this.w = 1; this.h = 1;
      this.solid = false; this.gravity = 0; this.alwaysActive = true; this.z = 40;
      this.life = 3.5;
    }
    update() { if (this.age >= this.life) this.remove = true; }
    draw(ctx, cam) {
      var x = Math.round(this.x) - cam.ox, y = Math.round(this.y) - cam.oy;
      var bob = Math.round(Math.sin(this.age * 9) * 3);
      var col = Math.floor(this.age * 8) % 2 === 0 ? '#ffe840' : '#fcfcfc';
      // down-pointing arrow: a stem and a head, 11 pixels wide
      ctx.fillStyle = '#000';
      ctx.fillRect(x - 3, y - 25 + bob, 7, 11);
      for (var i = 0; i < 7; i++) ctx.fillRect(x - 6 + i, y - 14 + bob + i, 13 - i * 2, 2);
      ctx.fillStyle = col;
      ctx.fillRect(x - 2, y - 24 + bob, 5, 10);
      for (var j = 0; j < 6; j++) ctx.fillRect(x - 5 + j, y - 14 + bob + j, 11 - j * 2, 1);
      G.text(ctx, 'GO HERE!', x, y - 36 + bob, col, { align: 'center', shadow: '#000' });
    }
  }
  G.entities.register('toolpoint', ToolPoint);

  // ------------------------------------------------------------------
  // small helpers
  // ------------------------------------------------------------------
  function level() {
    var L = G.level;
    return (L && G.scenes.currentName === 'level' && !L.paused && L.state === 'play' && !L.warping) ? L : null;
  }

  function isAir(map, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return false;
    var ch = map.get(tx, ty);
    return ch === '.' || ch === ' ';
  }

  function say(L, x, y, text, color) {
    L.spawn('popup', { x: x, y: y, text: text, color: color || '#ffe840', altColor: '#fcfcfc', life: 0.5 });
  }

  function puff(L, tx, ty) {
    L.spawn('poof', { x: tx * T + 2, y: ty * T + 1, w: 12, h: 15 });
  }

  // Would a block on this tile trap the hero (or a clone, or an enemy) inside it?
  function tileIsOccupied(L, tx, ty) {
    var box = { x: tx * T, y: ty * T, w: T, h: T };
    var p = L.player;
    var bodies = p && p.bodies ? p.bodies() : (p ? [p] : []);
    for (var i = 0; i < bodies.length; i++) if (G.util.overlap(box, bodies[i])) return true;
    var foes = L.enemies();
    for (var j = 0; j < foes.length; j++) if (G.util.overlap(box, foes[j])) return true;
    return false;
  }

  // ------------------------------------------------------------------
  // the tools: fn(level, x, y, tx, ty, first)
  // ------------------------------------------------------------------
  var ACTIONS = {};               // instant tools: fn(level, button). Filled in by tools-fun.js
  var TOOLS = {
    gift: function (L, x, y, tx, ty, first) {
      if (!first) return;
      var lying = L.entities.filter(function (e) { return e.type === 'mushroom' && !e.remove; }).length;
      if (lying >= MAX_GIFTS_AT_ONCE) { say(L, x, y - 8, 'TOO MANY!', '#ff9060'); return; }
      // Tapped inside a wall? Lift the gift to the first open tile above.
      var map = L.map, up = 0;
      while (up < 5 && map.isSolid(tx, ty - up)) up++;
      if (map.isSolid(tx, ty - up)) return;
      var gy = up ? (ty - up) * T + 1 : y - 7;
      L.spawn('mushroom', { x: G.util.clamp(x - 7, 0, map.pxW - 14), y: gy, kind: gift });
      G.audio.sfx('powerup_appear');
      say(L, x, gy - 6, GIFT_NAMES[gift] || 'GIFT', '#40ff90');
    },

    coins: function (L, x, y, tx, ty) {
      var map = L.map;
      if (!isAir(map, tx, ty)) return;
      var spot = { x: tx * T, y: ty * T, w: T, h: T };
      for (var i = 0; i < L.entities.length; i++) {
        var e = L.entities[i];
        if (e.type === 'coin' && !e.remove && !e.pop && G.util.overlap(spot, e)) return;   // one coin per tile
      }
      L.spawnAtTile('coin', tx, ty, {});
      var now = performance.now();
      if (now - lastCoinSound > 90) { lastCoinSound = now; G.audio.sfx('select'); }
    },

    zap: function (L, x, y, tx, ty, first) {
      if (!first) return;
      var best = null, bestD = 1e9;
      L.enemies().forEach(function (e) {
        // generous: a tap within 10 pixels of the enemy counts
        if (x < e.x - 10 || x > e.x + e.w + 10 || y < e.y - 10 || y > e.y + e.h + 10) return;
        var d = Math.abs(e.cx - x) + Math.abs(e.cy - y);
        if (d < bestD) { bestD = d; best = e; }
      });
      if (!best) return;
      var hit = best.hitBy('sword', { cx: x - (best.facing || 1) * 4, cy: y });
      if (hit === false) { say(L, best.cx, best.y - 6, 'NOT YET!', '#ff9060'); return; }   // e.g. a boss that is still asleep
      G.audio.sfx('hit');
      say(L, best.cx, best.y - 6, 'ZAP!', '#40f0ff');
    },

    bridge: function (L, x, y, tx, ty, first) {
      var map = L.map, key = tx + ',' + ty;
      if (first) {
        if (placed[key]) bridgeMode = 'erase';
        else if (map.get(tx, ty) === 'B') {           // an ordinary brick: smash it, like a big hero would
          L.breakTile(tx, ty);
          bridgeMode = 'none';
          return;
        } else bridgeMode = 'place';
      }
      if (bridgeMode === 'erase') {
        if (!placed[key]) return;
        delete placed[key];
        map.set(tx, ty, '.');
        puff(L, tx, ty);
        G.audio.sfx('bump');
      } else if (bridgeMode === 'place') {
        if (!isAir(map, tx, ty) || tileIsOccupied(L, tx, ty)) return;
        map.set(tx, ty, '=');
        placed[key] = true;
        puff(L, tx, ty);
        G.audio.sfx('bump');
      }
    },

    point: function (L, x, y, tx, ty, first) {
      if (!first) return;
      L.entities.forEach(function (e) { if (e.type === 'toolpoint') e.remove = true; });   // one arrow at a time
      L.spawn('toolpoint', { x: x, y: y });
      G.audio.sfx('checkpoint');
    }
  };

  // ------------------------------------------------------------------
  // taps on the game screen
  // ------------------------------------------------------------------
  // clientX / clientY = where on the device's screen the finger is.
  function useTool(clientX, clientY, first) {
    var L = level();
    if (!L || !TOOLS[tool]) return false;
    if (placedLevel !== L) { placedLevel = L; placed = {}; }     // new level (or a restart): forget old blocks
    var r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    var x = (clientX - r.left) * G.W / r.width + L.camera.ox;
    var y = (clientY - r.top) * G.H / r.height + L.camera.oy;
    var tx = Math.floor(x / T), ty = Math.floor(y / T);
    var key = tx + ',' + ty;
    if (!first && key === lastTile) return true;                 // dragging inside the same tile
    lastTile = key;
    G.util.safe('tool ' + tool, TOOLS[tool], null, [L, x, y, tx, ty, first]);
    return true;
  }

  function ready(e) {
    // Only the host's own real taps: taps sent over by the other player are not "trusted" events.
    return on && e.isTrusted && net.role === 'host';
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (!ready(e) || !level()) return;
    dragId = e.pointerId;
    dragX = e.clientX; dragY = e.clientY;
    if (useTool(e.clientX, e.clientY, true)) {
      e.stopImmediatePropagation();     // this tap was for the tool, not for the game's own buttons
      e.preventDefault();
    }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (dragId !== e.pointerId || !ready(e)) return;
    // A fast swipe reports only a few positions: fill in the tiles in between,
    // so a dragged row of coins or blocks has no gaps.
    var r = canvas.getBoundingClientRect();
    var halfTile = Math.max(1, (r.width / G.W) * (T / 2));
    var dx = e.clientX - dragX, dy = e.clientY - dragY;
    var steps = Math.min(64, Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / halfTile)));
    for (var i = 1; i <= steps; i++) useTool(dragX + dx * i / steps, dragY + dy * i / steps, false);
    dragX = e.clientX; dragY = e.clientY;
  });
  function endDrag(e) { if (e.pointerId === dragId) { dragId = null; lastTile = ''; } }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  // ------------------------------------------------------------------
  // the toolbar
  // ------------------------------------------------------------------
  function drawIcon(cv, kind) {
    var ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    return G.sprites.draw(ctx, 'mush.' + kind, 0, 0);
  }

  function buildKinds() {
    if (kindsBox.childNodes.length) return;
    GIFTS.forEach(function (kind) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-gift', kind);
      b.title = GIFT_NAMES[kind];
      var cv = document.createElement('canvas');
      cv.width = 16; cv.height = 16;
      if (drawIcon(cv, kind)) b.appendChild(cv);
      else b.textContent = GIFT_NAMES[kind];
      kindsBox.appendChild(b);
    });
  }

  function refresh() {
    var hosting = net.role === 'host';
    if (!hosting && on) on = false;
    toggle.hidden = !hosting;
    toggle.className = on ? 'on' : '';
    document.body.classList.toggle('tooling', on);     // hides the host's move / jump buttons (see index.html)
    var inLevel = G.scenes.currentName === 'level';
    bar.hidden = !on || !inLevel;
    kindsBox.hidden = !on || !inLevel || tool !== 'gift';
    if (hint) hint.hidden = !on || inLevel;
    var buttons = bar.querySelectorAll('[data-tool]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].className = buttons[i].getAttribute('data-tool') === tool ? 'on' : '';
    }
    var kinds = kindsBox.querySelectorAll('[data-gift]');
    for (var k = 0; k < kinds.length; k++) {
      kinds[k].className = kinds[k].getAttribute('data-gift') === gift ? 'on' : '';
    }
  }

  toggle.addEventListener('click', function () {
    on = !on;
    if (on) buildKinds();
    if (G.audio && G.audio.unlock) G.audio.unlock();
    refresh();
  });

  bar.addEventListener('click', function (e) {
    var target = e.target && e.target.closest ? e.target : null;
    if (!target) return;
    // An instant tool: do it right now.
    var doer = target.closest('[data-do]');
    if (doer) {
      var L = level(), fn = ACTIONS[doer.getAttribute('data-do')];
      if (L && fn) {
        if (placedLevel !== L) { placedLevel = L; placed = {}; }
        G.util.safe('tool ' + doer.getAttribute('data-do'), fn, null, [L, doer]);
        doer.classList.add('hit');
        setTimeout(function () { doer.classList.remove('hit'); }, 180);
      }
      return;
    }
    // A tap tool: remember it for the next tap on the game screen.
    var b = target.closest('[data-tool]');
    if (!b) return;
    tool = b.getAttribute('data-tool');
    refresh();
  });

  kindsBox.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-gift]') : null;
    if (!b) return;
    gift = b.getAttribute('data-gift');
    tool = 'gift';
    refresh();
  });

  G.events.on('netChanged', refresh);
  setInterval(refresh, 300);          // the toolbar only shows inside a world: follow scene changes
  refresh();

  G.tools = {
    isOn: function () { return on; },
    current: function () { return tool; },
    tap: TOOLS,
    instant: ACTIONS,
    // handy bits for tool makers
    say: say,
    puff: puff,
    isAir: isAir,
    tileIsOccupied: tileIsOccupied
  };
})();
