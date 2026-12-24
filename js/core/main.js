/*
 * main.js  (CORE - loaded LAST)
 * -----------------------------
 * Sets up the canvas, runs the fixed-timestep game loop and picks the first scene.
 *   index.html                     -> title / pick screen
 *   index.html?level=test          -> straight into a level (also ?level=1 ... 4)
 *   index.html?level=2&hero=moin&debug   (debug draws hitboxes)
 */
(function () {
  'use strict';

  var canvas = document.getElementById('game');
  canvas.width = G.W;
  canvas.height = G.H;
  var ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  G.canvas = canvas;
  G.ctx = ctx;

  // Scale the 256x240 screen up by a whole number so pixels stay square and crisp.
  function resize() {
    var s = Math.min(window.innerWidth / G.W, window.innerHeight / G.H);
    // Tablets have small dense pixels, so there we fill the screen instead.
    s = s >= 1 && !G.input.touch ? Math.floor(s) : s;
    canvas.style.width = Math.floor(G.W * s) + 'px';
    canvas.style.height = Math.floor(G.H * s) + 'px';
  }
  window.addEventListener('resize', resize);
  resize();

  // ---- fixed timestep loop: logic always runs at exactly 60 steps per second ----
  var STEP = G.CONFIG.STEP;
  var acc = 0, last = performance.now();

  function step() {
    G.scenes.update(STEP);
    G.input.endStep();
  }

  function frame(now) {
    var dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;          // tab was hidden: don't try to catch up
    acc += dt;
    var n = 0;
    while (acc >= STEP && n < 5) { step(); acc -= STEP; n++; }
    if (n === 5) acc = 0;
    G.scenes.draw(ctx);
    if (G.net && G.net.frameDrawn) G.net.frameDrawn(n);   // playing together: share the picture
    requestAnimationFrame(frame);
  }

  // For testing from the browser console / headless checks: G.runSteps(120)
  G.runSteps = function (n) {
    for (var i = 0; i < n; i++) step();
    G.scenes.draw(ctx);
    if (G.net && G.net.frameDrawn) G.net.frameDrawn(n);
  };

  // ---- first scene ----
  if (G.params.level) {
    G.game.newGame(G.game.hero);
    G.game.startLevel(G.params.level);
  } else if (!G.game.tryResume || !G.game.tryResume()) {
    G.scenes.go('title');
  }
  requestAnimationFrame(frame);
})();
