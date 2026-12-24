/*
 * level29.js  (Galaxy World - Stage 6)
 * ------------------------------------
 * Meteor Canyon: high bridges over pulsing supernova plasma with Fire/Ice power racks!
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
  function plasma(x0, x1) { fill(x0, x1, 13, 13, '.'); fill(x0, x1, 14, 14, 'L'); }

  fill(0, W - 1, 13, 14, '#');

  // Meteor Canyon arsenal
  set(8, 9, '9');   // Fire Power
  set(11, 9, 'I');  // Ice Flower
  set(14, 9, '6');  // Shield

  // Raised canyon mesa 1
  fill(20, 28, 10, 12, '#');
  plasma(29, 39);
  fill(30, 38, 10, 10, '=');

  // Brick canyon walls with overhead bonus deck
  fill(46, 54, 9, 9, 'B');
  set(50, 9, '5');
  fill(58, 66, 6, 6, 'T');
  set(62, 3, 'M');
  plasma(56, 70);
  fill(58, 68, 11, 11, '=');

  // Checkpoint mesa
  fill(74, 88, 13, 14, '#');
  fill(78, 84, 9, 9, 'B');
  set(81, 9, 'F');

  // Plasma canyon 2
  plasma(92, 106);
  fill(93, 98, 10, 10, 'T');
  fill(100, 105, 8, 8, 'T');

  fill(112, 122, 9, 12, '#');
  set(117, 6, '7');

  plasma(126, 144);
  fill(127, 133, 10, 10, '=');
  fill(136, 143, 9, 9, 'T');
  set(139, 6, 'R');

  fill(152, 160, 9, 9, 'B');
  set(156, 9, 'Q');

  G.levels.register('29', {
    name: 'Meteor Canyon',
    theme: 'nebula',
    gravityScale: 0.74,
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'zapbot', x: 24, y: 9 },
      { type: 'blorb', x: 34, y: 9 },
      { type: 'ufo', x: 44, y: 6, range: 3 },
      { type: 'spikestar', x: 52, y: 12 },
      { type: 'cloudray', x: 63, y: 4, range: 4 },
      { type: 'zapbot', x: 68, y: 10 },
      { type: 'checkpoint', x: 76, y: 12 },
      { type: 'blorb', x: 86, y: 12 },
      { type: 'ufo', x: 96, y: 6, range: 3 },
      { type: 'spikestar', x: 102, y: 7 },
      { type: 'zapbot', x: 117, y: 8 },
      { type: 'cloudray', x: 132, y: 5, range: 4 },
      { type: 'blorb', x: 140, y: 8 },
      { type: 'zapbot', x: 156, y: 8 },
      { type: 'rock', x: 48, y: 4 },
      { type: 'rock', x: 124, y: 4 },
      { type: 'goal', x: 181, y: 12 }
    ]
  });
})();
