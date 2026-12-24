/*
 * level25.js  (Galaxy World - Stage 2)
 * ------------------------------------
 * Ringed Belt: soar across suspended planet rings and double-tier hover-pads!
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

  fill(0, 14, 13, 14, '#');
  set(7, 9, '8');   // Jet Pack!
  set(10, 9, '3');  // Double clones

  // Long ringed hover-pad skyway
  plasma(15, 76);
  fill(17, 23, 11, 11, 'T');
  fill(26, 32, 9, 9, 'T');
  set(29, 6, '9');
  fill(35, 42, 7, 7, '=');
  fill(36, 41, 11, 11, 'T');
  fill(46, 52, 9, 9, 'T');
  set(49, 6, '6');
  fill(56, 62, 11, 11, 'T');
  fill(65, 72, 8, 8, 'T');
  set(68, 5, 'R');

  // Checkpoint moon rock island
  fill(77, 92, 13, 14, '#');
  fill(80, 88, 9, 9, 'B');
  set(84, 9, '7');

  // Second orbital ring gauntlet
  plasma(93, 152);
  fill(95, 102, 10, 10, 'T');
  fill(105, 111, 7, 7, 'T');
  set(108, 4, 'F');
  fill(108, 116, 11, 11, 'T');
  fill(120, 127, 9, 9, '=');
  fill(130, 136, 6, 6, 'T');
  set(133, 3, 'M');
  fill(134, 142, 10, 10, 'T');
  fill(145, 150, 9, 9, 'T');

  // Solid landing deck & finish
  fill(153, W - 1, 13, 14, '#');
  fill(158, 162, 10, 10, 'B');
  set(160, 10, '5');

  G.levels.register('25', {
    name: 'Ringed Belt',
    theme: 'galaxy',
    gravityScale: 0.66,
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'ufo', x: 22, y: 7, range: 3 },
      { type: 'spikestar', x: 30, y: 8 },
      { type: 'cloudray', x: 40, y: 5, range: 4 },
      { type: 'zapbot', x: 49, y: 8 },
      { type: 'ufo', x: 60, y: 6, range: 3 },
      { type: 'blorb', x: 68, y: 7 },
      { type: 'checkpoint', x: 82, y: 12 },
      { type: 'spikestar', x: 89, y: 12 },
      { type: 'cloudray', x: 99, y: 6, range: 3 },
      { type: 'ufo', x: 112, y: 5, range: 4 },
      { type: 'zapbot', x: 123, y: 8 },
      { type: 'blorb', x: 138, y: 9 },
      { type: 'spikestar', x: 147, y: 8 },
      { type: 'rock', x: 86, y: 4 },
      { type: 'rock', x: 156, y: 4 },
      { type: 'goal', x: 176, y: 12 }
    ]
  });
})();
