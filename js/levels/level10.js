/*
 * level10.js  (Volcano World - Stage 2)
 * -------------------------------------
 * Magma Caverns: deep glowing basalt cave with hanging rock pillars & molten pools.
 */
(function () {
  'use strict';
  var W = 184;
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

  // Cavern roof & floor
  fill(0, W - 1, 0, 1, '#');
  fill(0, W - 1, 13, 14, '#');

  // Section 1
  set(10, 9, '1');
  fill(14, 18, 9, 9, 'B');
  set(16, 9, '7');
  fill(22, 23, 2, 7, '#');
  lavaPool(26, 31);
  fill(27, 30, 10, 10, 'T');

  // Two-tier cavern walk
  fill(36, 44, 9, 9, 'T');
  set(40, 6, '2');
  lavaPool(48, 54);
  fill(49, 53, 11, 11, '=');
  fill(58, 59, 2, 8, '#');

  // Power-up alcove
  fill(64, 70, 9, 9, 'B');
  set(66, 9, '3');
  set(68, 9, '6');
  lavaPool(74, 80);
  fill(75, 79, 10, 10, 'T');

  // Mid-cave checkpoint
  set(88, 9, '1');

  // Hanging pillar & magma gauntlet
  fill(96, 97, 2, 8, '#');
  lavaPool(100, 106);
  fill(101, 105, 11, 11, '=');
  fill(112, 120, 9, 9, 'T');
  set(116, 6, '4');
  lavaPool(124, 130);
  fill(125, 129, 10, 10, 'T');
  fill(134, 135, 2, 7, '#');
  fill(140, 146, 9, 9, 'B');
  set(143, 9, '5');
  set(145, 9, '8');

  // Lava pit before exit
  lavaPool(152, 158);
  fill(153, 157, 10, 10, 'T');
  fill(164, 166, 12, 12, 'S');
  fill(165, 166, 11, 11, 'S');

  G.levels.register('10', {
    name: 'Magma Caverns',
    theme: 'magma',
    music: 'volcano',
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'magmite', x: 16, y: 12 },
      { type: 'cinderspike', x: 34, y: 12 },
      { type: 'magmite', x: 40, y: 8 },
      { type: 'lavablob', x: 45, y: 12 },
      { type: 'emberbat', x: 51, y: 8, range: 2 },
      { type: 'cinderspike', x: 64, y: 12 },
      { type: 'magmite', x: 69, y: 12 },
      { type: 'emberbat', x: 77, y: 8, range: 2 },
      { type: 'checkpoint', x: 85, y: 12 },
      { type: 'cinderspike', x: 93, y: 12 },
      { type: 'emberbat', x: 103, y: 8, range: 3 },
      { type: 'magmite', x: 116, y: 8 },
      { type: 'cinderspike', x: 118, y: 12 },
      { type: 'emberbat', x: 127, y: 8, range: 2 },
      { type: 'lavablob', x: 138, y: 12 },
      { type: 'magmite', x: 142, y: 12 },
      { type: 'cinderspike', x: 148, y: 12 },
      { type: 'emberbat', x: 155, y: 8, range: 2 },
      { type: 'goal', x: 176, y: 12 }
    ]
  });
})();
