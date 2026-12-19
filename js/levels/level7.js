/*
 * level7.js  (Space World - Stage 3)
 * ----------------------------------
 * Ringed Belt: thrilling low-gravity asteroid & hover-pad hopping across deep space!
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
  function island(x0, x1, y) {
    fill(x0, x1, y, y + 1, '#');
  }

  // Starting launch asteroid
  island(0, 14, 12);
  set(8, 8, '1');
  set(10, 8, '?');

  // Rising asteroid stepping stones
  island(18, 25, 11);
  fill(28, 34, 9, 9, 'T');
  set(31, 5, '2');
  island(37, 46, 10);
  fill(40, 43, 6, 6, 'B');
  set(41, 6, '?');

  // High hover-pad lane + lower safety asteroid
  fill(50, 56, 8, 8, 'T');
  island(50, 58, 13);
  island(62, 71, 11);
  set(66, 7, '3');
  fill(74, 80, 9, 9, 'T');
  island(83, 95, 12);

  // Mid-belt checkpoint asteroid
  set(89, 8, '1');
  set(91, 8, '?');

  // Twin-deck asteroid canyon
  fill(98, 104, 10, 10, 'T');
  island(107, 116, 11);
  fill(110, 113, 7, 7, 'B');
  set(112, 7, '4');
  fill(119, 126, 8, 8, 'T');
  island(121, 130, 13);
  fill(133, 140, 10, 10, 'T');
  island(143, 152, 11);
  set(147, 7, '5');
  set(149, 7, '?');

  // Final asteroid runway & stair to goal flag
  island(156, 162, 9);
  island(165, 191, 12);
  fill(173, 173, 11, 11, 'S');
  fill(174, 174, 10, 11, 'S');
  fill(175, 175, 9, 11, 'S');
  fill(176, 176, 8, 11, 'S');
  fill(177, 177, 7, 11, 'S');

  G.levels.register('7', {
    name: 'Ringed Belt',
    theme: 'space',
    music: 'space',
    gravityScale: 0.72,
    start: { x: 2, y: 11 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'gomno', x: 22, y: 10 },
      { type: 'flapno', x: 31, y: 7, range: 2 },
      { type: 'spikeno', x: 42, y: 9 },
      { type: 'flapno', x: 54, y: 6, range: 3 },
      { type: 'gomno', x: 65, y: 10 },
      { type: 'spikeno', x: 69, y: 10 },
      { type: 'flapno', x: 77, y: 7, range: 2 },
      { type: 'checkpoint', x: 86, y: 11 },
      { type: 'gomno', x: 93, y: 11 },
      { type: 'flapno', x: 101, y: 8, range: 2 },
      { type: 'spikeno', x: 111, y: 10 },
      { type: 'gomno', x: 125, y: 12 },
      { type: 'flapno', x: 136, y: 8, range: 3 },
      { type: 'spikeno', x: 147, y: 10 },
      { type: 'gomno', x: 159, y: 8 },
      { type: 'gomno', x: 169, y: 11 },
      { type: 'goal', x: 185, y: 11 }
    ]
  });
})();
