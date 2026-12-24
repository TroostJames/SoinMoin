/*
 * mapart.js  (TASK A owns this file)
 * ----------------------------------
 * Overworld map pieces (16x16, the castle is 32x32). Every piece paints its own grass
 * so the map can be built from a plain grid without see-through gaps.
 */
(function () {
  'use strict';

  var BLACK = '#000000', GRASS = '#58c038', GRASS_DARK = '#38a020', PATH = '#f0d090', PATH_DARK = '#c89850';
  function rect(ctx, col, x, y, w, h) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
  function px(ctx, col, x, y) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
  function disc(ctx, col, cx, cy, r) {
    for (var y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (var x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
        if ((x + 0.5 - cx) * (x + 0.5 - cx) + (y + 0.5 - cy) * (y + 0.5 - cy) <= r * r) px(ctx, col, x, y);
  }
  function def(name, w, h, fn, frames) { G.sprites.defineCanvas('map.' + name, w, h, fn, frames || 1); }

  function grass(ctx) {
    rect(ctx, GRASS, 0, 0, 16, 16);
    [[2, 3], [3, 3], [11, 2], [8, 8], [9, 8], [3, 12], [13, 11], [14, 11], [6, 14]].forEach(function (p) { px(ctx, GRASS_DARK, p[0], p[1]); });
    px(ctx, '#a0e878', 12, 6); px(ctx, '#a0e878', 5, 9);
  }
  def('grass', 16, 16, grass);

  def('water', 16, 16, function (ctx, f) {
    rect(ctx, '#3070e8', 0, 0, 16, 16);
    var o = f * 4;
    [[2, 4], [10, 10], [6, 14]].forEach(function (p) {
      rect(ctx, '#a0c8ff', (p[0] + o) % 14, p[1], 3, 1);
      rect(ctx, '#a0c8ff', (p[0] + o) % 14 + 1, p[1] - 1, 1, 1);
    });
  }, 2);

  function pathCommon(ctx, horizontal) {
    grass(ctx);
    if (horizontal) {
      rect(ctx, BLACK, 0, 4, 16, 8); rect(ctx, PATH, 0, 5, 16, 6);
      rect(ctx, PATH_DARK, 0, 10, 16, 1);
      px(ctx, PATH_DARK, 4, 7); px(ctx, PATH_DARK, 11, 8);
    } else {
      rect(ctx, BLACK, 4, 0, 8, 16); rect(ctx, PATH, 5, 0, 6, 16);
      rect(ctx, PATH_DARK, 10, 0, 1, 16);
      px(ctx, PATH_DARK, 7, 4); px(ctx, PATH_DARK, 8, 11);
    }
  }
  def('path.h', 16, 16, function (ctx) { pathCommon(ctx, true); });
  def('path.v', 16, 16, function (ctx) { pathCommon(ctx, false); });

  def('tree', 16, 16, function (ctx) {
    grass(ctx);
    rect(ctx, BLACK, 7, 10, 3, 5); rect(ctx, '#a06830', 7, 10, 2, 5);
    disc(ctx, BLACK, 8, 6, 7); disc(ctx, '#208020', 8, 6, 6);
    disc(ctx, '#38b038', 7, 5, 4.5); disc(ctx, '#70d860', 6, 4, 2);
  });

  def('rock', 16, 16, function (ctx) {
    grass(ctx);
    for (var y = 3; y < 15; y++) {
      var half = Math.round((y - 2) * 0.62);
      rect(ctx, BLACK, 8 - half - 1, y, half * 2 + 2, 1);
    }
    for (var y2 = 4; y2 < 14; y2++) {
      var h2 = Math.round((y2 - 2) * 0.62);
      rect(ctx, '#a8a8b8', 8 - h2, y2, h2 * 2, 1);
      rect(ctx, '#e0e0ec', 8 - h2, y2, Math.max(1, Math.round(h2 / 2)), 1);
      rect(ctx, '#686880', 8 + Math.round(h2 * 0.5), y2, Math.round(h2 * 0.5), 1);
    }
  });

  // A green pipe seen from the front, poking out of the grass (the hero travels through these).
  def('pipe', 16, 16, function (ctx) {
    grass(ctx);
    rect(ctx, BLACK, 1, 1, 14, 14);
    rect(ctx, '#38c040', 2, 2, 12, 12);
    rect(ctx, '#a0f0a0', 3, 2, 2, 12); rect(ctx, '#78e080', 5, 2, 2, 12);
    rect(ctx, '#209028', 11, 2, 3, 12);
    rect(ctx, BLACK, 1, 5, 14, 1);             // rim line
    rect(ctx, '#107018', 2, 12, 12, 2);
  });

  // path crossing / stop: a round stepping stone
  def('node', 16, 16, function (ctx) {
    grass(ctx);
    disc(ctx, BLACK, 8, 8, 6); disc(ctx, PATH, 8, 8, 5); disc(ctx, '#fcf0d0', 7, 7, 2.5);
  });
  def('node.done', 16, 16, function (ctx) {
    grass(ctx);
    disc(ctx, BLACK, 8, 8, 6); disc(ctx, '#f8d030', 8, 8, 5);
    // little white star
    rect(ctx, '#fcfcfc', 7, 5, 2, 6); rect(ctx, '#fcfcfc', 5, 7, 6, 2);
  });

  // ---- level icons (each sits on grass) ----
  def('level1', 16, 16, function (ctx) {                 // sunny hill with a smile
    grass(ctx);
    disc(ctx, BLACK, 8, 14, 8); disc(ctx, '#38b030', 8, 14, 7); disc(ctx, '#70d860', 6, 10, 3);
    rect(ctx, BLACK, 5, 9, 1, 2); rect(ctx, BLACK, 10, 9, 1, 2);
    rect(ctx, BLACK, 6, 12, 4, 1); px(ctx, BLACK, 5, 11); px(ctx, BLACK, 10, 11);
    rect(ctx, '#38b030', 0, 14, 16, 2);
    rect(ctx, BLACK, 5, 9, 1, 2);
  });
  def('level2', 16, 16, function (ctx) {                 // cave in a rocky hill
    grass(ctx);
    disc(ctx, BLACK, 8, 15, 8); disc(ctx, '#9090a8', 8, 15, 7); disc(ctx, '#c0c0d4', 5, 9, 2.5);
    disc(ctx, BLACK, 8, 15, 4); rect(ctx, BLACK, 4, 12, 8, 4);
    rect(ctx, '#181830', 5, 11, 6, 2);
    px(ctx, '#fcfcfc', 7, 13); px(ctx, '#fcfcfc', 9, 13);       // glowing eyes inside
  });
  def('level3', 16, 16, function (ctx) {                 // one big tree
    grass(ctx);
    rect(ctx, BLACK, 6, 8, 4, 8); rect(ctx, '#a06830', 7, 8, 2, 8);
    disc(ctx, BLACK, 8, 6, 8); disc(ctx, '#189838', 8, 6, 7);
    disc(ctx, '#38c850', 6, 4, 4); disc(ctx, '#88f088', 5, 3, 1.5);
    px(ctx, '#d82020', 10, 8); px(ctx, '#d82020', 4, 9); px(ctx, '#f8d030', 11, 4);   // fruit
  });
  def('level4', 32, 32, function (ctx) {                 // Oh No's castle
    rect(ctx, GRASS, 0, 0, 32, 32);
    [[3, 28], [27, 26], [14, 30]].forEach(function (p) { px(ctx, GRASS_DARK, p[0], p[1]); });
    function tower(x, top) {
      rect(ctx, BLACK, x, top, 8, 32 - top); rect(ctx, '#6c7088', x + 1, top + 1, 6, 31 - top);
      rect(ctx, '#9498b0', x + 1, top + 1, 2, 31 - top);
      for (var i = 0; i < 3; i++) rect(ctx, BLACK, x + i * 3, top - 2, 2, 2);   // battlements
      rect(ctx, BLACK, x + 3, top + 5, 2, 4);
    }
    tower(2, 8); tower(22, 8);
    rect(ctx, BLACK, 8, 12, 16, 20); rect(ctx, '#7c8098', 9, 13, 14, 19); rect(ctx, '#a4a8c0', 9, 13, 14, 2);
    for (var i = 0; i < 4; i++) rect(ctx, BLACK, 9 + i * 4, 10, 3, 3);
    // gate with red glow and Oh No's white horns on the roof
    rect(ctx, BLACK, 12, 20, 8, 12); rect(ctx, '#d02010', 13, 21, 6, 11);
    rect(ctx, '#f87030', 14, 24, 4, 8);
    rect(ctx, '#fcfcfc', 6, 2, 1, 5); rect(ctx, '#fcfcfc', 5, 4, 1, 2); rect(ctx, '#fcfcfc', 25, 2, 1, 5); rect(ctx, '#fcfcfc', 26, 4, 1, 2);
    rect(ctx, '#d82020', 15, 4, 1, 6); rect(ctx, '#d82020', 16, 4, 5, 3);          // flag
    rect(ctx, BLACK, 15, 3, 1, 8);
  });

  // ---- Space World icons (transparent background so they float in space!) ----
  def('warppad', 16, 16, function (ctx, f) {
    disc(ctx, '#000', 8, 8, 7);
    disc(ctx, '#2860a8', 8, 8, 6);
    disc(ctx, f ? '#60f8ff' : '#30b8e8', 8, 8, 4);
    disc(ctx, '#fcfcfc', 8, 8, f ? 2 : 1.5);
  }, 2);

  def('level5', 16, 16, function (ctx) {                 // Moon Landing (cratered moon)
    disc(ctx, BLACK, 8, 8, 7.5);
    disc(ctx, '#b8c4dc', 8, 8, 6.5);
    disc(ctx, '#dce6f8', 6, 6, 3.5);
    disc(ctx, '#7c88a8', 10, 10, 2); disc(ctx, '#7c88a8', 5, 11, 1.5); disc(ctx, '#7c88a8', 11, 5, 1.2);
  });
  def('level6', 16, 16, function (ctx) {                 // Orbital Station (satellite)
    rect(ctx, BLACK, 0, 5, 16, 6);
    rect(ctx, '#2870d8', 1, 6, 4, 4); rect(ctx, '#2870d8', 11, 6, 4, 4);
    rect(ctx, '#68b8ff', 2, 7, 2, 2); rect(ctx, '#68b8ff', 12, 7, 2, 2);
    rect(ctx, BLACK, 5, 3, 6, 10);
    rect(ctx, '#d0d8ec', 6, 4, 4, 8);
    rect(ctx, '#38e8ff', 7, 6, 2, 2);
    rect(ctx, '#f84040', 7, 10, 2, 1);
  });
  def('level7', 16, 16, function (ctx) {                 // Ringed Belt (ringed planet)
    rect(ctx, '#f8d070', 0, 7, 16, 2);
    disc(ctx, BLACK, 8, 8, 5.5);
    disc(ctx, '#c860e0', 8, 8, 4.5);
    disc(ctx, '#f0a8ff', 7, 6, 2);
    rect(ctx, '#f8e8a0', 1, 9, 14, 1);
  });
  def('level8', 32, 32, function (ctx) {                 // Star Fortress (alien citadel)
    function spire(x, top) {
      rect(ctx, BLACK, x, top, 8, 30 - top);
      rect(ctx, '#586890', x + 1, top + 1, 6, 28 - top);
      rect(ctx, '#88a0cc', x + 1, top + 1, 2, 28 - top);
      rect(ctx, '#38f0ff', x + 3, top + 4, 2, 4);
    }
    spire(2, 6); spire(22, 6);
    rect(ctx, BLACK, 8, 10, 16, 20);
    rect(ctx, '#445478', 9, 11, 14, 18);
    rect(ctx, '#7088b8', 9, 11, 14, 2);
    // glowing dome core + red portal
    disc(ctx, BLACK, 16, 9, 6); disc(ctx, '#38d0ff', 16, 9, 5); disc(ctx, '#fcfcfc', 14, 7, 2);
    rect(ctx, BLACK, 12, 19, 8, 11); rect(ctx, '#d82038', 13, 20, 6, 10);
    rect(ctx, '#ff8040', 14, 23, 4, 7);
  });

  // Animated pixel rocket (24x36), 2 exhaust frames
  def('rocket', 24, 36, function (ctx, f) {
    // fins
    rect(ctx, BLACK, 2, 20, 6, 10); rect(ctx, '#d82020', 3, 21, 4, 8);
    rect(ctx, BLACK, 16, 20, 6, 10); rect(ctx, '#d82020', 17, 21, 4, 8);
    // body
    rect(ctx, BLACK, 6, 6, 12, 22);
    rect(ctx, '#f0f4ff', 7, 7, 10, 20);
    rect(ctx, '#c0cce0', 14, 7, 3, 20);
    // red nose cone
    rect(ctx, BLACK, 8, 3, 8, 4); rect(ctx, BLACK, 10, 0, 4, 4);
    rect(ctx, '#e82020', 9, 4, 6, 3); rect(ctx, '#e82020', 11, 1, 2, 3);
    rect(ctx, '#ff7878', 9, 4, 2, 2);
    // round cockpit window
    disc(ctx, BLACK, 12, 14, 4); disc(ctx, '#38c8ff', 12, 14, 3); disc(ctx, '#fcfcfc', 11, 13, 1);
    // red base stripe
    rect(ctx, '#e82020', 7, 24, 10, 3);
    // exhaust flame (when flying!)
    var fl = f ? 8 : 5;
    rect(ctx, '#f86810', 8, 28, 8, fl);
    rect(ctx, '#f8d830', 10, 28, 4, fl - 2);
    rect(ctx, '#fcfcfc', 11, 28, 2, Math.max(1, fl - 4));
  }, 2);

  // ---- Volcano World icons (levels 9-13) ----
  def('lavapad', 16, 16, function (ctx, f) {
    disc(ctx, '#000', 8, 8, 7);
    disc(ctx, '#882010', 8, 8, 6);
    disc(ctx, f ? '#ff8820' : '#e83810', 8, 8, 4.2);
    disc(ctx, '#ffe860', 8, 8, f ? 2.2 : 1.5);
  }, 2);

  def('level9', 16, 16, function (ctx) {                 // Crash Landing (crater + rocket tail!)
    disc(ctx, BLACK, 8, 12, 7.5);
    disc(ctx, '#582820', 8, 12, 6.5);
    rect(ctx, '#ff6818', 3, 9, 10, 2);
    // little red/white rocket tail sticking diagonally out of the crater
    rect(ctx, BLACK, 6, 1, 5, 9);
    rect(ctx, '#f0f4ff', 7, 2, 3, 7);
    rect(ctx, '#e82020', 5, 1, 7, 2);
    rect(ctx, '#ffd040', 8, 9, 3, 2);
  });
  def('level10', 16, 16, function (ctx) {                // Magma Caverns (glowing cave)
    disc(ctx, BLACK, 8, 13, 8);
    disc(ctx, '#482424', 8, 13, 7);
    disc(ctx, '#ff5010', 8, 14, 4.5);
    disc(ctx, '#ffd040', 8, 15, 2.5);
    rect(ctx, '#281010', 0, 14, 16, 2);
  });
  def('level11', 16, 16, function (ctx) {                // Ember Ridge (smoking twin peaks)
    for (var y = 3; y < 15; y++) {
      var h = Math.round((y - 2) * 0.65);
      rect(ctx, BLACK, 8 - h - 1, y, h * 2 + 2, 1);
      rect(ctx, '#4c201c', 8 - h, y, h * 2, 1);
    }
    rect(ctx, '#ff5818', 6, 3, 4, 2); rect(ctx, '#ffd040', 7, 2, 2, 2);
    rect(ctx, '#ff5818', 8, 5, 2, 6);
  });
  def('level12', 16, 16, function (ctx) {                // Obsidian Spire
    rect(ctx, BLACK, 4, 2, 8, 14);
    rect(ctx, '#2c1824', 5, 3, 6, 12);
    rect(ctx, '#683044', 5, 3, 2, 12);
    rect(ctx, '#ff7820', 7, 5, 2, 3);
    rect(ctx, '#ffd040', 7, 1, 2, 2);
    rect(ctx, '#ff4810', 2, 12, 3, 4); rect(ctx, '#ff4810', 11, 12, 3, 4);
  });
  def('level13', 32, 32, function (ctx) {                // Lava Core Fortress (32x32 boss citadel!)
    function hornTower(x, top) {
      rect(ctx, BLACK, x, top, 8, 30 - top);
      rect(ctx, '#381818', x + 1, top + 1, 6, 28 - top);
      rect(ctx, '#702820', x + 1, top + 1, 2, 28 - top);
      rect(ctx, '#ff6818', x + 3, top + 3, 2, 5);
      rect(ctx, '#ffd040', x + 2, top - 2, 4, 2);
    }
    hornTower(2, 6); hornTower(22, 6);
    rect(ctx, BLACK, 8, 10, 16, 20);
    rect(ctx, '#441818', 9, 11, 14, 18);
    rect(ctx, '#882818', 9, 11, 14, 2);
    // roaring lava crown + glowing magma gate
    disc(ctx, BLACK, 16, 8, 6); disc(ctx, '#ff5010', 16, 8, 5); disc(ctx, '#ffe860', 16, 7, 2.5);
    rect(ctx, BLACK, 11, 18, 10, 12);
    rect(ctx, '#ff4810', 12, 19, 8, 11);
    rect(ctx, '#ffd040', 14, 22, 4, 8);
    rect(ctx, '#ff6818', 0, 29, 32, 3);
  });

  // ---- Venus World icons (levels 14-18) ----
  def('venuspad', 16, 16, function (ctx, f) {
    disc(ctx, '#000', 8, 8, 7);
    disc(ctx, '#9c5818', 8, 8, 6);
    disc(ctx, f ? '#e8ff60' : '#f8c830', 8, 8, 4.2);
    disc(ctx, '#fcfcfc', 8, 8, f ? 2.2 : 1.5);
  }, 2);

  def('level14', 16, 16, function (ctx) {                // Cloud Arrival (golden clouds + rocket)
    disc(ctx, BLACK, 5, 11, 4.5); disc(ctx, BLACK, 11, 11, 4.5); disc(ctx, BLACK, 8, 9, 4.5);
    disc(ctx, '#ffe068', 5, 11, 3.5); disc(ctx, '#ffe068', 11, 11, 3.5); disc(ctx, '#fff4a0', 8, 9, 3.5);
    rect(ctx, BLACK, 6, 1, 4, 8);
    rect(ctx, '#f0f4ff', 7, 3, 2, 5);
    rect(ctx, '#e82020', 7, 1, 2, 2);
  });
  def('level15', 16, 16, function (ctx) {                // Acid Geysers (bubbling lime-gold geyser)
    rect(ctx, '#98d818', 1, 11, 14, 5);
    rect(ctx, '#f8f868', 2, 11, 12, 2);
    rect(ctx, BLACK, 5, 3, 6, 9);
    rect(ctx, '#c8ff40', 6, 4, 4, 8);
    rect(ctx, '#fcfca0', 7, 2, 2, 10);
    disc(ctx, '#e8ff60', 8, 3, 2.5);
  });
  def('level16', 16, 16, function (ctx) {                // Copper Archway
    rect(ctx, BLACK, 1, 4, 14, 12);
    rect(ctx, '#c87028', 2, 5, 12, 11);
    rect(ctx, '#f8c850', 2, 5, 12, 2);
    disc(ctx, BLACK, 8, 12, 4.5);
    disc(ctx, '#683410', 8, 12, 3.5);
    rect(ctx, '#683410', 5, 12, 6, 4);
  });
  def('level17', 16, 16, function (ctx) {                // Storm Temple
    rect(ctx, BLACK, 2, 8, 12, 8);
    rect(ctx, '#582c4c', 3, 9, 10, 7);
    disc(ctx, BLACK, 8, 7, 5.5);
    disc(ctx, '#e8b030', 8, 7, 4.5);
    disc(ctx, '#fff088', 6.5, 5.5, 2);
    rect(ctx, '#b8ff40', 7, 11, 2, 5);
  });
  def('level18', 32, 32, function (ctx) {                // Venus Citadel (32x32 grand golden fortress!)
    function goldTower(x, top) {
      rect(ctx, BLACK, x, top, 8, 30 - top);
      rect(ctx, '#683048', x + 1, top + 1, 6, 28 - top);
      rect(ctx, '#d89830', x + 1, top + 1, 2, 28 - top);
      rect(ctx, '#c8ff40', x + 3, top + 4, 2, 4);
      rect(ctx, '#ffe860', x + 2, top - 2, 4, 2);
    }
    goldTower(2, 6); goldTower(22, 6);
    rect(ctx, BLACK, 8, 10, 16, 20);
    rect(ctx, '#582840', 9, 11, 14, 18);
    rect(ctx, '#e8a830', 9, 11, 14, 2);
    // glowing golden-sun crown + emerald acid portal
    disc(ctx, BLACK, 16, 8, 6); disc(ctx, '#ffd838', 16, 8, 5); disc(ctx, '#fcfcc0', 14, 6, 2);
    rect(ctx, BLACK, 11, 18, 10, 12);
    rect(ctx, '#98d818', 12, 19, 8, 11);
    rect(ctx, '#f8ff80', 14, 22, 4, 8);
    rect(ctx, '#e8a830', 0, 29, 32, 3);
  });

  // ---- Ocean World icons (levels 19-23) ----
  def('oceanpad', 16, 16, function (ctx, f) {
    disc(ctx, '#000', 8, 8, 7);
    disc(ctx, '#0c5898', 8, 8, 6);
    disc(ctx, f ? '#60f8ff' : '#28b8f0', 8, 8, 4.2);
    disc(ctx, '#fcfcfc', 8, 8, f ? 2.2 : 1.5);
  }, 2);

  def('level19', 16, 16, function (ctx) {                // Sunny Pier (sandy isle + palm + rocket splash)
    disc(ctx, BLACK, 8, 12, 7.5);
    disc(ctx, '#f0cc70', 8, 12, 6.5);
    rect(ctx, '#2088e8', 0, 12, 16, 4);
    rect(ctx, '#a0f0ff', 1, 12, 5, 1); rect(ctx, '#a0f0ff', 10, 13, 4, 1);
    rect(ctx, '#7c4c1c', 7, 5, 2, 6);
    rect(ctx, '#38c040', 4, 3, 8, 3);
  });
  def('level20', 16, 16, function (ctx) {                // Coral Dive (pink coral + bubbles)
    rect(ctx, '#083868', 0, 0, 16, 16);
    rect(ctx, '#f06090', 3, 9, 10, 6);
    rect(ctx, '#ff98b8', 4, 5, 3, 6); rect(ctx, '#ff98b8', 9, 6, 3, 5);
    rect(ctx, '#ff6080', 6, 3, 3, 8);
    rect(ctx, '#a0f8ff', 2, 3, 2, 2); rect(ctx, '#fcfcfc', 12, 2, 2, 2);
  });
  def('level21', 16, 16, function (ctx) {                // Storm Reef (rocky arch + wave)
    rect(ctx, '#2868b8', 0, 0, 16, 16);
    disc(ctx, BLACK, 8, 11, 6.5);
    disc(ctx, '#587890', 8, 11, 5.5);
    rect(ctx, '#184078', 6, 10, 4, 6);
    rect(ctx, '#e8f8ff', 0, 12, 16, 2); rect(ctx, '#60d0ff', 0, 14, 16, 2);
    rect(ctx, '#ffe840', 10, 2, 2, 4);
  });
  def('level22', 16, 16, function (ctx) {                // Sunken Ruins (mossy pillar)
    rect(ctx, '#083058', 0, 0, 16, 16);
    rect(ctx, BLACK, 4, 2, 8, 13);
    rect(ctx, '#488898', 5, 3, 6, 11);
    rect(ctx, '#78c8d0', 5, 3, 2, 11);
    rect(ctx, '#38b878', 4, 2, 8, 2);
    rect(ctx, '#90f8ff', 7, 7, 2, 3);
  });
  def('level23', 32, 32, function (ctx) {                // Kraken Citadel (32x32 sunken coral palace!)
    function coralTower(x, top) {
      rect(ctx, BLACK, x, top, 8, 30 - top);
      rect(ctx, '#185078', x + 1, top + 1, 6, 28 - top);
      rect(ctx, '#38a0c0', x + 1, top + 1, 2, 28 - top);
      rect(ctx, '#ff78a8', x + 3, top + 3, 2, 5);
      rect(ctx, '#80f8ff', x + 2, top - 2, 4, 2);
    }
    coralTower(2, 6); coralTower(22, 6);
    rect(ctx, BLACK, 8, 10, 16, 20);
    rect(ctx, '#144468', 9, 11, 14, 18);
    rect(ctx, '#48b8d0', 9, 11, 14, 2);
    // glowing pearl dome + turquoise portal
    disc(ctx, BLACK, 16, 8, 6); disc(ctx, '#60f8ff', 16, 8, 5); disc(ctx, '#fcfcfc', 14, 6, 2);
    rect(ctx, BLACK, 11, 18, 10, 12);
    rect(ctx, '#ff6090', 12, 19, 8, 11);
    rect(ctx, '#ffe888', 14, 22, 4, 8);
    rect(ctx, '#38c0e0', 0, 29, 32, 3);
  });

  // ---- Galaxy World icons (levels 24-33) ----
  def('galaxypad', 16, 16, function (ctx, f) {
    disc(ctx, '#000', 8, 8, 7);
    disc(ctx, '#481888', 8, 8, 6);
    disc(ctx, f ? '#ff78f0' : '#a848ff', 8, 8, 4.2);
    disc(ctx, f ? '#fcfcff' : '#68f8ff', 8, 8, f ? 2.2 : 1.6);
  }, 2);
  def('level24', 16, 16, function (ctx) {                // Starlight Launch
    disc(ctx, BLACK, 8, 8, 7);
    disc(ctx, '#281060', 8, 8, 6);
    rect(ctx, '#fcfcfc', 7, 3, 2, 10); rect(ctx, '#fcfcfc', 3, 7, 10, 2);
    rect(ctx, '#70f8ff', 5, 5, 6, 6); rect(ctx, '#ffe878', 7, 7, 2, 2);
  });
  def('level25', 16, 16, function (ctx) {                // Ringed Belt
    rect(ctx, '#ff78e8', 0, 7, 16, 2);
    disc(ctx, BLACK, 8, 8, 5.5);
    disc(ctx, '#6830d8', 8, 8, 4.5);
    rect(ctx, '#68f8ff', 4, 6, 8, 2);
    rect(ctx, '#ffe878', 1, 8, 14, 1);
  });
  def('level26', 16, 16, function (ctx) {                // Comet Highway
    disc(ctx, '#180838', 8, 8, 7);
    rect(ctx, '#68f8ff', 2, 9, 8, 2); rect(ctx, '#ff78e8', 4, 6, 6, 2);
    disc(ctx, '#fcfcff', 11, 6, 3); disc(ctx, '#ffe878', 11, 6, 1.8);
  });
  def('level27', 16, 16, function (ctx) {                // Crystal Nebula
    disc(ctx, '#280840', 8, 8, 7);
    rect(ctx, '#ff78e8', 6, 2, 4, 12); rect(ctx, '#ffb8ff', 7, 3, 2, 9);
    rect(ctx, '#68f8ff', 3, 6, 3, 6); rect(ctx, '#68f8ff', 10, 5, 3, 7);
  });
  def('level28', 16, 16, function (ctx) {                // Twin Moons
    disc(ctx, BLACK, 6, 9, 5); disc(ctx, '#d8c8ff', 6, 9, 4); disc(ctx, '#fcfcff', 5, 8, 2);
    disc(ctx, BLACK, 11, 5, 4); disc(ctx, '#70f8ff', 11, 5, 3); disc(ctx, '#fcfcff', 10, 4, 1.2);
  });
  def('level29', 16, 16, function (ctx) {                // Meteor Canyon
    rect(ctx, '#280840', 0, 0, 16, 16);
    rect(ctx, '#ff58a8', 0, 12, 16, 4); rect(ctx, '#ffe878', 0, 11, 16, 1);
    disc(ctx, BLACK, 8, 6, 4.5); disc(ctx, '#b840c8', 8, 6, 3.5);
    rect(ctx, '#ff9848', 4, 2, 3, 2);
  });
  def('level30', 16, 16, function (ctx) {                // Aurora Spire
    rect(ctx, '#140634', 0, 0, 16, 16);
    rect(ctx, '#50f8e8', 1, 2, 3, 12); rect(ctx, '#ff70e0', 12, 2, 3, 12);
    rect(ctx, BLACK, 5, 2, 6, 13); rect(ctx, '#a048f8', 6, 3, 4, 11);
    rect(ctx, '#ffe878', 7, 1, 2, 3);
  });
  def('level31', 16, 16, function (ctx) {                // Black Hole Edge
    disc(ctx, '#ff78e8', 8, 8, 7.5);
    disc(ctx, '#ffe878', 8, 8, 6);
    disc(ctx, '#68f8ff', 8, 8, 4.8);
    disc(ctx, '#000000', 8, 8, 3.5);
  });
  def('level32', 16, 16, function (ctx) {                // Supernova Run
    rect(ctx, '#ff50c8', 7, 0, 2, 16); rect(ctx, '#ff50c8', 0, 7, 16, 2);
    rect(ctx, '#68f8ff', 3, 3, 10, 10);
    disc(ctx, '#ffe840', 8, 8, 4.5); disc(ctx, '#fcfcfc', 8, 8, 2.2);
  });
  def('level33', 32, 32, function (ctx) {                // Galaxy Core (32x32 grand cosmic citadel!)
    function starSpire(x, top) {
      rect(ctx, BLACK, x, top, 8, 30 - top);
      rect(ctx, '#421688', x + 1, top + 1, 6, 28 - top);
      rect(ctx, '#a848ff', x + 1, top + 1, 2, 28 - top);
      rect(ctx, '#68f8ff', x + 3, top + 3, 2, 5);
      rect(ctx, '#ffe878', x + 2, top - 2, 4, 2);
    }
    starSpire(2, 5); starSpire(22, 5);
    rect(ctx, BLACK, 8, 9, 16, 21);
    rect(ctx, '#2c0e60', 9, 10, 14, 19);
    rect(ctx, '#ff78e8', 9, 10, 14, 2);
    // radiant supernova dome + portal
    disc(ctx, BLACK, 16, 7, 6); disc(ctx, '#ffe860', 16, 7, 5); disc(ctx, '#fcfcfc', 14, 5, 2);
    rect(ctx, BLACK, 11, 17, 10, 13);
    rect(ctx, '#a820f0', 12, 18, 8, 12);
    rect(ctx, '#68f8ff', 14, 21, 4, 9);
    rect(ctx, '#ff78e8', 0, 29, 32, 3);
  });
})();
