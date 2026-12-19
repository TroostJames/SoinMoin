/*
 * level5.js  (Space World - Stage 1)
 * ----------------------------------
 * Moon Landing: low-gravity lunar craters, glowing hover-pads, and starry skies.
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
  function gap(x0, x1) { fill(x0, x1, 13, 14, '.'); }
  function pipe(x, h) {
    set(x, 13 - h, '['); set(x + 1, 13 - h, ']');
    for (var y = 14 - h; y <= 12; y++) { set(x, y, '('); set(x + 1, y, ')'); }
  }
  function stairs(x, h, dir) {
    for (var i = 0; i < h; i++) {
      var col = dir > 0 ? x + i : x + (h - 1 - i);
      fill(col, col, 12 - i, 12, 'S');
    }
  }

  // Lunar ground with craters (low gravity makes jumps big & floaty!)
  fill(0, W - 1, 13, 14, '#');
  gap(28, 31);
  gap(54, 57);
  gap(82, 84);
  gap(110, 113);
  gap(138, 141);

  // Opening power-up row & crater hop
  set(12, 9, '1');
  fill(14, 16, 9, 9, 'B');
  set(15, 9, '?');
  set(22, 6, '2');

  // Hover-pad arc over first crater
  fill(26, 33, 10, 10, 'T');
  pipe(38, 2);
  pipe(46, 3);

  // High lunar ledge + ? blocks
  fill(52, 59, 9, 9, 'T');
  fill(64, 70, 9, 9, 'B');
  set(66, 9, '3');
  set(68, 9, '?');
  fill(66, 68, 5, 5, 'T');
  set(67, 5, '1');

  // Mid-level crater run + checkpoint area
  fill(78, 86, 10, 10, 'T');
  fill(92, 98, 12, 12, '#');
  fill(94, 96, 11, 11, '#');
  set(103, 9, '?');

  // Floating hover-pad stairway
  fill(108, 115, 10, 10, 'T');
  fill(116, 120, 7, 7, 'T');
  set(118, 4, '4');
  fill(124, 130, 9, 9, 'B');
  set(127, 9, '2');

  // Final canyon & moon-base staircase to the flag
  fill(136, 143, 10, 10, 'T');
  pipe(148, 2);
  set(154, 9, '1');
  set(155, 9, '?');
  stairs(160, 6, 1);

  G.levels.register('5', {
    name: 'Moon Landing',
    theme: 'space',
    music: 'space',
    gravityScale: 0.72,
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'gomno', x: 18, y: 12 },
      { type: 'gomno', x: 24, y: 12 },
      { type: 'flapno', x: 30, y: 8, range: 2 },
      { type: 'gomno', x: 42, y: 12 },
      { type: 'flapno', x: 56, y: 7, range: 3 },
      { type: 'gomno', x: 64, y: 12 },
      { type: 'spikeno', x: 73, y: 12 },
      { type: 'flapno', x: 83, y: 8, range: 2 },
      { type: 'checkpoint', x: 89, y: 12 },
      { type: 'gomno', x: 100, y: 12 },
      { type: 'gomno', x: 105, y: 12 },
      { type: 'flapno', x: 112, y: 7, range: 3 },
      { type: 'spikeno', x: 126, y: 8 },
      { type: 'gomno', x: 133, y: 12 },
      { type: 'flapno', x: 140, y: 8, range: 2 },
      { type: 'spikeno', x: 152, y: 12 },
      { type: 'goal', x: 173, y: 12 }
    ]
  });
})();
