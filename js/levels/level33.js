/*
 * level33.js  (Galaxy World - Stage 10 GRAND FINALE)
 * --------------------------------------------------
 * Galaxy Core: gilded nebula star-citadel showdown against Oh No over the supernova bridge!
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

  // Grand Galaxy Core ceiling & floor
  fill(0, W - 1, 0, 1, '#');
  fill(0, W - 1, 13, 14, '#');
  // Seal behind axe chamber
  fill(190, 197, 2, 12, '#');

  // Opening ultimate power-up rack!
  set(8, 9, 'F');   // Mega Flower!
  set(11, 9, '6');  // Shield
  set(14, 9, '7');  // Laser
  set(17, 9, '8');  // Jet Pack

  // Cosmic gauntlet 1
  plasma(24, 30);
  fill(25, 29, 10, 10, 'T');
  fill(36, 37, 2, 7, '#');
  plasma(42, 48);
  fill(43, 47, 11, 11, '=');
  fill(54, 62, 9, 9, 'B');
  set(58, 9, 'Q');
  plasma(66, 72);
  fill(67, 71, 10, 10, 'T');

  // Mid-citadel checkpoint chamber
  fill(78, 94, 13, 14, '#');
  set(84, 9, '9');
  set(87, 9, 'I');
  set(90, 9, 'R');

  // Cosmic gauntlet 2
  plasma(98, 104);
  fill(99, 103, 11, 11, '=');
  fill(110, 111, 2, 7, '#');
  plasma(116, 122);
  fill(117, 121, 10, 10, 'T');
  fill(128, 134, 9, 9, 'B');
  set(131, 9, '5');
  plasma(138, 146);
  fill(139, 145, 11, 11, '=');

  // Pre-boss arsenal
  set(151, 9, 'F');
  set(154, 9, '6');
  set(157, 9, '7');
  set(160, 9, 'R');

  // Grand Finale Oh No Arena:
  // Bridge '=' spans tiles 163..178 (16 tiles) on row 13 over supernova plasma 'L' on row 14.
  // Axe stands at (179, 12) on solid floor '#' starting at tile 179.
  fill(163, 178, 13, 13, '=');
  fill(163, 178, 14, 14, 'L');
  fill(179, 197, 13, 14, '#');

  G.levels.register('33', {
    name: 'Galaxy Core',
    theme: 'nebula',
    music: 'castle',
    gravityScale: 0.64,
    afterBoss: 'win',
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'zapbot', x: 21, y: 12 },
      { type: 'ufo', x: 28, y: 6, range: 3 },
      { type: 'blorb', x: 34, y: 12 },
      { type: 'cloudray', x: 46, y: 6, range: 3 },
      { type: 'spikestar', x: 58, y: 12 },
      { type: 'zapbot', x: 64, y: 12 },
      { type: 'ufo', x: 70, y: 6, range: 3 },
      { type: 'checkpoint', x: 80, y: 12 },
      { type: 'blorb', x: 93, y: 12 },
      { type: 'cloudray', x: 102, y: 6, range: 3 },
      { type: 'zapbot', x: 112, y: 12 },
      { type: 'ufo', x: 120, y: 6, range: 3 },
      { type: 'spikestar', x: 131, y: 12 },
      { type: 'blorb', x: 136, y: 12 },
      { type: 'cloudray', x: 143, y: 6, range: 3 },
      { type: 'checkpoint', x: 149, y: 12 },
      { type: 'ohno', x: 171, y: 12 },
      { type: 'axe', x: 179, y: 12 }
    ]
  });
})();
