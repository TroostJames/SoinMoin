/*
 * sprites.js  (CORE)
 * ------------------
 * Pixel-art sprites drawn from text. The art files (js/art/*.js) DEFINE sprites,
 * everybody else DRAWS them by name. Drawing a sprite that does not exist yet is
 * safe: draw() returns false and (optionally) draws a placeholder box.
 *
 *  G.sprites.define(name, palette, frames)
 *     palette: { 'k': '#000000', 'o': '#f08020', ... }   ('.' and ' ' are always transparent)
 *     frames : ONE frame  = array of strings (rows), e.g. ['..kk..', '.kook.', ...]
 *              or MANY    = array of frames, e.g. [frameRows1, frameRows2]
 *  G.sprites.defineCanvas(name, w, h, drawFn, frameCount)
 *     for procedural art: drawFn(ctx, frameIndex) paints into a w x h canvas.
 *  G.sprites.has(name)            -> true/false
 *  G.sprites.size(name)           -> { w, h, frames } or null
 *  G.sprites.draw(ctx, name, x, y, opts) -> true if drawn
 *     x, y   = SCREEN pixel of the sprite's top-left corner (after scaling)
 *     opts   = { frame: 0, flipX: false, flipY: false, scale: 1, alpha: 1,
 *                placeholder: '#f0f' }   // color box drawn if sprite is missing
 *  G.sprites.frameAt(name, time, fps) -> frame index for a looping animation
 */
(function () {
  'use strict';

  var defs = {};     // name -> { w, h, frames: [canvas...] } (built lazily)

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function buildFromRows(name, palette, rows) {
    var h = rows.length;
    var w = 0;
    rows.forEach(function (r) { if (r.length > w) w = r.length; });
    var c = makeCanvas(w, h);
    var ctx = c.getContext('2d');
    for (var y = 0; y < h; y++) {
      var row = rows[y];
      if (row.length !== w) G.warnOnce('rowlen:' + name, 'Sprite "' + name + '" has rows of different lengths (padded).');
      for (var x = 0; x < row.length; x++) {
        var ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        var col = palette[ch];
        if (!col) { G.warnOnce('pal:' + name + ch, 'Sprite "' + name + '" uses "' + ch + '" which is not in its palette.'); continue; }
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return c;
  }

  function build(d) {
    if (d.built) return d;
    try {
      if (d.drawFn) {
        d.frames = [];
        for (var i = 0; i < d.frameCount; i++) {
          var c = makeCanvas(d.w, d.h);
          d.drawFn(c.getContext('2d'), i);
          d.frames.push(c);
        }
      } else {
        d.frames = d.rawFrames.map(function (rows) { return buildFromRows(d.name, d.palette, rows); });
        d.w = d.frames[0].width;
        d.h = d.frames[0].height;
      }
    } catch (e) {
      G.errorOnce('sprite build ' + d.name, e);
      d.frames = [makeCanvas(1, 1)];
      d.w = d.w || 1; d.h = d.h || 1;
    }
    d.built = true;
    return d;
  }

  G.sprites = {
    define: function (name, palette, frames) {
      if (!Array.isArray(frames) || frames.length === 0) {
        G.warnOnce('bad:' + name, 'Sprite "' + name + '" has no rows.');
        return;
      }
      // One frame (array of strings) or many (array of arrays)?
      var raw = typeof frames[0] === 'string' ? [frames] : frames;
      defs[name] = { name: name, palette: palette || {}, rawFrames: raw, built: false };
    },

    defineCanvas: function (name, w, h, drawFn, frameCount) {
      defs[name] = { name: name, w: w, h: h, drawFn: drawFn, frameCount: frameCount || 1, built: false };
    },

    has: function (name) { return !!defs[name]; },

    size: function (name) {
      var d = defs[name];
      if (!d) return null;
      build(d);
      return { w: d.w, h: d.h, frames: d.frames.length };
    },

    frameAt: function (name, time, fps) {
      var d = defs[name];
      if (!d) return 0;
      var n = d.rawFrames ? d.rawFrames.length : d.frameCount;
      return Math.floor(time * (fps || 8)) % n;
    },

    draw: function (ctx, name, x, y, opts) {
      opts = opts || {};
      var d = defs[name];
      var scale = opts.scale || 1;
      if (!d) {
        if (opts.placeholder) {
          ctx.fillStyle = opts.placeholder;
          ctx.fillRect(Math.round(x), Math.round(y), (opts.w || 16) * scale, (opts.h || 16) * scale);
        }
        return false;
      }
      build(d);
      var img = d.frames[(opts.frame || 0) % d.frames.length];
      var w = d.w * scale, h = d.h * scale;
      x = Math.round(x); y = Math.round(y);
      var alpha = opts.alpha == null ? 1 : opts.alpha;
      if (!opts.flipX && !opts.flipY && alpha === 1) {
        ctx.drawImage(img, x, y, w, h);
        return true;
      }
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x + (opts.flipX ? w : 0), y + (opts.flipY ? h : 0));
      ctx.scale(opts.flipX ? -1 : 1, opts.flipY ? -1 : 1);
      ctx.drawImage(img, 0, 0, w, h);
      ctx.restore();
      return true;
    },

    // list of all defined names (handy in the browser console)
    names: function () { return Object.keys(defs).sort(); }
  };
})();
