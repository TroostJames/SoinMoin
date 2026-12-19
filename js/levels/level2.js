/*
 * level2.js  (TASK D owns this file)
 * Generated layout, edit freely. Jumps are kept fair for small Soin:
 * gaps <= 3 tiles, steps up <= 3 tiles.
 */
(function () {
  'use strict';
  G.levels.register('2', {
    name: 'Dark Caves',
    theme: 'underground',
    music: 'underground',
    start: { x: 2, y: 12 },
    afterBoss: 'complete',
    map: [
      'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBCCCCCCCCCCCCCCCCC',
      'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBCCCCCCCCCCCCCCCCC',
      '............................BBBBBBBBBBBBBBBBBB..........................................BBBBBBBBBBBBBBBBBBBBB.........................................BBBBBBBBBBBBBBBBB...............................C................C',
      '............................BBBBBBBBBBBBBBBBBB..........................................BBBBBBBBBBBBBBBBBBBBB.........................................BBBBBBBBBBBBBBBBB...............................C................C',
      '............................BBBBBBBBBBBBBBBBBB..........................................BBBBBBBBBBBBBBBBBBBBB.........................................BBBBBBBBBBBBBBBBB...............................C................C',
      '............................BBBBBBBBBBBBBBBBBB..........................................BBBBBBBBBBBBBBBBBBBBB.........................................BBBBBBBBBBBBBBBBB...............................C................C',
      '............................BBBBBBBBBBBBBBBBBB..........................................BBBBBBBBBBBBBBBBBBBBB.........................................BBBBBBBBBBBBBBBBB...............................C................C',
      '............................BBBBBBBBBBBBBBBBBB..........................................BBBBBBBBBBBBBBBBBBBBB.........................................BBBBBBBBBBBBBBBBB...............................C................C',
      '............................BBBBBBBBBBBBBBBBBB..........................................BBBBBBBBBBBBBBBBBBBBB.........................................BBBBBBBBBBBBBBBBB...............................C................C',
      '............1B3.............BBBBBBBBBBBBBBBBBB........................?B2...............BBBBBBBBBBBBBBBBBBBBB.....................1...................BBBBBBBBBBBBBBBBB...............................C................C',
      '.......................................................................................................................................................................................................................C',
      '..................................................................................................................BBB...................................................................##.............................C',
      '....................BB..............................BB............................BB..................................................BB........................................BB......##.............................C',
      '############################################################...############...##########################################...#################...#######################################################CCCCCCCCCCCCCCCCCC',
      '############################################################...############...##########################################...#################...#######################################################CCCCCCCCCCCCCCCCCC'
    ],
    entities: [
      { type: "gomno", x: 18, y: 12 },
      { type: "spikeno", x: 34, y: 12 },
      { type: "gomno", x: 40, y: 12 },
      { type: "gomno", x: 56, y: 12 },
      { type: "spikeno", x: 66, y: 12 },
      { type: "gomno", x: 80, y: 12 },
      { type: "spikeno", x: 94, y: 12 },
      { type: "gomno", x: 102, y: 12 },
      { type: "checkpoint", x: 108, y: 12 },
      { type: "gomno", x: 112, y: 12 },
      { type: "gomno", x: 128, y: 12 },
      { type: "spikeno", x: 146, y: 12 },
      { type: "gomno", x: 156, y: 12 },
      { type: "spikeno", x: 160, y: 12 },
      { type: "gomno", x: 170, y: 12 },
      { type: "spikeno", x: 180, y: 12 },
      { type: "gomno", x: 194, y: 12 },
      { type: "gomno", x: 200, y: 12 },
      { type: "ohnojr", x: 207, y: 12 }
    ]
  });
})();
