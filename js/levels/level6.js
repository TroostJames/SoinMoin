/*
 * level6.js  (Space World - Stage 2)
 * ----------------------------------
 * Orbital Station: sleek sci-fi hull corridor with plasma vents, hover decks,
 * and an Oh No Jr. mini-boss showdown guarding the station exit!
 */
(function () {
  'use strict';
  var W = 176;
  var rows = [];
  for (var r = 0; r < 15; r++) rows.push(new Array(W + 1).join('.').split(''));
  function set(x, y, ch) { if (y >= 0 && y < 15 && x >= 0 && x < W) rows[y][x] = ch; }
  function fill(x0, x1, y0, y1, ch) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) set(x, y, ch);
  }
  function plasmaPit(x0, x1) {
    fill(x0, x1, 13, 13, '.');
    fill(x0, x1, 14, 14, 'L');
  }

  // Station ceiling and deck floor
  fill(0, W - 1, 0, 1, '#');
  fill(0, W - 1, 13, 14, '#');
  // Close off far right wall behind mini-boss room
  fill(171, 175, 2, 12, '#');

  // Section 1: Entry bay & overhead blocks
  set(10, 9, '1');
  fill(12, 16, 9, 9, 'B');
  set(14, 9, '?');
  fill(20, 23, 12, 12, 'S');
  fill(22, 23, 11, 11, 'S');

  // Plasma vent #1 with hover-deck crossing
  plasmaPit(28, 34);
  fill(29, 33, 10, 10, 'T');

  // Bulkhead & double power-up corridor
  fill(42, 43, 2, 8, '#');
  fill(46, 52, 9, 9, 'B');
  set(49, 9, '2');
  plasmaPit(56, 60);
  fill(56, 60, 11, 11, '=');

  // Two-tier deck
  fill(66, 76, 9, 9, 'T');
  set(71, 6, '3');
  set(72, 6, '?');
  fill(78, 79, 2, 7, '#');

  // Plasma vent #2
  plasmaPit(82, 88);
  fill(84, 86, 10, 10, 'T');

  // Mid-station safe room & checkpoint
  fill(92, 106, 13, 14, '#');
  set(98, 9, '1');

  // Corridor gauntlet with plasma pits & bridges
  plasmaPit(110, 114);
  fill(116, 122, 9, 9, 'B');
  set(119, 9, '5');
  plasmaPit(126, 132);
  fill(127, 131, 11, 11, '=');
  fill(138, 139, 2, 8, '#');
  set(143, 9, '?');
  set(147, 9, '1');

  // Oh No Jr. boss arena: tx = 162 -> room spans tiles 154..170 (completely flat & open!)
  fill(153, 170, 13, 14, '#');
  fill(154, 170, 2, 12, '.');

  G.levels.register('6', {
    name: 'Orbital Station',
    theme: 'station',
    music: 'space',
    afterBoss: 'complete',
    start: { x: 2, y: 12 },
    map: rows.map(function (r) { return r.join(''); }),
    entities: [
      { type: 'gomno', x: 16, y: 12 },
      { type: 'spikeno', x: 37, y: 12 },
      { type: 'gomno', x: 48, y: 12 },
      { type: 'flapno', x: 58, y: 8, range: 2 },
      { type: 'gomno', x: 69, y: 8 },
      { type: 'spikeno', x: 74, y: 12 },
      { type: 'flapno', x: 85, y: 8, range: 2 },
      { type: 'checkpoint', x: 95, y: 12 },
      { type: 'gomno', x: 103, y: 12 },
      { type: 'spikeno', x: 118, y: 12 },
      { type: 'gomno', x: 122, y: 12 },
      { type: 'flapno', x: 129, y: 8, range: 3 },
      { type: 'spikeno', x: 135, y: 12 },
      { type: 'checkpoint', x: 149, y: 12 },
      { type: 'ohnojr', x: 162, y: 12 }
    ]
  });
})();
