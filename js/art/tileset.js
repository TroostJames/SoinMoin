/*
 * tileset.js  (TASK A owns this file)
 * -----------------------------------
 * Every tile is 16x16. Names follow  tile.<name>[.<variant>][.<theme>]  (see js/core/tiles.js).
 * The lookup tries variant+theme first, so a theme that has its own ground must also
 * define the ".top" version (tile.ground.top.underground) or it would fall back to grass.
 */
(function () {
  'use strict';

  var BLACK = '#000000';
  function rect(ctx, col, x, y, w, h) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
  function px(ctx, col, x, y) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
  function tile(name, drawFn, frames) { G.sprites.defineCanvas('tile.' + name, 16, 16, drawFn, frames || 1); }
  // Scatter a few specks in a repeatable pattern (no Math.random: art must not change between runs).
  function specks(ctx, col, list) { list.forEach(function (p) { px(ctx, col, p[0], p[1]); }); }

  // ---------------- ground ----------------
  function dirt(ctx, base, dark, light) {
    rect(ctx, base, 0, 0, 16, 16);
    specks(ctx, dark, [[2, 3], [3, 3], [9, 2], [12, 5], [13, 5], [5, 8], [6, 8], [1, 12], [10, 11], [11, 11], [14, 14], [7, 14], [8, 14]]);
    specks(ctx, light, [[5, 4], [12, 9], [3, 10], [9, 6], [14, 2], [6, 13]]);
    rect(ctx, dark, 0, 15, 16, 1);       // faint seam so rows of ground read as blocks
    rect(ctx, dark, 15, 0, 1, 16);
  }
  tile('ground', function (ctx) { dirt(ctx, '#c8682c', '#8c3c10', '#e8984c'); });
  tile('ground.top', function (ctx) {
    dirt(ctx, '#c8682c', '#8c3c10', '#e8984c');
    rect(ctx, BLACK, 0, 5, 16, 1);
    rect(ctx, '#38b830', 0, 0, 16, 5);
    rect(ctx, '#80e060', 0, 0, 16, 2);
    // grass blades hanging down
    for (var x = 0; x < 16; x += 4) { px(ctx, '#38b830', x + 1, 5); px(ctx, '#38b830', x + 2, 5); }
    rect(ctx, '#208018', 0, 4, 16, 1);
  });
  tile('ground.underground', function (ctx) { dirt(ctx, '#4868a8', '#283868', '#6888c8'); });
  tile('ground.top.underground', function (ctx) {
    dirt(ctx, '#4868a8', '#283868', '#6888c8');
    rect(ctx, '#8ca8e0', 0, 0, 16, 2); rect(ctx, BLACK, 0, 2, 16, 1);
  });
  function stone(ctx, base, dark, light, mortar) {
    rect(ctx, base, 0, 0, 16, 16);
    rect(ctx, mortar, 0, 0, 16, 1); rect(ctx, mortar, 0, 8, 16, 1);
    rect(ctx, mortar, 0, 0, 1, 8); rect(ctx, mortar, 8, 9, 1, 7);
    rect(ctx, light, 1, 1, 7, 1); rect(ctx, light, 1, 9, 7, 1); rect(ctx, light, 9, 1, 6, 1);
    rect(ctx, dark, 7, 7, 1, 1); rect(ctx, dark, 15, 15, 1, 1);
    rect(ctx, dark, 1, 7, 7, 1); rect(ctx, dark, 9, 15, 7, 1); rect(ctx, dark, 9, 7, 7, 1);
    specks(ctx, dark, [[4, 4], [12, 4], [3, 12], [12, 12]]);
  }
  tile('ground.castle', function (ctx) { stone(ctx, '#8890a0', '#585c70', '#b0b8c8', '#202030'); });
  tile('ground.top.castle', function (ctx) {
    stone(ctx, '#8890a0', '#585c70', '#b0b8c8', '#202030');
    rect(ctx, '#c8d0e0', 0, 0, 16, 2); rect(ctx, '#202030', 0, 2, 16, 1);
  });
  // Space moon rock: cool indigo-silver regolith with small craters and cyan rim
  function moonRock(ctx) {
    rect(ctx, '#383c5c', 0, 0, 16, 16);
    rect(ctx, '#282a44', 0, 15, 16, 1); rect(ctx, '#282a44', 15, 0, 1, 16);
    // little craters
    rect(ctx, '#202238', 3, 4, 4, 3); rect(ctx, '#586088', 4, 6, 3, 1);
    rect(ctx, '#202238', 10, 9, 3, 3); rect(ctx, '#586088', 11, 11, 2, 1);
    specks(ctx, '#6874a0', [[1, 2], [9, 3], [6, 11], [2, 13], [13, 5]]);
    specks(ctx, '#80e8ff', [[12, 2], [4, 12]]);
  }
  tile('ground.space', moonRock);
  tile('ground.top.space', function (ctx) {
    moonRock(ctx);
    rect(ctx, '#7084b8', 0, 0, 16, 3);
    rect(ctx, '#a8d8ff', 0, 0, 16, 1);
    rect(ctx, '#181a30', 0, 3, 16, 1);
  });
  // Space station hull plating: bright sci-fi steel with rivets & cyan light strip
  function hullPlate(ctx) {
    rect(ctx, '#4c5a78', 0, 0, 16, 16);
    rect(ctx, '#1c2438', 0, 0, 16, 1); rect(ctx, '#1c2438', 0, 15, 16, 1);
    rect(ctx, '#1c2438', 0, 0, 1, 16); rect(ctx, '#1c2438', 15, 0, 1, 16);
    rect(ctx, '#7888aa', 1, 1, 14, 1); rect(ctx, '#7888aa', 1, 1, 1, 14);
    rect(ctx, '#34405c', 2, 14, 13, 1); rect(ctx, '#34405c', 14, 2, 1, 13);
    specks(ctx, '#a8c0e0', [[2, 2], [13, 2], [2, 13], [13, 13]]);
    rect(ctx, '#303a52', 5, 6, 6, 4);
    rect(ctx, '#40d8ff', 6, 7, 4, 2);
  }
  tile('ground.station', hullPlate);
  tile('ground.top.station', function (ctx) {
    hullPlate(ctx);
    rect(ctx, '#b8d0f0', 0, 0, 16, 2);
    rect(ctx, '#38e8ff', 0, 2, 16, 1);
    rect(ctx, '#101828', 0, 3, 16, 1);
  });
  // Volcano charred basalt with glowing lava cracks & hot ember crust
  function basaltRock(ctx) {
    rect(ctx, '#2c1818', 0, 0, 16, 16);
    rect(ctx, '#180c0c', 0, 15, 16, 1); rect(ctx, '#180c0c', 15, 0, 1, 16);
    specks(ctx, '#4c2c28', [[2, 3], [8, 2], [11, 6], [4, 10], [12, 12], [6, 13]]);
    specks(ctx, '#f85818', [[3, 6], [4, 6], [10, 9], [10, 10], [7, 12]]);
    specks(ctx, '#f8d040', [[3, 6], [10, 10]]);
  }
  tile('ground.volcano', basaltRock);
  tile('ground.top.volcano', function (ctx) {
    basaltRock(ctx);
    rect(ctx, '#582820', 0, 0, 16, 4);
    rect(ctx, '#a83c20', 0, 0, 16, 2);
    rect(ctx, '#ff7828', 0, 0, 16, 1);
    rect(ctx, '#180808', 0, 4, 16, 1);
  });
  // Deep magma cavern obsidian with molten gold veins
  function obsidian(ctx) {
    rect(ctx, '#201018', 0, 0, 16, 16);
    rect(ctx, '#10060a', 0, 0, 16, 1); rect(ctx, '#10060a', 0, 8, 16, 1);
    rect(ctx, '#10060a', 0, 0, 1, 8); rect(ctx, '#10060a', 8, 9, 1, 7);
    rect(ctx, '#482430', 1, 1, 7, 1); rect(ctx, '#482430', 9, 9, 6, 1);
    rect(ctx, '#e84010', 4, 8, 4, 1); rect(ctx, '#f8a820', 12, 0, 3, 1);
    specks(ctx, '#ff6820', [[7, 5], [13, 12]]);
  }
  tile('ground.magma', obsidian);
  tile('ground.top.magma', function (ctx) {
    obsidian(ctx);
    rect(ctx, '#882818', 0, 0, 16, 2);
    rect(ctx, '#ff9820', 0, 2, 16, 1);
    rect(ctx, '#180606', 0, 3, 16, 1);
  });
  // Venus golden terracotta & copper plateau rock with glowing sulfur veins
  function venusRock(ctx) {
    rect(ctx, '#9c5424', 0, 0, 16, 16);
    rect(ctx, '#683014', 0, 15, 16, 1); rect(ctx, '#683014', 15, 0, 1, 16);
    specks(ctx, '#c87834', [[2, 3], [8, 2], [11, 6], [4, 10], [12, 12], [6, 13]]);
    specks(ctx, '#e8c840', [[3, 6], [4, 6], [10, 9], [10, 10]]);
    specks(ctx, '#703818', [[1, 12], [13, 4], [7, 11]]);
  }
  tile('ground.venus', venusRock);
  tile('ground.top.venus', function (ctx) {
    venusRock(ctx);
    rect(ctx, '#e8a830', 0, 0, 16, 4);
    rect(ctx, '#ffe068', 0, 0, 16, 2);
    rect(ctx, '#582810', 0, 4, 16, 1);
  });
  // Venus Core ancient bronze-violet temple stone with emerald-gold acid trim
  function venusStone(ctx) {
    rect(ctx, '#482c44', 0, 0, 16, 16);
    rect(ctx, '#201020', 0, 0, 16, 1); rect(ctx, '#201020', 0, 8, 16, 1);
    rect(ctx, '#201020', 0, 0, 1, 8); rect(ctx, '#201020', 8, 9, 1, 7);
    rect(ctx, '#7c5458', 1, 1, 7, 1); rect(ctx, '#7c5458', 9, 9, 6, 1);
    rect(ctx, '#c8a038', 4, 8, 4, 1); rect(ctx, '#a8e840', 11, 0, 3, 1);
    specks(ctx, '#9c6848', [[6, 5], [13, 12]]);
  }
  tile('ground.venuscore', venusStone);
  tile('ground.top.venuscore', function (ctx) {
    venusStone(ctx);
    rect(ctx, '#c88c30', 0, 0, 16, 2);
    rect(ctx, '#e8f058', 0, 2, 16, 1);
    rect(ctx, '#201020', 0, 3, 16, 1);
  });
  // Ocean sandy coral rock & sunlit turquoise beach top
  function oceanRock(ctx) {
    rect(ctx, '#d8a860', 0, 0, 16, 16);
    rect(ctx, '#a87838', 0, 15, 16, 1); rect(ctx, '#a87838', 15, 0, 1, 16);
    specks(ctx, '#f0cc80', [[2, 3], [8, 2], [11, 6], [4, 10], [12, 12], [6, 13]]);
    specks(ctx, '#885828', [[3, 6], [10, 9], [7, 12], [13, 4]]);
    specks(ctx, '#f080a0', [[5, 8], [12, 3]]);
  }
  tile('ground.ocean', oceanRock);
  tile('ground.top.ocean', function (ctx) {
    oceanRock(ctx);
    rect(ctx, '#f8d888', 0, 0, 16, 4);
    rect(ctx, '#fff0b8', 0, 0, 16, 2);
    rect(ctx, '#c09040', 0, 4, 16, 1);
  });
  // Underwater deep-sea seabed stone with cyan bioluminescent rim
  function seaStone(ctx) {
    rect(ctx, '#184868', 0, 0, 16, 16);
    rect(ctx, '#0c2438', 0, 0, 16, 1); rect(ctx, '#0c2438', 0, 8, 16, 1);
    rect(ctx, '#0c2438', 0, 0, 1, 8); rect(ctx, '#0c2438', 8, 9, 1, 7);
    rect(ctx, '#2c6888', 1, 1, 7, 1); rect(ctx, '#2c6888', 9, 9, 6, 1);
    specks(ctx, '#40a8c0', [[4, 5], [12, 11], [6, 13]]);
    specks(ctx, '#f07898', [[11, 3]]);
  }
  tile('ground.underwater', seaStone);
  tile('ground.top.underwater', function (ctx) {
    seaStone(ctx);
    rect(ctx, '#3898b0', 0, 0, 16, 2);
    rect(ctx, '#80f0ff', 0, 2, 16, 1);
    rect(ctx, '#0c2438', 0, 3, 16, 1);
  });
  // Galaxy amethyst starlight rock with glowing cyan/magenta rim
  function galaxyRock(ctx) {
    rect(ctx, '#281658', 0, 0, 16, 16);
    rect(ctx, '#160c38', 0, 15, 16, 1); rect(ctx, '#160c38', 15, 0, 1, 16);
    specks(ctx, '#5c38a8', [[2, 4], [7, 3], [12, 6], [4, 11], [10, 10], [13, 13]]);
    specks(ctx, '#68f8ff', [[3, 9], [11, 4]]);
    specks(ctx, '#ff78e8', [[8, 12], [13, 9]]);
  }
  tile('ground.galaxy', galaxyRock);
  tile('ground.top.galaxy', function (ctx) {
    galaxyRock(ctx);
    rect(ctx, '#b868ff', 0, 0, 16, 3);
    rect(ctx, '#70f8ff', 0, 0, 16, 1);
    rect(ctx, '#fcfcff', 0, 1, 16, 1);
    rect(ctx, '#160c38', 0, 3, 16, 1);
    specks(ctx, '#ffe878', [[3, 0], [11, 1]]);
  });
  // Nebula obsidian-plum temple stone with radiant rose-gold trim
  function nebulaRock(ctx) {
    rect(ctx, '#381048', 0, 0, 16, 16);
    rect(ctx, '#1c0628', 0, 0, 16, 1); rect(ctx, '#1c0628', 0, 8, 16, 1);
    rect(ctx, '#1c0628', 0, 0, 1, 8); rect(ctx, '#1c0628', 8, 9, 1, 7);
    rect(ctx, '#782888', 1, 1, 7, 1); rect(ctx, '#782888', 9, 9, 6, 1);
    specks(ctx, '#ff70d8', [[4, 5], [12, 12]]);
    specks(ctx, '#ffe068', [[11, 4], [5, 13]]);
  }
  tile('ground.nebula', nebulaRock);
  tile('ground.top.nebula', function (ctx) {
    nebulaRock(ctx);
    rect(ctx, '#ff68d0', 0, 0, 16, 2);
    rect(ctx, '#ffe878', 0, 2, 16, 1);
    rect(ctx, '#1c0628', 0, 3, 16, 1);
  });

  // ---------------- brick ----------------
  function brick(ctx, base, light, dark, mortar) {
    rect(ctx, mortar, 0, 0, 16, 16);
    // rows of bricks, offset every other row
    var rows = [[0, 0, 7], [8, 0, 7], [0, 4, 3], [4, 4, 7], [12, 4, 3], [0, 8, 7], [8, 8, 7], [0, 12, 3], [4, 12, 7], [12, 12, 3]];
    function b(x, y, w) { rect(ctx, base, x, y, w, 3); rect(ctx, light, x, y, w, 1); rect(ctx, dark, x, y + 2, w, 1); }
    b(0, 0, 7); b(8, 0, 8);
    b(0, 4, 3); b(4, 4, 8); b(13, 4, 3);
    b(0, 8, 7); b(8, 8, 8);
    b(0, 12, 3); b(4, 12, 8); b(13, 12, 3);
  }
  tile('brick', function (ctx) { brick(ctx, '#d05820', '#f08848', '#903008', '#201008'); });
  tile('brick.underground', function (ctx) { brick(ctx, '#5870b8', '#88a0e0', '#34448c', '#101830'); });
  tile('brick.castle', function (ctx) { brick(ctx, '#7c8498', '#a8b0c4', '#505870', '#181c28'); });
  tile('brick.space', function (ctx) { brick(ctx, '#6850a8', '#9880e0', '#3c2c70', '#141028'); });
  tile('brick.station', function (ctx) { brick(ctx, '#586c8c', '#88a4cc', '#344058', '#141c2c'); });
  tile('brick.volcano', function (ctx) { brick(ctx, '#7c2818', '#c04c24', '#401008', '#180604'); });
  tile('brick.magma', function (ctx) { brick(ctx, '#481c20', '#903824', '#240c0e', '#f85818'); });
  tile('brick.venus', function (ctx) { brick(ctx, '#c87028', '#f0b848', '#783810', '#281408'); });
  tile('brick.venuscore', function (ctx) { brick(ctx, '#683850', '#c89048', '#301428', '#1c0c18'); });
  tile('brick.ocean', function (ctx) { brick(ctx, '#c86878', '#f0a0b0', '#883848', '#28141c'); });
  tile('brick.underwater', function (ctx) { brick(ctx, '#246888', '#50a8c8', '#143850', '#0a1c2c'); });
  tile('brick.galaxy', function (ctx) { brick(ctx, '#5c30b8', '#a078ff', '#321870', '#160c30'); });
  tile('brick.nebula', function (ctx) { brick(ctx, '#982888', '#ff78d8', '#501048', '#240828'); });

  // ---------------- question block: 4 frames of shimmer ----------------
  var QMARK = [
    '..kkkk..',
    '.kkkkkk.',
    '.kk..kk.',
    '.....kk.',
    '...kkk..',
    '...kk...',
    '........',
    '...kk...'
  ];
  tile('question', function (ctx, f) {
    var faces = ['#f8b800', '#f8d838', '#f8e878', '#f8d838'];   // glint travels through the block
    rect(ctx, BLACK, 0, 0, 16, 16);
    rect(ctx, faces[f], 1, 1, 14, 14);
    rect(ctx, '#fcf0a0', 1, 1, 14, 1); rect(ctx, '#fcf0a0', 1, 1, 1, 14);
    rect(ctx, '#b86800', 2, 14, 13, 1); rect(ctx, '#b86800', 14, 2, 1, 13);
    [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(function (p) { px(ctx, '#a05000', p[0], p[1]); });
    // the "?" with a drop shadow, nudged by the shimmer
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
      if (QMARK[y][x] !== 'k') continue;
      px(ctx, '#a05000', 4 + x + 1, 4 + y + 1);
    }
    for (var y2 = 0; y2 < 8; y2++) for (var x2 = 0; x2 < 8; x2++) {
      if (QMARK[y2][x2] === 'k') px(ctx, f === 2 ? '#fcfcfc' : '#7c3000', 4 + x2, 4 + y2);
    }
  }, 4);

  function solidBlock(ctx, face, light, dark) {
    rect(ctx, BLACK, 0, 0, 16, 16);
    rect(ctx, face, 1, 1, 14, 14);
    rect(ctx, light, 1, 1, 14, 1); rect(ctx, light, 1, 1, 1, 14);
    rect(ctx, dark, 2, 14, 13, 1); rect(ctx, dark, 14, 2, 1, 13);
    [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(function (p) { px(ctx, dark, p[0], p[1]); });
  }
  tile('used', function (ctx) { solidBlock(ctx, '#906030', '#b88850', '#583008'); });
  tile('block', function (ctx) {
    solidBlock(ctx, '#d08030', '#f0b868', '#804000');
    rect(ctx, '#804000', 5, 5, 6, 6); rect(ctx, '#e8a850', 5, 5, 5, 1); rect(ctx, '#e8a850', 5, 5, 1, 5);
    rect(ctx, '#d08030', 6, 6, 4, 4);
  });
  tile('castle', function (ctx) { stone(ctx, '#8890a0', '#585c70', '#b0b8c8', '#202030'); });

  // ---------------- pipes ----------------
  function pipeCol(ctx, x, w, dark) {      // vertical shaded strip (left bright, right dark)
    rect(ctx, dark ? '#107018' : '#30b838', x, 0, w, 16);
  }
  function pipeTop(left) {
    return function (ctx) {
      // rim spans the full tile; left half has a bright highlight, right half the shadow
      rect(ctx, BLACK, 0, 0, 16, 16);
      var inner = left ? 1 : 0;
      rect(ctx, '#38c040', left ? 1 : 0, 1, left ? 15 : 15, 14);
      if (left) {
        rect(ctx, '#a0f0a0', 3, 2, 2, 12); rect(ctx, '#78e080', 5, 2, 2, 12);
        rect(ctx, '#209028', 12, 2, 4, 12);
      } else {
        rect(ctx, '#38c040', 0, 1, 6, 14); rect(ctx, '#209028', 6, 2, 4, 12); rect(ctx, '#107018', 10, 1, 5, 14);
        rect(ctx, BLACK, 15, 0, 1, 16);
      }
      void inner;
    };
  }
  tile('pipeTL', pipeTop(true));
  tile('pipeTR', pipeTop(false));
  tile('pipeL', function (ctx) {
    rect(ctx, BLACK, 1, 0, 1, 16);
    rect(ctx, '#38c040', 2, 0, 14, 16);
    rect(ctx, '#a0f0a0', 4, 0, 2, 16); rect(ctx, '#78e080', 6, 0, 2, 16);
    rect(ctx, '#209028', 12, 0, 4, 16);
  });
  tile('pipeR', function (ctx) {
    rect(ctx, '#38c040', 0, 0, 14, 16);
    rect(ctx, '#209028', 2, 0, 4, 16); rect(ctx, '#107018', 8, 0, 6, 16);
    rect(ctx, BLACK, 14, 0, 1, 16);
  });

  // ---------------- treetops (one-way platforms) and trunks ----------------
  function canopy(ctx, leftEdge, rightEdge) {
    var x0 = leftEdge ? 1 : 0, x1 = rightEdge ? 15 : 16;
    rect(ctx, BLACK, x0, 0, x1 - x0, 10);
    rect(ctx, '#30a830', leftEdge ? 2 : 0, 1, x1 - (leftEdge ? 2 : 0) - (rightEdge ? 1 : 0), 8);
    rect(ctx, '#78e060', leftEdge ? 2 : 0, 1, x1 - (leftEdge ? 2 : 0) - (rightEdge ? 1 : 0), 2);
    rect(ctx, '#187818', leftEdge ? 2 : 0, 7, x1 - (leftEdge ? 2 : 0) - (rightEdge ? 1 : 0), 2);
    // scalloped bottom
    for (var x = 0; x < 16; x += 4) {
      if (x >= x0 && x + 3 <= x1) { rect(ctx, BLACK, x, 10, 4, 1); rect(ctx, '#187818', x + 1, 9, 2, 1); }
    }
    if (leftEdge) { px(ctx, BLACK, 1, 1); px(ctx, '#30a830', 2, 2); rect(ctx, BLACK, 0, 2, 1, 7); }
    if (rightEdge) { rect(ctx, BLACK, 15, 2, 1, 7); }
    specks(ctx, '#a8f080', [[5, 4], [10, 5], [7, 3]]);
  }
  tile('treetop.left', function (ctx) { canopy(ctx, true, false); });
  tile('treetop.mid', function (ctx) { canopy(ctx, false, false); });
  tile('treetop.right', function (ctx) { canopy(ctx, false, true); });
  tile('treetop.single', function (ctx) { canopy(ctx, true, true); });
  // Glowing hover-pad one-way platforms for space & station levels
  function hoverPad(ctx, leftEdge, rightEdge, body, hi, glow) {
    var x0 = leftEdge ? 1 : 0, x1 = rightEdge ? 15 : 16;
    rect(ctx, BLACK, x0, 0, x1 - x0, 8);
    rect(ctx, body, x0 + (leftEdge ? 1 : 0), 1, x1 - x0 - (leftEdge ? 1 : 0) - (rightEdge ? 1 : 0), 6);
    rect(ctx, hi, x0 + (leftEdge ? 1 : 0), 1, x1 - x0 - (leftEdge ? 1 : 0) - (rightEdge ? 1 : 0), 2);
    rect(ctx, glow, x0 + (leftEdge ? 2 : 0), 5, x1 - x0 - (leftEdge ? 4 : 0), 2);
    for (var x = 2; x < 14; x += 4) if (x >= x0 && x + 2 <= x1) rect(ctx, '#fcfcfc', x, 7, 2, 1);
  }
  tile('treetop.left.space', function (ctx) { hoverPad(ctx, true, false, '#6070a8', '#b8d8ff', '#40e8ff'); });
  tile('treetop.mid.space', function (ctx) { hoverPad(ctx, false, false, '#6070a8', '#b8d8ff', '#40e8ff'); });
  tile('treetop.right.space', function (ctx) { hoverPad(ctx, false, true, '#6070a8', '#b8d8ff', '#40e8ff'); });
  tile('treetop.single.space', function (ctx) { hoverPad(ctx, true, true, '#6070a8', '#b8d8ff', '#40e8ff'); });
  tile('treetop.left.station', function (ctx) { hoverPad(ctx, true, false, '#4c6084', '#c8e0ff', '#f8b830'); });
  tile('treetop.mid.station', function (ctx) { hoverPad(ctx, false, false, '#4c6084', '#c8e0ff', '#f8b830'); });
  tile('treetop.right.station', function (ctx) { hoverPad(ctx, false, true, '#4c6084', '#c8e0ff', '#f8b830'); });
  tile('treetop.single.station', function (ctx) { hoverPad(ctx, true, true, '#4c6084', '#c8e0ff', '#f8b830'); });
  tile('treetop.left.volcano', function (ctx) { hoverPad(ctx, true, false, '#4c2824', '#a85840', '#ff6818'); });
  tile('treetop.mid.volcano', function (ctx) { hoverPad(ctx, false, false, '#4c2824', '#a85840', '#ff6818'); });
  tile('treetop.right.volcano', function (ctx) { hoverPad(ctx, false, true, '#4c2824', '#a85840', '#ff6818'); });
  tile('treetop.single.volcano', function (ctx) { hoverPad(ctx, true, true, '#4c2824', '#a85840', '#ff6818'); });
  tile('treetop.left.magma', function (ctx) { hoverPad(ctx, true, false, '#582020', '#ff9040', '#f8d830'); });
  tile('treetop.mid.magma', function (ctx) { hoverPad(ctx, false, false, '#582020', '#ff9040', '#f8d830'); });
  tile('treetop.right.magma', function (ctx) { hoverPad(ctx, false, true, '#582020', '#ff9040', '#f8d830'); });
  tile('treetop.single.magma', function (ctx) { hoverPad(ctx, true, true, '#582020', '#ff9040', '#f8d830'); });
  tile('treetop.left.venus', function (ctx) { hoverPad(ctx, true, false, '#a86828', '#ffe888', '#c8ff40'); });
  tile('treetop.mid.venus', function (ctx) { hoverPad(ctx, false, false, '#a86828', '#ffe888', '#c8ff40'); });
  tile('treetop.right.venus', function (ctx) { hoverPad(ctx, false, true, '#a86828', '#ffe888', '#c8ff40'); });
  tile('treetop.single.venus', function (ctx) { hoverPad(ctx, true, true, '#a86828', '#ffe888', '#c8ff40'); });
  tile('treetop.left.venuscore', function (ctx) { hoverPad(ctx, true, false, '#6c3858', '#f8d060', '#98ff50'); });
  tile('treetop.mid.venuscore', function (ctx) { hoverPad(ctx, false, false, '#6c3858', '#f8d060', '#98ff50'); });
  tile('treetop.right.venuscore', function (ctx) { hoverPad(ctx, false, true, '#6c3858', '#f8d060', '#98ff50'); });
  tile('treetop.single.venuscore', function (ctx) { hoverPad(ctx, true, true, '#6c3858', '#f8d060', '#98ff50'); });
  tile('treetop.left.ocean', function (ctx) { hoverPad(ctx, true, false, '#a06830', '#e8b878', '#40d8ff'); });
  tile('treetop.mid.ocean', function (ctx) { hoverPad(ctx, false, false, '#a06830', '#e8b878', '#40d8ff'); });
  tile('treetop.right.ocean', function (ctx) { hoverPad(ctx, false, true, '#a06830', '#e8b878', '#40d8ff'); });
  tile('treetop.single.ocean', function (ctx) { hoverPad(ctx, true, true, '#a06830', '#e8b878', '#40d8ff'); });
  tile('treetop.left.underwater', function (ctx) { hoverPad(ctx, true, false, '#287898', '#80e8ff', '#ff78a0'); });
  tile('treetop.mid.underwater', function (ctx) { hoverPad(ctx, false, false, '#287898', '#80e8ff', '#ff78a0'); });
  tile('treetop.right.underwater', function (ctx) { hoverPad(ctx, false, true, '#287898', '#80e8ff', '#ff78a0'); });
  tile('treetop.single.underwater', function (ctx) { hoverPad(ctx, true, true, '#287898', '#80e8ff', '#ff78a0'); });
  tile('treetop.left.galaxy', function (ctx) { hoverPad(ctx, true, false, '#4c2898', '#b8f8ff', '#ff68e8'); });
  tile('treetop.mid.galaxy', function (ctx) { hoverPad(ctx, false, false, '#4c2898', '#b8f8ff', '#ff68e8'); });
  tile('treetop.right.galaxy', function (ctx) { hoverPad(ctx, false, true, '#4c2898', '#b8f8ff', '#ff68e8'); });
  tile('treetop.single.galaxy', function (ctx) { hoverPad(ctx, true, true, '#4c2898', '#b8f8ff', '#ff68e8'); });
  tile('treetop.left.nebula', function (ctx) { hoverPad(ctx, true, false, '#882078', '#ffe888', '#60f8ff'); });
  tile('treetop.mid.nebula', function (ctx) { hoverPad(ctx, false, false, '#882078', '#ffe888', '#60f8ff'); });
  tile('treetop.right.nebula', function (ctx) { hoverPad(ctx, false, true, '#882078', '#ffe888', '#60f8ff'); });
  tile('treetop.single.nebula', function (ctx) { hoverPad(ctx, true, true, '#882078', '#ffe888', '#60f8ff'); });
  tile('trunk', function (ctx) {
    rect(ctx, BLACK, 4, 0, 8, 16);
    rect(ctx, '#a06830', 5, 0, 6, 16);
    rect(ctx, '#c88c48', 5, 0, 2, 16);
    rect(ctx, '#6c4018', 9, 0, 2, 16);
    specks(ctx, '#6c4018', [[7, 3], [7, 4], [8, 9], [6, 12], [6, 13]]);
  });

  // ---------------- lava: 3 wobbling frames ----------------
  tile('lava', function (ctx, f) {
    rect(ctx, '#f83800', 0, 0, 16, 16);
    rect(ctx, '#c01800', 0, 9, 16, 7);
    for (var x = 0; x < 16; x++) {
      var h = 3 + Math.round(1.6 * Math.sin((x + f * 5) * 0.6));
      rect(ctx, '#f8d030', x, 0, 1, Math.max(1, h - 1));
      rect(ctx, '#f89020', x, Math.max(1, h - 1), 1, 2);
    }
    specks(ctx, '#f8e878', [[(2 + f * 5) % 16, 7], [(9 + f * 4) % 16, 11], [(13 + f * 3) % 16, 6]]);
    specks(ctx, '#800800', [[(5 + f * 3) % 16, 13], [(11 + f * 5) % 16, 14]]);
  }, 3);
  function acidPool(ctx, f) {
    rect(ctx, '#98d818', 0, 0, 16, 16);
    rect(ctx, '#589810', 0, 9, 16, 7);
    for (var x = 0; x < 16; x++) {
      var h = 3 + Math.round(1.6 * Math.sin((x + f * 5) * 0.6));
      rect(ctx, '#f8f868', x, 0, 1, Math.max(1, h - 1));
      rect(ctx, '#c8f830', x, Math.max(1, h - 1), 1, 2);
    }
    specks(ctx, '#fcfca0', [[(2 + f * 5) % 16, 7], [(9 + f * 4) % 16, 11], [(13 + f * 3) % 16, 6]]);
    specks(ctx, '#386008', [[(5 + f * 3) % 16, 13], [(11 + f * 5) % 16, 14]]);
  }
  tile('lava.venus', acidPool, 3);
  tile('lava.venuscore', acidPool, 3);
  function whirlpool(ctx, f) {
    rect(ctx, '#0c48a8', 0, 0, 16, 16);
    rect(ctx, '#082868', 0, 9, 16, 7);
    for (var x = 0; x < 16; x++) {
      var h = 3 + Math.round(1.6 * Math.sin((x + f * 5) * 0.6));
      rect(ctx, '#e8f8ff', x, 0, 1, Math.max(1, h - 1));
      rect(ctx, '#48c0ff', x, Math.max(1, h - 1), 1, 2);
    }
    specks(ctx, '#a0e8ff', [[(2 + f * 5) % 16, 7], [(9 + f * 4) % 16, 11], [(13 + f * 3) % 16, 6]]);
    specks(ctx, '#041840', [[(5 + f * 3) % 16, 13], [(11 + f * 5) % 16, 14]]);
  }
  tile('lava.ocean', whirlpool, 3);
  tile('lava.underwater', whirlpool, 3);
  function plasmaVoid(ctx, f) {
    rect(ctx, '#a818f8', 0, 0, 16, 16);
    rect(ctx, '#480890', 0, 9, 16, 7);
    for (var x = 0; x < 16; x++) {
      var h = 3 + Math.round(1.6 * Math.sin((x + f * 5) * 0.6));
      rect(ctx, '#fcf8ff', x, 0, 1, Math.max(1, h - 1));
      rect(ctx, '#ff68e8', x, Math.max(1, h - 1), 1, 2);
    }
    specks(ctx, '#70f8ff', [[(2 + f * 5) % 16, 7], [(9 + f * 4) % 16, 11], [(13 + f * 3) % 16, 6]]);
    specks(ctx, '#1c0440', [[(5 + f * 3) % 16, 13], [(11 + f * 5) % 16, 14]]);
  }
  tile('lava.galaxy', plasmaVoid, 3);
  tile('lava.nebula', plasmaVoid, 3);

  // ---------------- bridge ----------------
  tile('bridge', function (ctx) {
    rect(ctx, BLACK, 0, 0, 16, 9);
    rect(ctx, '#d08838', 0, 1, 16, 7); rect(ctx, '#f0b868', 0, 1, 16, 1);
    rect(ctx, '#7c4818', 0, 7, 16, 1);
    rect(ctx, BLACK, 7, 1, 1, 7); rect(ctx, BLACK, 15, 1, 1, 7);
    px(ctx, '#401800', 3, 4); px(ctx, '#401800', 11, 4);
    // chain links below keep it from looking like a floating plank
    rect(ctx, '#505868', 2, 9, 2, 3); rect(ctx, '#505868', 12, 9, 2, 3);
    rect(ctx, '#9098a8', 2, 9, 1, 3); rect(ctx, '#9098a8', 12, 9, 1, 3);
  });

  // ---------------- decorations ----------------
  tile('bush', function (ctx) {
    function bump(cx, cy, r) {
      for (var y = cy - r; y <= cy; y++) for (var x = cx - r; x <= cx + r; x++)
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) px(ctx, BLACK, x, y);
    }
    function fill(cx, cy, r, col) {
      for (var y = cy - r; y <= cy; y++) for (var x = cx - r; x <= cx + r; x++)
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) px(ctx, col, x, y);
    }
    bump(4, 15, 5); bump(10, 15, 7); bump(14, 15, 3);
    fill(4, 15, 4, '#38b830'); fill(10, 15, 6, '#38b830'); fill(14, 15, 2, '#38b830');
    fill(9, 11, 3, '#80e060');
    rect(ctx, '#208018', 0, 15, 16, 1);
  });
  tile('cloud', function (ctx) {
    function puff(cx, cy, r, col) {
      for (var y = cy - r; y <= cy + r; y++) for (var x = cx - r; x <= cx + r; x++)
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) px(ctx, col, x, y);
    }
    puff(5, 9, 5, '#fcfcfc'); puff(11, 8, 6, '#fcfcfc'); puff(8, 10, 5, '#fcfcfc');
    rect(ctx, '#fcfcfc', 3, 10, 11, 5);
    rect(ctx, '#c8d8f8', 3, 14, 11, 1);
  });
})();
