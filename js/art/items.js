/*
 * items.js  (TASK A owns this file)
 * ---------------------------------
 * Mushrooms, shots, sword swing, effects, axe, goal flag, checkpoint, small UI icons.
 * Each letter is a color from the palette; '.' is see-through.
 */
(function () {
  'use strict';

  function rect(ctx, col, x, y, w, h) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
  function disc(ctx, col, cx, cy, r) {
    ctx.fillStyle = col;
    for (var y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (var x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        var dx = x + 0.5 - cx, dy = y + 0.5 - cy;
        if (dx * dx + dy * dy <= r * r) ctx.fillRect(x, y, 1, 1);
      }
  }

  // ---------- the five mushrooms (stem + face shared, caps differ) ----------
  var STEM = [
    '...kwwwwwwwwk...',
    '...kwwkwwkwwk...',
    '...kwwkwwkwwk...',
    '...kwwwwwwwwk...',
    '...kwwwwwwwwk...',
    '...kwwwwwwwwk...',
    '....kkkkkkkk....',
    '................'
  ];
  function mush(name, pal, cap) { G.sprites.define(name, pal, cap.concat(STEM)); }
  var BASE = { k: '#000000', w: '#fcfcfc' };
  function pal(extra) { var p = {}; for (var a in BASE) p[a] = BASE[a]; for (var b in extra) p[b] = extra[b]; return p; }

  mush('mush.grow', pal({ p: '#f878a8', y: '#f8d830', o: '#f07818' }), [
    '.....kkkkkk.....',
    '...kkppyyppkk...',
    '..kppyyooyyppk..',
    '.kpppyyooyypppk.',
    '.kppppyyyyppppk.',
    'kppppppppppppppk',
    'kppppppppppppppk',
    'kkkkkkkkkkkkkkkk'
  ]);
  mush('mush.cloud', pal({ p: '#fcfcfc', c: '#a8c8f8' }), [
    '.....kkkkkk.....',
    '...kkppccppkk...',
    '..kppcccccppck..',
    '.kpppcppppcpppk.',
    '.kppppcccppppck.',
    'kppppppppppppppk',
    'kcccppppppppcppk',
    'kkkkkkkkkkkkkkkk'
  ]);
  mush('mush.double', pal({ p: '#18a030', s: '#fcfcfc' }), [
    '.....kkkkkk.....',
    '...kkppppppkk...',
    '..kpssppppssppk.',
    '.kpsssspppsssspk',
    '.kpsssspppsssspk',
    'kppsssppppsssppk',
    'kppppppppppppppk',
    'kkkkkkkkkkkkkkkk'
  ]);
  mush('mush.triple', pal({ p: '#2850d8', s: '#fcfcfc' }), [
    '.....kkkkkk.....',
    '...kkppssppkk...',
    '..kpppssssppppk.',
    '.kpssppssppsspk.',
    '.kssssppppssssk.',
    'kpssspppppsssppk',
    'kppppppppppppppk',
    'kkkkkkkkkkkkkkkk'
  ]);
  mush('mush.quadruple', pal({ p: '#9028e8', y: '#ffe840', s: '#fcfcfc' }), [
    '.....kkkkkk.....',
    '...kkyyssyykk...',
    '..kpyyssssyypk..',
    '.kpssppyyppsspk.',
    '.kssppyssypsssk.',
    'kppyyppssppyyppk',
    'kppppyyyyyyppppk',
    'kkkkkkkkkkkkkkkk'
  ]);
  mush('mush.destroyer', pal({ p: '#181818', r: '#d82020' }), [
    '.....kkkkkk.....',
    '...kkpprrppkk...',
    '..kppprrrrpppk..',
    '.kprrrrrrrrrrpk.',
    '.kpprrrrrrrrppk.',
    'kpppprrrrrrpppk.',
    'kppppprrpprrpppk',
    'kkkkkkkkkkkkkkkk'
  ]);
  mush('mush.oneup', pal({ r: '#e82020', s: '#fcfcfc', d: '#b01010' }), [
    '.....kkkkkk.....',
    '...kkrrssrrkk...',
    '..krrrssssrrrk..',
    '.kssrrssssrrssk.',
    '.kssrrrrrrrrssk.',
    'krrrrrrssrrrrrrk',
    'kddrrrssssrrrddk',
    'kkkkkkkkkkkkkkkk'
  ]);
  mush('mush.shield', pal({ c: '#30d8ff', b: '#1870c8', y: '#ffe860' }), [
    '.....kkkkkk.....',
    '...kkccyycckk...',
    '..kccyyyyyycck..',
    '.kcbccyyyyccbbk.',
    '.kbbccccccccbbk.',
    'kbbccccyyccccbbk',
    'kbbbcccwwcccbbbk',
    'kkkkkkkkkkkkkkkk'
  ]);
  mush('mush.laser', pal({ p: '#6028c8', c: '#40f0ff', y: '#ffe840' }), [
    '.....kkkkkk.....',
    '...kkppccppkk...',
    '..kppccyyccppk..',
    '.kppccyyyyccppk.',
    '.kppppccccppppk.',
    'kppccppppppccppk',
    'kccppppppppppcck',
    'kkkkkkkkkkkkkkkk'
  ]);
  mush('mush.jet', pal({ o: '#f86810', y: '#ffe840', r: '#d82020' }), [
    '.....kkkkkk.....',
    '...kkyyoorryyk..'.slice(0, 16),
    '..koyyyyyyyyork.',
    '.kooyyrrrryyook.',
    '.krrrooooooorrk.',
    'krrrooyyyyoorrrk',
    'krrooyyyyyyoorrk',
    'kkkkkkkkkkkkkkkk'
  ]);
  mush('mush.fire', pal({ r: '#e82010', o: '#ff7810', y: '#ffe840' }), [
    '.....kkkkkk.....',
    '...kkooyyookk...',
    '..koorryyrrook..',
    '.korrywwyyyrrok.',
    '.krroyywwyyorrk.',
    'krrrooyyyyoorrrk',
    'krrrooorrooorrrk',
    'kkkkkkkkkkkkkkkk'
  ]);
  mush('mush.speedmush', pal({ y: '#ffe830', o: '#ff9810', w: '#fcfcfc' }), [
    '.....kkkkkk.....',
    '...kkyyyyyykk...',
    '..kyyywyyyyyyk..',
    '.kyyywwyyyyyyyk.',
    '.kyywwwwyyyyyyk.',
    'kooyyywwyyyyyook',
    'kooooowwooooookk'.slice(0, 16),
    'kkkkkkkkkkkkkkkk'
  ]);
  mush('mush.magnetmush', pal({ r: '#ff2848', b: '#2878ff', s: '#d8e0f0' }), [
    '.....kkkkkk.....',
    '...kkrrssbbkk...',
    '..krrssbbbbbkk..'.slice(0, 16),
    '.krrssbbbbbbbbk.',
    '.krrssbbbbbbbbk.',
    'krrrrsssssbbbbbk',
    'krrrrsssssbbbbbk',
    'kkkkkkkkkkkkkkkk'
  ]);
  mush('mush.starmush', pal({ r: '#ff3878', y: '#ffe840', c: '#40f0ff', g: '#40ff80' }), [
    '.....kkkkkk.....',
    '...kkyyggyykk...',
    '..krrccyyccrrk..',
    '.kggyyywwyyyggk.',
    '.kccyywwwwyycck.',
    'krryyccggccyyrrk',
    'kggccrryyrrccggk',
    'kkkkkkkkkkkkkkkk'
  ]);

  // ---------- flowers (stationary bobbing power-ups!) ----------
  G.sprites.defineCanvas('mush.megaflower', 16, 16, function (ctx, f) {
    // Green stem + leaves
    rect(ctx, '#000', 6, 9, 4, 7);
    rect(ctx, '#38c840', 7, 10, 2, 6);
    rect(ctx, '#000', 2, 11, 5, 4); rect(ctx, '#40f058', 3, 12, 3, 2);
    rect(ctx, '#000', 9, 11, 5, 4); rect(ctx, '#40f058', 10, 12, 3, 2);
    // Big sparkling rainbow flower petals
    var pCols = f ? ['#ff3888', '#ffe840', '#40f0ff', '#a858ff'] : ['#ffe840', '#40f0ff', '#a858ff', '#ff3888'];
    disc(ctx, '#000', 8, 6, 6.2);
    disc(ctx, pCols[0], 4.5, 4, 2.8);
    disc(ctx, pCols[1], 11.5, 4, 2.8);
    disc(ctx, pCols[2], 4.5, 8.5, 2.8);
    disc(ctx, pCols[3], 11.5, 8.5, 2.8);
    disc(ctx, '#ff9820', 8, 6, 3.2);
    disc(ctx, '#ffe840', 8, 6, 2.2);
    rect(ctx, '#fcfcfc', 7, 5, 2, 2);
  }, 2);

  G.sprites.defineCanvas('mush.iceflower', 16, 16, function (ctx, f) {
    rect(ctx, '#000', 6, 9, 4, 7);
    rect(ctx, '#3098d8', 7, 10, 2, 6);
    rect(ctx, '#000', 2, 11, 5, 4); rect(ctx, '#80f8ff', 3, 12, 3, 2);
    rect(ctx, '#000', 9, 11, 5, 4); rect(ctx, '#80f8ff', 10, 12, 3, 2);
    disc(ctx, '#000', 8, 6, 6.0);
    var c1 = f ? '#fcfcfc' : '#80f8ff', c2 = f ? '#40d8ff' : '#fcfcfc';
    disc(ctx, c1, 8, 2.8, 2.4); disc(ctx, c1, 8, 9.2, 2.4);
    disc(ctx, c2, 4.4, 6, 2.4); disc(ctx, c2, 11.6, 6, 2.4);
    disc(ctx, '#1870c8', 8, 6, 2.6);
    rect(ctx, '#fcfcfc', 7, 5, 2, 2);
  }, 2);

  // Verity: wholesome floating lemon-yellow smiley buddy pickup!
  G.sprites.defineCanvas('mush.verity', 16, 16, function (ctx, f) {
    // Gentle sunny halo shimmer
    disc(ctx, f ? 'rgba(255,244,120,0.45)' : 'rgba(255,232,70,0.28)', 8, 8, f ? 7.6 : 6.9);
    // Crisp outline & golden sphere
    disc(ctx, '#000', 8, 8, 6.2);
    disc(ctx, '#f0b818', 8, 8, 5.2);
    disc(ctx, '#ffe838', 7.6, 7.4, 4.7);
    disc(ctx, '#fff9a8', 6.0, 5.7, 1.8);
    // Rosy cheeks
    rect(ctx, '#ff8e9c', 4, 8, 2, 1);
    rect(ctx, '#ff8e9c', 10, 8, 2, 1);
    // Simple friendly black oval eyes + tiny sparkle
    rect(ctx, '#141414', 5, 5, 2, 3);
    rect(ctx, '#141414', 9, 5, 2, 3);
    rect(ctx, '#fff9d8', 5, 5, 1, 1);
    rect(ctx, '#fff9d8', 9, 5, 1, 1);
    // Sweet curved smile
    ctx.strokeStyle = '#141414';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(8, 8.2, 2.8, 0.14 * Math.PI, 0.86 * Math.PI, false);
    ctx.stroke();
    // Little twinkle dot
    if (f) rect(ctx, '#fcfcfc', 12, 2, 2, 2);
  }, 2);

  // ---------- shots ----------
  G.sprites.defineCanvas('shot.cloud', 12, 10, function (ctx, f) {
    var o = f ? 1 : 0;
    disc(ctx, '#000', 4 + o, 6, 4.4); disc(ctx, '#000', 8 - o, 6, 4.4); disc(ctx, '#000', 6, 4, 4.4);
    disc(ctx, '#fcfcfc', 4 + o, 6, 3.4); disc(ctx, '#fcfcfc', 8 - o, 6, 3.4); disc(ctx, '#fcfcfc', 6, 4, 3.4);
    rect(ctx, '#a8c8f8', 3, 7, 6, 1);
    rect(ctx, '#000', 4, 5, 1, 2); rect(ctx, '#000', 7, 5, 1, 2);
  }, 2);

  G.sprites.defineCanvas('shot.destroyer', 12, 12, function (ctx, f) {
    disc(ctx, '#000', 6, 6, 5.5);
    disc(ctx, '#d82020', 6, 6, 4.2);
    disc(ctx, f ? '#f8d830' : '#f87030', 6, 6, 2.4);
    var s = f ? 1 : 0;   // flickering spikes
    rect(ctx, '#000', 5, s, 2, 2); rect(ctx, '#000', 5, 10 - s, 2, 2);
    rect(ctx, '#000', s, 5, 2, 2); rect(ctx, '#000', 10 - s, 5, 2, 2);
  }, 2);

  G.sprites.defineCanvas('shot.laser', 16, 6, function (ctx, f) {
    rect(ctx, '#000', 0, 0, 16, 6);
    rect(ctx, f ? '#40f0ff' : '#80c8ff', 1, 1, 14, 4);
    rect(ctx, '#fcfcfc', 2, 2, 12, 2);
    rect(ctx, '#ffe840', f ? 12 : 10, 1, 3, 4);
  }, 2);

  G.sprites.defineCanvas('shot.fire', 8, 8, function (ctx, f) {
    disc(ctx, '#000', 4, 4, 4);
    disc(ctx, '#e82808', 4, 4, 3.2);
    disc(ctx, '#ff8818', f ? 4.4 : 3.6, f ? 3.6 : 4.4, 2.2);
    disc(ctx, '#ffe840', f ? 3.4 : 4.6, f ? 4.4 : 3.4, 1.4);
    rect(ctx, '#fcfcfc', f ? 3 : 4, 3, 1, 1);
  }, 2);

  G.sprites.defineCanvas('shot.megaflower', 12, 12, function (ctx, f) {
    disc(ctx, '#000', 6, 6, 5.5);
    disc(ctx, f ? '#ff3898' : '#40f0ff', 6, 6, 4.4);
    disc(ctx, f ? '#ffe840' : '#ff3898', 6, 6, 2.8);
    rect(ctx, '#fcfcfc', 5, 5, 2, 2);
  }, 2);

  G.sprites.defineCanvas('shot.iceflower', 8, 8, function (ctx, f) {
    disc(ctx, '#000', 4, 4, 4);
    disc(ctx, '#2898e8', 4, 4, 3.2);
    disc(ctx, f ? '#80f8ff' : '#fcfcfc', 4, 4, 2.1);
    rect(ctx, '#fcfcfc', f ? 3 : 4, 2, 1, 1);
  }, 2);

  // ---------- effects ----------
  // Sword swing: a white crescent in front of the hero, facing RIGHT. 3 frames sweep down.
  G.sprites.defineCanvas('fx.sword', 16, 16, function (ctx, f) {
    var cy = [4, 8, 12][f], a0 = [-1.6, -1.0, -0.4][f];
    for (var i = 0; i < 12; i++) {
      var ang = a0 + i * 0.16;
      var x = Math.round(3 + Math.cos(ang) * 11), y = Math.round(cy + Math.sin(ang) * 6 + 2);
      rect(ctx, '#000', x - 1, y - 1, 3, 3);
    }
    for (var j = 0; j < 12; j++) {
      var an = a0 + j * 0.16;
      var xx = Math.round(3 + Math.cos(an) * 11), yy = Math.round(cy + Math.sin(an) * 6 + 2);
      rect(ctx, j % 3 === 0 ? '#a8e0ff' : '#fcfcfc', xx, yy, 1, 1);
    }
  }, 3);

  G.sprites.define('fx.debris', { k: '#000', b: '#c84c0c', d: '#7c2800' }, [
    'kkkkkk..',
    'kbbbbdk.',
    'kbbbddk.',
    'kkbdddk.',
    '.kkddkk.',
    '..kkkk..',
    '........',
    '........'
  ]);

  G.sprites.defineCanvas('fx.poof', 16, 16, function (ctx, f) {
    var r = [4, 6, 7.5][f], col = ['#fcfcfc', '#e0e8f8', '#b8c8f0'][f];
    var n = 6;
    for (var i = 0; i < n; i++) {
      var a = i * Math.PI * 2 / n + f * 0.4;
      var d = f === 0 ? 2 : 3 + f * 1.5;
      disc(ctx, col, 8 + Math.cos(a) * d, 8 + Math.sin(a) * d, f === 2 ? 2.4 : 3);
    }
    if (f < 2) disc(ctx, col, 8, 8, r - 1);
  }, 3);

  G.sprites.defineCanvas('fx.boom', 32, 32, function (ctx, f) {
    var R = [9, 13, 15][f];
    var pts = 12;
    for (var layer = 0; layer < 3; layer++) {
      var col = ['#000', '#f83800', f === 2 ? '#f8b800' : '#fcfcfc'][layer];
      var rr = R - layer * 3;
      for (var i = 0; i < pts; i++) {
        var a = i * Math.PI * 2 / pts + f * 0.3;
        var len = rr * (i % 2 ? 0.65 : 1.1);
        for (var t = 0; t <= len; t += 1) disc(ctx, col, 16 + Math.cos(a) * t, 16 + Math.sin(a) * t, Math.max(1, rr / 3.2 - t * 0.12 + (layer === 0 ? 1 : 0)));
      }
      disc(ctx, col, 16, 16, rr * 0.55);
    }
  }, 3);

  G.sprites.defineCanvas('fx.fireball', 8, 8, function (ctx, f) {
    disc(ctx, '#000', 4, 4, 4);
    disc(ctx, '#f83800', 4, 4, 3);
    disc(ctx, '#f8b800', 4 + (f ? 0 : -0.5), 4, 1.8);
    rect(ctx, '#fcfcfc', f ? 3 : 4, 3, 1, 1);
  }, 2);

  // ---------- axe (cuts the bridge) ----------
  G.sprites.define('axe', { k: '#000', s: '#d8e0f0', g: '#8890a8', b: '#8c5428', d: '#5c3410' }, [
    '................',
    '...kkkkkk.......',
    '..ksssssgk......',
    '.ksssssggkk.....',
    '.kssssgggbbk....',
    '.ksssggggbdk....',
    '.kssgggggbdk....',
    '..ksgggggbdk....',
    '...kkgggkbdk....',
    '.....kkkkbdk....',
    '.........bdk....',
    '.........bdk....',
    '.........bdk....',
    '.........bdk....',
    '.........kkk....',
    '................'
  ]);

  // ---------- goal flag pole (16x48) ----------
  G.sprites.defineCanvas('goal', 16, 48, function (ctx) {
    rect(ctx, '#000', 7, 4, 3, 44);
    rect(ctx, '#e8e8e8', 8, 5, 1, 43);
    rect(ctx, '#a0a0a8', 9, 5, 1, 43);
    disc(ctx, '#000', 8.5, 3.5, 3.5);
    disc(ctx, '#f8d830', 8.5, 3.5, 2.5);
    // flag (red pennant with a white star)
    var fy = 7;
    for (var y = 0; y < 12; y++) {
      var w = 11 - Math.abs(y - 5.5) * 1.6;
      rect(ctx, '#000', 6 - Math.round(w) - 1, fy + y, Math.round(w) + 2, 1);
    }
    for (var y2 = 1; y2 < 11; y2++) {
      var w2 = 10 - Math.abs(y2 - 5.5) * 1.6;
      rect(ctx, '#d82020', 6 - Math.round(w2), fy + y2, Math.round(w2), 1);
    }
    rect(ctx, '#fcfcfc', 2, fy + 5, 3, 1); rect(ctx, '#fcfcfc', 3, fy + 4, 1, 3);
    // base block
    rect(ctx, '#000', 1, 42, 14, 6); rect(ctx, '#9c4a00', 2, 43, 12, 4); rect(ctx, '#d8782c', 2, 43, 12, 1);
  }, 1);

  // ---------- checkpoint (16x32): a signpost flag; grey when off, green+flag up when on ----------
  function checkpoint(on) {
    return function (ctx) {
      rect(ctx, '#000', 6, 6, 4, 26);
      rect(ctx, '#c8c8d0', 7, 7, 2, 25);
      disc(ctx, '#000', 8, 6, 4); disc(ctx, on ? '#f8d830' : '#989898', 8, 6, 3);
      // little pennant
      var col = on ? '#30c040' : '#7878a0';
      var y0 = on ? 8 : 18;
      for (var y = 0; y < 8; y++) {
        var w = 7 - Math.abs(y - 3.5) * 1.5;
        rect(ctx, '#000', 10, y0 + y - 1, Math.round(w) + 2, 1);
      }
      for (var y2 = 0; y2 < 6; y2++) {
        var w2 = 6 - Math.abs(y2 - 2.5) * 1.5;
        rect(ctx, col, 10, y0 + y2, Math.round(w2), 1);
      }
      rect(ctx, '#000', 3, 28, 10, 4); rect(ctx, '#606068', 4, 28, 8, 3);
    };
  }
  G.sprites.defineCanvas('checkpoint', 16, 32, checkpoint(false), 1);
  G.sprites.defineCanvas('checkpoint.on', 16, 32, checkpoint(true), 1);

  // ---------- UI ----------
  G.sprites.define('ui.heart', { k: '#000', r: '#e82030', w: '#fcb8c0' }, [
    '.kk..kk.',
    'krrkkrrk',
    'krwrrrrk',
    'krrrrrrk',
    '.krrrrk.',
    '..krrk..',
    '...kk...',
    '........'
  ]);
  // ---------- collectible coin (10x12, 4 spinning frames) ----------
  G.sprites.defineCanvas('coin', 10, 12, function (ctx, f) {
    var widths = [4, 2.8, 1.4, 2.8];
    var rw = widths[f % 4];
    var cx = 5, cy = 6;
    for (var y = 0; y < 12; y++) {
      var dy = (y + 0.5 - cy) / 5.4;
      if (Math.abs(dy) > 1) continue;
      var hw = Math.sqrt(1 - dy * dy) * (rw + 0.9);
      var x0 = Math.round(cx - hw), x1 = Math.round(cx + hw);
      rect(ctx, '#000', x0, y, Math.max(1, x1 - x0), 1);
    }
    for (var y2 = 1; y2 < 11; y2++) {
      var dy2 = (y2 + 0.5 - cy) / 4.4;
      if (Math.abs(dy2) > 1) continue;
      var hw2 = Math.sqrt(1 - dy2 * dy2) * rw;
      var ix0 = Math.round(cx - hw2), ix1 = Math.round(cx + hw2);
      if (ix1 > ix0) {
        rect(ctx, '#f8b800', ix0, y2, ix1 - ix0, 1);
        if (ix1 - ix0 >= 3) {
          rect(ctx, '#ffe840', ix0, y2, Math.max(1, ix1 - ix0 - 1), 1);
          rect(ctx, '#d87800', ix1 - 1, y2, 1, 1);
        }
      }
    }
    if (f % 4 === 0) {
      rect(ctx, '#d87800', 4, 3, 2, 6);
      rect(ctx, '#fcfcfc', 4, 3, 1, 5);
    } else if (f % 4 === 2) {
      rect(ctx, '#fcfcfc', 4, 2, 1, 8);
    } else {
      rect(ctx, '#fcfcfc', 4, 3, 1, 4);
    }
  }, 4);

  G.sprites.define('ui.coin', { k: '#000', y: '#ffe840', g: '#f8b800', d: '#d87800', w: '#fcfcfc' }, [
    '..kkkk..',
    '.kwyygk.',
    'kwygydgk',
    'kwygydgk',
    'kyygydgk',
    'kgyyygdk',
    '.kggddk.',
    '..kkkk..'
  ]);
  G.sprites.define('ui.cursor', { k: '#000', w: '#fcfcfc', y: '#f8d830' }, [
    'kk......',
    'kyk.....',
    'kyyk....',
    'kyyyk...',
    'kyyyyk..',
    'kyyyk...',
    'kkkk....',
    '........'
  ]);
})();
