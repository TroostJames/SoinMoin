/*
 * level28.js  (Galaxy World - Stage 5)
 * ------------------------------------
 * Twin Moons: extra-floaty low-gravity jumps across soaring moonstone arches!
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
  function plasma(x0, x1) { fill(x0, x1, 13, 13, '.'); fill(x0, x1, 14, 14, 'L'); }

  fill(0, 18, 13, 14, '#');
  set(8, 9, '2');   // Cloud Jump!
  set(12, 9, '6');  // Shield

  // Moon Arch 1
  plasma(19, 80);
  fill(21, 28, 11, 11, 'T');
  fill(31, 38, 8, 8, 'T');
  set(34, 5, 'F');
  fill(42, 48, 5, 5, '=');
  fill(44, 52, 10, 10, 'T');
  fill(56, 63, 7, 7, 'T');
  set(59, 4, '7');
  fill(67, 77, 10, 10, 'T');

  // Checkpoint Moon Sanctuary
  fill(81, 96, 13, 14, '#');
  fill(84, 92, 9, 9, 'B');
  set(88, 9, 'V');

  // Moon Arch 2 (ultra-floaty!)
  plasma(97, 158);
  fill(99, 107, 10, 10, 'T');
  fill(110, 118, 6, 6, 'T');
  set(114, 3, 'Q');
  fill(121, 129, 9, 9, '=');
  fill(133, 140, 6, 6, 'T');
  set(136, 3, 'R');
  fill(143, 155, 10, 10, 'T');

  fill(159, W - 1, 13, 14, '#');
  fill(164, 168, 9, 9, 'B');
  set(166, 9, '8');

  G.levels.register('28', {
    name: 'Twin Moons',
    theme: 'galaxy',
    gravityScale: 0.62,
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'blorb', x: 15, y: 12 },
      { type: 'ufo', x: 26, y: 7, range: 3 },
      { type: 'cloudray', x: 36, y: 4, range: 3 },
      { type: 'spikestar', x: 48, y: 9 },
      { type: 'zapbot', x: 60, y: 6 },
      { type: 'ufo', x: 72, y: 6, range: 3 },
      { type: 'checkpoint', x: 86, y: 12 },
      { type: 'blorb', x: 93, y: 12 },
      { type: 'cloudray', x: 103, y: 6, range: 3 },
      { type: 'ufo', x: 115, y: 3, range: 3 },
      { type: 'spikestar', x: 125, y: 8 },
      { type: 'zapbot', x: 137, y: 5 },
      { type: 'blorb', x: 149, y: 9 },
      { type: 'rock', x: 90, y: 4 },
      { type: 'rock', x: 162, y: 4 },
      { type: 'goal', x: 178, y: 12 }
    ]
  });
})();
