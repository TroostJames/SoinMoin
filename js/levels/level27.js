/*
 * level27.js  (Galaxy World - Stage 4)
 * ------------------------------------
 * Crystal Nebula: sweeping aurora curtains, glowing rose-gold temples, and hidden treasure vaults!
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

  fill(0, W - 1, 13, 14, '#');

  // Opening crystal altar
  set(8, 9, 'I');   // Ice Flower!
  set(11, 9, 'M');  // Magnet Mushroom
  set(14, 9, '5');  // Destroyer

  // Treasure Vault 1 (breakable nebula bricks!)
  fill(20, 29, 9, 9, 'B');
  fill(22, 27, 5, 5, 'B');
  set(24, 5, 'F');
  set(25, 5, '6');

  plasma(34, 42);
  fill(35, 41, 10, 10, 'T');

  // Twin crystal towers
  fill(48, 52, 8, 12, '#');
  fill(56, 60, 6, 12, '#');
  set(58, 3, '7');
  plasma(64, 74);
  fill(65, 73, 10, 10, '=');

  // Mid-nebula sanctuary & checkpoint
  fill(80, 92, 9, 9, 'B');
  set(84, 9, '9');
  set(88, 9, 'Q');

  // Upper Aurora deck
  fill(98, 112, 7, 7, 'T');
  set(102, 4, '3');
  set(108, 4, 'R');
  plasma(100, 114);

  // Crystal vault 2
  fill(120, 130, 9, 9, 'B');
  set(125, 9, '8');
  fill(134, 142, 6, 6, 'T');
  plasma(134, 144);

  // Stepped temple approach
  fill(150, 156, 10, 10, '=');
  fill(160, 164, 11, 12, '#');
  fill(165, 168, 9, 12, '#');

  G.levels.register('27', {
    name: 'Crystal Nebula',
    theme: 'nebula',
    gravityScale: 0.70,
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'blorb', x: 22, y: 12 },
      { type: 'cloudray', x: 26, y: 4, range: 3 },
      { type: 'zapbot', x: 38, y: 9 },
      { type: 'ufo', x: 54, y: 4, range: 3 },
      { type: 'spikestar', x: 69, y: 9 },
      { type: 'checkpoint', x: 82, y: 12 },
      { type: 'blorb', x: 94, y: 12 },
      { type: 'cloudray', x: 105, y: 4, range: 4 },
      { type: 'zapbot', x: 124, y: 8 },
      { type: 'ufo', x: 138, y: 3, range: 3 },
      { type: 'spikestar', x: 153, y: 9 },
      { type: 'rock', x: 46, y: 4 },
      { type: 'rock', x: 118, y: 4 },
      { type: 'goal', x: 177, y: 12 }
    ]
  });
})();
