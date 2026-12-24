/*
 * level30.js  (Galaxy World - Stage 7)
 * ------------------------------------
 * Aurora Spire: climb multi-tier aurora decks and bonus star chambers high above the nebula!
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

  fill(0, 16, 13, 14, '#');
  set(8, 9, '8');   // Jet Pack makes spire climbing SO fun!
  set(12, 9, '4');  // Triple clones

  // Aurora Spire climbing section 1
  plasma(17, 74);
  fill(18, 25, 11, 11, 'T');
  fill(23, 30, 8, 8, 'T');
  fill(29, 36, 5, 5, 'T');
  set(32, 2, 'F');
  fill(39, 47, 7, 7, '=');
  fill(38, 46, 11, 11, 'T');
  fill(49, 57, 9, 9, 'T');
  set(53, 6, '9');
  fill(58, 65, 6, 6, 'T');
  fill(64, 72, 10, 10, 'T');

  // Mid-spire observatory deck
  fill(75, 92, 13, 14, '#');
  fill(79, 87, 9, 9, 'B');
  set(83, 9, '6');

  // Aurora Spire climbing section 2
  plasma(93, 154);
  fill(94, 102, 10, 10, 'T');
  fill(101, 109, 7, 7, 'T');
  fill(108, 116, 4, 4, 'T');
  set(112, 2, 'R');
  fill(119, 127, 8, 8, '=');
  fill(124, 132, 11, 11, 'T');
  fill(132, 140, 6, 6, 'T');
  set(136, 3, '7');
  fill(142, 152, 9, 9, 'T');

  fill(155, W - 1, 13, 14, '#');
  fill(160, 166, 9, 9, 'B');
  set(163, 9, 'V');

  G.levels.register('30', {
    name: 'Aurora Spire',
    theme: 'nebula',
    gravityScale: 0.66,
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'cloudray', x: 24, y: 5, range: 3 },
      { type: 'ufo', x: 38, y: 4, range: 3 },
      { type: 'spikestar', x: 43, y: 10 },
      { type: 'zapbot', x: 53, y: 8 },
      { type: 'blorb', x: 68, y: 9 },
      { type: 'checkpoint', x: 81, y: 12 },
      { type: 'spikestar', x: 89, y: 12 },
      { type: 'cloudray', x: 100, y: 5, range: 4 },
      { type: 'ufo', x: 115, y: 3, range: 3 },
      { type: 'zapbot', x: 128, y: 10 },
      { type: 'cloudray', x: 136, y: 3, range: 3 },
      { type: 'blorb', x: 147, y: 8 },
      { type: 'rock', x: 85, y: 4 },
      { type: 'rock', x: 158, y: 4 },
      { type: 'goal', x: 177, y: 12 }
    ]
  });
})();
