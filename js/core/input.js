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

  var ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'sword', 'power', 'start', 'nextpow'];

  var held = {}, pressed = {}, released = {};
  // Who is holding each action: this device, and (when playing together) the other player.
  // An action counts as held while either of them holds it.
  var local = {}, remote = {};

  function refresh(a) {
    var now = !!(local[a] || remote[a]);
    if (now && !held[a]) pressed[a] = true;
    if (!now && held[a]) released[a] = true;
    held[a] = now;
  }
  function tellNet(a, down) {
    if (G.input && G.input.onLocalChange) G.util.safe('input.onLocalChange', G.input.onLocalChange, null, [a, down]);
  }
  function press(a) {
    if (local[a]) return;             // ignore auto-repeat
    local[a] = true;
    refresh(a);
    tellNet(a, true);
  }
  function release(a) {
    if (!local[a]) return;
    local[a] = false;
    refresh(a);
    tellNet(a, false);
  }
  // Window lost focus: forget what this device was holding (the other player's buttons stay).
  function dropLocal() {
    for (var a in local) {
      if (!local[a]) continue;
      local[a] = false;
      held[a] = !!remote[a];
      tellNet(a, false);
    }
  }
  function remotePress(a) {
    if (ACTIONS.indexOf(a) < 0 || remote[a]) return;
    remote[a] = true;
    refresh(a);
  }
  function remoteRelease(a) {
    if (!remote[a]) return;
    remote[a] = false;
    refresh(a);
  }
  function remoteClear() {
    for (var a in remote) if (remote[a]) remoteRelease(a);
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
  window.addEventListener('blur', dropLocal);
  window.addEventListener('mousedown', function () { if (G.audio && G.audio.unlock) G.audio.unlock(); });

  G.input = {
    KEYMAP: KEYMAP,
    ACTIONS: ACTIONS,
    touch: false,                     // true when on-screen buttons are showing (touch.js)
    press: press,
    release: release,
    // Playing together (js/net/net.js): the other player's buttons, and a hook that is
    // told about every button change on this device: onLocalChange(action, isDown).
    remotePress: remotePress,
    remoteRelease: remoteRelease,
    remoteClear: remoteClear,
    onLocalChange: null,
    localDown: function (a) { return !!local[a]; },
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
