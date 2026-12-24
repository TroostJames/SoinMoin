/*
 * levels.js  (CORE)
 * -----------------
 * Level registry. A level file calls:
 *
 *   G.levels.register('1', {
 *     name:  'Grassy Hills',              // shown on the map / HUD
 *     theme: 'overworld',                 // overworld | underground | treetops | castle
 *     music: 'overworld',                 // optional, defaults by theme
 *     bg:    '#5c94fc',                   // optional sky color, defaults by theme
 *     start: { x: 2, y: 12 },             // player start TILE (column, row) - feet in this tile
 *     afterBoss: 'complete',              // 'complete' (level ends 2s after boss) or 'none'
 *     map: [                              // ASCII rows, top row first, 15 rows = 1 screen high
 *       '................',
 *       ...
 *       '################'
 *     ],
 *     entities: [                         // TILE coords; entity feet sit on the bottom of tile (x, y)
 *       { type: 'gomno', x: 20, y: 12 },
 *       { type: 'goal',  x: 90, y: 12 }
 *     ]
 *   });
 *
 * Tile characters are listed in js/core/tiles.js (G.TILES) and ARCHITECTURE.md.
 */
(function () {
  'use strict';

  var THEME_MUSIC = {
    overworld: 'overworld', underground: 'underground', treetops: 'treetops', castle: 'castle',
    space: 'space', station: 'space',
    volcano: 'volcano', magma: 'volcano',
    venus: 'venus', venuscore: 'venus',
    ocean: 'ocean', underwater: 'underwater',
    galaxy: 'space', nebula: 'space'
  };
  var THEME_BG = {
    overworld: '#5c94fc', underground: '#000000', treetops: '#8cc8fc', castle: '#000000',
    space: '#060818', station: '#0a0e22',
    volcano: '#2a0c08', magma: '#160404',
    venus: '#c88028', venuscore: '#241428',
    ocean: '#38a8f8', underwater: '#083868',
    galaxy: '#0c0628', nebula: '#1a0834'
  };

  var all = {};

  G.levels = {
    // Story order: Earth (1-4), Space (5-8), Volcano (9-13), Venus (14-18), Ocean (19-23), Galaxy (24-33).
    order: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23',
            '24', '25', '26', '27', '28', '29', '30', '31', '32', '33'],

    register: function (id, data) {
      id = String(id);
      try {
        var d = Object.assign({}, data);
        d.id = id;
        d.name = d.name || ('Level ' + id);
        d.theme = d.theme || 'overworld';
        d.music = d.music || THEME_MUSIC[d.theme] || 'overworld';
        d.bg = d.bg || THEME_BG[d.theme] || '#000';
        d.map = (d.map || []).map(function (r) { return String(r); });
        d.start = d.start || { x: 2, y: d.map.length - 3 };
        d.entities = d.entities || [];
        d.afterBoss = d.afterBoss || 'complete';
        // Sanity checks (warnings only).
        var bad = {};
        d.map.forEach(function (row) {
          for (var i = 0; i < row.length; i++) {
            var ch = row[i];
            if (ch !== '.' && ch !== ' ' && !G.TILES[ch]) bad[ch] = true;
          }
        });
        if (Object.keys(bad).length) G.warnOnce('lvlchars:' + id, 'Level ' + id + ' uses unknown tile chars: ' + Object.keys(bad).join(' '));
        all[id] = d;
      } catch (e) { G.errorOnce('register level ' + id, e); }
    },

    get: function (id) { return all[String(id)] || null; },
    has: function (id) { return !!all[String(id)]; },
    ids: function () { return Object.keys(all); }
  };
})();
