/*
 * enemies.js  (TASK A owns this file)
 * -----------------------------------
 * Gom No, Flap No, Spike No (16x16), Oh No Jr (32x32), Oh No (48x48). All face LEFT.
 * Small ones are text grids; the big ones are drawn with a few shape helpers
 * (ellipse / triangle) so they stay round and easy to tweak.
 */
(function () {
  'use strict';

  var OR = '#f08020', OR_DARK = '#b04c0c', BROWN = '#8c5428', BLACK = '#101010', WHITE = '#fcfcfc';

  // ---------- tiny drawing helpers (pixel-exact, no anti-aliasing) ----------
  function rect(ctx, col, x, y, w, h) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }

  function ellipse(ctx, col, cx, cy, rx, ry) {
    ctx.fillStyle = col;
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  function triangle(ctx, col, ax, ay, bx, by, cx, cy) {
    ctx.fillStyle = col;
    var minX = Math.min(ax, bx, cx), maxX = Math.max(ax, bx, cx);
    var minY = Math.min(ay, by, cy), maxY = Math.max(ay, by, cy);
    function side(px, py, x1, y1, x2, y2) { return (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2); }
    for (var y = minY; y <= maxY; y++) for (var x = minX; x <= maxX; x++) {
      var px = x + 0.5, py = y + 0.5;
      var d1 = side(px, py, ax, ay, bx, by), d2 = side(px, py, bx, by, cx, cy), d3 = side(px, py, cx, cy, ax, ay);
      var neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
      if (!(neg && pos)) ctx.fillRect(x, y, 1, 1);
    }
  }

  // Draw a shape with a 1px black outline: fn(ctx, color) paints it in one color.
  function outlined(ctx, fill, fn) {
    var o = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]];
    ctx.save();
    o.forEach(function (d) { ctx.save(); ctx.translate(d[0], d[1]); fn(ctx, BLACK); ctx.restore(); });
    fn(ctx, fill);
    ctx.restore();
  }

  // ---------- Gom No: brown mushroom cap, peach face, angry brows, black feet ----------
  var GOM_PAL = { k: BLACK, b: '#9c5c2c', d: '#6c3c18', s: '#fcb890', w: WHITE };
  var GOM_A = [
    '.....kkkkkk.....',
    '...kkbbbbbbkk...',
    '..kbbbbbbbbbbk..',
    '.kbbbbbbbbbbbbk.',
    '.kbbbbbbbbbbbbk.',
    'kddddddddddddddk',
    '.kkssssssssssk..',
    '..kkksskkssskk..',
    '..kkkkskkskkkk..',
    '..kkwkssskwkk...',
    '...kssssssssk...',
    '....kkkkkkkk....',
    '...kkkk..kkkk...',
    '..kkkkk..kkkkk..',
    '..kkkkk..kkkkk..',
    '................'
  ];
  var GOM_B = GOM_A.slice();
  GOM_B[12] = '....kkkk.kkkk...';
  GOM_B[13] = '...kkkkk.kkkkk..';
  GOM_B[14] = '...kkkkk.kkkkk..';
  G.sprites.define('gomno.walk', GOM_PAL, [GOM_A, GOM_B]);
  G.sprites.define('gomno.squish', GOM_PAL, [[
    '................', '................', '................', '................',
    '................', '................', '................', '................',
    '................', '................',
    '....kkkkkkkk....',
    '..kkbbbbbbbbkk..',
    '.kbbbbbbbbbbbbk.',
    'kddddssssssddddk',
    'kkkkkkkkkkkkkkkk'
  ]]);

  // ---------- Flap No: round orange minion with little white wings ----------
  var FLAP_PAL = { k: BLACK, o: OR, d: OR_DARK, w: WHITE, g: '#c8d8f8', e: '#fcfcfc' };
  var FLAP_UP = [
    '.kk..........kk.',
    'kwwk........kwwk',
    'kwwwk.kkkk.kwwwk',
    '.kwwwkooooookwk.',
    '..kwkooooooookk.',
    '...kkoeekeeokk..',
    '....kkekkekkk...',
    '....kooooooook..',
    '....kokkkkkook..',
    '....kooddddok...',
    '.....kooooook...',
    '......kkkkkk....',
    '.....kk....kk...',
    '................',
    '................',
    '................'
  ];
  var FLAP_DOWN = [
    '................',
    '................',
    '......kkkkkk....',
    '....kkooooookk..',
    '...kooooooooook.',
    '.kk.koeekeeookk.',
    'kwwkkkekkekkkwwk',
    'kwwwkooooooowwwk',
    '.kwwkokkkkkokwk.',
    '..kk.kooddook.k.',
    '.....kooooook...',
    '......kkkkkk....',
    '.....kk....kk...',
    '................',
    '................',
    '................'
  ];
  G.sprites.define('flapno.fly', FLAP_PAL, [FLAP_UP, FLAP_DOWN]);

  // ---------- Spike No: dark red walker with grey spikes on top, never stomp! ----------
  var SPIKE_PAL = { k: BLACK, r: '#c82838', d: '#7c1020', s: '#d8d8e0', g: '#8890a0', e: WHITE, f: '#fcb890' };
  var SP_A = [
    '...s..s..s..s...',
    '..sgs.sgs.sgs...',
    '..ksgksgksgsk...',
    '.kkkkkkkkkkkkk..',
    '.krrrrrrrrrrrrk.',
    'krrrrrrrrrrrrrrk',
    'krkkrrrrrrrkkrrk',
    'krrkkekrrkekkrrk',
    'krrrkkkrrrkkkrrk',
    'krrrrrrrrrrrrrrk',
    '.krrkkkkkkkkrrk.',
    '..kdrrrrrrrrdk..',
    '...kkkkkkkkkk...',
    '..kkkkk..kkkkk..',
    '.kkkkkkk.kkkkkk.',
    '................'
  ];
  var SP_B = SP_A.slice();
  SP_B[13] = '...kkkkk.kkkkk..';
  SP_B[14] = '..kkkkkkk.kkkkk.';
  G.sprites.define('spikeno.walk', SPIKE_PAL, [SP_A, SP_B]);

  // ---------- Oh No Jr: small round orange, white horns, purple bow tie (32x32) ----------
  function drawJr(ctx, opt) {
    var dy = opt.dy || 0;
    // feet
    ellipse(ctx, BLACK, 9 + (opt.foot ? 1 : 0), 29, 5.5, 3.5);
    ellipse(ctx, BLACK, 23 - (opt.foot ? 1 : 0), 29, 5.5, 3.5);
    ellipse(ctx, BROWN, 9 + (opt.foot ? 1 : 0), 29, 4.5, 2.5);
    ellipse(ctx, BROWN, 23 - (opt.foot ? 1 : 0), 29, 4.5, 2.5);
    // horns
    outlined(ctx, WHITE, function (c, col) {
      triangle(c, col, 7, 9 + dy, 8, 3 + dy, 12, 8 + dy);
      triangle(c, col, 25, 9 + dy, 24, 3 + dy, 20, 8 + dy);
    });
    // body
    ellipse(ctx, BLACK, 16, 18 + dy, 14, 11.5);
    ellipse(ctx, OR, 16, 18 + dy, 13, 10.5);
    ellipse(ctx, '#f8a050', 11, 12 + dy, 4, 2);
    // eyes
    if (opt.hurt) {
      [[10, 14], [22, 14]].forEach(function (p) {
        rect(ctx, BLACK, p[0] - 3, p[1] + dy, 7, 2);
        rect(ctx, BLACK, p[0] - 1, p[1] - 2 + dy, 2, 6);
      });
    } else {
      outlined(ctx, WHITE, function (c, col) { ellipse(c, col, 10, 14 + dy, 4, 5); ellipse(c, col, 22, 14 + dy, 4, 5); });
      rect(ctx, BLACK, 8, 13 + dy, 3, 5);
      rect(ctx, BLACK, 20, 13 + dy, 3, 5);
    }
    // mouth + tooth
    rect(ctx, BLACK, 9, 22 + dy, 14, 3);
    rect(ctx, BLACK, 11, 25 + dy, 10, 1);
    rect(ctx, WHITE, 15, 22 + dy, 3, 2);
    // purple bow tie
    triangle(ctx, '#a040d0', 16, 27, 9, 24, 9, 30);
    triangle(ctx, '#a040d0', 16, 27, 23, 24, 23, 30);
    rect(ctx, '#c878f0', 15, 26, 2, 3);
  }
  G.sprites.defineCanvas('ohnojr.walk', 32, 32, function (ctx, f) { drawJr(ctx, { dy: f, foot: f }); }, 2);
  G.sprites.defineCanvas('ohnojr.hurt', 32, 32, function (ctx) { drawJr(ctx, { hurt: true, dy: 1 }); }, 1);

  // ---------- Oh No: big goofy orange monster, white horns, big eyes, toothy grin (48x48) ----------
  function drawOhNo(ctx, o) {
    var dy = o.dy || 0;
    var footY = o.feetUp ? 38 : 43;
    // feet (brown)
    outlined(ctx, '#a84808', function (c, col) {
      ellipse(c, col, 10, footY + (o.foot ? 1 : 0) - 1, 7, 5);
      ellipse(c, col, 38, footY - (o.foot ? 1 : 0) - 1, 7, 5);
    });
    // horns, bending outward
    outlined(ctx, WHITE, function (c, col) {
      triangle(c, col, 8, 14 + dy, 5, 1 + dy, 18, 10 + dy);
      triangle(c, col, 40, 14 + dy, 43, 1 + dy, 30, 10 + dy);
    });
    // body with outline and a lighter belly shine
    ellipse(ctx, BLACK, 24, 25 + dy, 22, 18.5);
    ellipse(ctx, OR, 24, 25 + dy, 21, 17.5);
    ellipse(ctx, '#f8a050', 14, 13 + dy, 5, 2);
    // eyes: left one big, right one a bit smaller and higher = goofy
    var ex = [14, 31], ey = [16 + dy, 13 + dy], er = [[7, 8], [6, 6.5]];
    if (o.hurt) {
      for (var i = 0; i < 2; i++) {
        rect(ctx, BLACK, ex[i] - 4, ey[i] - 1, 9, 3);
        rect(ctx, BLACK, ex[i] - 1, ey[i] - 4, 3, 9);
      }
    } else {
      for (var j = 0; j < 2; j++) {
        ellipse(ctx, BLACK, ex[j], ey[j], er[j][0] + 1, er[j][1] + 1);
        ellipse(ctx, WHITE, ex[j], ey[j], er[j][0], er[j][1]);
        var px = o.fall ? ex[j] : ex[j] - 2;
        var py = o.fall ? ey[j] - 2 : ey[j] + 1;
        rect(ctx, BLACK, px - 2, py - 2, 5, 5);
      }
    }
    // big grin with two teeth, tongue and dark inside
    var my = 27 + dy;
    var open = o.open ? 3 : 0;
    ellipse(ctx, BLACK, 24, my + 2, 15, 7 + open);
    rect(ctx, OR, 8, my - 6 - open, 33, 6 + open);                    // cut off the top half = smile shape
    // (redraw upper body edge so the mouth top is a flat line)
    rect(ctx, BLACK, 9, my - 1, 31, 2);
    rect(ctx, '#7c3808', 11, my + 4 + open, 27, 2 + open);
    rect(ctx, WHITE, 15, my + 1, 6, 4);
    rect(ctx, WHITE, 28, my + 1, 6, 4);
    ellipse(ctx, '#d02020', 24, my + 7 + open, 5, 2.5);
    // belly / tummy marks
    rect(ctx, '#d86810', 18, 38 + dy, 3, 1);
    rect(ctx, '#d86810', 28, 38 + dy, 3, 1);
  }
  G.sprites.defineCanvas('ohno.idle', 48, 48, function (ctx, f) { drawOhNo(ctx, { dy: f, foot: f }); }, 2);
  G.sprites.defineCanvas('ohno.jump', 48, 48, function (ctx) { drawOhNo(ctx, { feetUp: true, open: true }); }, 1);
  G.sprites.defineCanvas('ohno.hurt', 48, 48, function (ctx) { drawOhNo(ctx, { hurt: true, open: true, dy: 1 }); }, 1);
  G.sprites.defineCanvas('ohno.fall', 48, 48, function (ctx) { drawOhNo(ctx, { fall: true, feetUp: true, open: true }); }, 1);

  // =========================================================================
  // SPACE MONSTERS (blorb, ufo, zapbot)
  // =========================================================================

  // Blorb: neon-green alien blob with wobbly antennae & glowing yellow eyes
  var BLORB_PAL = { k: BLACK, g: '#38e860', d: '#189838', h: '#98ffb0', y: '#ffe840', w: WHITE };
  var BLORB_A = [
    '..k..k...k..k...',
    '..k.kk...kk.k...',
    '...kggk.kggk....',
    '...kkkkkkkkkk...',
    '..kgghhhhhhggk..',
    '.kgghggggggghgk.',
    '.kgkkykggkykggk.',
    '.kggkkykggykgdk.',
    '.kggggggggggddk.',
    '.kgggkkkkggdddk.',
    '..kggkwwkgdddk..',
    '..kggddddddddk..',
    '...kkkkkkkkkk...',
    '..kkdk...kkdk...',
    '.kkkkk...kkkkk..',
    '................'
  ];
  var BLORB_B = BLORB_A.slice();
  BLORB_B[0] = '...k.k...k.k....';
  BLORB_B[13] = '...kkdk.kkdk....';
  BLORB_B[14] = '..kkkkk.kkkkk...';
  G.sprites.define('blorb.walk', BLORB_PAL, [BLORB_A, BLORB_B]);
  G.sprites.define('blorb.squish', BLORB_PAL, [[
    '................', '................', '................', '................',
    '................', '................', '................', '................',
    '................', '................',
    '...kkkkkkkkkk...',
    '.kgghggggggghgk.',
    'kggkykggggkykggk',
    'kggggddddddggggk',
    'kkkkkkkkkkkkkkkk'
  ]]);

  // UFO: metallic saucer drone with cyan dome & pulsing lights
  G.sprites.defineCanvas('ufo.fly', 16, 16, function (ctx, f) {
    // cyan glass dome
    ellipse(ctx, BLACK, 8, 6, 4.5, 4);
    ellipse(ctx, '#40d8ff', 8, 6, 3.5, 3);
    rect(ctx, WHITE, 6, 4, 2, 1);
    // metal saucer ring
    ellipse(ctx, BLACK, 8, 9, 7.5, 3.2);
    ellipse(ctx, '#b0bcd0', 8, 9, 6.5, 2.2);
    rect(ctx, '#dce6f8', 3, 8, 10, 1);
    // blinking lights underneath
    var c1 = f ? '#ff4848' : '#ffe840';
    var c2 = f ? '#ffe840' : '#ff4848';
    rect(ctx, c1, 4, 10, 2, 1);
    rect(ctx, '#40ff90', 7, 10, 2, 1);
    rect(ctx, c2, 10, 10, 2, 1);
    // subtle glow beam
    rect(ctx, f ? 'rgba(80,240,255,0.55)' : 'rgba(80,240,255,0.25)', 6, 12, 4, 3);
  }, 2);

  // Zapbot: purple-chrome robot bristling with electric yellow spikes (not stompable!)
  var ZAP_PAL = { k: BLACK, p: '#6040b8', l: '#9878e8', m: '#c0c8dc', y: '#ffe830', w: WHITE };
  var ZAP_A = [
    '..y..y..y..y....',
    '.ywy.ywy.ywy....',
    '..k...k...k.....',
    '.kkkkkkkkkkkkk..',
    '.kmmmmmmmmmmmmk.',
    'kmppppppppppppmk',
    'kmpkyyyyyyykp pmk'.replace(/ /g, ''),
    'kmpkkykwwkykppmk',
    'kmpkkyyyyyykppmk',
    'kmppppppppppppmk',
    '.kmppppppppppmk.',
    '..kmmmmmmmmmmk..',
    '...kkkkkkkkkk...',
    '..kmmk....kmmk..',
    '.kkkkk....kkkkk.',
    '................'
  ];
  var ZAP_B = ZAP_A.slice();
  ZAP_B[1] = '.yw..yw..yw.....';
  ZAP_B[13] = '...kmmk..kmmk...';
  ZAP_B[14] = '..kkkkk..kkkkk..';
  G.sprites.define('zapbot.walk', ZAP_PAL, [ZAP_A, ZAP_B]);

  // =========================================================================
  // VOLCANO MONSTERS (magmite, emberbat, cinderspike, lavablob)
  // =========================================================================

  // Magmite: charcoal lava rock critter with glowing orange eyes & cracks
  var MAG_PAL = { k: BLACK, r: '#4c2c2c', d: '#2c1818', o: '#ff6818', y: '#ffe840' };
  var MAG_A = [
    '.....kkkkkk.....',
    '...kkrrrrrrkk...',
    '..krroorrroork..',
    '.krryorrrrryork.',
    '.krrrrrrrrrrrrk.',
    'krrooooooooooor'.slice(0, 15) + 'k',
    '.kkddddddddddk..',
    '..krroyyyyorrk..',
    '..krkoyyyykork..',
    '..krrrrrrrrrrk..',
    '...krrkoorrrk...',
    '....kkkkkkkk....',
    '...kddk..kddk...',
    '..kkkkk..kkkkk..',
    '..kkkkk..kkkkk..',
    '................'
  ];
  var MAG_B = MAG_A.slice();
  MAG_B[12] = '....kddk.kddk...';
  MAG_B[13] = '...kkkkk.kkkkk..';
  G.sprites.define('magmite.walk', MAG_PAL, [MAG_A, MAG_B]);
  G.sprites.define('magmite.squish', MAG_PAL, [[
    '................', '................', '................', '................',
    '................', '................', '................', '................',
    '................', '................',
    '...kkkkkkkkkk...',
    '..krrrooorrrrk..',
    '.krryorrrryorrk.',
    'kdddoooooooddddk',
    'kkkkkkkkkkkkkkkk'
  ]]);

  // Emberbat: flapping fiery crimson bat with golden wingtips
  var BAT_PAL = { k: BLACK, r: '#c82018', o: '#ff7018', y: '#ffe840', w: WHITE };
  var BAT_UP = [
    '.k............k.',
    'kok..........kok',
    'krok..kkkk..kork',
    '.krokkooorokork.',
    '..krrkorrrrorkk.',
    '...kkoykykoykk..',
    '....koorrrrook..',
    '....korkkkorok..',
    '....korwkworok..',
    '.....kooorook...',
    '......kkkkkk....',
    '.....kk....kk...',
    '................',
    '................',
    '................',
    '................'
  ];
  var BAT_DN = [
    '................',
    '................',
    '......kkkkkk....',
    '....koorrrrook..',
    '...koykykoyrook.',
    '.k.koorrrrrrok.k',
    'kokkorrrrrrookok',
    'krokkorkkkorokrk',
    '.krokoorwkorork.',
    '..kk.kooorookk..',
    '.....krrrrrrk...',
    '......kkkkkk....',
    '.....kk....kk...',
    '................',
    '................',
    '................'
  ];
  G.sprites.define('emberbat.fly', BAT_PAL, [BAT_UP, BAT_DN]);

  // Cinderspike: fierce volcanic crab with sharp white-hot lava spikes (not stompable!)
  var CIN_PAL = { k: BLACK, d: '#381010', r: '#b82010', o: '#ff7018', y: '#ffe850', w: WHITE };
  var CIN_A = [
    '...w..w..w..w...',
    '..oyooyooyooy...',
    '..kororkorork...',
    '.kkkkkkkkkkkkk..',
    '.krrrrrrrrrrrrk.',
    'krrddddddddddrrk',
    'krdkyykrrkyykdrk',
    'krdkkykrrkyykdrk',
    'krrrrrrrrrrrrrrk',
    '.krooorrrroorrk.',
    '..kdrrrrrrrrdk..',
    '...kkkkkkkkkk...',
    '..koddk..koddk..',
    '.kkkkkk..kkkkkk.',
    '.kkkkkk..kkkkkk.',
    '................'
  ];
  var CIN_B = CIN_A.slice();
  CIN_B[12] = '...koddk.koddk..';
  CIN_B[13] = '..kkkkkk.kkkkkk.';
  G.sprites.define('cinderspike.walk', CIN_PAL, [CIN_A, CIN_B]);

  // Lavablob: hopping bright orange-yellow molten slime!
  G.sprites.defineCanvas('lavablob.hop', 16, 16, function (ctx, f) {
    var sq = f ? 1 : 0;
    ellipse(ctx, BLACK, 8, 10 - sq, 6.5 - sq * 0.5, 5 + sq);
    ellipse(ctx, '#ff5010', 8, 10 - sq, 5.5 - sq * 0.5, 4 + sq);
    ellipse(ctx, '#ff9820', 8, 9 - sq, 4, 2.8);
    rect(ctx, '#ffe850', 5, 7 - sq, 3, 2);
    // cute angry eyes
    rect(ctx, BLACK, 5, 9 - sq, 2, 2);
    rect(ctx, BLACK, 9, 9 - sq, 2, 2);
    rect(ctx, WHITE, 5, 9 - sq, 1, 1);
    rect(ctx, WHITE, 9, 9 - sq, 1, 1);
    // little ember drips
    if (f) { rect(ctx, '#ff7818', 3, 13, 1, 2); rect(ctx, '#ff7818', 12, 13, 1, 2); }
  }, 2);

  // =========================================================================
  // VENUS MONSTERS (sulfurslime, cloudray, spikestar)
  // =========================================================================

  // SulfurSlime: acid lime-gold Venus crawler with bright glowing spots
  var SUL_PAL = { k: BLACK, g: '#a8e820', d: '#588810', y: '#ffe848', w: WHITE };
  var SUL_A = [
    '.....kkkkkk.....',
    '...kkggggggkk...',
    '..kggyggggyygk..',
    '.kggyyyyggggggk.',
    '.kggggggggggggk.',
    'kgggyggggggygggk',
    'kggkkyggggkkyggk',
    'kggkwwggggkwwggk',
    'kggggggggggggggk',
    '.kggddkkkkddggk.',
    '.kgddddddddddgk.',
    '..kddddddddddk..',
    '...kkkkkkkkkk...',
    '..kddk...kddk...',
    '.kkkkk...kkkkk..',
    '................'
  ];
  var SUL_B = SUL_A.slice();
  SUL_B[13] = '...kddk.kddk....';
  SUL_B[14] = '..kkkkk.kkkkk...';
  G.sprites.define('sulfurslime.walk', SUL_PAL, [SUL_A, SUL_B]);
  G.sprites.define('sulfurslime.squish', SUL_PAL, [[
    '................', '................', '................', '................',
    '................', '................', '................', '................',
    '................', '................',
    '...kkkkkkkkkk...',
    '..kggyggggyygk..',
    '.kggkwwggkwwggk.',
    'kddddyyyyyyddddk',
    'kkkkkkkkkkkkkkkk'
  ]]);

  // CloudRay: gliding golden-teal sky manta fluttering in Venus clouds
  G.sprites.defineCanvas('cloudray.fly', 16, 16, function (ctx, f) {
    var w = f ? 2 : 0;
    // sweeping manta wings
    outlined(ctx, '#f8c830', function (c, col) {
      triangle(c, col, 8, 8, 1, 5 + w, 6, 11);
      triangle(c, col, 8, 8, 15, 5 + w, 10, 11);
    });
    // bright teal body crest
    ellipse(ctx, BLACK, 8, 8, 4.5, 3.2);
    ellipse(ctx, '#38d8c8', 8, 8, 3.5, 2.2);
    // glowing eyes
    rect(ctx, BLACK, 5, 7, 2, 2);
    rect(ctx, BLACK, 9, 7, 2, 2);
    rect(ctx, WHITE, 5, 7, 1, 1);
    rect(ctx, WHITE, 9, 7, 1, 1);
    // little fluttering tail
    rect(ctx, '#ffe860', 7, 11, 2, f ? 4 : 3);
  }, 2);

  // SpikeStar: copper-gold spiky crystal walker (NOT stompable!)
  var STR_PAL = { k: BLACK, b: '#c87028', g: '#ffe050', t: '#40f0c8', d: '#6c3018', w: WHITE };
  var STR_A = [
    '...g..t..t..g...',
    '..wgwgtggtgwgw..',
    '..kbkbtgbtkbk...',
    '.kkkkkkkkkkkkk..',
    '.kbbbbbbbbbbbbk.',
    'kbbddddddddddbbk',
    'kbdkggkbbkggkdbk',
    'kbdkwwkbbkwwkdbk',
    'kbbbbbbbbbbbbbbk',
    '.kbbggggggggbbk.',
    '..kdbbbbbbbbdk..',
    '...kkkkkkkkkk...',
    '..kbdk...kbdk...',
    '.kkkkk...kkkkk..',
    '.kkkkk...kkkkk..',
    '................'
  ];
  var STR_B = STR_A.slice();
  STR_B[12] = '...kbdk.kbdk....';
  STR_B[13] = '..kkkkk.kkkkk...';
  G.sprites.define('spikestar.walk', STR_PAL, [STR_A, STR_B]);

  // =========================================================================
  // OCEAN MONSTERS (crabbot, jellybob, puffer)
  // =========================================================================

  // CrabBot: bright coral-red beach crab walker with snappy claws
  var CRAB_PAL = { k: BLACK, r: '#e83838', o: '#ff7848', d: '#981820', w: WHITE };
  var CRAB_A = [
    '.kk..........kk.',
    'krrk..kkkk..krrk',
    'krorkkrrrrkkrokk',
    '.kkrrrrrrrrrrkk.',
    '.krrrrrrrrrrrrk.',
    'krrkwwrrrrwwkrrk',
    'krrkkrkrrkrkkrrk',
    'krroooooooooorkk',
    '.krrddddddddrrk.',
    '..krrrrrrrrrrk..',
    '...kkkkkkkkkk...',
    '..kdk.kddk.kdk..',
    '.kkdk.kddk.kdkk.',
    '.kkk...kk...kkk.',
    '................',
    '................'
  ];
  var CRAB_B = CRAB_A.slice();
  CRAB_B[11] = '...kdk.kddk.kdk.';
  CRAB_B[12] = '..kkdk.kddk.kdk.';
  G.sprites.define('crabbot.walk', CRAB_PAL, [CRAB_A, CRAB_B]);
  G.sprites.define('crabbot.squish', CRAB_PAL, [[
    '................', '................', '................', '................',
    '................', '................', '................', '................',
    '................', '................',
    '..kkkkkkkkkkkk..',
    '.krrkwwrrwwkrrk.',
    'krrrroooooorrrrk',
    'kddddddddddddd.k'.replace('.', 'd'),
    'kkkkkkkkkkkkkkkk'
  ]]);

  // JellyBob: glowing pink-aqua bobbing jellyfish swimmer/flyer
  G.sprites.defineCanvas('jellybob.fly', 16, 16, function (ctx, f) {
    // bell dome
    ellipse(ctx, BLACK, 8, 6, 6.5, 5);
    ellipse(ctx, '#ff68c0', 8, 6, 5.5, 4);
    ellipse(ctx, '#ffb8e8', 6.5, 4.5, 3, 2);
    // cute eyes
    rect(ctx, BLACK, 5, 6, 2, 2);
    rect(ctx, BLACK, 9, 6, 2, 2);
    rect(ctx, WHITE, 5, 6, 1, 1);
    rect(ctx, WHITE, 9, 6, 1, 1);
    // wiggling trailing tentacles
    var o = f ? 1 : -1;
    rect(ctx, '#ff88d0', 4 + o, 10, 2, 4);
    rect(ctx, '#80f8ff', 7 - o, 10, 2, 5);
    rect(ctx, '#ff88d0', 10 + o, 10, 2, 4);
  }, 2);

  // Puffer: spiky golden-teal pufferfish walker (NOT stompable!)
  var PUF_PAL = { k: BLACK, y: '#f8d030', w: WHITE, t: '#40d8c0', o: '#c88018' };
  var PUF_A = [
    '...w..w..w..w...',
    '..kykkykkykkyk..',
    '..kkkkkkkkkkkk..',
    '.kyyyyyyyyyyyyk.',
    'wkyyyyyyyyyyyykw',
    'kyytkwwyykwwtyyk',
    'kyytkkyyykkytyyk',
    'wkyyyyyyyyyyyykw',
    '.kyyyooooooyyyk.',
    '..kyoooooooooyk.',
    '...kkkkkkkkkk...',
    '..koyk....kyok..',
    '.kkkkk....kkkkk.',
    '................',
    '................',
    '................'
  ];
  var PUF_B = PUF_A.slice();
  PUF_B[11] = '...koyk..kyok...';
  PUF_B[12] = '..kkkkk..kkkkk..';
  G.sprites.define('puffer.walk', PUF_PAL, [PUF_A, PUF_B]);
})();
