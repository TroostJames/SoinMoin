/*
 * touch.js  (CORE)
 * ----------------
 * On-screen buttons for tablets and phones. They feed the same named actions as
 * the keyboard (see input.js), so game code does not care which one is used.
 * Shown on touch screens; add ?touch to the address to see them on a computer.
 */
(function () {
  'use strict';

  var root = document.getElementById('touch');

  function show() {
    if (G.input.touch) return;
    G.input.touch = true;              // screens use this to change "ENTER" hints
    document.body.classList.add('touch');
    window.dispatchEvent(new Event('resize'));
  }

  // Button size, picked with the + and - buttons and remembered on this device.
  var SIZES = [0.7, 0.85, 1, 1.2, 1.4, 1.6];
  var size = 2;
  try {
    var saved = SIZES.indexOf(Number(localStorage.getItem('soinmoin.buttonSize')));
    if (saved >= 0) size = saved;
  } catch (e) { /* storage blocked: start at normal size */ }

  function applySize() {
    if (!root) return;
    // Never so big that the left and right button groups run into each other.
    var k = Math.min(SIZES[size], window.innerWidth / 460, window.innerHeight / 420);
    root.style.setProperty('--k', k);
  }

  function changeSize(by) {
    size = Math.max(0, Math.min(SIZES.length - 1, size + by));
    try { localStorage.setItem('soinmoin.buttonSize', SIZES[size]); } catch (e) { /* not saved */ }
    applySize();
  }

  window.addEventListener('resize', applySize);
  applySize();

  // Which button each finger is on: pointerId -> element or null.
  var fingers = {};

  function unlock() { if (G.audio && G.audio.unlock) G.audio.unlock(); }

  function buttonAt(e) {
    var el = document.elementFromPoint(e.clientX, e.clientY);
    return el && el.closest ? el.closest('#touch [data-action]') : null;
  }

  function holders(btn) {
    var n = 0;
    for (var id in fingers) if (fingers[id] === btn) n++;
    return n;
  }

  // Move a finger to a button (or to nothing). Sliding between buttons works.
  function moveFinger(id, btn) {
    var old = fingers[id] || null;
    if (old === btn) return;
    fingers[id] = btn;
    if (old && !holders(old)) {
      old.classList.remove('on');
      G.input.release(old.dataset.action);
    }
    if (btn && holders(btn) === 1) {
      btn.classList.add('on');
      if (btn.dataset.action === 'mute') G.audio.toggleMute();
      else if (btn.dataset.action === 'bigger') changeSize(1);
      else if (btn.dataset.action === 'smaller') changeSize(-1);
      else G.input.press(btn.dataset.action);
    }
  }

  function lift(e) {
    if (!(e.pointerId in fingers)) return;
    moveFinger(e.pointerId, null);
    delete fingers[e.pointerId];
  }

  function liftAll() {
    for (var id in fingers) lift({ pointerId: id });
  }

  window.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') show();
    unlock();
    if (!G.input.touch) return;
    fingers[e.pointerId] = null;
    moveFinger(e.pointerId, buttonAt(e));
  });
  window.addEventListener('pointermove', function (e) {
    if (e.pointerId in fingers) moveFinger(e.pointerId, buttonAt(e));
  });
  window.addEventListener('pointerup', function (e) { unlock(); lift(e); });   // iPads allow sound on release
  window.addEventListener('pointercancel', lift);
  window.addEventListener('blur', liftAll);
  document.addEventListener('visibilitychange', function () { if (document.hidden) liftAll(); });

  // No scrolling, zooming, text selection or long-press menus while playing.
  // (The play-together panel is ordinary HTML with text boxes, so it is left alone.)
  function inNetPanel(e) {
    return !!(e.target && e.target.closest && e.target.closest('#net, #netbtn, #toolbtn, #tools, #toolkinds'));
  }
  ['touchstart', 'touchmove', 'touchend'].forEach(function (type) {
    document.addEventListener(type, function (e) { if (!inNetPanel(e)) e.preventDefault(); }, { passive: false });
  });
  document.addEventListener('contextmenu', function (e) { if (G.input.touch) e.preventDefault(); });

  // Custom button labels/layout API (used by Crazy Land & Mini Games to adapt controls per stage).
  var DEFAULT_LABELS = { left: '\u25c0\ufe0e', right: '\u25b6\ufe0e', up: '\u25b2\ufe0e', down: '\u25bc\ufe0e', jump: 'JUMP', sword: 'SWORD', power: 'POWER' };
  G.touch = {
    setMode: function (crazyOn, labels, opts) {
      opts = opts || {};
      if (crazyOn) document.body.classList.add('crazy');
      else document.body.classList.remove('crazy');
      if (opts.dpad) document.body.classList.add('dpad');
      else document.body.classList.remove('dpad');
      var map = labels || DEFAULT_LABELS;
      Object.keys(DEFAULT_LABELS).forEach(function (act) {
        var el = root ? root.querySelector('[data-action="' + act + '"]') : null;
        if (el) el.textContent = map[act] || DEFAULT_LABELS[act];
      });
      applySize();
    },
    reset: function () { G.touch.setMode(false, DEFAULT_LABELS, { dpad: false }); }
  };

  if (!root) return;
  if (G.params.touch ||(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) show();
})();
