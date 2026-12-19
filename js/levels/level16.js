/*
 * level16.js  (Venus World - Stage 3)
 * -----------------------------------
 * Copper Archway: sky-high copper plateaus & hover-pads over a glowing sulfur sea!
 */
(function () {
  'use strict';
  var W = 198;
  var rows = [];
  for (var r = 0; r < 15; r++) rows.push(new Array(W + 1).join('.').split(''));
  function set(x, y, ch) { if (y >= 0 && y < 15 && x >= 0 && x < W) rows[y][x] = ch; }
  function fill(x0, x1, y0, y1, ch) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) set(x, y, ch);
  }
  function pillarIsland(x0, x1, topY) {
    fill(x0, x1, topY, 13, '#');
  }

  // Glowing acid sulfur sea across the bottom
  fill(0, W - 1, 14, 14, 'L');

  // Launch mesa
  pillarIsland(0, 14, 12);
  set(8, 8, '1');
  set(10, 8, '8');

  // Rising copper arches
  pillarIsland(18, 25, 11);
  fill(28, 33, 9, 9, 'T');
  set(30, 5, '6');
  pillarIsland(36, 44, 10);
  fill(39, 42, 6, 6, 'B');
  set(40, 6, '7');

  // Twin-level acid bridge crossing
  fill(47, 54, 8, 8, 'T');
  fill(48, 56, 12, 12, '=');
  pillarIsland(60, 70, 11);
  set(65, 7, '3');

  // High cloud deck
  fill(73, 79, 9, 9, 'T');
  pillarIsland(82, 96, 12);
  set(89, 8, '1');
  set(91, 8, '8');

  // Second half: golden spires
  fill(99, 105, 10, 10, 'T');
  pillarIsland(108, 116, 11);
  set(112, 7, '4');
  fill(119, 126, 8, 8, 'T');
  fill(120, 128, 12, 12, '=');
  pillarIsland(132, 140, 10);
  set(136, 6, '5');
  fill(143, 149, 9, 9, 'T');
  pillarIsland(152, 160, 11);
  set(156, 7, '6');

  // Final victory mesa & stairs to goal flag
  pillarIsland(164, 197, 12);
  fill(175, 175, 11, 11, 'S');
  fill(176, 176, 10, 11, 'S');
  fill(177, 177, 9, 11, 'S');
  fill(178, 178, 8, 11, 'S');
  fill(179, 179, 7, 11, 'S');

  G.levels.register('16', {
    name: 'Copper Archway',
    theme: 'venus',
    music: 'venus',
    gravityScale: 0.86,
    start: { x: 2, y: 11 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'sulfurslime', x: 21, y: 10 },
      { type: 'cloudray', x: 30, y: 7, range: 2 },
      { type: 'spikestar', x: 40, y: 9 },
      { type: 'cloudray', x: 51, y: 6, range: 2 },
      { type: 'sulfurslime', x: 63, y: 10 },
      { type: 'spikestar', x: 68, y: 10 },
      { type: 'cloudray', x: 76, y: 7, range: 2 },
      { type: 'checkpoint', x: 85, y: 11 },
      { type: 'sulfurslime', x: 93, y: 11 },
      { type: 'cloudray', x: 102, y: 8, range: 2 },
      { type: 'spikestar', x: 112, y: 10 },
      { type: 'cloudray', x: 122, y: 6, range: 3 },
      { type: 'sulfurslime', x: 136, y: 9 },
      { type: 'cloudray', x: 146, y: 7, range: 2 },
      { type: 'spikestar', x: 156, y: 10 },
      { type: 'sulfurslime', x: 169, y: 11 },
      { type: 'goal', x: 190, y: 11 }
    ]
  });
})();
