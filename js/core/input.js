/*
 * input.js  (CORE)
 * ----------------
 * Keyboard -> named actions. Game code never looks at raw keys, only actions:
 *   left, right, up, down   (Arrow keys)
 *   jump                    (Space)
 *   sword                   (X)
 *   power                   (Z)   use current power-up
 *   start                   (Enter)  menus / pause
 *
 *   G.input.down('left')      true while held
 *   G.input.pressed('jump')   true for exactly ONE update step after the key goes down
 *   G.input.released('jump')  true for one step after the key goes up
 *
 * Extra keys: M = mute toggle.
 * Sources (keyboard, touch, gamepad) are tracked independently so releasing
 * one source (or a stray Fire OS ghost key) never cancels a held button from another.
 */
(function () {
  'use strict';

  var KEYMAP = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    Space: 'jump', KeyX: 'sword', KeyZ: 'power', Enter: 'start', NumpadEnter: 'start'
  };

  // Fallback for Android / Fire OS hardware KeyEvents sent by 8BitDo controllers
  // if Silk/WebView sends keyCodes instead of (or alongside) Web Gamepad.
  var ANDROID_KEYCODES = {
    19: 'up', 20: 'down', 21: 'left', 22: 'right',
    23: 'jump',     // DPAD_CENTER
    96: 'jump',     // BUTTON_A
    97: 'jump',     // BUTTON_B
    99: 'sword',    // BUTTON_X
    100: 'power',   // BUTTON_Y
    102: 'power',   // BUTTON_L1
    103: 'sword',   // BUTTON_R1
    104: 'power',   // BUTTON_L2
    105: 'sword',   // BUTTON_R2
    108: 'start',   // BUTTON_START
    109: 'mute'     // BUTTON_SELECT
  };

  // Browser / tablet keys to swallow so a Bluetooth controller can't scroll,
  // move focus, open context menus, or hit Back while playing.
  var BLOCK_CODES = {
    Tab: 1, Backspace: 1, Escape: 1, BrowserBack: 1,
    PageUp: 1, PageDown: 1, Home: 1, End: 1, ContextMenu: 1
  };
  var BLOCK_KEYCODES = { 4: 1, 8: 1, 9: 1, 27: 1, 33: 1, 34: 1, 35: 1, 36: 1, 82: 1 };

  var sources = { kb: {}, touch: {}, pad: {} };
  var held = {}, pressed = {}, released = {};
  var pollFns = [];

  function anySourceHolds(a) {
    for (var s in sources) if (sources[s][a]) return true;
    return false;
  }

  function pressFrom(src, a) {
    if (!sources[src]) sources[src] = {};
    sources[src][a] = true;
    if (!held[a]) pressed[a] = true;  // ignore auto-repeat / duplicate source press
    held[a] = true;
  }

  function releaseFrom(src, a) {
    if (sources[src]) sources[src][a] = false;
    if (held[a] && !anySourceHolds(a)) {
      released[a] = true;
      held[a] = false;
    }
  }

  function releaseSource(src) {
    var map = sources[src];
    if (!map) return;
    for (var a in map) {
      if (map[a]) releaseFrom(src, a);
    }
    sources[src] = {};
  }

  function press(a) { pressFrom('touch', a); }
  function release(a) { releaseFrom('touch', a); }

  function mapKeyEvent(e) {
    var a = KEYMAP[e.code];
    if (a) return a;
    var kc = e.keyCode || e.which || 0;
    return ANDROID_KEYCODES[kc] || null;
  }

  function shouldBlock(e) {
    if (BLOCK_CODES[e.code]) return true;
    if (e.key === 'GoBack' || e.key === 'BrowserBack' || e.key === 'Escape') return true;
    var kc = e.keyCode || e.which || 0;
    return !!BLOCK_KEYCODES[kc];
  }

  window.addEventListener('keydown', function (e) {
    // Browsers only allow sound after a key press / click, so wake audio up here.
    if (G.audio && G.audio.unlock) G.audio.unlock();
    if (e.code === 'KeyM' && !e.repeat && G.audio) { G.audio.toggleMute(); return; }
    var a = mapKeyEvent(e);
    if (!a) {
      if (shouldBlock(e)) { e.preventDefault(); e.stopPropagation(); }
      return;
    }
    e.preventDefault();               // stop Space/arrows/controller keys from scrolling
    e.stopPropagation();
    if (a === 'mute') {
      if (!e.repeat && G.audio && G.audio.toggleMute) G.audio.toggleMute();
      return;
    }
    pressFrom('kb', a);
  }, true);

  window.addEventListener('keyup', function (e) {
    var a = mapKeyEvent(e);
    if (!a) {
      if (shouldBlock(e)) { e.preventDefault(); e.stopPropagation(); }
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (a === 'mute') return;
    releaseFrom('kb', a);
  }, true);

  function clearAllHeld() {
    sources.kb = {};
    sources.touch = {};
    sources.pad = {};
    held = {};
  }

  function refocus() {
    try { if (typeof window.focus === 'function') window.focus(); } catch (e) { /* ignore */ }
    try {
      var c = document.getElementById('game');
      if (c && typeof c.focus === 'function') c.focus({ preventScroll: true });
    } catch (e) { /* ignore */ }
  }

  window.addEventListener('blur', clearAllHeld);
  window.addEventListener('pageshow', function () { clearAllHeld(); refocus(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) clearAllHeld(); });
  window.addEventListener('mousedown', function () { refocus(); if (G.audio && G.audio.unlock) G.audio.unlock(); });

  G.input = {
    KEYMAP: KEYMAP,
    touch: false,                     // true when on-screen buttons are available (touch.js)
    gamepad: false,                   // true when a Web Gamepad is connected (gamepad.js)
    padActive: false,                 // true while the player is actively using the gamepad
    gamepadName: '',
    press: press,
    release: release,
    pressFrom: pressFrom,
    releaseFrom: releaseFrom,
    releaseSource: releaseSource,
    refocus: refocus,
    addPoller: function (fn) { if (typeof fn === 'function') pollFns.push(fn); },
    poll: function () {
      for (var i = 0; i < pollFns.length; i++) {
        try { pollFns[i](); } catch (e) { /* never let a poller error stop the game loop */ }
      }
    },
    down: function (a) { return !!held[a]; },
    pressed: function (a) { return !!pressed[a]; },
    released: function (a) { return !!released[a]; },
    // true if any of the given actions (default: start or jump) was just pressed
    anyPressed: function (list) {
      list = list || ['start', 'jump'];
      for (var i = 0; i < list.length; i++) if (pressed[list[i]]) return true;
      return false;
    },
    // horizontal direction: -1, 0 or 1
    axisX: function () { return (held.right ? 1 : 0) - (held.left ? 1 : 0); },
    // called by the main loop after each update step
    endStep: function () { pressed = {}; released = {}; },
    // forget everything (used on scene changes so Enter doesn't "fall through")
    clear: function () { pressed = {}; released = {}; }
  };
})();
