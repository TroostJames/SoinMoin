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
 */
(function () {
  'use strict';

  var KEYMAP = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    Space: 'jump', KeyX: 'sword', KeyZ: 'power', Enter: 'start', NumpadEnter: 'start',
    KeyQ: 'nextpow', KeyE: 'nextpow', Tab: 'nextpow', ShiftLeft: 'nextpow', ShiftRight: 'nextpow'
  };

  var held = {}, pressed = {}, released = {};

  function press(a) {
    if (!held[a]) pressed[a] = true;  // ignore auto-repeat
    held[a] = true;
  }
  function release(a) {
    if (held[a]) released[a] = true;
    held[a] = false;
  }

  window.addEventListener('keydown', function (e) {
    // Browsers only allow sound after a key press / click, so wake audio up here.
    if (G.audio && G.audio.unlock) G.audio.unlock();
    if (e.code === 'KeyM' && !e.repeat && G.audio) { G.audio.toggleMute(); return; }
    var a = KEYMAP[e.code];
    if (!a) return;
    e.preventDefault();               // stop Space/arrows from scrolling the page
    press(a);
  });
  window.addEventListener('keyup', function (e) {
    var a = KEYMAP[e.code];
    if (!a) return;
    e.preventDefault();
    release(a);
  });
  window.addEventListener('blur', function () { held = {}; });
  window.addEventListener('mousedown', function () { if (G.audio && G.audio.unlock) G.audio.unlock(); });

  G.input = {
    KEYMAP: KEYMAP,
    touch: false,                     // true when on-screen buttons are showing (touch.js)
    press: press,
    release: release,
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
