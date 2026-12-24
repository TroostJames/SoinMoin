/*
 * level-scene.js  (CORE)
 * ----------------------
 * Runs one level. While a level is being played, `G.level` is the live G.Level:
 *
 *   G.level.id, .data, .theme, .time        info
 *   G.level.map                             the G.TileMap
 *   G.level.player                          the G.Player
 *   G.level.entities                        every other entity (enemies, items, shots, fx)
 *   G.level.camera                          the G.Camera
 *   G.level.lockInput                       true during cutscenes: player must ignore input
 *
 *   G.level.add(entity)                     add an already-built entity
 *   G.level.spawn(type, props)              create by type at pixel props.x / props.y (top-left)
 *   G.level.spawnAtTile(type, tx, ty, props) create with feet on tile (tx, ty), centred
 *   G.level.enemies()                       living enemies (array)
 *   G.level.bumpTile(tx, ty, who)           something hit this tile from below
 *   G.level.breakTile(tx, ty, force)        break a brick (force = destroyer: any destroyable)
 *   G.level.after(seconds, fn)              run fn later (paused with the level)
 *   G.level.playerDied()                    start the "Oh no, I died" sequence
 *   G.level.complete()                      level clear -> map
 *   G.level.bossDefeated(boss)              see data.afterBoss
 *   G.level.win()                           Oin rescued -> victory screen
 *
 * Optional hooks other files can provide:
 *   G.backgrounds.register(theme, function (ctx, cam, time) {...})   (art task)
 *   G.hud = { draw(ctx, level) }                                     (screens task)
 */
