/*
 * level24.js  (Galaxy World - Stage 1)
 * ------------------------------------
 * Starlight Launch: blast off into the swirling Galaxy! Welcoming low-gravity star decks & power-up showcase.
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
  function plasma(x0, x1) { fill(x0, x1, 13, 13, '.'); fill(x0, x1, 14, 14, 'L'); }

  // Glowing amethyst starlight floor
  fill(0, W - 1, 13, 14, '#');

  // Welcome power-up showcase
  set(8, 9, 'F');   // Mega Flower!
  set(11, 9, '6');  // Shield
  set(14, 9, '7');  // Laser

  // Hovering starlight bridge over plasma pool 1
  fill(18, 22, 9, 9, 'B');
  set(20, 9, 'R');
  plasma(26, 33);
  fill(27, 32, 10, 10, 'T');

  // Multi-tier star deck
  fill(38, 46, 10, 10, 'T');
  fill(48, 55, 7, 7, 'T');
  set(51, 4, 'V');
  set(53, 4, '1');

  // Wide cosmic crossing with floating star bricks
  plasma(60, 74);
  fill(61, 65, 11, 11, '=');
  fill(68, 72, 9, 9, 'T');
  fill(69, 71, 6, 6, 'B');
  set(70, 6, '8');

  // Mid-level star plaza & checkpoint
  fill(80, 90, 9, 9, 'B');
  set(83, 9, 'M');
  set(87, 9, 'Q');

  // Plasma waves with stepping hover-pads
  plasma(98, 114);
  fill(99, 103, 10, 10, 'T');
  fill(106, 110, 8, 8, 'T');
  fill(107, 109, 5, 5, '9');

  // Upper comet arches
  fill(120, 128, 9, 9, 'B');
  set(124, 9, 'I');
  plasma(132, 140);
  fill(133, 139, 10, 10, '=');

  // Starlight ramp to launch goal
  fill(146, 152, 10, 10, 'T');
  fill(158, 160, 12, 12, '#');
  fill(159, 160, 11, 11, '#');
  fill(160, 160, 10, 10, '#');
  fill(161, 179, 13, 14, '#');

  G.levels.register('24', {
    name: 'Starlight Launch',
    theme: 'galaxy',
    gravityScale: 0.72,
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'blorb', x: 18, y: 12 },
      { type: 'ufo', x: 29, y: 6, range: 3 },
      { type: 'zapbot', x: 42, y: 9 },
      { type: 'blorb', x: 52, y: 12 },
      { type: 'cloudray', x: 65, y: 6, range: 3 },
      { type: 'spikestar', x: 75, y: 12 },
      { type: 'checkpoint', x: 84, y: 12 },
      { type: 'ufo', x: 94, y: 7, range: 3 },
      { type: 'blorb', x: 102, y: 9 },
      { type: 'cloudray', x: 112, y: 6, range: 3 },
      { type: 'zapbot', x: 124, y: 8 },
      { type: 'spikestar', x: 136, y: 9 },
      { type: 'ufo', x: 149, y: 6, range: 2 },
      { type: 'rock', x: 118, y: 4 },
      { type: 'goal', x: 172, y: 12 }
    ]
  });
})();
