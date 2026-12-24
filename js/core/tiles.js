/*
 * tiles.js  (CORE)
 * ----------------
 * Tile types (one character each in level maps) and the TileMap class that
 * stores a level's grid, answers collision questions and draws itself.
 *
 * Tile sprite lookup (first one that exists wins; else a colored box):
 *    tile.<name>.<variant>.<theme>  ->  tile.<name>.<variant>  ->
 *    tile.<name>.<theme>            ->  tile.<name>
 *  variants: ground gets 'top' when the tile above is not ground;
 *            treetop gets 'left' / 'mid' / 'right' / 'single'.
 *  themes:  overworld, underground, treetops, castle
 */
(function () {
  'use strict';
  var T = G.TILE;

  //  solid      - blocks movement from every side
  //  oneway     - can stand on it, can jump up through it (treetops)
  //  deadly     - touching it kills the player (lava)
  //  item       - "?" block: bumping it from below pops out this power-up
  //  breakable  - big player can break it by bumping from below
  //  destroyable- the Destroyer shot can break it
  //  fps        - animation speed if the sprite has several frames
  //  color      - placeholder color while there is no sprite
  function q(item) { return { name: 'question', solid: true, item: item, destroyable: true, fps: 4, color: '#f8b800' }; }

  G.TILES = {
    '#': { name: 'ground', solid: true, autoTop: true, color: '#c86c2c' },
    'B': { name: 'brick', solid: true, breakable: true, destroyable: true, color: '#b84c1c' },
    '?': q('grow'),
    '1': q('grow'),
    '2': q('cloud'),
    '3': q('double'),
    '4': q('triple'),
    'Q': q('quadruple'),
    '5': q('destroyer'),
    '6': q('shield'),
    '7': q('laser'),
    '8': q('jet'),
    '9': q('fire'),
    'F': q('megaflower'),
    'I': q('iceflower'),
    'V': q('speedmush'),
    'M': q('magnetmush'),
    'R': q('starmush'),
    'W': q('verity'),
    'U': { name: 'used', solid: true, destroyable: true, color: '#88582c' },
    'S': { name: 'block', solid: true, destroyable: true, color: '#9c4a00' },
    'C': { name: 'castle', solid: true, color: '#888888' },
    'X': { name: 'invisible', solid: true, invisible: true },        // invisible wall (boss rooms)
    '[': { name: 'pipeTL', solid: true, color: '#30b030' },
    ']': { name: 'pipeTR', solid: true, color: '#208820' },
    '(': { name: 'pipeL', solid: true, color: '#30b030' },
    ')': { name: 'pipeR', solid: true, color: '#208820' },
    'T': { name: 'treetop', oneway: true, autoEdge: true, color: '#38b838' },
    't': { name: 'trunk', color: '#8c5a2b' },                         // decoration only
    'L': { name: 'lava', deadly: true, fps: 3, color: '#f83800' },
    '=': { name: 'bridge', solid: true, color: '#c07028' },
    'b': { name: 'bush', color: '#58d858' },                          // decoration only
    'c': { name: 'cloud', color: '#fcfcfc' }                          // decoration only
  };
  // '.' and ' ' are empty air.

  G.TileMap = function (rows) {
    this.h = rows.length;
    this.w = 0;
    var self = this;
    rows.forEach(function (r) { if (r.length > self.w) self.w = r.length; });
    this.grid = rows.map(function (r) {
      while (r.length < self.w) r += ' ';
      return r.split('');
    });
    this.pxW = this.w * T;
    this.pxH = this.h * T;
    this.bumps = [];          // blocks currently bouncing after a head-bump
    this._nameCache = {};
  };

  var P = G.TileMap.prototype;

  P.get = function (tx, ty) {
    if (ty < 0 || ty >= this.h || tx < 0 || tx >= this.w) return ' ';
    return this.grid[ty][tx];
  };
  P.def = function (tx, ty) { return G.TILES[this.get(tx, ty)] || null; };
  P.set = function (tx, ty, ch) {
    if (ty < 0 || ty >= this.h || tx < 0 || tx >= this.w) return;
    this.grid[ty][tx] = ch;
  };

  // The left and right edges of the level act like walls; above/below is open air.
  P.isSolid = function (tx, ty) {
    if (tx < 0 || tx >= this.w) return ty < this.h;
    var d = this.def(tx, ty);
    return !!(d && d.solid);
  };
  P.isOneWay = function (tx, ty) { var d = this.def(tx, ty); return !!(d && d.oneway); };
  P.isDeadly = function (tx, ty) { var d = this.def(tx, ty); return !!(d && d.deadly); };

  // Does a pixel rectangle touch any deadly tile? (shrunk a little to be kind)
  P.rectIsDeadly = function (x, y, w, h) {
    var x0 = Math.floor((x + 2) / T), x1 = Math.floor((x + w - 3) / T);
    var y0 = Math.floor((y + 4) / T), y1 = Math.floor((y + h - 1) / T);
    for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) if (this.isDeadly(tx, ty)) return true;
    return false;
  };

  // Is there ground (solid or one-way) under pixel point (x, y)?
  P.isGroundAt = function (x, y) {
    var tx = Math.floor(x / T), ty = Math.floor(y / T);
    return this.isSolid(tx, ty) || this.isOneWay(tx, ty);
  };

  // List every tile position with a given character: [{tx, ty}, ...]
  P.find = function (ch) {
    var out = [];
    for (var ty = 0; ty < this.h; ty++) for (var tx = 0; tx < this.w; tx++) if (this.grid[ty][tx] === ch) out.push({ tx: tx, ty: ty });
    return out;
  };

  P.addBump = function (tx, ty) { this.bumps.push({ tx: tx, ty: ty, t: 0 }); };

  P.update = function (dt) {
    for (var i = this.bumps.length - 1; i >= 0; i--) {
      this.bumps[i].t += dt;
      if (this.bumps[i].t > 0.2) this.bumps.splice(i, 1);
    }
  };

  P._variant = function (d, tx, ty, ch) {
    if (d.autoTop) return this.get(tx, ty - 1) === ch ? '' : 'top';
    if (d.autoEdge) {
      var l = this.get(tx - 1, ty) === ch, r = this.get(tx + 1, ty) === ch;
      return l && r ? 'mid' : l ? 'right' : r ? 'left' : 'single';
    }
    return '';
  };

  // Which sprite name to use (cached).
  P._spriteFor = function (d, variant, theme) {
    var key = d.name + '|' + variant + '|' + theme;
    var c = this._nameCache[key];
    if (c !== undefined) return c;
    var base = 'tile.' + d.name;
    var tries = [];
    if (variant) tries.push(base + '.' + variant + '.' + theme, base + '.' + variant);
    tries.push(base + '.' + theme, base);
    c = null;
    for (var i = 0; i < tries.length; i++) if (G.sprites.has(tries[i])) { c = tries[i]; break; }
    this._nameCache[key] = c;
    return c;
  };

  P.draw = function (ctx, cam, theme, time) {
    var x0 = Math.max(0, Math.floor(cam.ox / T)), x1 = Math.min(this.w - 1, Math.floor((cam.ox + G.W) / T));
    var y0 = Math.max(0, Math.floor(cam.oy / T)), y1 = Math.min(this.h - 1, Math.floor((cam.oy + G.H) / T));
    for (var ty = y0; ty <= y1; ty++) {
      for (var tx = x0; tx <= x1; tx++) {
        var ch = this.grid[ty][tx];
        var d = G.TILES[ch];
        if (!d || d.invisible) continue;
        var sx = tx * T - cam.ox, sy = ty * T - cam.oy;
        for (var b = 0; b < this.bumps.length; b++) {
          var bp = this.bumps[b];
          if (bp.tx === tx && bp.ty === ty) sy -= Math.round(Math.sin(bp.t / 0.2 * Math.PI) * 5);
        }
        var name = this._spriteFor(d, this._variant(d, tx, ty, ch), theme);
        if (name) {
          G.sprites.draw(ctx, name, sx, sy, { frame: G.sprites.frameAt(name, time, d.fps || 4) });
        } else {
          ctx.fillStyle = d.color || '#f0f';
          ctx.fillRect(sx, sy, T, T);
          if (d.item) { G.text(ctx, '?', sx + 5, sy + 4, '#7c3000'); }
          else if (d.solid) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(sx, sy + T - 2, T, 2); ctx.fillRect(sx + T - 2, sy, 2, T); }
        }
      }
    }
  };
})();
