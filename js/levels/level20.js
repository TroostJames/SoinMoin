/*
 * level20.js  (Ocean World - Stage 2)
 * -----------------------------------
 * Coral Dive: buoyant underwater reef exploration with reduced gravity!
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
  function trench(x0, x1) {
    fill(x0, x1, 13, 13, '.');
    fill(x0, x1, 14, 14, 'L');
  }

  // Deep-sea ceiling & seabed
  fill(0, W - 1, 0, 1, '#');
  fill(0, W - 1, 13, 14, '#');

  // Entry coral shelf
  set(9, 9, '9');
  set(12, 9, '6');
  fill(18, 26, 9, 9, 'T');

  // First abyss trench
  trench(30, 38);
  fill(31, 37, 10, 10, 'T');
  fill(33, 35, 6, 6, 'B');
  set(34, 6, '7');

  // Coral pillars & floating shelves
  fill(46, 48, 9, 12, '#');
  fill(52, 60, 8, 8, 'T');
  fill(64, 70, 10, 10, 'B');
  set(67, 10, '8');

  // Mid trench & checkpoint
  trench(74, 82);
  fill(75, 81, 10, 10, '=');
  fill(88, 96, 9, 9, 'T');
  set(92, 6, '9');

  // Deep reef maze
  fill(104, 105, 2, 7, '#');
  trench(108, 118);
  fill(109, 113, 10, 10, 'T');
  fill(115, 117, 7, 7, 'T');
  fill(124, 132, 9, 9, 'B');
  set(128, 9, '5');

  // Final trench run
  trench(138, 150);
  fill(139, 143, 10, 10, 'T');
  fill(145, 149, 9, 9, 'T');
  fill(158, 179, 13, 14, '#');

  G.levels.register('20', {
    name: 'Coral Dive',
    theme: 'underwater',
    gravityScale: 0.58,
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'crabbot', x: 15, y: 12 },
      { type: 'jellybob', x: 22, y: 6, range: 3 },
      { type: 'jellybob', x: 34, y: 8, range: 2 },
      { type: 'puffer', x: 42, y: 12 },
      { type: 'crabbot', x: 56, y: 7 },
      { type: 'jellybob', x: 67, y: 6, range: 3 },
      { type: 'puffer', x: 70, y: 12 },
      { type: 'checkpoint', x: 86, y: 12 },
      { type: 'crabbot', x: 92, y: 8 },
      { type: 'puffer', x: 100, y: 12 },
      { type: 'jellybob', x: 112, y: 7, range: 3 },
      { type: 'crabbot', x: 126, y: 12 },
      { type: 'jellybob', x: 130, y: 6, range: 2 },
      { type: 'jellybob', x: 144, y: 7, range: 3 },
      { type: 'puffer', x: 156, y: 12 },
      { type: 'goal', x: 170, y: 12 }
    ]
  });
})();
