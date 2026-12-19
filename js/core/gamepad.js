/*
 * gamepad.js  (CORE)
 * ------------------
 * Direct Web Gamepad API polling for Bluetooth/USB controllers, tuned for
 * 8BitDo controllers on Amazon Fire Tablets / Android / desktop browsers.
 *
 * Handles:
 *  - Standard W3C mapping (Xbox / X-Input / modern Switch & Android)
 *  - Non-standard 8BitDo Android D-Input (vendor 2dc8 button offsets)
 *  - Switch Pro / 8BitDo Switch mode + HID hat-switch D-pad (axes[9])
 *  - Left analog stick & axes[6]/axes[7] D-pad fallback with deadzone
 *  - Auto-hides giant on-screen touch circles while using the controller
 *    (tapping the screen brings touch controls right back)
 */
(function () {
  'use strict';

  var ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'sword', 'power', 'start'];
  var STICK_DEAD = 0.35;
  var BTN_THRESHOLD = 0.45;
  var prev = {};
  var prevMute = false;
  var connectedCount = 0;

  function btnDown(gp, idx) {
    if (!gp.buttons || idx < 0 || idx >= gp.buttons.length) return false;
    var b = gp.buttons[idx];
    if (typeof b === 'number') return b > BTN_THRESHOLD;
    return !!(b && (b.pressed || b.value > BTN_THRESHOLD));
  }

  function axisVal(gp, idx) {
    if (!gp.axes || idx < 0 || idx >= gp.axes.length) return 0;
    var v = gp.axes[idx];
    return typeof v === 'number' && isFinite(v) ? v : 0;
  }

  // Linux/Android HID hat switch mapped to [-1, 1] by Chromium.
  // Neutral / centered is typically > 1.1 (e.g. 1.2857 or 3.2857).
  function readHat(v, out) {
    if (!(v >= -1.08 && v <= 1.08)) return;
    var tol = 0.14;
    if (Math.abs(v - (-1.0)) < tol || Math.abs(v - (-0.714)) < tol || Math.abs(v - 1.0) < tol) out.up = true;
    if (Math.abs(v - (-0.714)) < tol || Math.abs(v - (-0.429)) < tol || Math.abs(v - (-0.143)) < tol) out.right = true;
    if (Math.abs(v - (-0.143)) < tol || Math.abs(v - 0.143) < tol || Math.abs(v - 0.429) < tol) out.down = true;
    if (Math.abs(v - 0.429) < tol || Math.abs(v - 0.714) < tol || Math.abs(v - 1.0) < tol) out.left = true;
  }

  function isEightBitDoAndroid(gp) {
    if (gp.mapping === 'standard') return false;
    var id = String(gp.id || '');
    return gp.buttons.length >= 12 &&
      /8bitdo|2dc8/i.test(id) &&
      !/switch|pro controller|joy-?con|057e/i.test(id);
  }

  function readGamepad(gp, out) {
    // Directions: D-pad buttons, left analog stick, alternate D-pad axes, hat switch
    if (btnDown(gp, 12)) out.up = true;
    if (btnDown(gp, 13)) out.down = true;
    if (btnDown(gp, 14)) out.left = true;
    if (btnDown(gp, 15)) out.right = true;

    var lx = axisVal(gp, 0), ly = axisVal(gp, 1);
    if (lx < -STICK_DEAD) out.left = true;
    if (lx > STICK_DEAD) out.right = true;
    if (ly < -STICK_DEAD) out.up = true;
    if (ly > STICK_DEAD) out.down = true;

    if (gp.mapping !== 'standard') {
      if (gp.axes && gp.axes.length >= 8) {
        var dx = axisVal(gp, 6), dy = axisVal(gp, 7);
        if (dx < -STICK_DEAD) out.left = true;
        if (dx > STICK_DEAD) out.right = true;
        if (dy < -STICK_DEAD) out.up = true;
        if (dy > STICK_DEAD) out.down = true;
      }
      if (gp.axes && gp.axes.length >= 10) {
        readHat(gp.axes[9], out);
      }
    }

    // Face & shoulder buttons
    if (isEightBitDoAndroid(gp)) {
      // Raw 8BitDo Android D-Input layout (vendor 2dc8: gap at indices 2 and 5)
      if (btnDown(gp, 0) || btnDown(gp, 1)) out.jump = true;
      if (btnDown(gp, 3) || btnDown(gp, 7) || btnDown(gp, 9)) out.sword = true;
      if (btnDown(gp, 4) || btnDown(gp, 6) || btnDown(gp, 8)) out.power = true;
      if (btnDown(gp, 10)) out.mute = true;
      if (btnDown(gp, 11)) out.start = true;
    } else {
      // Standard W3C & Switch / SNES / Xbox layout:
      // Bottom (0) & Right (1) = Jump (works identically in Xbox A/B and 8BitDo B/A!)
      // Left (2) & R/ZR (5, 7) = Sword
      // Top (3) & L/ZL (4, 6)  = Power
      // Select/- (8)           = Mute
      // Start/+ (9)            = Start / Pause
      if (btnDown(gp, 0) || btnDown(gp, 1)) out.jump = true;
      if (btnDown(gp, 2) || btnDown(gp, 5) || btnDown(gp, 7)) out.sword = true;
      if (btnDown(gp, 3) || btnDown(gp, 4) || btnDown(gp, 6)) out.power = true;
      if (btnDown(gp, 8)) out.mute = true;
      if (btnDown(gp, 9)) out.start = true;
    }
  }

  function getPads() {
    if (!navigator || typeof navigator.getGamepads !== 'function') return [];
    try {
      var list = navigator.getGamepads();
      return list ? list : [];
    } catch (e) {
      return [];
    }
  }

  function setPadActive(on) {
    G.input.padActive = on;
    if (document.body && document.body.classList) {
      document.body.classList.toggle('pad-active', !!on);
    }
  }

  function syncConnected(pads) {
    var first = null, count = 0;
    for (var i = 0; i < pads.length; i++) {
      var gp = pads[i];
      if (gp && gp.connected !== false) {
        count++;
        if (!first) first = gp;
      }
    }
    connectedCount = count;
    G.input.gamepad = count > 0;
    G.input.gamepadName = first ? String(first.id || 'Controller') : '';
    if (count === 0 && G.input.padActive) {
      setPadActive(false);
    }
  }

  function poll() {
    var pads = getPads();
    syncConnected(pads);
    if (connectedCount === 0) {
      for (var k = 0; k < ACTIONS.length; k++) {
        var ak = ACTIONS[k];
        if (prev[ak]) { G.input.releaseFrom('pad', ak); prev[ak] = false; }
      }
      prevMute = false;
      return;
    }

    var next = { left: false, right: false, up: false, down: false, jump: false, sword: false, power: false, start: false, mute: false };
    for (var i = 0; i < pads.length; i++) {
      var gp = pads[i];
      if (gp && gp.connected !== false) readGamepad(gp, next);
    }

    var anyActive = false;
    for (var j = 0; j < ACTIONS.length; j++) {
      var a = ACTIONS[j];
      if (next[a]) anyActive = true;
      if (next[a] && !prev[a]) G.input.pressFrom('pad', a);
      else if (!next[a] && prev[a]) G.input.releaseFrom('pad', a);
      prev[a] = next[a];
    }

    if (next.mute) anyActive = true;
    if (next.mute && !prevMute && G.audio && G.audio.toggleMute) G.audio.toggleMute();
    prevMute = next.mute;

    if (anyActive) {
      if (G.audio && G.audio.unlock) G.audio.unlock();
      if (!G.input.padActive) setPadActive(true);
    }
  }

  window.addEventListener('gamepadconnected', function (e) {
    G.input.gamepad = true;
    G.input.gamepadName = (e && e.gamepad && e.gamepad.id) ? String(e.gamepad.id) : 'Controller';
    setPadActive(true);
    if (G.audio && G.audio.unlock) G.audio.unlock();
  });

  window.addEventListener('gamepaddisconnected', function () {
    syncConnected(getPads());
    G.input.releaseSource('pad');
    prev = {};
    prevMute = false;
  });

  window.addEventListener('blur', function () { prev = {}; prevMute = false; });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { prev = {}; prevMute = false; }
  });

  G.input.addPoller(poll);
})();
