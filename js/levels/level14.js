/*
 * level14.js  (Venus World - Stage 1)
 * -----------------------------------
 * Cloud Arrival: golden sulfuric clouds, copper plateaus, acid pools,
 * and bouncing Venus gravity!
 */
(function () {
  'use strict';
  var W = 192;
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
  function stairs(x, h, dir) {
    for (var i = 0; i < h; i++) {
      var col = dir > 0 ? x + i : x + (h - 1 - i);
      fill(col, col, 12 - i, 12, 'S');
    }
  }

  // Golden Venus ground
  fill(0, W - 1, 13, 14, '#');

  // Opening power-ups (including Jet & Shield right near start!)
  set(11, 9, '1');
  fill(13, 17, 9, 9, 'B');
  set(15, 9, '8');
  set(21, 6, '6');

  // Acid pool #1 with floating bronze pad
  acidPool(26, 31);
  fill(27, 30, 10, 10, 'T');

  // Copper plateau steps
  fill(37, 42, 12, 12, '#');
  fill(39, 42, 11, 11, '#');
  set(46, 9, '2');

  // Acid pool #2 with bridge
  acidPool(52, 58);
  fill(53, 57, 11, 11, '=');

  // Brick canopy with Laser power-up
  fill(66, 74, 9, 9, 'B');
  set(68, 9, '7');
  set(72, 9, '3');
  acidPool(80, 86);
  fill(81, 85, 10, 10, 'T');

  // Checkpoint plaza
  fill(90, 104, 13, 14, '#');
  set(97, 9, '1');

  // Double hover-pad sky hop
  acidPool(108, 115);
  fill(109, 114, 10, 10, 'T');
  fill(120, 128, 8, 8, 'T');
  set(124, 5, '4');
  acidPool(132, 138);
  fill(133, 137, 11, 11, '=');

  // Final run + stairs to goal flag
  fill(146, 152, 9, 9, 'B');
  set(149, 9, '8');
  set(156, 9, '1');
  acidPool(160, 164);
  fill(161, 163, 10, 10, 'T');
  stairs(170, 6, 1);

  G.levels.register('14', {
    name: 'Cloud Arrival',
    theme: 'venus',
    music: 'venus',
    gravityScale: 0.86,
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'sulfurslime', x: 18, y: 12 },
      { type: 'cloudray', x: 28, y: 8, range: 2 },
      { type: 'spikestar', x: 44, y: 12 },
      { type: 'sulfurslime', x: 62, y: 12 },
      { type: 'sulfurslime', x: 70, y: 12 },
      { type: 'cloudray', x: 83, y: 8, range: 2 },
      { type: 'checkpoint', x: 92, y: 12 },
      { type: 'spikestar', x: 101, y: 12 },
      { type: 'cloudray', x: 112, y: 8, range: 2 },
      { type: 'sulfurslime', x: 124, y: 7 },
      { type: 'spikestar', x: 128, y: 12 },
      { type: 'cloudray', x: 135, y: 9, range: 2 },
      { type: 'sulfurslime', x: 148, y: 12 },
      { type: 'spikestar', x: 153, y: 12 },
      { type: 'cloudray', x: 162, y: 8, range: 2 },
      { type: 'goal', x: 184, y: 12 }
    ]
  });
})();
