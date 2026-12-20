/*
 * clones.js  (TASK B owns this file)
 * ----------------------------------
 * Double (1 copy) and Triple (2 copies). A clone is a PlayerBody (see player.js)
 * that is given the SAME commands as the real player every frame, so it runs,
 * jumps, swings and shoots in step. Whichever body is hit just vanishes in a
 * poof -- player.loseBody() decides who takes over (the camera follows player.cx).
 *
 *   G.clones.sync(player, quiet)   make clone count match G.game.power
 *   G.clones.poof(body)            little smoke puff where a body was
 */
(function () {
  'use strict';
  var T = G.TILE;
  var SPACING = 14;   // px between bodies when they appear

  function rectSolid(x, y, w, h) {
    var map = G.level && G.level.map; if (!map) return false;
    for (var ty = Math.floor(y / T); ty <= Math.floor((y + h - 0.01) / T); ty++)
      for (var tx = Math.floor(x / T); tx <= Math.floor((x + w - 0.01) / T); tx++)
        if (map.isSolid(tx, ty)) return true;
    return false;
  }

  class Clone extends G.PlayerBody {
    constructor(props) {
      super(props);
      this.isClone = true;
      this.removed = false;
    }
    stepClone(dt, cmd) { this.step(dt, cmd); }
  }
  G.Clone = Clone;

  // A short smoke puff effect.
  class Poof extends G.Entity {
    constructor(props) {
      super(props);
      this.solid = false; this.gravity = 0; this.z = 12; this.alwaysActive = true;
      this.w = props.w || 12; this.h = props.h || 15;
    }
    update(dt) { if (this.age > 0.3) this.remove = true; }
    draw(ctx, cam) {
      var frame = Math.min(2, Math.floor(this.age / 0.1));
      if (this.drawSprite(ctx, cam, 'fx.poof', { frame: frame })) return;
      var r = 4 + this.age * 30;
      ctx.fillStyle = 'rgba(255,255,255,' + (1 - this.age / 0.3) + ')';
      ctx.beginPath();
      ctx.arc(Math.round(this.cx) - cam.ox, Math.round(this.cy) - cam.oy, r, 0, 6.3);
      ctx.fill();
    }
  }
  G.entities.register('poof', Poof);

  G.clones = {
    poof: function (body) {
      if (G.level) G.level.spawn('poof', { x: body.x, y: body.y, w: body.w, h: body.h });
    },

    sync: function (player, quiet) {
      var want = Math.max(0, Math.min(3, G.game.cloneCount != null ? G.game.cloneCount : (G.game.power === 'double' ? 1 : G.game.power === 'triple' ? 2 : G.game.power === 'quadruple' ? 3 : 0)));
      var list = player.clones;
      while (list.length > want) {
        var gone = list.pop();
        gone.removed = true; gone.remove = true;
        G.clones.poof(gone);
      }
      while (list.length < want) {
        var c = new Clone({ type: 'clone' });
        c.ownerPlayer = player;
        c.syncSize();
        var n = list.length + 1, placed = false;
        var offsets = [-player.facing * SPACING * n, player.facing * SPACING * n, -player.facing * SPACING * (n + 1), player.facing * SPACING * (n + 1), 0];
        for (var i = 0; i < offsets.length && !placed; i++) {
          var nx = player.x + (player.w - c.w) / 2 + offsets[i], ny = player.y + player.h - c.h;
          if (!rectSolid(nx, ny, c.w, c.h)) { c.x = nx; c.y = ny; placed = true; }
        }
        if (!placed) { c.x = player.x; c.y = player.y; }
        c.vx = player.vx; c.vy = player.vy; c.facing = player.facing;
        c.gravity = player.gravity;
        c.runTime = player.runTime || 0;
        c.coyote = player.coyote || 0;
        c.jumping = !!player.jumping;
        c.starTimer = player.starTimer || 0;
        c.jetFuel = player.jetFuel || 0;
        c.airJumps = player.airJumps || 0;
        c.invuln = 0.5;
        list.push(c);
        G.clones.poof(c);
        if (!quiet) G.audio.sfx('clone');
      }
    }
  };
})();
