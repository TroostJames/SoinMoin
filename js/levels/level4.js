/*
 * level4.js  (TASK D owns this file)
 * Generated layout, edit freely. Jumps are kept fair for small Soin:
 * gaps <= 3 tiles, steps up <= 3 tiles.
 */
(function () {
  'use strict';
  G.levels.register('4', {
    name: "Oh No's Castle",
    theme: 'castle',
    music: 'castle',
    start: { x: 2, y: 12 },
    afterBoss: 'none',
    map: [
      'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
      'CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
      '........................................CC..............................CC......................CC..............CC....................................................CCCCCCCCCCCCCCCCCCC............................................C',
      '........................................CC..............................CC......................CC..............CC....................................................CCCCCCCCCCCCCCCCCCC............................................C',
      '........................................CC..............................CC......................CC..............CC....................................................CCCCCCCCCCCCCCCCCCC............................................C',
      '........................................CC..............................CC......................CC..............CC....................................................CCCCCCCCCCCCCCCCCCC............................................C',
      '........................................CC..............................CC......................................CC...................................................................................................................C',
      '........................................................................CC...........................................................................................................................................................C',
      '.....................................................................................................................................................................................................................................C',
      '............1...............................................?...............5.BB......................................................1..............................................................................................C',
      '......................................................CCCC...........................................................................................................................................................................C',
      '..............................CCC...CC......................................................CC.......................C........CC.................................................C...................................................C',
      '....................................CC......................................................CC..................................................................................CC...................................................C',
      'CCCCCCCCCCCCCCCCCCCCCC...CCCCCCCCCCCCCCCCCCC...CCCCCCCCCCCCCCCCCCC...CCCCCCCCCCCCCCC...CCCCCCCCCCCCC...CCCCCCCCCCCCC...CCCCCCC...CCCCCCCCCCC==================CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC',
      'CCCCCCCCCCCCCCCCCCCCCCLLLCCCCCCCCCCCCCCCCCCCLLLCCCCCCCCCCCCCCCCCCCLLLCCCCCCCCCCCCCCCLLLCCCCCCCCCCCCCLLLCCCCCCCCCCCCCLLLCCCCCCCLLLCCCCCCCCCCCLLLLLLLLLLLLLLLLLLCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC'
    ],
    entities: [
      { type: "gomno", x: 16, y: 12 },
      { type: "spikeno", x: 28, y: 12 },
      { type: "gomno", x: 34, y: 12 },
      { type: "spikeno", x: 50, y: 12 },
      { type: "checkpoint", x: 64, y: 12 },
      { type: "gomno", x: 72, y: 12 },
      { type: "flapno", x: 85, y: 9, range: 2 },
      { type: "spikeno", x: 90, y: 12 },
      { type: "gomno", x: 106, y: 12 },
      { type: "spikeno", x: 110, y: 12 },
      { type: "gomno", x: 122, y: 12 },
      { type: "checkpoint", x: 134, y: 12 },
      { type: "ohno", x: 149, y: 12 },
      { type: "axe", x: 158, y: 12 },
      { type: "oin", x: 224, y: 12 }
    ]
  });
})();
