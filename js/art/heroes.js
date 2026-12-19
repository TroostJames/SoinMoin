/*
 * heroes.js  (TASK A owns this file)
 * ----------------------------------
 * Soin, Moin and Oin. 16x16, facing RIGHT, feet on the bottom row.
 * Soin and Moin share exactly the same art: only the boot color 'R' differs.
 * (Big = the same art drawn at scale 2, so shapes are chunky on purpose.)
 *
 *  k black outline   o orange hat    s peach skin   w white shirt
 *  y yellow overalls b blue buttons  m red mouth    R boots   n brown hair
 */
(function () {
  'use strict';

  // Upper body (rows 0-11) is shared by most poses.
  var HEAD = [
    '....kkkkkk......',
    '...koooooook....',
    '..kooooooooook..',
    '..kkkkkkkkkkkkk.',
    '...kssssssssk...',
    '...kssssksksk...',
    '...ksssssmmsk...',
    '....kssssssk....'
  ];
  var BODY = [
    '..kwwbyyyybwwk..',
    '..kwwwyyyywwwk..',
    '..ksskyyyykssk..',
    '...kkyyyyyykk...'
  ];
  var LEGS = {
    stand: [
      '....kyyyyyyk....',
      '....kyyykyyyk...',
      '...kRRRkkRRRk...',
      '...kRRRk.kRRRk..'
    ],
    walk1: [
      '....kyyyyyyk....',
      '...kyyk.kyyk....',
      '..kRRRk..kRRRk..',
      '..kkkkk..kkkkk..'
    ],
    walk2: [
      '....kyyyyyyk....',
      '.....kyyyyk.....',
      '.....kRRRRk.....',
      '.....kkkkkk.....'
    ],
    walk3: [
      '....kyyyyyyk....',
      '....kyyk.kyyk...',
      '...kRRRk.kRRRk..',
      '...kkkkk.kkkkk..'
    ],
    jump: [
      '...kyyyyyyyyk...',
      '..kyyk..kyyyk...',
      '.kRRRk...kRRRk..',
      '.kkkkk...kkkkk..'
    ]
  };
  // arms-up body for jump / dead, arm-forward body for the sword swing
  var BODY_UP = [
    '..kwwbyyyybwwksk',
    '..kwwwyyyywwwkk.',
    '...kkkyyyykkk...',
    '...kkyyyyyykk...'
  ];
  var BODY_SWING = [
    '..kwwbyyyybwwk..',
    '..kwwwyyyywwkssk',
    '..ksskyyyykkkk..',
    '...kkyyyyyykk...'
  ];
  var BODY_DEAD = [
    'sskwwbyyyybwwkss',
    'kkkwwwyyyywwwkkk',
    '...kkkyyyykkk...',
    '...kkyyyyyykk...'
  ];
  var HEAD_DEAD = HEAD.slice();
  HEAD_DEAD[5] = '...kssskkkksk...';   // X eyes
  HEAD_DEAD[6] = '...ksssskkssk...';   // open mouth

  function heroFrames(head) {
    var h = head || HEAD;
    function mk(body, legs) { return h.concat(body, legs); }
    return {
      stand: [mk(BODY, LEGS.stand)],
      walk:  [mk(BODY, LEGS.walk1), mk(BODY, LEGS.walk2), mk(BODY, LEGS.walk3)],
      jump:  [mk(BODY_UP, LEGS.jump)],
      swing: [mk(BODY_SWING, LEGS.stand)],
      dead:  [HEAD_DEAD.concat(BODY_DEAD, LEGS.jump)]
    };
  }

  function palette(boots) {
    return {
      k: '#000000', o: '#f07818', s: '#fcb890', w: '#fcfcfc', y: '#f8d030',
      b: '#2850d8', m: '#d82020', R: boots, n: '#8c4c18'
    };
  }

  function defineHero(name, boots, head) {
    var f = heroFrames(head);
    Object.keys(f).forEach(function (pose) {
      G.sprites.define(name + '.' + pose, palette(boots), f[pose]);
    });
  }

  defineHero('soin', '#d82020');   // red boots
  defineHero('moin', '#18a030');   // green boots

  // ---- Oin: same outfit, but with a brown ponytail and eyelashes ----
  var OIN_HEAD = HEAD.slice();
  OIN_HEAD[4] = 'nnnkssskssssk...';
  OIN_HEAD[5] = 'nnnkssssksksk...';
  OIN_HEAD[6] = '.nn.ksssssmmsk..';
  OIN_HEAD[7] = '..n..kssssssk...';
  var oin = heroFrames(OIN_HEAD);
  var OIN_BODY_CHEER = [
    'sskwwbyyyybwwkss',
    'kkkwwwyyyywwwkkk',
    '...kkkyyyykkk...',
    '...kkyyyyyykk...'
  ];
  var OIN_CHEER_HEAD = OIN_HEAD.slice();
  OIN_CHEER_HEAD[6] = '.nn.kssssmmmsk..';
  G.sprites.define('oin.stand', palette('#d82020'), oin.stand);
  G.sprites.define('oin.cheer', palette('#d82020'), [
    OIN_CHEER_HEAD.concat(OIN_BODY_CHEER, LEGS.stand),
    OIN_CHEER_HEAD.concat(BODY_UP, LEGS.jump)
  ]);
})();
