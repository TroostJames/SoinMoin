/*
 * scenes.js  (CORE)
 * -----------------
 * One scene is active at a time: 'title', 'map', 'level', 'gameover', 'victory'.
 *
 *   G.scenes.register('map', {
 *     enter(params) {},   // called when switching to this scene
 *     exit() {},          // called when leaving
 *     update(dt) {},      // 60 times a second
 *     draw(ctx) {}        // every frame, draw the whole 256x240 screen
 *   });
 *   G.scenes.go('map', { justBeaten: '1' });   // switch at the start of the next step
 *
 * Every switch fades in from black. A missing scene shows a "not built yet" screen.
 */
(function () {
  'use strict';

  var all = {};
  var pending = null;
  var fade = 0;

  var missing = {
    enter: function (p) { this.name = p && p._name; },
    update: function () { if (G.input.anyPressed()) G.scenes.go('title'); },
    draw: function (ctx) {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.W, G.H);
      G.text(ctx, 'SCENE "' + this.name + '"', G.W / 2, 100, '#fff', { align: 'center' });
      G.text(ctx, 'NOT BUILT YET', G.W / 2, 112, '#fff', { align: 'center' });
    }
  };

  var S = G.scenes = {
    current: null,
    currentName: '',

    register: function (name, scene) { all[name] = scene; },
    has: function (name) { return !!all[name]; },

    go: function (name, params) { pending = { name: name, params: params || {} }; },

    update: function (dt) {
      if (pending) {
        var p = pending; pending = null;
        if (S.current && S.current.exit) G.util.safe('scene exit ' + S.currentName, S.current.exit, S.current);
        var next = all[p.name];
        if (!next) { next = missing; p.params._name = p.name; }
        S.current = next;
        S.currentName = p.name;
        G.input.clear();
        fade = 1;
        if (next.enter) G.util.safe('scene enter ' + p.name, next.enter, next, [p.params]);
        return;
      }
      if (fade > 0) fade = Math.max(0, fade - dt * 4);
      if (S.current && S.current.update) G.util.safe('scene update ' + S.currentName, S.current.update, S.current, [dt]);
    },

    draw: function (ctx) {
      if (S.current && S.current.draw) G.util.safe('scene draw ' + S.currentName, S.current.draw, S.current, [ctx]);
      else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.W, G.H); }
      if (fade > 0) {
        ctx.fillStyle = 'rgba(0,0,0,' + fade.toFixed(2) + ')';
        ctx.fillRect(0, 0, G.W, G.H);
      }
    }
  };
})();
