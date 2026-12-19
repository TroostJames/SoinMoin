/*
 * level9.js  (Volcano World - Stage 1)
 * ------------------------------------
 * Crash Landing: rocky volcano rim after the rocket crash, smoking lava pools,
 * obsidian hover-ledges, and plenty of ? blocks!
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
  function lavaPool(x0, x1) {
    fill(x0, x1, 13, 13, '.');
    fill(x0, x1, 14, 14, 'L');
  }
  function stairs(x, h, dir) {
    for (var i = 0; i < h; i++) {
      var col = dir > 0 ? x + i : x + (h - 1 - i);
      fill(col, col, 12 - i, 12, 'S');
    }
  }

  // Volcanic basalt floor
  fill(0, W - 1, 13, 14, '#');

  // Opening power-up row
  set(12, 9, '1');
  fill(14, 18, 9, 9, 'B');
  set(16, 9, '6');

  // Lava pool #1 with obsidian ledge
  lavaPool(26, 30);
  fill(27, 29, 10, 10, 'T');

  // Craggy step ridge
  fill(36, 40, 12, 12, '#');
  fill(38, 40, 11, 11, '#');
  set(44, 9, '2');

  // Lava pool #2 with bridge
  lavaPool(50, 56);
  fill(51, 55, 11, 11, '=');

  // Brick canopy + ? boxes
  fill(64, 72, 9, 9, 'B');
  set(66, 9, '3');
  set(70, 9, '8');
  lavaPool(78, 84);
  fill(79, 83, 10, 10, 'T');

  // Mid-level checkpoint island
  fill(90, 102, 13, 14, '#');
  set(96, 9, '1');

  // Lava pool #3 & high ridge
  lavaPool(106, 112);
  fill(107, 111, 10, 10, 'T');
  fill(118, 126, 9, 9, 'T');
  set(122, 5, '4');
  lavaPool(130, 136);
  fill(131, 135, 11, 11, '=');

  // Final run + volcanic stairs to goal flag
  fill(144, 150, 9, 9, 'B');
  set(147, 9, '7');
  set(154, 9, '1');
  lavaPool(158, 162);
  fill(159, 161, 10, 10, 'T');
  stairs(168, 6, 1);

  G.levels.register('9', {
    name: 'Crash Landing',
    theme: 'volcano',
    music: 'volcano',
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'magmite', x: 18, y: 12 },
      { type: 'emberbat', x: 28, y: 8, range: 2 },
      { type: 'cinderspike', x: 42, y: 12 },
      { type: 'lavablob', x: 58, y: 12 },
      { type: 'magmite', x: 60, y: 12 },
      { type: 'magmite', x: 68, y: 12 },
      { type: 'emberbat', x: 81, y: 8, range: 2 },
      { type: 'checkpoint', x: 92, y: 12 },
      { type: 'cinderspike', x: 100, y: 12 },
      { type: 'emberbat', x: 109, y: 8, range: 2 },
      { type: 'lavablob', x: 115, y: 12 },
      { type: 'magmite', x: 122, y: 8 },
      { type: 'cinderspike', x: 126, y: 12 },
      { type: 'emberbat', x: 133, y: 9, range: 2 },
      { type: 'magmite', x: 146, y: 12 },
      { type: 'cinderspike', x: 151, y: 12 },
      { type: 'emberbat', x: 160, y: 8, range: 2 },
      { type: 'goal', x: 182, y: 12 }
    ]
  });
})();
