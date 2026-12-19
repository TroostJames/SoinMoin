/*
 * level19.js  (Ocean World - Stage 1)
 * -----------------------------------
 * Sunny Pier: splashdown on Earth's tropical ocean! Introduces Fire Power ('9') right at the start.
 */
(function () {
  'use strict';
  var W = 175;
  var rows = [];
  for (var r = 0; r < 15; r++) rows.push(new Array(W + 1).join('.').split(''));
  function set(x, y, ch) { if (y >= 0 && y < 15 && x >= 0 && x < W) rows[y][x] = ch; }
  function fill(x0, x1, y0, y1, ch) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) set(x, y, ch);
  }
  function waterPool(x0, x1) {
    fill(x0, x1, 13, 13, '.');
    fill(x0, x1, 14, 14, 'L');
  }

  // Sandy ocean floor
  fill(0, W - 1, 13, 14, '#');

  // Opening beach & Fire Power showcase right near start!
  set(8, 9, '9');
  set(11, 9, '6');
  fill(14, 18, 9, 9, 'B');
  set(16, 9, '?');

  // First pier gap
  waterPool(24, 30);
  fill(25, 29, 10, 10, 'T');

  // Elevated driftwood piers & bonus blocks
  fill(36, 44, 10, 10, 'T');
  set(40, 6, '9');
  fill(48, 54, 9, 9, 'B');
  set(51, 9, '8');

  // Wide ocean crossing with stepping docks
  waterPool(58, 72);
  fill(59, 63, 11, 11, 'T');
  fill(66, 70, 9, 9, 'T');

  // Sandy mid-island & checkpoint
  fill(78, 86, 10, 10, 'B');
  set(82, 10, '1');
  set(84, 6, '5');

  // Second ocean crossing with swaying jellyfish
  waterPool(94, 108);
  fill(95, 99, 10, 10, 'T');
  fill(102, 106, 11, 11, 'T');

  // Reef bricks & power-ups
  fill(116, 124, 9, 9, 'B');
  set(120, 9, '9');
  waterPool(130, 138);
  fill(131, 137, 10, 10, '=');

  // Final sandy ramp to goal pier
  fill(146, 152, 10, 10, 'T');
  fill(158, 160, 12, 12, '#');
  fill(159, 160, 11, 11, '#');
  fill(160, 160, 10, 10, '#');
  fill(161, 174, 13, 14, '#');

  G.levels.register('19', {
    name: 'Sunny Pier',
    theme: 'ocean',
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'crabbot', x: 16, y: 12 },
      { type: 'crabbot', x: 22, y: 12 },
      { type: 'jellybob', x: 27, y: 8, range: 2 },
      { type: 'crabbot', x: 40, y: 9 },
      { type: 'puffer', x: 50, y: 12 },
      { type: 'jellybob', x: 64, y: 7, range: 3 },
      { type: 'crabbot', x: 75, y: 12 },
      { type: 'checkpoint', x: 80, y: 12 },
      { type: 'puffer', x: 90, y: 12 },
      { type: 'jellybob', x: 97, y: 8, range: 2 },
      { type: 'jellybob', x: 105, y: 8, range: 2 },
      { type: 'crabbot', x: 118, y: 8 },
      { type: 'puffer', x: 122, y: 12 },
      { type: 'jellybob', x: 134, y: 7, range: 3 },
      { type: 'crabbot', x: 148, y: 9 },
      { type: 'goal', x: 168, y: 12 }
    ]
  });
})();
