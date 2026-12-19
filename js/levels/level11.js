/*
 * level11.js  (Volcano World - Stage 3)
 * -------------------------------------
 * Ember Ridge: high volcanic rock islands floating above a bubbling sea of lava!
 */
(function () {
  'use strict';
  var W = 196;
  var rows = [];
  for (var r = 0; r < 15; r++) rows.push(new Array(W + 1).join('.').split(''));
  function set(x, y, ch) { if (y >= 0 && y < 15 && x >= 0 && x < W) rows[y][x] = ch; }
  function fill(x0, x1, y0, y1, ch) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) set(x, y, ch);
  }
  function pillarIsland(x0, x1, topY) {
    fill(x0, x1, topY, 13, '#');
  }

  // Bubbling lava sea across the entire bottom row
  fill(0, W - 1, 14, 14, 'L');

  // Launch ridge
  pillarIsland(0, 14, 12);
  set(8, 8, '1');
  set(10, 8, '8');

  // Stepping ridge pillars
  pillarIsland(18, 25, 11);
  fill(28, 33, 9, 9, 'T');
  set(30, 5, '2');
  pillarIsland(36, 44, 10);
  fill(39, 42, 6, 6, 'B');
  set(40, 6, '6');

  // Twin-level lava crossing
  fill(47, 54, 8, 8, 'T');
  fill(48, 56, 12, 12, '=');
  pillarIsland(60, 70, 11);
  set(65, 7, '3');

  // Floating ridge hop
  fill(73, 79, 9, 9, 'T');
  pillarIsland(82, 96, 12);
  set(89, 8, '1');
  set(91, 8, '7');

  // Second half: high ember peaks
  fill(99, 105, 10, 10, 'T');
  pillarIsland(108, 116, 11);
  set(112, 7, '4');
  fill(119, 126, 8, 8, 'T');
  fill(120, 128, 12, 12, '=');
  pillarIsland(132, 140, 10);
  set(136, 6, '5');
  fill(143, 149, 9, 9, 'T');
  pillarIsland(152, 160, 11);
  set(156, 7, '?');

  // Final victory ridge & goal flag
  pillarIsland(164, 195, 12);
  fill(173, 173, 11, 11, 'S');
  fill(174, 174, 10, 11, 'S');
  fill(175, 175, 9, 11, 'S');
  fill(176, 176, 8, 11, 'S');
  fill(177, 177, 7, 11, 'S');

  G.levels.register('11', {
    name: 'Ember Ridge',
    theme: 'volcano',
    music: 'volcano',
    start: { x: 2, y: 11 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'magmite', x: 21, y: 10 },
      { type: 'emberbat', x: 30, y: 7, range: 2 },
      { type: 'cinderspike', x: 40, y: 9 },
      { type: 'emberbat', x: 51, y: 6, range: 2 },
      { type: 'lavablob', x: 62, y: 10 },
      { type: 'magmite', x: 64, y: 10 },
      { type: 'cinderspike', x: 68, y: 10 },
      { type: 'emberbat', x: 76, y: 7, range: 2 },
      { type: 'checkpoint', x: 85, y: 11 },
      { type: 'magmite', x: 93, y: 11 },
      { type: 'emberbat', x: 102, y: 8, range: 2 },
      { type: 'cinderspike', x: 112, y: 10 },
      { type: 'emberbat', x: 122, y: 6, range: 3 },
      { type: 'magmite', x: 136, y: 9 },
      { type: 'emberbat', x: 146, y: 7, range: 2 },
      { type: 'cinderspike', x: 156, y: 10 },
      { type: 'lavablob', x: 166, y: 11 },
      { type: 'magmite', x: 169, y: 11 },
      { type: 'goal', x: 188, y: 11 }
    ]
  });
})();
