/*
 * level15.js  (Venus World - Stage 2)
 * -----------------------------------
 * Acid Geysers: ancient bronze-violet temple cavern with bubbling sulfur vents!
 */
(function () {
  'use strict';
  var W = 186;
  var rows = [];
  for (var r = 0; r < 15; r++) rows.push(new Array(W + 1).join('.').split(''));
  function set(x, y, ch) { if (y >= 0 && y < 15 && x >= 0 && x < W) rows[y][x] = ch; }
  function fill(x0, x1, y0, y1, ch) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) set(x, y, ch);
  }
  function acidPool(x0, x1) {
    fill(x0, x1, 13, 13, '.');
    fill(x0, x1, 14, 14, 'L');
  }

  // Temple ceiling & floor
  fill(0, W - 1, 0, 1, '#');
  fill(0, W - 1, 13, 14, '#');

  // Opening alcove
  set(10, 9, '1');
  fill(14, 18, 9, 9, 'B');
  set(16, 9, '7');
  fill(22, 23, 2, 7, '#');
  acidPool(26, 32);
  fill(27, 31, 10, 10, 'T');

  // Two-tier copper deck
  fill(38, 46, 9, 9, 'T');
  set(42, 6, '6');
  acidPool(50, 56);
  fill(51, 55, 11, 11, '=');
  fill(60, 61, 2, 8, '#');

  // Brick gallery
  fill(66, 72, 9, 9, 'B');
  set(68, 9, '8');
  set(70, 9, '3');
  acidPool(76, 82);
  fill(77, 81, 10, 10, 'T');

  // Checkpoint room
  set(90, 9, '1');

  // Acid geyser corridor
  fill(98, 99, 2, 8, '#');
  acidPool(102, 108);
  fill(103, 107, 11, 11, '=');
  fill(114, 122, 9, 9, 'T');
  set(118, 6, '4');
  acidPool(126, 132);
  fill(127, 131, 10, 10, 'T');
  fill(136, 137, 2, 7, '#');
  fill(142, 148, 9, 9, 'B');
  set(145, 9, '5');
  set(147, 9, '6');

  // Final acid crossing to goal
  acidPool(154, 160);
  fill(155, 159, 10, 10, 'T');
  fill(166, 168, 12, 12, 'S');
  fill(167, 168, 11, 11, 'S');

  G.levels.register('15', {
    name: 'Acid Geysers',
    theme: 'venuscore',
    music: 'venus',
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'sulfurslime', x: 16, y: 12 },
      { type: 'spikestar', x: 35, y: 12 },
      { type: 'sulfurslime', x: 42, y: 8 },
      { type: 'cloudray', x: 53, y: 8, range: 2 },
      { type: 'spikestar', x: 66, y: 12 },
      { type: 'sulfurslime', x: 71, y: 12 },
      { type: 'cloudray', x: 79, y: 8, range: 2 },
      { type: 'checkpoint', x: 87, y: 12 },
      { type: 'spikestar', x: 95, y: 12 },
      { type: 'cloudray', x: 105, y: 8, range: 3 },
      { type: 'sulfurslime', x: 118, y: 8 },
      { type: 'spikestar', x: 121, y: 12 },
      { type: 'cloudray', x: 129, y: 8, range: 2 },
      { type: 'sulfurslime', x: 144, y: 12 },
      { type: 'spikestar', x: 150, y: 12 },
      { type: 'cloudray', x: 157, y: 8, range: 2 },
      { type: 'goal', x: 178, y: 12 }
    ]
  });
})();
