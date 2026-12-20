/*
 * secrets.js
 * ----------
 * 5 hidden Secret Bonus Worlds reached through warp pipes OR occasionally
 * when falling down a pit! Hidden from G.levels.order (never shown on the map).
 */
(function () {
  'use strict';

  var SECRET_IDS = ['secret_vault', 'secret_lab', 'secret_sky', 'secret_cave', 'secret_party'];

  function addCoins(list, rows) {
    for (var y = 0; y < rows.length; y++) {
      for (var x = 0; x < rows[y].length; x++) {
        if (rows[y][x] === 'o') {
          list.push({ type: 'coin', x: x, y: y });
        }
      }
    }
  }

  function cleanRows(rows) {
    return rows.map(function (r) { return r.replace(/o/g, '.'); });
  }

  function registerSecret(id, cfg) {
    var ents = (cfg.entities || []).slice();
    addCoins(ents, cfg.map);
    G.levels.register(id, {
      name: cfg.name,
      theme: cfg.theme,
      music: cfg.music,
      bg: cfg.bg,
      gravityScale: cfg.gravityScale || 1,
      start: cfg.start,
      afterBoss: 'none',
      isSecret: true,
      exitPipe: cfg.exitPipe,
      map: cleanRows(cfg.map),
      entities: ents
    });
  }

  // 1) COIN VAULT — huge shimmering gold coin treasure room!
  registerSecret('secret_vault', {
    name: 'SECRET COIN VAULT',
    theme: 'underground',
    music: 'underground',
    bg: '#080614',
    start: { x: 2, y: 4 },
    exitPipe: { x: 22, y: 11 },
    map: [
      '############################',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '#....oooo...oooo...oooo....#',
      '#...o.F..o.o.Q..o.o.R..o...#',
      '#...oBBBBo.oBBBBo.oBBBBo...#',
      '#..........................#',
      '#...oooooooooooooooooooo...#',
      '#...oooooooooooooooooooo...#',
      '#.....................[]...#',
      '#.....................()...#',
      '############################',
      '############################'
    ]
  });

  // 2) POWER-UP LAB — packed with rare flowers & mushrooms!
  registerSecret('secret_lab', {
    name: 'SECRET POWER LAB',
    theme: 'station',
    music: 'space',
    bg: '#0a1028',
    start: { x: 2, y: 4 },
    exitPipe: { x: 22, y: 11 },
    map: [
      '############################',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '#...oo..oo..oo..oo..oo.....#',
      '#...Q...F...I...R...7......#',
      '#..........................#',
      '#...8...6...9...V...M......#',
      '#...oo..oo..oo..oo..oo.....#',
      '#..........................#',
      '#.....................[]...#',
      '#.....................()...#',
      '############################',
      '############################'
    ]
  });

  // 3) CLOUD KINGDOM — high skyway packed with coins & floating treetops!
  registerSecret('secret_sky', {
    name: 'CLOUD KINGDOM',
    theme: 'treetops',
    music: 'treetops',
    bg: '#74c8ff',
    gravityScale: 0.85,
    start: { x: 2, y: 4 },
    exitPipe: { x: 23, y: 10 },
    map: [
      '............................',
      '............................',
      '.......oooo.....oooo........',
      '......o.Q..o...o.F..o.......',
      '.....TTTTTTTT.TTTTTTTT......',
      '............................',
      '..oooo................oooo..',
      '.TTTTTT...oo.R.oo....TTTTTT.',
      '..........TTTTTTT...........',
      '....oooooooooooooooooo......',
      '.......................[]...',
      '.......................()...',
      'TTTTTT..TTTTTT..TTTTTTTTTTTT',
      '############################',
      '############################'
    ]
  });

  // 4) CRYSTAL CAVERN — floaty blue glowing treasure grotto!
  registerSecret('secret_cave', {
    name: 'CRYSTAL CAVERN',
    theme: 'underwater',
    music: 'underwater',
    bg: '#062c58',
    gravityScale: 0.65,
    start: { x: 2, y: 4 },
    exitPipe: { x: 22, y: 11 },
    map: [
      '############################',
      '#..........................#',
      '#....oooo...oooo...oooo....#',
      '#...o....o.o.I..o.o....o...#',
      '#...o.6..o.o....o.o.8..o...#',
      '#...BBBBBB.BBBBBB.BBBBBB...#',
      '#..........................#',
      '#..oooo..oooo..oooo..oooo..#',
      '#..........................#',
      '#....F...Q...R...V...M.....#',
      '#..........................#',
      '#.....................[]...#',
      '#.....................()...#',
      '############################',
      '############################'
    ]
  });

  // 5) SECRET JACKPOT — wild party bonus room!
  registerSecret('secret_party', {
    name: 'SECRET JACKPOT!',
    theme: 'venuscore',
    music: 'overworld',
    bg: '#280a3c',
    start: { x: 2, y: 4 },
    exitPipe: { x: 22, y: 11 },
    map: [
      '############################',
      '#..........................#',
      '#..oooooooooooooooooooooo..#',
      '#..o....................o..#',
      '#..o..R..Q..F..I..R..V..o..#',
      '#..o..B..B..B..B..B..B..o..#',
      '#..o....................o..#',
      '#..oooooooooooooooooooooo..#',
      '#..........................#',
      '#....ooo..ooo..ooo..ooo....#',
      '#..........................#',
      '#.....................[]...#',
      '#.....................()...#',
      '############################',
      '############################'
    ]
  });

  G.secrets = {
    ids: SECRET_IDS,
    pickFor: function (seed) {
      return SECRET_IDS[Math.abs(Math.floor(seed)) % SECRET_IDS.length];
    },
    pickRandom: function () {
      return SECRET_IDS[Math.floor(Math.random() * SECRET_IDS.length)];
    }
  };
})();