(function () {
  'use strict';
  var T = G.TILE;

  // ---- background painters per theme (art task fills these in) ----
  var bgs = {};
  G.backgrounds = {
    register: function (theme, fn) { bgs[theme] = fn; },
    draw: function (theme, ctx, cam, time) { if (bgs[theme]) G.util.safe('background ' + theme, bgs[theme], null, [ctx, cam, time]); }
  };

  G.Level = class Level {
    constructor(id, opts) {
      opts = opts || {};
      var data = G.levels.get(id);
      this.id = id;
      this.data = data;
      this.theme = data.theme;
      this.isSecret = !!data.isSecret;
      this.exitPipe = data.exitPipe || null;
      this.map = new G.TileMap(data.map.slice());
      this.entities = [];
      this.helpers = [];
      this.timers = [];
      this.pipes = [];
      this.onPipe = null;
      this.warping = false;
      this.warpTimer = 0;
      this.warpTarget = null;
      this.warpHold = 0;
      this.time = 0;
      this.state = 'play';       // play | dying | complete | win
      this.stateTimer = 0;
      this.paused = false;
      this.lockInput = false;
      this.camera = new G.Camera();

      G.level = this;            // entities may look at G.level while being created

      // Spawn everything listed in the level.
      var self = this;
      data.entities.forEach(function (s) { self.spawnAtTile(s.type, s.x, s.y, s); });

      // The player (from the player task). Restart at return spot or checkpoint if present.
      var cp = G.game.checkpoint;
      var start = opts.spawnAt ? opts.spawnAt : ((cp && cp.levelId === id) ? cp : data.start);
      this.lastSafe = { x: start.x, y: start.y };

      if (!this.isSecret) {
        this.populateCoinsAndBoxes(start);
        this.ensureAndIndexPipes(start);
        this.populateRocks(start);
        this.populateVerity(start);
      }

      if (G.Player) {
        this.player = new G.Player({ type: 'player' });
      } else {
        G.errorOnce('no G.Player', 'js/player/player.js did not define G.Player');
        this.player = new G.Entity({ type: 'player' });
      }
      this.placeAtTile(this.player, start.x, start.y);
      if (opts.spawnAt) this.player.invuln = 1.2;
      if (data.gravityScale && data.gravityScale !== 1) {
        this.player.gravity = Math.round(G.CONFIG.GRAVITY * data.gravityScale);
      }
      this.player.active = true;
      this.camera.follow(this.player.cx, this.player.cy, this.map, 0, true);
    }

    populateCoinsAndBoxes(start) {
      var map = this.map;
      if (!map || map.w < 12 || map.h < 6) return;

      // Deterministic PRNG seeded by level id so layouts feel crafted and consistent.
      var seed = 2166136261;
      var sid = String(this.id || '1');
      for (var s = 0; s < sid.length; s++) {
        seed ^= sid.charCodeAt(s);
        seed = Math.imul(seed, 16777619);
      }
      function rnd() {
        seed ^= seed << 13; seed >>>= 0;
        seed ^= seed >> 17; seed >>>= 0;
        seed ^= seed << 5; seed >>>= 0;
        return (seed >>> 0) / 4294967296;
      }

      var BOX_TILES = ['Q', 'F', 'I', 'V', 'M', 'R', '9', '8', '7', '6', '5', '4', '3', '2', '1'];
      var deck = BOX_TILES.slice();
      for (var d = deck.length - 1; d > 0; d--) {
        var j = Math.floor(rnd() * (d + 1));
        var tmp = deck[d]; deck[d] = deck[j]; deck[j] = tmp;
      }

      function isAir(tx, ty) {
        if (tx < 0 || tx >= map.w || ty < 0 || ty >= map.h) return false;
        var ch = map.get(tx, ty);
        return ch === '.' || ch === ' ';
      }
      function isFloor(tx, ty) {
        var ch = map.get(tx, ty);
        if (ch === '[' || ch === ']' || ch === '(' || ch === ')' || ch === 'X' || ch === 'L') return false;
        var def = map.def(tx, ty);
        return !!(def && (def.solid || def.oneway) && !def.deadly);
      }

      var avoid = [];
      if (start) avoid.push({ x: start.x, r: 3 });
      (this.data.entities || []).forEach(function (e) {
        if (e.type === 'goal') avoid.push({ x: e.x, r: 3 });
        else if (e.type === 'axe') avoid.push({ x: e.x, r: 4 });
        else if (e.type === 'checkpoint') avoid.push({ x: e.x, r: 2 });
        else if (e.type === 'ohno' || e.type === 'boss' || e.type === 'dragon' || e.type === 'king') avoid.push({ x: e.x, r: 5 });
      });
      function nearAvoid(tx) {
        for (var a = 0; a < avoid.length; a++) {
          if (Math.abs(tx - avoid[a].x) <= avoid[a].r) return true;
        }
        return false;
      }

      // Collect safe ground spots across the level.
      var boxCands = [];
      var coinSpots = [];
      for (var tx = 2; tx < map.w - 2; tx++) {
        for (var ty = 4; ty < map.h; ty++) {
          if (!isFloor(tx, ty) || !isAir(tx, ty - 1)) continue;
          if (!nearAvoid(tx)) {
            coinSpots.push({ tx: tx, ty: ty });
            // Try placing a reachable ? block 3 tiles (or 4 tiles) above floor.
            var heights = [3, 4];
            for (var hi = 0; hi < heights.length; hi++) {
              var by = ty - heights[hi];
              if (by < 2) continue;
              if (isAir(tx, by) && isAir(tx, by - 1) && isAir(tx, by + 1) && isAir(tx, by + 2) &&
                  !map.isSolid(tx - 1, by) && !map.isSolid(tx + 1, by)) {
                boxCands.push({ tx: tx, ty: by });
                break;
              }
            }
          }
          break; // topmost walkable floor per column
        }
      }

      // 1) Add plenty of extra ? power-up boxes spread evenly across the level.
      var isSmallBoss = map.w <= 22;
      var targetBoxes = isSmallBoss ? Math.min(3, boxCands.length) : Math.min(18, Math.max(12, Math.floor(map.w / 8)));
      var placedBoxes = [];
      if (boxCands.length > 0 && targetBoxes > 0) {
        var step = Math.max(1, boxCands.length / targetBoxes);
        for (var bi = 0; bi < targetBoxes; bi++) {
          var startIdx = Math.floor(bi * step);
          var endIdx = Math.min(boxCands.length, Math.floor((bi + 1) * step));
          var picked = null;
          for (var c = startIdx; c < Math.max(startIdx + 1, endIdx); c++) {
            var cand = boxCands[c];
            var tooClose = false;
            for (var pb = 0; pb < placedBoxes.length; pb++) {
              if (Math.abs(cand.tx - placedBoxes[pb].tx) < (isSmallBoss ? 2 : 3)) { tooClose = true; break; }
            }
            if (!tooClose) { picked = cand; break; }
          }
          if (picked) {
            var tileCh = deck[placedBoxes.length % deck.length];
            map.set(picked.tx, picked.ty, tileCh);
            placedBoxes.push(picked);
          }
        }
      }

      // 2) Add arcs and rows of golden coins across walkable sections (100 coins = 1-UP).
      var coinUsed = {};
      var self = this;
      function placeCoin(tx, ty) {
        var key = tx + ',' + ty;
        if (coinUsed[key] || !isAir(tx, ty)) return;
        coinUsed[key] = true;
        self.spawnAtTile('coin', tx, ty, {});
      }

      if (coinSpots.length > 0) {
        var groups = isSmallBoss ? 2 : Math.min(16, Math.max(8, Math.floor(map.w / 10)));
        var gStep = Math.max(1, Math.floor(coinSpots.length / groups));
        for (var gi = 0; gi < groups; gi++) {
          var idx = gi * gStep + Math.floor(rnd() * Math.max(1, Math.min(3, gStep)));
          if (idx >= coinSpots.length) break;
          var anchor = coinSpots[idx];
          var arc = gi % 2 === 1;
          var len = isSmallBoss ? 3 : (3 + Math.floor(rnd() * 3));
          for (var ci = 0; ci < len; ci++) {
            var cx = anchor.tx + ci;
            var cy = anchor.ty - (arc ? (ci === 0 || ci === len - 1 ? 1 : 2) : 1);
            if (cx >= 1 && cx < map.w - 1 && cy >= 2 && cy < map.h - 1) {
              placeCoin(cx, cy);
            }
          }
        }
      }
    }

    // ---------- big sky-stomping Rock enemies across every level ----------
    populateRocks(start) {
      if (!G.entities || !G.entities.create) return;
      var map = this.map;
      if (!map || map.w < 14 || map.h < 8) return;

      var avoid = [];
      if (start) avoid.push({ x: start.x, r: 6 });
      (this.data.entities || []).forEach(function (e) {
        if (e.type === 'goal' || e.type === 'axe') avoid.push({ x: e.x, r: 5 });
        else if (e.type === 'checkpoint') avoid.push({ x: e.x, r: 4 });
        else if (e.type === 'ohno' || e.type === 'boss' || e.type === 'dragon' || e.type === 'king') avoid.push({ x: e.x, r: 6 });
      });
      (this.pipes || []).forEach(function (p) { avoid.push({ x: p.tx, r: 3 }); });

      function isAir(tx, ty) {
        if (tx < 0 || tx >= map.w || ty < 0 || ty >= map.h) return false;
        var ch = map.get(tx, ty);
        return ch === '.' || ch === ' ';
      }
      function isSafe(tx) {
        for (var a = 0; a < avoid.length; a++) {
          if (Math.abs(tx - avoid[a].x) <= avoid[a].r) return false;
        }
        return true;
      }

      var cands = [];
      for (var tx = 6; tx < map.w - 6; tx++) {
        if (!isSafe(tx)) continue;
        // Find a solid or one-way landing floor with clear sky above so player always sees Rock coming
        for (var fy = 6; fy < map.h; fy++) {
          var g0 = map.isSolid(tx, fy) || (map.isOneWay && map.isOneWay(tx, fy));
          var g1 = map.isSolid(tx + 1, fy) || (map.isOneWay && map.isOneWay(tx + 1, fy));
          if (g0 && g1) {
            var clear = true;
            for (var cy = fy - 1; cy >= Math.max(1, fy - 6); cy--) {
              if (!isAir(tx, cy) || !isAir(tx + 1, cy)) { clear = false; break; }
            }
            if (clear) cands.push({ tx: tx, homeTy: Math.max(1, fy - 6) });
            break;
          }
        }
      }
      if (!cands.length) return;

      var want = map.w < 40 ? 2 : Math.min(5, Math.max(3, Math.floor(map.w / 28)));
      var chosen = [];
      for (var wi = 0; wi < want; wi++) {
        var targetIdx = Math.floor(((wi + 0.5) / want) * cands.length);
        for (var off = 0; off < cands.length; off++) {
          var cand = cands[(targetIdx + off) % cands.length];
          var tooClose = false;
          for (var ci = 0; ci < chosen.length; ci++) {
            if (Math.abs(chosen[ci].tx - cand.tx) < 12) { tooClose = true; break; }
          }
          if (!tooClose) { chosen.push(cand); break; }
        }
      }

      var self = this;
      chosen.forEach(function (c) {
        self.spawn('rock', { x: c.tx * G.TILE + 2, y: c.homeTy * G.TILE });
      });
    }

    // ---------- friendly floating Verity smiley buddy pickup ----------
    populateVerity(start) {
      if (!G.entities || !G.entities.create || !this.map) return;
      var id = String(this.id || '');
      // Place a floating Verity orb in Level 1 right ahead of start so players meet him immediately,
      // plus on every 4th level (5, 9, 13, 17, 21) for players starting farther along!
      var num = parseInt(id, 10);
      if (isNaN(num) || (num !== 1 && num % 4 !== 1)) return;
      var tx = Math.min(this.map.w - 8, (start ? start.x : 2) + (num === 1 ? 6 : 8));
      var ty = Math.max(2, (start ? start.y : 10) - 2);
      // Lift out of any solid tile so Verity always floats cleanly in open air
      while (ty > 1 && this.map.isSolid(tx, ty)) ty--;
      this.spawn('mushroom', { x: tx * G.TILE, y: ty * G.TILE, kind: 'verity', fromBlock: false });
    }

    // ---------- warp pipes & secret bonus worlds ----------
    ensureAndIndexPipes(start) {
      var map = this.map;
      if (!map || map.w < 12 || map.h < 6) return;

      function scanPipes() {
        var found = [];
        for (var ty = 0; ty < map.h; ty++) {
          for (var tx = 0; tx < map.w - 1; tx++) {
            if (map.get(tx, ty) === '[' && map.get(tx + 1, ty) === ']') {
              found.push({ tx: tx, ty: ty });
            }
          }
        }
        return found;
      }

      var existing = scanPipes();

      // Auto-place green warp pipes on levels that have fewer than 2 pipes (e.g. L2, L3, L4 have 0; L5-L23 have 1).
      if (existing.length < 2) {
        var avoid = [];
        if (start) avoid.push({ x: start.x, r: 4 });
        (this.data.entities || []).forEach(function (e) {
          if (e.type === 'goal') avoid.push({ x: e.x, r: 4 });
          else if (e.type === 'axe') avoid.push({ x: e.x, r: 5 });
          else if (e.type === 'checkpoint') avoid.push({ x: e.x, r: 3 });
          else if (e.type === 'ohno' || e.type === 'boss' || e.type === 'dragon' || e.type === 'king') avoid.push({ x: e.x, r: 5 });
        });
        existing.forEach(function (p) { avoid.push({ x: p.tx, r: 6 }); });

        function isAir(tx, ty) {
          if (tx < 0 || tx >= map.w || ty < 0 || ty >= map.h) return false;
          var ch = map.get(tx, ty);
          return ch === '.' || ch === ' ';
        }
        function isPipeFloor(tx, ty) {
          var ch = map.get(tx, ty);
          if (ch === '[' || ch === ']' || ch === '(' || ch === ')' || ch === 'X' || ch === 'L') return false;
          var def = map.def(tx, ty);
          return !!(def && (def.solid || def.oneway) && !def.deadly && !def.item);
        }
        function clearOfAvoid(tx) {
          for (var a = 0; a < avoid.length; a++) {
            if (Math.abs(tx - avoid[a].x) <= avoid[a].r) return false;
          }
          return true;
        }

        var cands = [];
        for (var tx = 3; tx < map.w - 4; tx++) {
          if (!clearOfAvoid(tx)) continue;
          for (var ty = 5; ty < map.h; ty++) {
            if (isPipeFloor(tx, ty) && isPipeFloor(tx + 1, ty)) {
              if (isAir(tx, ty - 1) && isAir(tx + 1, ty - 1) &&
                  isAir(tx, ty - 2) && isAir(tx + 1, ty - 2) &&
                  isAir(tx, ty - 3) && isAir(tx + 1, ty - 3) &&
                  isAir(tx - 1, ty - 1) && isAir(tx + 2, ty - 1)) {
                cands.push({ tx: tx, fy: ty });
              }
              break;
            }
          }
        }

        var need = Math.min(2 - existing.length, cands.length);
        for (var ni = 0; ni < need; ni++) {
          var idx = need === 1
            ? Math.floor(cands.length * 0.5)
            : (ni === 0 ? Math.floor(cands.length * 0.3) : Math.floor(cands.length * 0.72));
          var picked = null;
          for (var off = 0; off < cands.length; off++) {
            var ci = (idx + off) % cands.length;
            var cand = cands[ci];
            if (clearOfAvoid(cand.tx)) { picked = cand; break; }
          }
          if (picked) {
            var py = picked.fy - 2;
            map.set(picked.tx, py, '[');
            map.set(picked.tx + 1, py, ']');
            map.set(picked.tx, py + 1, '(');
            map.set(picked.tx + 1, py + 1, ')');
            avoid.push({ x: picked.tx, r: 8 });
            existing.push({ tx: picked.tx, ty: py });
          }
        }
      }

      // Deterministic seed from level id so each level routes to varied secret worlds.
      var seed = 0;
      var sid = String(this.id || '1');
      for (var s = 0; s < sid.length; s++) seed = (seed * 31 + sid.charCodeAt(s)) >>> 0;
      var secretIds = (G.secrets && G.secrets.ids && G.secrets.ids.length)
        ? G.secrets.ids
        : ['secret_vault'];

      existing.sort(function (a, b) { return a.tx - b.tx; });
      this.pipes = existing.map(function (p, i) {
        return {
          tx: p.tx,
          ty: p.ty,
          dest: secretIds[(seed + i) % secretIds.length],
          label: 'SECRET',
          isShortcut: false,
          targetPipe: null
        };
      });

      // On 3+ pipe levels, make one middle pipe a cool forward shortcut warp!
      if (this.pipes.length >= 3) {
        var last = this.pipes[this.pipes.length - 1];
        var mid = this.pipes[1];
        if (last.tx - mid.tx >= 12) {
          mid.isShortcut = true;
          mid.targetPipe = { tx: last.tx, ty: last.ty };
          mid.label = 'WARP';
        }
      }
    }

    findStandingPipe() {
      var p = this.player;
      if (!p || !p.onGround || this.warping) return null;
      var map = this.map;
      var ty = Math.floor((p.y + p.h + 1) / T);
      var xs = [Math.floor((p.x + 2) / T), Math.floor((p.x + p.w - 2) / T)];
      for (var i = 0; i < xs.length; i++) {
        var tx = xs[i];
        var ch = map.get(tx, ty);
        if (ch !== '[' && ch !== ']') continue;
        var leftX = ch === ']' ? tx - 1 : tx;
        if (this.isSecret && this.exitPipe) {
          if (Math.abs(leftX - this.exitPipe.x) <= 1 && Math.abs(ty - this.exitPipe.y) <= 1) {
            return { isExit: true, tx: this.exitPipe.x, ty: this.exitPipe.y, label: 'EXIT' };
          }
          continue;
        }
        for (var j = 0; j < this.pipes.length; j++) {
          if (this.pipes[j].tx === leftX && this.pipes[j].ty === ty) {
            return this.pipes[j];
          }
        }
      }
      return null;
    }

    enterPipe(pipe) {
      if (this.warping || this.state !== 'play' || !pipe) return false;
      this.warping = true;
      this.warpTimer = 0.42;
      this.lockInput = true;
      this.warpTarget = pipe;
      if (G.audio && G.audio.sfx) G.audio.sfx('pipe');
      this.spawn('popup', {
        x: (pipe.tx + 1) * T,
        y: pipe.ty * T - 10,
        text: pipe.isShortcut ? 'WARP!' : 'SECRET!',
        color: '#ffe840',
        altColor: '#40ff90',
        vy: -36,
        life: 0.65
      });
      return true;
    }

    exitSecret() {
      if (this.warping || this.state !== 'play') return false;
      this.warping = true;
      this.warpTimer = 0.42;
      this.lockInput = true;
      this.warpTarget = { isExit: true };
      if (G.audio && G.audio.sfx) G.audio.sfx('pipe');
      this.spawn('popup', {
        x: this.player.cx,
        y: this.player.y - 8,
        text: 'BACK!',
        color: '#40f0ff',
        altColor: '#fff',
        vy: -36,
        life: 0.65
      });
      return true;
    }

    enterSecretPit() {
      if (this.warping || this.isSecret || this.state !== 'play') return false;
      this.warping = true;
      this.warpTimer = 0.45;
      this.lockInput = true;
      var dest = (G.secrets && G.secrets.pickRandom) ? G.secrets.pickRandom() : 'secret_vault';
      this.warpTarget = { isPit: true, dest: dest };
      G.game.secretReturn = {
        levelId: this.id,
        x: this.lastSafe.x,
        y: this.lastSafe.y,
        fromPipe: false
      };
      if (G.audio && G.audio.sfx) {
        G.audio.sfx('confetti');
        G.audio.sfx('pipe');
      }
      this.spawn('popup', {
        x: this.player.cx,
        y: Math.min(this.map.pxH - 22, this.player.y - 8),
        text: 'SECRET WORLD!',
        color: '#ffe840',
        altColor: '#ff48b8',
        vy: -42,
        life: 0.9
      });
      return true;
    }

    // ---------- spawning ----------
    add(e) { if (e) this.entities.push(e); return e; }

    spawn(type, props) {
      var e = G.entities.create(type, props);
      if (!e) return null;
      if (props && props.x != null) e.x = props.x;
      if (props && props.y != null) e.y = props.y;
      e.active = true;
      return this.add(e);
    }

    spawnAtTile(type, tx, ty, props) {
      var e = G.entities.create(type, props);
      if (!e) return null;
      this.placeAtTile(e, tx, ty);
      return this.add(e);
    }

    placeAtTile(e, tx, ty) {
      e.tx = tx; e.ty = ty;
      e.x = tx * T + (T - e.w) / 2;
      e.y = (ty + 1) * T - e.h;
    }

    enemies() { return this.entities.filter(function (e) { return e.isEnemy && e.alive; }); }

    after(seconds, fn) { this.timers.push({ t: seconds, fn: fn }); }

    // ---------- blocks ----------
    bumpTile(tx, ty, who) {
      var d = this.map.def(tx, ty);
      if (!d) return;
      // Knock out enemies standing on top of the block.
      var zone = { x: tx * T, y: ty * T - 4, w: T, h: 4 };
      this.enemies().forEach(function (e) { if (G.util.overlap(e, zone)) e.hitBy('bump', who); });

      if (d.item) {
        this.map.set(tx, ty, 'U');
        this.map.addBump(tx, ty);
        if (Math.random() < (G.CONFIG.COIN_BLOCK_CHANCE || 0)) {
          var gotOneUp = G.game.addCoin ? G.game.addCoin(1) : false;
          G.audio.sfx(gotOneUp ? 'oneup' : 'coin');
          this.spawn('coin', { x: tx * T + 3, y: ty * T - 6, pop: true });
          this.spawn('popup', {
            x: tx * T + T / 2,
            y: ty * T - 10,
            text: gotOneUp ? '100! 1UP' : '+1',
            color: '#ffe840',
            altColor: gotOneUp ? '#ff4848' : '#fcfcfc',
            vy: -44,
            life: gotOneUp ? 1.0 : 0.45
          });
        } else {
          var hasVerity = G.game && Array.isArray(G.game.inventory) && G.game.inventory.indexOf('verity') >= 0;
          var kind = (Math.random() < (G.CONFIG.ONE_UP_CHANCE || 0))
            ? 'oneup'
            : (!hasVerity && Math.random() < 0.08 ? 'verity' : d.item);
          G.audio.sfx('powerup_appear');
          this.spawn('mushroom', { x: tx * T, y: ty * T, kind: kind, fromBlock: true });
        }
      } else if (d.breakable && G.game.big) {
        this.breakTile(tx, ty);
      } else {
        if (d.breakable) this.map.addBump(tx, ty);
        G.audio.sfx('bump');
      }
    }

    breakTile(tx, ty, force) {
      var d = this.map.def(tx, ty);
      if (!d || !(d.breakable || (force && d.destroyable))) return false;
      this.map.set(tx, ty, '.');
      G.audio.sfx('break');
      for (var i = 0; i < 4; i++) {
        this.spawn('debris', { x: tx * T + (i % 2) * 8, y: ty * T + (i < 2 ? 0 : 8), vx: (i % 2 ? 1 : -1) * 70, vy: i < 2 ? -320 : -220 });
      }
      return true;
    }

    // ---------- story events ----------
    playerDied() {
      if (this.state !== 'play') return;
      this.state = 'dying'; this.stateTimer = 3.0;
      G.audio.jingle('died');
      G.events.emit('playerDied');
    }

    complete() {
      if (this.state !== 'play') return;
      this.state = 'complete'; this.stateTimer = 3.0; this.lockInput = true;
      G.audio.jingle('levelclear');
      G.events.emit('levelComplete', { id: this.id });
    }

    bossDefeated(boss) {
      G.events.emit('bossDefeated', { boss: boss, id: this.id });
      var self = this;
      if (this.data.afterBoss === 'complete') { this.after(2, function () { self.complete(); }); }
      else if (this.data.afterBoss === 'win') { this.after(2, function () { self.win(); }); }
    }

    win() {
      if (this.state !== 'play') return;
      this.state = 'win'; this.stateTimer = 5.0; this.lockInput = true;
      G.audio.jingle('victory');
    }

    // ---------- loop ----------
    openPause() {
      this.paused = true;
      this.pauseSel = 0;
      this.pauseConfirm = null;
      this.pauseConfirmSel = 1; // default to NO so accidental taps stay safe
      G.audio.sfx('pause');
    }

    closePause() {
      this.paused = false;
      this.pauseConfirm = null;
      G.audio.sfx('pause');
    }

    activatePauseOption(idx) {
      if (idx === 0) {
        this.closePause();
      } else if (idx === 1) {
        this.pauseConfirm = 'map';
        this.pauseConfirmSel = 1; // default NO
        G.audio.sfx('select');
      } else if (idx === 2) {
        this.pauseConfirm = 'title';
        this.pauseConfirmSel = 1; // default NO
        G.audio.sfx('select');
      }
    }

    confirmPauseExit(yes) {
      if (!yes) {
        this.pauseConfirm = null;
        G.audio.sfx('select');
        return;
      }
      var target = this.pauseConfirm;
      this.paused = false;
      this.pauseConfirm = null;
      G.audio.sfx('confirm');
      if (target === 'map') {
        G.game.checkpoint = null;
        var retId = this.isSecret && G.game.secretReturn ? G.game.secretReturn.levelId : this.id;
        G.game.secretReturn = null;
        var sel = Math.max(0, G.levels.order.indexOf(String(retId)));
        G.game.saveSession('map', { sel: sel });
        G.scenes.go('map', { sel: sel });
      } else if (target === 'title') {
        G.game.secretReturn = null;
        G.scenes.go('title');
      }
    }

    handlePauseTap(px, py) {
      if (!this.paused) return false;
      if (this.pauseConfirm) {
        // YES button: x 66..122, y 122..148; NO button: x 134..190, y 122..148
        if (py >= 118 && py <= 152) {
          if (px >= 62 && px <= 126) { this.confirmPauseExit(true); return true; }
          if (px >= 130 && px <= 194) { this.confirmPauseExit(false); return true; }
        }
        return false;
      }
      // Menu rows: x 56..200, y 98..116 / 118..136 / 138..156
      if (px >= 50 && px <= 206) {
        if (py >= 98 && py <= 116) { this.pauseSel = 0; this.activatePauseOption(0); return true; }
        if (py >= 118 && py <= 136) { this.pauseSel = 1; this.activatePauseOption(1); return true; }
        if (py >= 138 && py <= 156) { this.pauseSel = 2; this.activatePauseOption(2); return true; }
      }
      return false;
    }

    updatePause() {
      if (this.pauseConfirm) {
        if (G.input.pressed('left') || G.input.pressed('right') ||
            G.input.pressed('up') || G.input.pressed('down') ||
            G.input.pressed('power')) {
          this.pauseConfirmSel = 1 - this.pauseConfirmSel;
          G.audio.sfx('select');
          return;
        }
        if (G.input.pressed('start')) {
          this.pauseConfirm = null;
          G.audio.sfx('select');
          return;
        }
        if (G.input.pressed('jump') || G.input.pressed('sword')) {
          this.confirmPauseExit(this.pauseConfirmSel === 0);
          return;
        }
        return;
      }
      if (G.input.pressed('start')) {
        this.closePause();
        return;
      }
      if (G.input.pressed('up')) {
        this.pauseSel = (this.pauseSel + 2) % 3;
        G.audio.sfx('select');
        return;
      }
      if (G.input.pressed('down') || G.input.pressed('power')) {
        this.pauseSel = (this.pauseSel + 1) % 3;
        G.audio.sfx('select');
        return;
      }
      if (G.input.pressed('jump') || G.input.pressed('sword')) {
        this.activatePauseOption(this.pauseSel);
      }
    }

    update(dt) {
      if (this.paused) {
        this.updatePause();
        return;
      }
      if (this.state === 'play' && G.input.pressed('start')) {
        this.openPause();
        return;
      }
      if (this.state === 'play' && G.input.pressed('nextpow') && G.game.cyclePower) {
        G.game.cyclePower();
      }
      this.time += dt;
      this.map.update(dt);

      var p = this.player;
      if (this.warping) {
        if (this.warpTarget && !this.warpTarget.isPit) {
          p.y += 38 * dt;
        }
        this.warpTimer -= dt;
        for (var wi = 0; wi < this.entities.length; wi++) {
          var we = this.entities[wi];
          if (we.type === 'popup' && we.active && !we.remove) { we.age += dt; we.update(dt); }
        }
        if (this.warpTimer <= 0) {
          var wt = this.warpTarget;
          this.warpTarget = null;
          if (wt && wt.isExit) {
            var ret = G.game.secretReturn;
            G.game.secretReturn = null;
            G.scenes.go('level', {
              id: (ret && ret.levelId) || '1',
              spawnAt: ret ? { x: ret.x, y: ret.y } : null
            });
          } else if (wt && wt.isPit) {
            G.scenes.go('level', { id: wt.dest });
          } else if (wt && wt.isShortcut && wt.targetPipe) {
            this.warping = false;
            this.lockInput = false;
            this.placeAtTile(p, wt.targetPipe.tx, Math.max(1, wt.targetPipe.ty - 1));
            p.vx = 0; p.vy = -120; p.invuln = 0.8;
            if (p.clones && p.clones.length) {
              for (var ci = 0; ci < p.clones.length; ci++) {
                p.clones[ci].x = p.x; p.clones[ci].y = p.y; p.clones[ci].vx = 0; p.clones[ci].vy = -120;
              }
            }
            if (G.audio && G.audio.sfx) G.audio.sfx('pipe');
            this.camera.follow(p.cx, p.cy, this.map, 0, true);
          } else if (wt) {
            G.game.secretReturn = {
              levelId: this.id,
              x: wt.tx,
              y: Math.max(1, wt.ty - 1),
              fromPipe: true
            };
            G.scenes.go('level', { id: wt.dest });
          }
        }
        return;
      }

      G.util.safe('player.update', p.update, p, [dt]);
      if (this.warping) return;
      // Boss rooms: if the camera is locked, the player can't walk out of view.
      if (this.camera.minX != null && !p.dead) {
        p.x = G.util.clamp(p.x, this.camera.minX, this.camera.maxX + G.W - p.w);
      }

      // Track safe standing tile so pit-fall secret rescues return cleanly.
      if (this.state === 'play' && p.onGround && !p.dead &&
          !this.map.rectIsDeadly(p.x, p.y, p.w, p.h) && p.y < this.map.pxH - 16) {
        this.lastSafe = {
          x: G.util.clamp(Math.floor(p.cx / T), 0, this.map.w - 1),
          y: G.util.clamp(Math.floor((p.y + p.h - 1) / T), 1, this.map.h - 1)
        };
      }

      // Pipe warp prompt & DOWN trigger.
      this.onPipe = this.state === 'play' ? this.findStandingPipe() : null;
      if (this.onPipe) {
        var triggerDown = G.input.pressed('down');
        if (!triggerDown && G.input.down('down')) {
          this.warpHold += dt;
          if (this.warpHold >= 0.12) triggerDown = true;
        } else {
          this.warpHold = 0;
        }
        if (triggerDown) {
          this.warpHold = 0;
          if (this.onPipe.isExit) this.exitSecret();
          else this.enterPipe(this.onPipe);
          return;
        }
      } else {
        this.warpHold = 0;
      }

      if (this.state !== 'dying') {
        var cam = this.camera;
        for (var i = 0; i < this.entities.length; i++) {
          var e = this.entities[i];
          if (!e.active && (e.alwaysActive || e.isOnScreen(cam, 48))) e.active = true;
          if (!e.active || e.remove) continue;
          e.age += dt;
          try { e.update(dt); } catch (err) { G.errorOnce('update ' + e.type, err); e.remove = true; }
          if (e.y > this.map.pxH + 64) e.remove = true;
        }
        this.entities = this.entities.filter(function (e) { return !e.remove; });

        if (G.helpers && G.helpers.updateLevelHelpers && this.state === 'play' && !this.warping) {
          G.util.safe('helpers.update', G.helpers.updateLevelHelpers, G.helpers, [this, dt]);
        }
        if (G.verity && G.verity.updateLevel) {
          G.util.safe('verity.update', G.verity.updateLevel, G.verity, [this, dt]);
        }

        for (var k = this.timers.length - 1; k >= 0; k--) {
          var tm = this.timers[k];
          tm.t -= dt;
          if (tm.t <= 0) { this.timers.splice(k, 1); G.util.safe('level.after', tm.fn); }
        }
        this.camera.follow(p.cx, p.cy, this.map, dt);
      }

      if (this.state !== 'play') {
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          var s = this.state; this.state = 'done';
          if (s === 'dying') G.game.onPlayerDied();
          else if (s === 'complete') G.game.completeLevel();
          else if (s === 'win') G.game.winGame();
        }
      }
    }

    drawPause(ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, G.W, G.H);
      // Retro bordered dialog box
      ctx.fillStyle = '#000'; ctx.fillRect(46, 62, 164, 114);
      ctx.fillStyle = '#f8d830'; ctx.fillRect(48, 64, 160, 110);
      ctx.fillStyle = '#141830'; ctx.fillRect(50, 66, 156, 106);

      if (this.pauseConfirm) {
        var destLabel = this.pauseConfirm === 'map' ? 'GO TO OVERWORLD?' : 'GO TO TITLE?';
        G.text(ctx, destLabel, G.W / 2, 78, '#f8d830', { align: 'center', shadow: '#000' });
        G.text(ctx, 'ARE YOU SURE?', G.W / 2, 98, '#fff', { align: 'center', shadow: '#000' });

        var yesOn = this.pauseConfirmSel === 0;
        ctx.fillStyle = yesOn ? '#ff6040' : '#000'; ctx.fillRect(66, 122, 56, 26);
        ctx.fillStyle = yesOn ? '#681c18' : '#242840'; ctx.fillRect(68, 124, 52, 22);
        G.text(ctx, 'YES', 94, 131, yesOn ? '#fff' : '#b0b4c8', { align: 'center', shadow: '#000' });

        var noOn = this.pauseConfirmSel === 1;
        ctx.fillStyle = noOn ? '#60ff80' : '#000'; ctx.fillRect(134, 122, 56, 26);
        ctx.fillStyle = noOn ? '#144828' : '#242840'; ctx.fillRect(136, 124, 52, 22);
        G.text(ctx, 'NO', 162, 131, noOn ? '#fff' : '#b0b4c8', { align: 'center', shadow: '#000' });

        G.text(ctx, 'TAP OR JUMP=OK', G.W / 2, 158, '#a0a8c0', { align: 'center' });
        return;
      }

      G.text(ctx, 'PAUSED', G.W / 2, 74, '#f8d830', { align: 'center', scale: 2, shadow: '#000' });
      var items = ['RESUME', 'OVERWORLD', 'TITLE SCREEN'];
      for (var i = 0; i < items.length; i++) {
        var ry = 99 + i * 20;
        var active = this.pauseSel === i;
        if (active) {
          ctx.fillStyle = '#2c3c78'; ctx.fillRect(58, ry, 140, 17);
          G.text(ctx, '>', 63, ry + 5, '#f8d830', { shadow: '#000' });
        }
        G.text(ctx, items[i], G.W / 2, ry + 5, active ? '#fff' : '#b0b4c8', { align: 'center', shadow: '#000' });
      }
      G.text(ctx, 'TAP OR JUMP=OK', G.W / 2, 160, '#a0a8c0', { align: 'center' });
    }

    draw(ctx) {
      var cam = this.camera;
      ctx.fillStyle = this.data.bg;
      ctx.fillRect(0, 0, G.W, G.H);
      G.backgrounds.draw(this.theme, ctx, cam, this.time);
      this.map.draw(ctx, cam, this.theme, this.time);

      var list = this.entities.filter(function (e) { return e.active; });
      list.push(this.player);
      list.sort(function (a, b) { return a.z - b.z; });
      for (var i = 0; i < list.length; i++) {
        G.util.safe('draw ' + list[i].type, list[i].draw, list[i], [ctx, cam]);
      }

      if (G.helpers && G.helpers.drawLevelHelpers) {
        G.util.safe('helpers.draw', G.helpers.drawLevelHelpers, G.helpers, [this, ctx, cam]);
      }
      if (G.verity && G.verity.drawLevel) {
        G.util.safe('verity.draw', G.verity.drawLevel, G.verity, [this, ctx, cam]);
      }

      if (G.debug.hitboxes) {
        ctx.strokeStyle = '#0f0';
        list.forEach(function (e) { ctx.strokeRect(Math.round(e.x) - cam.ox + 0.5, Math.round(e.y) - cam.oy + 0.5, e.w - 1, e.h - 1); });
      }

      if (this.onPipe && !this.warping) {
        var hx = (this.onPipe.tx + 1) * T - cam.ox;
        var hy = this.onPipe.ty * T - cam.oy - 26 + Math.round(Math.sin(this.time * 8) * 2);
        var hlbl = this.onPipe.isExit ? 'v EXIT' : ('v ' + this.onPipe.label);
        ctx.fillStyle = 'rgba(0,0,0,0.72)';
        ctx.fillRect(Math.round(hx - 22), Math.round(hy - 2), 44, 11);
        G.text(ctx, hlbl, Math.round(hx), Math.round(hy), this.onPipe.isExit ? '#40f0ff' : '#ffe840', { align: 'center', shadow: '#000' });
      }

      if (G.hud && G.hud.draw) G.util.safe('hud.draw', G.hud.draw, G.hud, [ctx, this]);
      else G.text(ctx, G.game.hero + '  @x' + G.game.lives, 8, 8, '#fff', { shadow: '#000' });

      if (this.paused) this.drawPause(ctx);
    }
  };

  G.level = null;

  G.scenes.register('level', {
    enter: function (params) {
      try {
        G.level = new G.Level(params.id, params);
      } catch (e) {
        G.errorOnce('building level ' + params.id, e);
        G.level = null;
        G.scenes.go('map');
        return;
      }
      if (G.touch && G.touch.setMode) G.touch.setMode(false, null, { dpad: true });
      this._onPointer = function (e) {
        if (!G.level) return;
        var canvas = document.getElementById('game');
        if (!canvas) return;
        var r = canvas.getBoundingClientRect();
        var cx = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
        var cy = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
        var px = (cx - r.left) * G.W / r.width;
        var py = (cy - r.top) * G.H / r.height;
        if (G.level.paused) {
          G.level.handlePauseTap(px, py);
        } else if (G.hud && G.hud.handleTap && G.hud.handleTap(px, py)) {
          if (e.preventDefault) e.preventDefault();
        }
      };
      var cv = document.getElementById('game');
      if (cv) cv.addEventListener('pointerdown', this._onPointer);
      G.audio.playMusic(G.level.data.music);
      G.events.emit('levelStart', { id: params.id });
    },
    exit: function () {
      var cv = document.getElementById('game');
      if (cv && this._onPointer) cv.removeEventListener('pointerdown', this._onPointer);
      if (G.touch && G.touch.reset) G.touch.reset();
      G.level = null;
    },
    update: function (dt) { if (G.level) G.level.update(dt); },
    draw: function (ctx) { if (G.level) G.level.draw(ctx); }
  });
})();
