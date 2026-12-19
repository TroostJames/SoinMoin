/*
 * level13.js  (Volcano World - Stage 5 GRAND FINALE)
 * --------------------------------------------------
 * Lava Core: epic final showdown with Oh No over the giant magma bridge!
 * Grab the axe (or defeat Oh No!) to beat all 3 worlds and become the ultimate champion!
 */
(function () {
  'use strict';
  var W = 188;
  var rows = [];
  for (var r = 0; r < 15; r++) rows.push(new Array(W + 1).join('.').split(''));
  function set(x, y, ch) { if (y >= 0 && y < 15 && x >= 0 && x < W) rows[y][x] = ch; }
  function fill(x0, x1, y0, y1, ch) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) set(x, y, ch);
  }
  function lavaPool(x0, x1) {
    fill(x0, x1, 13, 13, '.');
    fill(x0, x1, 14, 14, 'L');
  }

  // Magma core ceiling & floor
  fill(0, W - 1, 0, 1, '#');
  fill(0, W - 1, 13, 14, '#');
  // Seal behind axe chamber
  fill(180, 187, 2, 12, '#');

  // Opening power-up rack
  set(10, 9, '1');
  set(13, 9, '6');
  set(16, 9, '3');

  // Lava gauntlet 1
  lavaPool(22, 27);
  fill(23, 26, 10, 10, 'T');
  fill(34, 35, 2, 7, '#');
  lavaPool(40, 46);
  fill(41, 45, 11, 11, '=');
  fill(52, 58, 9, 9, 'B');
  set(55, 9, '4');
  lavaPool(62, 68);
  fill(63, 67, 10, 10, 'T');

  // Mid-core checkpoint chamber
  fill(74, 88, 13, 14, '#');
  set(80, 9, '1');
  set(82, 9, '8');

  // Lava gauntlet 2
  lavaPool(92, 98);
  fill(93, 97, 11, 11, '=');
  fill(104, 105, 2, 7, '#');
  lavaPool(110, 116);
  fill(111, 115, 10, 10, 'T');
  fill(122, 128, 9, 9, 'B');
  set(125, 9, '5');
  lavaPool(132, 138);
  fill(133, 137, 11, 11, '=');

  // Pre-boss arsenal
  set(143, 9, '1');
  set(145, 9, '7');
  set(147, 9, '5');

  // Grand Finale Oh No Arena:
  // Bridge '=' spans tiles 152..167 (16 tiles) on row 13 over lava 'L' on row 14.
  // Axe stands at (168, 12) on solid floor '#' starting at tile 168 (exact ohno.js rule!).
  fill(152, 167, 13, 13, '=');
  fill(152, 167, 14, 14, 'L');
  fill(168, 187, 13, 14, '#');

  G.levels.register('13', {
    name: 'Lava Core',
    theme: 'magma',
    music: 'castle',
    afterBoss: 'win',
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'magmite', x: 18, y: 12 },
      { type: 'cinderspike', x: 31, y: 12 },
      { type: 'emberbat', x: 43, y: 8, range: 2 },
      { type: 'cinderspike', x: 54, y: 12 },
      { type: 'lavablob', x: 56, y: 12 },
      { type: 'magmite', x: 58, y: 12 },
      { type: 'emberbat', x: 65, y: 8, range: 3 },
      { type: 'checkpoint', x: 76, y: 12 },
      { type: 'cinderspike', x: 86, y: 12 },
      { type: 'emberbat', x: 95, y: 8, range: 2 },
      { type: 'cinderspike', x: 102, y: 12 },
      { type: 'emberbat', x: 113, y: 8, range: 3 },
      { type: 'lavablob', x: 120, y: 12 },
      { type: 'magmite', x: 123, y: 12 },
      { type: 'cinderspike', x: 127, y: 12 },
      { type: 'emberbat', x: 135, y: 8, range: 2 },
      { type: 'checkpoint', x: 141, y: 12 },
      { type: 'ohno', x: 160, y: 12 },
      { type: 'axe', x: 168, y: 12 }
    ]
  });
})();
