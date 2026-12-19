/*
 * level21.js  (Ocean World - Stage 3)
 * -----------------------------------
 * Storm Reef: choppy above-water arches, fast jumps, and high-tide thrills!
 */
(function () {
  'use strict';
  var W = 185;
  var rows = [];
  for (var r = 0; r < 15; r++) rows.push(new Array(W + 1).join('.').split(''));
  function set(x, y, ch) { if (y >= 0 && y < 15 && x >= 0 && x < W) rows[y][x] = ch; }
  function fill(x0, x1, y0, y1, ch) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) set(x, y, ch);
  }
  function waterPool(x0, x1) {
    fill(x0, x1, 13, 13, '.');
    fill(x0, x1, 14, 14, 'L');
  }

  fill(0, W - 1, 13, 14, '#');

  // Opening reef dock
  set(9, 9, '9');
  set(12, 9, '8');
  waterPool(18, 28);
  fill(19, 23, 10, 10, 'T');
  fill(25, 27, 8, 8, 'T');

  // Twin sea arches
  fill(34, 42, 9, 9, 'B');
  set(38, 9, '4');
  waterPool(46, 62);
  fill(47, 51, 11, 11, '=');
  fill(54, 58, 9, 9, 'T');
  fill(60, 62, 11, 11, 'T');

  // Mid-reef rock island
  fill(68, 74, 10, 10, 'B');
  set(71, 10, '7');
  set(76, 9, '6');

  // Wild high-tide sprint
  waterPool(84, 102);
  fill(85, 89, 10, 10, 'T');
  fill(92, 96, 8, 8, 'T');
  fill(98, 101, 10, 10, '=');

  // Reef brick fortress run
  fill(110, 118, 9, 9, 'B');
  set(114, 9, '9');
  waterPool(124, 136);
  fill(125, 135, 11, 11, '=');
  fill(142, 150, 9, 9, 'T');
  set(146, 6, '5');

  // Final gap to goal
  waterPool(154, 164);
  fill(155, 159, 10, 10, 'T');
  fill(161, 163, 8, 8, 'T');
  fill(165, 184, 13, 14, '#');

  G.levels.register('21', {
    name: 'Storm Reef',
    theme: 'ocean',
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'crabbot', x: 14, y: 12 },
      { type: 'jellybob', x: 23, y: 7, range: 3 },
      { type: 'puffer', x: 36, y: 12 },
      { type: 'crabbot', x: 40, y: 8 },
      { type: 'jellybob', x: 52, y: 8, range: 2 },
      { type: 'jellybob', x: 60, y: 6, range: 3 },
      { type: 'puffer', x: 70, y: 12 },
      { type: 'checkpoint', x: 79, y: 12 },
      { type: 'jellybob', x: 88, y: 7, range: 3 },
      { type: 'crabbot', x: 94, y: 7 },
      { type: 'puffer', x: 106, y: 12 },
      { type: 'crabbot', x: 112, y: 8 },
      { type: 'puffer', x: 116, y: 12 },
      { type: 'jellybob', x: 130, y: 8, range: 3 },
      { type: 'crabbot', x: 146, y: 8 },
      { type: 'jellybob', x: 158, y: 6, range: 3 },
      { type: 'goal', x: 175, y: 12 }
    ]
  });
})();
