/*
 * camera.js  (CORE)
 * -----------------
 * Follows a point in the level. Drawing code uses cam.ox / cam.oy, the whole-pixel
 * offset to subtract from world positions:  screenX = Math.round(worldX) - cam.ox
 *   cam.x, cam.y            exact camera top-left in world pixels
 *   cam.setBounds(minX, maxX)  lock the camera (boss rooms); cam.clearBounds()
 *   cam.shake(seconds, pixels)
 */
(function () {
  'use strict';

  G.Camera = class Camera {
    constructor() {
      this.x = 0; this.y = 0;
      this.ox = 0; this.oy = 0;
      this.minX = null; this.maxX = null;
      this.shakeT = 0; this.shakeMag = 0;
    }

    setBounds(minX, maxX) { this.minX = minX; this.maxX = maxX; }
    clearBounds() { this.minX = this.maxX = null; }
    shake(seconds, pixels) { this.shakeT = seconds; this.shakeMag = pixels || 3; }

    // tx, ty = the point to follow (usually the player's centre). snap = jump there now.
    follow(tx, ty, map, dt, snap) {
      var W = G.W, H = G.H;
      // Horizontal "dead zone": the player can move between 35% and 50% of the screen.
      if (snap) this.x = tx - W * 0.4;
      if (tx - this.x > W * 0.5) this.x = tx - W * 0.5;
      if (tx - this.x < W * 0.35) this.x = tx - W * 0.35;
      // Vertical: only matters for maps taller than one screen.
      if (map.pxH <= H) this.y = map.pxH - H;
      else {
        if (snap) this.y = ty - H * 0.5;
        if (ty - this.y > H * 0.6) this.y = ty - H * 0.6;
        if (ty - this.y < H * 0.35) this.y = ty - H * 0.35;
        this.y = G.util.clamp(this.y, 0, map.pxH - H);
      }
      var lo = this.minX != null ? this.minX : 0;
      var hi = this.maxX != null ? this.maxX : map.pxW - W;
      this.x = G.util.clamp(this.x, lo, Math.max(lo, hi));

      var sx = 0, sy = 0;
      if (this.shakeT > 0) {
        this.shakeT -= dt;
        sx = Math.round(G.util.rand(-1, 1) * this.shakeMag);
        sy = Math.round(G.util.rand(-1, 1) * this.shakeMag);
      }
      this.ox = Math.round(this.x) + sx;
      this.oy = Math.round(this.y) + sy;
    }
  };
})();
