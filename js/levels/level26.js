/*
 * level26.js  (Galaxy World - Stage 3)
 * ------------------------------------
 * Comet Highway: blazing fast straightaways, Speed Mushrooms, and soaring plasma leaps!
 */
(function () {
  'use strict';
  var W = 195;
  var rows = [];
  for (var r = 0; r < 15; r++) rows.push(new Array(W + 1).join('.').split(''));
  function set(x, y, ch) { if (y >= 0 && y < 15 && x >= 0 && x < W) rows[y][x] = ch; }
  function fill(x0, x1, y0, y1, ch) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) set(x, y, ch);
  }
  function plasma(x0, x1) { fill(x0, x1, 13, 13, '.'); fill(x0, x1, 14, 14, 'L'); }

  fill(0, W - 1, 13, 14, '#');

  // Speed Highway launch rack
  set(7, 9, 'V');   // Speed Mushroom!
  set(10, 9, '4');  // Triple clones
  set(13, 9, '6');  // Shield

  // Rolling cosmic speed bridges
  plasma(22, 30);
  fill(23, 29, 10, 10, '=');
  fill(36, 48, 9, 9, 'B');
  set(42, 9, 'V');

  plasma(52, 62);
  fill(53, 61, 10, 10, 'T');
  fill(68, 76, 8, 8, '=');
  fill(69, 75, 11, 11, 'T');

  plasma(80, 88);
  fill(81, 87, 9, 9, 'T');

  // Checkpoint speed gate
  fill(96, 104, 9, 9, 'B');
  set(100, 9, 'R'); // Star power!

  // Turbo plasma skips
  plasma(110, 118);
  fill(111, 117, 10, 10, '=');
  plasma(126, 136);
  fill(127, 135, 9, 9, 'T');
  fill(130, 132, 6, 6, '8');

  plasma(144, 154);
  fill(145, 153, 10, 10, 'T');

  // Final turbo brick arch & ramp
  fill(160, 168, 8, 8, 'B');
  set(164, 8, 'Q');
  fill(172, 174, 12, 12, '#');
  fill(173, 174, 11, 11, '#');
  fill(174, 174, 10, 10, '#');

  G.levels.register('26', {
    name: 'Comet Highway',
    theme: 'galaxy',
    gravityScale: 0.68,
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'blorb', x: 18, y: 12 },
      { type: 'zapbot', x: 34, y: 12 },
      { type: 'ufo', x: 42, y: 5, range: 4 },
      { type: 'spikestar', x: 56, y: 9 },
      { type: 'cloudray', x: 72, y: 5, range: 4 },
      { type: 'blorb', x: 84, y: 8 },
      { type: 'checkpoint', x: 94, y: 12 },
      { type: 'zapbot', x: 106, y: 12 },
      { type: 'ufo', x: 114, y: 6, range: 3 },
      { type: 'spikestar', x: 122, y: 12 },
      { type: 'cloudray', x: 131, y: 5, range: 4 },
      { type: 'blorb', x: 149, y: 9 },
      { type: 'zapbot', x: 164, y: 7 },
      { type: 'rock', x: 64, y: 4 },
      { type: 'rock', x: 140, y: 4 },
      { type: 'goal', x: 186, y: 12 }
    ]
  });
})();
