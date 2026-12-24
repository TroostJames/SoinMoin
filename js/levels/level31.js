/*
 * level31.js  (Galaxy World - Stage 8)
 * ------------------------------------
 * Black Hole Edge: ultra-floaty deep-space gauntlet with Star Mushrooms & Quadruple clones!
 */
(function () {
  'use strict';
  var W = 190;
  var rows = [];
  for (var r = 0; r < 15; r++) rows.push(new Array(W + 1).join('.').split(''));
  function set(x, y, ch) { if (y >= 0 && y < 15 && x >= 0 && x < W) rows[y][x] = ch; }
  function fill(x0, x1, y0, y1, ch) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) set(x, y, ch);
  }
  function plasma(x0, x1) { fill(x0, x1, 13, 13, '.'); fill(x0, x1, 14, 14, 'L'); }

  fill(0, 14, 13, 14, '#');
  set(6, 9, 'Q');   // Quadruple clones!
  set(9, 9, 'R');   // Star Mushroom!
  set(12, 9, '6');  // Shield

  // Floating abyss stepping pads
  plasma(15, 84);
  fill(17, 22, 11, 11, 'T');
  fill(26, 31, 9, 9, 'T');
  fill(35, 41, 7, 7, '=');
  set(38, 4, '8');
  fill(45, 50, 10, 10, 'T');
  fill(54, 60, 7, 7, 'T');
  set(57, 4, 'F');
  fill(64, 70, 9, 9, '=');
  fill(74, 81, 11, 11, 'T');

  // Checkpoint gravity anchor
  fill(85, 98, 13, 14, '#');
  fill(88, 94, 9, 9, 'B');
  set(91, 9, '7');

  // Deep event-horizon leaps
  plasma(99, 162);
  fill(101, 107, 10, 10, 'T');
  fill(111, 117, 7, 7, 'T');
  set(114, 4, 'M');
  fill(121, 128, 10, 10, '=');
  fill(132, 138, 6, 6, 'T');
  set(135, 3, 'R');
  fill(142, 149, 9, 9, 'T');
  fill(153, 160, 11, 11, '=');

  fill(163, W - 1, 13, 14, '#');
  fill(168, 172, 9, 9, 'B');
  set(170, 9, '5');

  G.levels.register('31', {
    name: 'Black Hole Edge',
    theme: 'galaxy',
    gravityScale: 0.60,
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'ufo', x: 24, y: 6, range: 3 },
      { type: 'spikestar', x: 38, y: 6 },
      { type: 'cloudray', x: 50, y: 5, range: 4 },
      { type: 'zapbot', x: 57, y: 6 },
      { type: 'ufo', x: 70, y: 6, range: 3 },
      { type: 'blorb', x: 77, y: 10 },
      { type: 'checkpoint', x: 89, y: 12 },
      { type: 'spikestar', x: 96, y: 12 },
      { type: 'ufo', x: 106, y: 6, range: 3 },
      { type: 'cloudray', x: 120, y: 5, range: 4 },
      { type: 'zapbot', x: 124, y: 9 },
      { type: 'spikestar', x: 135, y: 5 },
      { type: 'ufo', x: 148, y: 6, range: 3 },
      { type: 'rock', x: 92, y: 4 },
      { type: 'rock', x: 166, y: 4 },
      { type: 'goal', x: 182, y: 12 }
    ]
  });
})();
