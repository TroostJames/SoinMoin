/*
 * namespace.js  (CORE - loaded FIRST)
 * ------------------------------------
 * Creates the single global object `G` that every other file hangs things on.
 * No ES modules (they don't work from file://), just plain scripts in order.
 */
window.G = window.G || {};

(function () {
  'use strict';

  // ---- Game-wide settings. Tweak freely! ----
  G.CONFIG = {
    WIDTH: 256,        // internal screen width in pixels (16 tiles)
    HEIGHT: 240,       // internal screen height in pixels (15 tiles)
    TILE: 16,          // one tile = 16x16 pixels
    STEP: 1 / 60,      // fixed update step in seconds (60 updates / second)
    START_LIVES: 10,
    ONE_UP_CHANCE: 0.5,     // chance a non-coin ? block pops out a red 1-UP mushroom (25% overall)
    COIN_BLOCK_CHANCE: 0.5, // chance a ? block pops out a spinning coin (50% overall)
    SECRET_PIT_CHANCE: 0.28,// chance falling down a pit saves you into a secret bonus world!
    GRAVITY: 900,      // pixels / second^2   (default for entities)
    MAX_FALL: 420      // pixels / second     (terminal falling speed)
  };
  G.TILE = G.CONFIG.TILE;
  G.W = G.CONFIG.WIDTH;
  G.H = G.CONFIG.HEIGHT;

  // ---- URL options, e.g. index.html?level=test&hero=moin&debug ----
  var q = new URLSearchParams(location.search);
  G.params = {
    level: q.get('level'),         // jump straight into a level id
    hero: q.get('hero'),           // 'soin' or 'moin'
    debug: q.has('debug'),         // draw hitboxes
    mute: q.has('mute'),           // start muted
    touch: q.has('touch')          // show on-screen buttons on a computer too
  };
  G.debug = { hitboxes: G.params.debug };

  // ---- Logging that never spams the console ----
  var seen = {};
  G.warnOnce = function (key) {
    if (seen[key]) return;
    seen[key] = true;
    var args = Array.prototype.slice.call(arguments, 1);
    console.warn.apply(console, ['[Soin&Moin]'].concat(args.length ? args : [key]));
  };
  G.errorOnce = function (key, err) {
    if (seen['E:' + key]) return;
    seen['E:' + key] = true;
    console.error('[Soin&Moin] ' + key, err);
  };

  // ---- Small helpers ----
  G.util = {
    clamp: function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    // move v toward target by at most delta
    approach: function (v, target, delta) {
      return v < target ? Math.min(v + delta, target) : Math.max(v - delta, target);
    },
    sign: function (v) { return v > 0 ? 1 : v < 0 ? -1 : 0; },
    rand: function (a, b) { return a + Math.random() * (b - a); },
    randInt: function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); },
    choose: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    // axis-aligned box overlap; boxes are {x, y, w, h}
    overlap: function (a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    },
    // call fn, log (once) instead of crashing if it throws
    safe: function (label, fn, self, args) {
      try { return fn.apply(self, args || []); } catch (e) { G.errorOnce(label, e); }
    }
  };

  // ---- Tiny event bus: G.events.on('bossDefeated', fn); G.events.emit('bossDefeated', data) ----
  G.events = {
    _h: {},
    on: function (name, fn) { (this._h[name] = this._h[name] || []).push(fn); },
    off: function (name, fn) {
      var list = this._h[name]; if (!list) return;
      var i = list.indexOf(fn); if (i >= 0) list.splice(i, 1);
    },
    emit: function (name, data) {
      var list = this._h[name]; if (!list) return;
      list.slice().forEach(function (fn) { G.util.safe('event ' + name, fn, null, [data]); });
    }
  };
})();
