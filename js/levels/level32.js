/*
 * level32.js  (Galaxy World - Stage 9)
 * ------------------------------------
 * Supernova Run: high-energy penultimate gauntlet through blazing nebula arches & destroyer walls!
 */
(function () {
  'use strict';
  var W = 198;
  var rows = [];
  for (var r = 0; r < 15; r++) rows.push(new Array(W + 1).join('.').split(''));
  function set(x, y, ch) { if (y >= 0 && y < 15 && x >= 0 && x < W) rows[y][x] = ch; }
  function fill(x0, x1, y0, y1, ch) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) set(x, y, ch);
  }
  function plasma(x0, x1) { fill(x0, x1, 13, 13, '.'); fill(x0, x1, 14, 14, 'L'); }

  fill(0, W - 1, 13, 14, '#');

  // Supernova launch arsenal
  set(7, 9, '5');   // Destroyer!
  set(10, 9, 'V');  // Speed Mushroom!
  set(13, 9, 'F');  // Mega Flower!

  // Breakable supernova wall 1
  fill(20, 22, 8, 12, 'B');
  plasma(26, 35);
  fill(27, 34, 10, 10, '=');

  // Twin plasma trenches + floating star decks
  fill(42, 50, 9, 9, 'B');
  set(46, 9, 'R');
  plasma(54, 66);
  fill(55, 65, 9, 9, 'T');

  fill(70, 72, 7, 12, 'B');
  fill(76, 84, 8, 8, 'T');
  set(80, 5, '7');

  // Checkpoint deck
  plasma(86, 92);
  fill(93, 106, 13, 14, '#');
  fill(96, 102, 9, 9, 'B');
  set(99, 9, '6');

  // Final supernova sprint
  plasma(110, 124);
  fill(111, 117, 10, 10, '=');
  fill(119, 123, 8, 8, 'T');

  fill(130, 132, 8, 12, 'B');
  fill(136, 144, 9, 9, 'B');
  set(140, 9, 'Q');

  plasma(148, 162);
  fill(149, 155, 10, 10, 'T');
  fill(157, 161, 8, 8, '=');

  fill(168, 174, 9, 9, 'B');
  set(171, 9, '8');

  fill(178, 180, 12, 12, '#');
  fill(179, 180, 11, 11, '#');
  fill(180, 180, 10, 10, '#');

  G.levels.register('32', {
    name: 'Supernova Run',
    theme: 'nebula',
    gravityScale: 0.68,
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'zapbot', x: 18, y: 12 },
      { type: 'blorb', x: 30, y: 9 },
      { type: 'ufo', x: 38, y: 6, range: 3 },
      { type: 'spikestar', x: 46, y: 12 },
      { type: 'cloudray', x: 60, y: 5, range: 4 },
      { type: 'zapbot', x: 68, y: 12 },
      { type: 'ufo', x: 80, y: 4, range: 3 },
      { type: 'checkpoint', x: 95, y: 12 },
      { type: 'blorb', x: 104, y: 12 },
      { type: 'spikestar', x: 114, y: 9 },
      { type: 'cloudray', x: 122, y: 5, range: 3 },
      { type: 'zapbot', x: 138, y: 8 },
      { type: 'ufo', x: 152, y: 6, range: 4 },
      { type: 'spikestar', x: 159, y: 7 },
      { type: 'blorb', x: 171, y: 8 },
      { type: 'rock', x: 52, y: 4 },
      { type: 'rock', x: 128, y: 4 },
      { type: 'goal', x: 190, y: 12 }
    ]
  });
})();
