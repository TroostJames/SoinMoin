/*
 * level17.js  (Venus World - Stage 4)
 * -----------------------------------
 * Storm Temple: ancient sulfur ruins culminating in an Oh No Jr. duel!
 */
(function () {
  'use strict';
  var W = 180;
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
  // Seal behind boss room
  fill(173, 179, 2, 12, '#');

  // Entry hall
  set(10, 9, '1');
  set(14, 9, '6');
  acidPool(20, 26);
  fill(21, 25, 10, 10, 'T');

  // Temple columns & bridges
  fill(32, 33, 2, 8, '#');
  fill(38, 44, 9, 9, 'B');
  set(41, 9, '8');
  acidPool(48, 54);
  fill(49, 53, 11, 11, '=');

  fill(60, 68, 9, 9, 'T');
  set(64, 6, '3');
  acidPool(72, 78);
  fill(73, 77, 10, 10, 'T');

  // Checkpoint chamber
  set(88, 9, '1');
  set(90, 9, '7');

  // Gauntlet
  acidPool(96, 102);
  fill(97, 101, 11, 11, '=');
  fill(108, 109, 2, 7, '#');
  fill(114, 120, 9, 9, 'B');
  set(117, 9, '4');
  acidPool(124, 130);
  fill(125, 129, 10, 10, 'T');
  acidPool(134, 140);
  fill(135, 139, 11, 11, '=');
  set(146, 9, '5');
  set(148, 9, '6');

  // Oh No Jr. boss arena: tx = 164 -> room spans tiles 156..172 (flat & open!)
  fill(155, 172, 13, 14, '#');
  fill(156, 172, 2, 12, '.');

  G.levels.register('17', {
    name: 'Storm Temple',
    theme: 'venuscore',
    music: 'venus',
    afterBoss: 'complete',
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'sulfurslime', x: 16, y: 12 },
      { type: 'cloudray', x: 23, y: 8, range: 2 },
      { type: 'spikestar', x: 36, y: 12 },
      { type: 'sulfurslime', x: 42, y: 12 },
      { type: 'cloudray', x: 51, y: 8, range: 2 },
      { type: 'sulfurslime', x: 63, y: 8 },
      { type: 'spikestar', x: 67, y: 12 },
      { type: 'cloudray', x: 75, y: 8, range: 3 },
      { type: 'checkpoint', x: 84, y: 12 },
      { type: 'spikestar', x: 93, y: 12 },
      { type: 'cloudray', x: 99, y: 8, range: 2 },
      { type: 'sulfurslime', x: 116, y: 12 },
      { type: 'spikestar', x: 120, y: 12 },
      { type: 'cloudray', x: 127, y: 8, range: 2 },
      { type: 'cloudray', x: 137, y: 8, range: 2 },
      { type: 'checkpoint', x: 151, y: 12 },
      { type: 'ohnojr', x: 164, y: 12 }
    ]
  });
})();
