/*
 * level8.js  (Space World - Stage 4 Finale)
 * -----------------------------------------
 * Star Fortress: final sci-fi citadel showdown against Oh No over a plasma bridge!
 * Cut the bridge with the axe (or defeat Oh No!) to save the galaxy.
 */
(function () {
  'use strict';
  var W = 176;
  var rows = [];
  for (var r = 0; r < 15; r++) rows.push(new Array(W + 1).join('.').split(''));
  function set(x, y, ch) { if (y >= 0 && y < 15 && x >= 0 && x < W) rows[y][x] = ch; }
  function fill(x0, x1, y0, y1, ch) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) set(x, y, ch);
  }
  function plasmaPit(x0, x1) {
    fill(x0, x1, 13, 13, '.');
    fill(x0, x1, 14, 14, 'L');
  }

  // Fortress ceiling & floor
  fill(0, W - 1, 0, 1, '#');
  fill(0, W - 1, 13, 14, '#');
  // Solid wall sealing the far right behind the axe chamber
  fill(170, 175, 2, 12, '#');

  // Entry armory
  set(10, 9, '1');
  set(14, 9, '?');
  set(18, 9, '3');

  // Fortress gauntlets with pillars & plasma
  plasmaPit(24, 28);
  fill(34, 35, 2, 7, '#');
  fill(38, 43, 9, 9, 'T');
  plasmaPit(46, 51);
  fill(47, 50, 11, 11, '=');

  fill(56, 62, 9, 9, 'B');
  set(59, 9, '4');
  plasmaPit(66, 70);

  // Mid-fortress checkpoint chamber
  fill(74, 86, 13, 14, '#');
  set(80, 9, '1');
  set(82, 9, '?');

  // Upper/lower plasma hall
  plasmaPit(90, 96);
  fill(91, 95, 10, 10, 'T');
  fill(102, 103, 2, 6, '#');
  plasmaPit(108, 112);
  fill(118, 124, 9, 9, 'B');
  set(121, 9, '5');
  plasmaPit(128, 132);

  // Final pre-boss rest & power-up
  set(137, 9, '1');
  set(139, 9, '?');

  // Final Oh No Boss Arena:
  // Bridge '=' spans tiles 142..157 on row 13, plasma 'L' underneath on row 14.
  // Axe stands at (158, 12) on solid floor '#' starting at tile 158 (exact ohno.js rule!).
  fill(142, 157, 13, 13, '=');
  fill(142, 157, 14, 14, 'L');
  fill(158, 175, 13, 14, '#');

  G.levels.register('8', {
    name: 'Star Fortress',
    theme: 'station',
    music: 'castle',
    afterBoss: 'win',
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'gomno', x: 16, y: 12 },
      { type: 'spikeno', x: 31, y: 12 },
      { type: 'flapno', x: 40, y: 7, range: 2 },
      { type: 'spikeno', x: 54, y: 12 },
      { type: 'gomno', x: 60, y: 12 },
      { type: 'flapno', x: 68, y: 8, range: 3 },
      { type: 'checkpoint', x: 76, y: 12 },
      { type: 'gomno', x: 84, y: 12 },
      { type: 'flapno', x: 93, y: 8, range: 2 },
      { type: 'spikeno', x: 100, y: 12 },
      { type: 'gomno', x: 115, y: 12 },
      { type: 'spikeno', x: 123, y: 12 },
      { type: 'flapno', x: 130, y: 8, range: 2 },
      { type: 'checkpoint', x: 135, y: 12 },
      { type: 'ohno', x: 150, y: 12 },
      { type: 'axe', x: 158, y: 12 }
    ]
  });
})();
