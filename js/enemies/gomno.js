/*
 * gomno.js  (TASK C owns this file)
 * ---------------------------------
 * Gom No: the basic minion. Walks slowly, turns around at walls, and walks
 * off ledges (classic). Stomp = squish, sword / cloud / destroyer also work
 * (the G.Enemy base class handles all the defeat animations).
 * Sprites: 'gomno.walk' (2 frames, facing LEFT), 'gomno.squish'.
 */
(function () {
  'use strict';

  var WALK_SPEED = 30;   // px/s - slow enough for a kid to time a jump

  class GomNo extends G.Enemy {
    constructor(props) {
      super(props);
      this.w = 14; this.h = 14;
      this.facing = -1;
      this.color = '#8c5a2b';
    }
    think(dt) {
      this.vx = WALK_SPEED * this.facing;
      super.think(dt);   // gravity + move + turn at walls (ledges: just fall)
    }
  }
  G.enemies.register('gomno', GomNo);
})();
