/*
 * level23.js  (Ocean World - Stage 5 GRAND FINALE)
 * ------------------------------------------------
 * Kraken Citadel: deep-sea coral palace showdown with Oh No over the whirlpool bridge!
 */
(function () {
  'use strict';
  var W = 190;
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

  // Citadel ceiling & floor
  fill(0, W - 1, 0, 1, '#');
  fill(0, W - 1, 13, 14, '#');
  // Seal behind axe chamber
  fill(182, 189, 2, 12, '#');

  // Opening power-up rack
  set(10, 9, '9');
  set(13, 9, '6');
  set(16, 9, '8');

  // Trench gauntlet 1
  trench(22, 27);
  fill(23, 26, 10, 10, 'T');
  fill(34, 35, 2, 7, '#');
  trench(40, 46);
  fill(41, 45, 11, 11, '=');
  fill(52, 58, 9, 9, 'B');
  set(55, 9, '7');
  trench(62, 68);
  fill(63, 67, 10, 10, 'T');

  // Mid-citadel checkpoint chamber
  fill(74, 88, 13, 14, '#');
  set(80, 9, '9');
  set(82, 9, '8');

  // Trench gauntlet 2
  trench(92, 98);
  fill(93, 97, 11, 11, '=');
  fill(104, 105, 2, 7, '#');
  trench(110, 116);
  fill(111, 115, 10, 10, 'T');
  fill(122, 128, 9, 9, 'B');
  set(125, 9, '5');
  trench(132, 138);
  fill(133, 137, 11, 11, '=');

  // Pre-boss arsenal
  set(143, 9, '9');
  set(146, 9, '6');
  set(149, 9, '7');

  // Grand Finale Oh No Arena:
  // Bridge '=' spans tiles 154..169 (16 tiles) on row 13 over whirlpool 'L' on row 14.
  // Axe stands at (170, 12) on solid floor '#' starting at tile 170.
  fill(154, 169, 13, 13, '=');
  fill(154, 169, 14, 14, 'L');
  fill(170, 189, 13, 14, '#');

  G.levels.register('23', {
    name: 'Kraken Citadel',
    theme: 'underwater',
    music: 'castle',
    gravityScale: 0.62,
    afterBoss: 'win',
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'crabbot', x: 18, y: 12 },
      { type: 'puffer', x: 31, y: 12 },
      { type: 'jellybob', x: 43, y: 8, range: 2 },
      { type: 'puffer', x: 54, y: 12 },
      { type: 'crabbot', x: 58, y: 12 },
      { type: 'jellybob', x: 65, y: 8, range: 3 },
      { type: 'checkpoint', x: 76, y: 12 },
      { type: 'puffer', x: 86, y: 12 },
      { type: 'jellybob', x: 95, y: 8, range: 2 },
      { type: 'puffer', x: 102, y: 12 },
      { type: 'jellybob', x: 113, y: 8, range: 3 },
      { type: 'crabbot', x: 123, y: 12 },
      { type: 'puffer', x: 127, y: 12 },
      { type: 'jellybob', x: 135, y: 8, range: 2 },
      { type: 'checkpoint', x: 141, y: 12 },
      { type: 'ohno', x: 162, y: 12 },
      { type: 'axe', x: 170, y: 12 }
    ]
  });
})();
