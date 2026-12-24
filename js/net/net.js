/*
 * net.js  (PLAY TOGETHER)
 * -----------------------
 * Two devices, one game. The HOST's device runs the real game. The GUEST's device
 * sends its button presses and screen taps to the host, and shows the picture and
 * plays the sounds the host sends back. Because the guest only mirrors the host,
 * this works on every screen of the game without any per-screen code.
 *
 *   G.net.connect({ role: 'host' | 'guest', name, room, pass })
 *   G.net.leave()
 *   G.net.state     'off' | 'connecting' | 'waiting' (host, nobody joined yet) | 'live' | 'retrying'
 *   G.net.role      null | 'host' | 'guest'
 *   G.net.me / .peer / .room / .error
 *   G.net.stats     { fps, kbps, ping, skipped }
 *   G.net.saved()   the details used last time on this device, or null
 *   G.events 'netChanged' fires whenever any of the above changes, 'netStats' once a second.
 *
 * The server (server.js, /ws) only matches the two players and passes messages along.
 *
 * Messages between the two players (JSON unless noted):
 *   host -> guest   (binary) one PNG picture of the screen
 *                   { t:'hello', name, music, tm, hidden }   sent when the guest arrives
 *                   { t:'a', m, n }      sound: G.audio[m](n)
 *                   { t:'v', text, g }   Verity speaks
 *                   { t:'tm', c, l, d }  on-screen button layout changed
 *                   { t:'vis', hidden }  host's game went to the background / came back
 *                   { t:'pong', ts }
 *   guest -> host   { t:'i', a, d }      button a went down (1) or up (0)
 *                   { t:'p', k, x, y }   screen tap: k = 'd' down, 'm' move, 'u' up; x,y in game pixels
 *                   { t:'ping', ts, rtt }
 */
(function () {
  'use strict';

  var SAVE_KEY = 'soinmoin.net';
  var RETRY_MS = 2000;            // how often to try again after losing the connection
  var GIVE_UP_MS = 90000;         // ...and for how long
  var MAX_SEND_BACKLOG = 200000;  // bytes waiting to leave this device before pictures get skipped
  var REMOTE_POINTER_ID = 7001;
  var AUDIO_METHODS = ['playMusic', 'stopMusic', 'sfx', 'jingle'];
  var LABEL_KEYS = ['left', 'right', 'up', 'down', 'jump', 'sword', 'power'];

  var ws = null;
  var want = null;                // { role, name, room, pass } while we mean to be connected
  var everJoined = false;         // got into the room at least once (so a drop means "retry")
  var retryTimer = null;
  var retrySince = 0;
  var encoding = false;           // a picture is being compressed right now
  var lastTouchMode = null;       // the host's current on-screen button layout
  var wakeLock = null;

  // guest: the newest picture from the host
  var picture = null;
  var arrivedSeq = 0, shownSeq = 0;
  var lastRtt = 0;

  // once-a-second counters
  var countFrames = 0, countBytes = 0;

  var net = G.net = {
    role: null,
    state: 'off',
    me: '',
    peer: null,
    room: '',
    error: '',
    hostHidden: false,
    waitingForRoom: false,       // guest: connected to the server, but the host has not opened the room yet
    stats: { fps: 0, kbps: 0, ping: 0, skipped: 0 },

    // Multiplayer needs the game to be opened from its web address (not a file on disk).
    available: location.protocol === 'http:' || location.protocol === 'https:',

    saved: function () {
      try {
        var s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
        if (s && (s.role === 'host' || s.role === 'guest') && s.room && s.pass) return s;
      } catch (e) { /* nothing saved */ }
      return null;
    },

    connect: function (opts) {
      teardown(false);
      want = {
        role: opts.role === 'host' ? 'host' : 'guest',
        name: String(opts.name || '').trim().slice(0, 12),
        room: String(opts.room || '').trim().slice(0, 16),
        pass: String(opts.pass || '').trim().slice(0, 24)
      };
      net.error = '';
      net.me = want.name;
      net.room = want.room;
      everJoined = false;
      retrySince = 0;
      if (!net.available) { stop('nonet'); return; }
      setState('connecting');
      open();
    },

    leave: function () {
      sendJson({ t: 'leave' });
      teardown(true);
      net.error = '';
      setState('off');
    },

    // Called by the main loop after every drawn frame; `steps` = game updates since the last one.
    frameDrawn: function (steps) {
      if (!steps || !hostLive()) return;
      if (encoding || ws.bufferedAmount > MAX_SEND_BACKLOG) { net.stats.skipped++; return; }
      encoding = true;
      try {
        if (canZip && guestCanZip) sendChanges(ws);
        else sendPng(ws);
      } catch (e) {
        encoding = false;
        G.errorOnce('net picture', e);
      }
    },

    // Called by verity.js whenever Verity says a line.
    onSpeak: function (text, isGreet) {
      if (hostLive()) sendJson({ t: 'v', text: String(text).slice(0, 200), g: isGreet ? 1 : 0 });
    }
  };

  function hostLive() {
    return net.role === 'host' && net.state === 'live' && ws && ws.readyState === 1;
  }
  function guestLive() {
    return net.role === 'guest' && net.state === 'live' && ws && ws.readyState === 1;
  }

  function setState(state) {
    net.state = state;
    G.events.emit('netChanged', net);
  }

  function sendJson(obj) {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj));
  }

  // ------------------------------------------------------------------
  // connection
  // ------------------------------------------------------------------
  function roomRequest() {
    return { t: want.role === 'host' ? 'host' : 'join', name: want.name, room: want.room, pass: want.pass };
  }

  function open() {
    clearTimeout(retryTimer);
    dropSocket();
    var sock;
    try {
      sock = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    } catch (e) { onLost(); return; }
    ws = sock;
    sock.binaryType = 'arraybuffer';
    sock.onopen = function () { if (ws === sock && want) sendJson(roomRequest()); };
    sock.onmessage = function (ev) {
      if (ws !== sock) return;
      if (typeof ev.data === 'string') G.util.safe('net message', onText, null, [ev.data]);
      else onPicture(ev.data);
    };
    sock.onclose = function () { if (ws === sock) { ws = null; onLost(); } };
    sock.onerror = function () { /* onclose follows */ };
  }

  function dropSocket() {
    var sock = ws;
    ws = null;
    if (sock) { try { sock.close(); } catch (e) { /* already closed */ } }
  }

  function onLost() {
    if (!want) return;
    encoding = false;
    if (!everJoined) { stop('nonet'); return; }   // never got in: no server at this address
    G.input.remoteClear();
    releaseRemotePointer();
    scheduleRetry();
  }

  // Keep trying to get (back) into the room. Before the first success this means
  // "the host has not opened the room yet"; after it, "the connection dropped".
  function scheduleRetry() {
    if (!want) return;
    if (!retrySince) retrySince = Date.now();
    if (Date.now() - retrySince > GIVE_UP_MS) { stop(everJoined ? 'lost' : 'noroom'); return; }
    var state = everJoined ? 'retrying' : 'connecting';
    if (net.state !== state || net.waitingForRoom !== !everJoined) {
      net.waitingForRoom = !everJoined;
      setState(state);
    }
    clearTimeout(retryTimer);
    retryTimer = setTimeout(function () {
      if (!want) return;
      if (ws && ws.readyState === 1) sendJson(roomRequest());
      else if (!ws) open();
      else scheduleRetry();           // still connecting: look again shortly
    }, RETRY_MS);
  }

  // Give up (or fail) with a reason the connection screen can show.
  function stop(code) {
    teardown(true);
    net.error = code;
    setState('off');
  }

  function teardown(backToTitle) {
    var wasGuest = net.role === 'guest' || (want && want.role === 'guest');
    want = null;
    clearTimeout(retryTimer);
    dropSocket();
    encoding = false;
    net.role = null;
    net.peer = null;
    net.hostHidden = false;
    net.waitingForRoom = false;
    G.input.remoteClear();
    releaseRemotePointer();
    allowSleep();
    if (picture && picture.close) picture.close();
    picture = null;
    if (backToTitle && wasGuest && G.scenes.currentName === 'netguest') G.scenes.go('title');
  }

  function saveDetails() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(want)); } catch (e) { /* not saved */ }
  }

  // ------------------------------------------------------------------
  // messages
  // ------------------------------------------------------------------
  function onText(text) {
    var msg = JSON.parse(text);
    if (!msg || typeof msg.t !== 'string' || !want) return;

    switch (msg.t) {
      // ---- from the server ----
      case 'ok':
        everJoined = true;
        retrySince = 0;
        clearTimeout(retryTimer);
        net.waitingForRoom = false;
        net.role = msg.role === 'host' ? 'host' : 'guest';
        net.peer = msg.peer ? String(msg.peer) : null;
        net.error = '';
        saveDetails();
        keepAwake();
        if (net.role === 'host') {
          setState(net.peer ? 'live' : 'waiting');
          if (net.peer) sendHello();
        } else {
          if (G.scenes.currentName !== 'netguest') G.scenes.go('netguest');
          setState('live');
          resendHeldButtons();
        }
        return;
      case 'err':
        // Guest and no such room: the host has not opened it (again) yet, so keep knocking.
        if (msg.code === 'noroom' && want.role === 'guest') { scheduleRetry(); return; }
        stop(String(msg.code || 'error'));
        return;
      case 'peer-join':
        if (net.role !== 'host') return;
        net.peer = String(msg.name || 'PLAYER 2');
        guestCanZip = false;        // until the new guest tells us otherwise
        wantKey = true;
        G.input.remoteClear();
        setState('live');
        sendHello();
        if (G.audio && G.audio.sfx) G.audio.sfx('powerup');
        return;
      case 'peer-leave':
        if (net.role !== 'host') return;
        net.peer = null;
        G.input.remoteClear();
        releaseRemotePointer();
        setState('waiting');
        return;
      case 'host-left':
        if (net.role !== 'guest') return;
        net.hostHidden = false;
        scheduleRetry();
        return;
      case 'host-back':
        if (net.role !== 'guest') return;
        net.peer = String(msg.name || net.peer || 'HOST');
        retrySince = 0;
        clearTimeout(retryTimer);
        setState('live');
        resendHeldButtons();
        return;
    }

    // ---- from the other player ----
    if (net.role === 'host') fromGuest(msg);
    else if (net.role === 'guest') fromHost(msg);
  }

  function fromGuest(msg) {
    switch (msg.t) {
      case 'i':
        if (msg.d) G.input.remotePress(String(msg.a));
        else G.input.remoteRelease(String(msg.a));
        return;
      case 'p':
        injectPointer(msg.k, Number(msg.x), Number(msg.y));
        return;
      case 'ping':
        if (typeof msg.rtt === 'number') net.stats.ping = Math.round(msg.rtt);
        sendJson({ t: 'pong', ts: msg.ts });
        return;
      case 'caps':                 // what the guest's browser can do
        guestCanZip = !!msg.zip;
        wantKey = true;
        return;
      case 'key':                  // the guest lost its place: send a whole picture next
        wantKey = true;
        return;
    }
  }

  function fromHost(msg) {
    switch (msg.t) {
      case 'hello':
        net.peer = String(msg.name || net.peer || 'HOST');
        net.hostHidden = !!msg.hidden;
        if (msg.music) G.audio.playMusic(String(msg.music)); else G.audio.stopMusic();
        applyTouchMode(msg.tm);
        G.events.emit('netChanged', net);
        return;
      case 'a':
        if (AUDIO_METHODS.indexOf(msg.m) >= 0) G.audio[msg.m](msg.n == null ? undefined : String(msg.n));
        return;
      case 'v':
        if (G.verity && G.verity.speakRemote) G.verity.speakRemote(String(msg.text || ''), !!msg.g);
        return;
      case 'tm':
        applyTouchMode(msg);
        return;
      case 'vis':
        net.hostHidden = !!msg.hidden;
        return;
      case 'pong':
        lastRtt = Math.max(0, performance.now() - Number(msg.ts));
        net.stats.ping = Math.round(lastRtt);
        return;
    }
  }

  // ------------------------------------------------------------------
  // host: tell a newly arrived guest what is going on right now
  // ------------------------------------------------------------------
  function sendHello() {
    sendJson({
      t: 'hello',
      name: net.me,
      music: (G.audio && G.audio.currentMusic) || null,
      tm: lastTouchMode,
      hidden: !!document.hidden
    });
  }

  // ------------------------------------------------------------------
  // sound: everything goes through the G.audio front door, so wrap that
  // ------------------------------------------------------------------
  var audioDepth = 0;   // jingle() calls stopMusic() inside itself: only send the outer call
  AUDIO_METHODS.forEach(function (method) {
    var original = G.audio[method];
    G.audio[method] = function (name) {
      if (audioDepth === 0 && hostLive()) {
        // Asking for the song that is already playing does nothing, so don't send it either.
        if (!(method === 'playMusic' && G.audio.currentMusic === name)) {
          sendJson({ t: 'a', m: method, n: name == null ? null : name });
        }
      }
      audioDepth++;
      try { return original.apply(G.audio, arguments); }
      finally { audioDepth--; }
    };
  });

  // ------------------------------------------------------------------
  // on-screen buttons: the guest's layout and labels follow the host's
  // ------------------------------------------------------------------
  var originalSetMode = G.touch && G.touch.setMode;
  if (originalSetMode) {
    G.touch.setMode = function (crazyOn, labels, opts) {
      lastTouchMode = { t: 'tm', c: crazyOn ? 1 : 0, l: labels || null, d: (opts && opts.dpad) ? 1 : 0 };
      if (hostLive()) sendJson(lastTouchMode);
      return originalSetMode.apply(G.touch, arguments);
    };
  }

  function applyTouchMode(tm) {
    if (!originalSetMode || !tm) return;
    var labels = null;
    if (tm.l && typeof tm.l === 'object') {
      labels = {};
      LABEL_KEYS.forEach(function (k) {
        if (typeof tm.l[k] === 'string') labels[k] = tm.l[k].slice(0, 10);
      });
    }
    originalSetMode.call(G.touch, !!tm.c, labels, { dpad: !!tm.d });
  }

  // ------------------------------------------------------------------
  // buttons: guest -> host
  // ------------------------------------------------------------------
  G.input.onLocalChange = function (action, down) {
    if (guestLive()) sendJson({ t: 'i', a: action, d: down ? 1 : 0 });
  };

  // Guest, just (re)connected: say what this browser can do, and which buttons are held right now.
  function resendHeldButtons() {
    haveKey = false;
    skippingToKey = false;
    sendJson({ t: 'caps', zip: canZip ? 1 : 0 });
    G.input.ACTIONS.forEach(function (a) {
      if (G.input.localDown(a)) sendJson({ t: 'i', a: a, d: 1 });
    });
  }

  // ------------------------------------------------------------------
  // screen taps: guest -> host. The host replays them on its own canvas, so every
  // menu and the sandbox's building tools work exactly as if tapped there.
  // ------------------------------------------------------------------
  var canvas = document.getElementById('game');
  var tapping = {};            // guest: pointerId -> true while that finger is on the game screen
  var pendingMove = null;      // guest: newest finger position, sent once per update
  var remotePointerDown = false;

  function gamePoint(e) {
    var r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      x: Math.round((e.clientX - r.left) * G.W / r.width * 10) / 10,
      y: Math.round((e.clientY - r.top) * G.H / r.height * 10) / 10
    };
  }

  if (canvas) {
    canvas.addEventListener('pointerdown', function (e) {
      if (!guestLive()) return;
      var pt = gamePoint(e);
      if (!pt) return;
      tapping[e.pointerId] = true;
      pendingMove = null;
      sendJson({ t: 'p', k: 'd', x: pt.x, y: pt.y });
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!tapping[e.pointerId] || !guestLive()) return;
      pendingMove = gamePoint(e);
    });
    var endTap = function (e) {
      if (!tapping[e.pointerId]) return;
      delete tapping[e.pointerId];
      if (!guestLive()) return;
      flushMove();
      var pt = gamePoint(e) || { x: 0, y: 0 };
      sendJson({ t: 'p', k: 'u', x: pt.x, y: pt.y });
    };
    window.addEventListener('pointerup', endTap);
    window.addEventListener('pointercancel', endTap);
  }

  function flushMove() {
    if (!pendingMove) return;
    if (guestLive()) sendJson({ t: 'p', k: 'm', x: pendingMove.x, y: pendingMove.y });
    pendingMove = null;
  }

  function injectPointer(kind, x, y) {
    if (!canvas || !(x === x) || !(y === y)) return;
    var type = kind === 'd' ? 'pointerdown' : kind === 'm' ? 'pointermove' : kind === 'u' ? 'pointerup' : null;
    if (!type) return;
    if (type === 'pointermove' && !remotePointerDown) return;
    var r = canvas.getBoundingClientRect();
    x = G.util.clamp(x, 0, G.W);
    y = G.util.clamp(y, 0, G.H);
    var init = {
      bubbles: false,          // straight to the game's own listeners, not the host's on-screen buttons
      cancelable: true,
      clientX: r.left + x * r.width / G.W,
      clientY: r.top + y * r.height / G.H,
      pointerId: REMOTE_POINTER_ID,
      pointerType: 'mouse',
      isPrimary: true,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1
    };
    var Ctor = window.PointerEvent || window.MouseEvent;
    remotePointerDown = type !== 'pointerup';
    // Screens listen for "down" and "move" on the canvas, and for "up" on the window.
    (type === 'pointerup' ? window : canvas).dispatchEvent(new Ctor(type, init));
  }

  function releaseRemotePointer() {
    if (remotePointerDown) injectPointer('u', 0, 0);
  }

  // ------------------------------------------------------------------
  // host: sending the picture
  //
  // Normal way ("changes"): look at the screen's pixels, work out what is different
  // from the last picture sent, squeeze that with the browser's built-in zip and send
  // it. A still screen costs nothing; a busy one a few KB. Each message starts with
  //   byte 0   1 = whole picture ("key"), 2 = changes since the previous message
  //   byte 1-2 message number (so the guest can tell if one went missing)
  // followed by the zipped red/green/blue bytes.
  //
  // Fallback ("png"): if either browser lacks the zip feature, send a plain PNG file
  // of the screen instead. Bigger and slower, but works everywhere.
  // ------------------------------------------------------------------
  var PIXELS = G.W * G.H;
  var KEY = 1, CHANGES = 2;
  var KEY_EVERY_MS = 5000;          // a whole picture now and then, in case anything got out of step
  var canZip = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
  var guestCanZip = false;          // host: the guest said it can unzip
  var wantKey = true;               // host: next picture must be a whole one
  var lastKeyAt = 0;
  var sendSeq = 0;
  var rgbNow = null, rgbSent = null, rgbDiff = null;   // host: reusable pixel buffers
  var grabCtx = null;               // host: small scratch canvas the pixels are read from

  function zip(bytes) {
    return new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer();
  }
  function unzip(bytes) {
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  }

  function sendPng(sock) {
    G.canvas.toBlob(function (blob) {
      encoding = false;
      if (!blob || ws !== sock || !hostLive()) return;
      sock.send(blob);
      countFrames++; countBytes += blob.size;
    }, 'image/png');
  }

  function sendChanges(sock) {
    if (!rgbNow) {
      rgbNow = new Uint8Array(PIXELS * 3);
      rgbSent = new Uint8Array(PIXELS * 3);
      rgbDiff = new Uint8Array(PIXELS * 3);
      wantKey = true;
    }
    // Read the pixels from a copy, so the game's own canvas keeps drawing at full speed.
    if (!grabCtx) {
      var grab = document.createElement('canvas');
      grab.width = G.W; grab.height = G.H;
      grabCtx = grab.getContext('2d', { willReadFrequently: true });
      grabCtx.globalCompositeOperation = 'copy';
    }
    grabCtx.drawImage(G.canvas, 0, 0);
    var rgba = grabCtx.getImageData(0, 0, G.W, G.H).data;
    var now = performance.now();
    var key = wantKey || now - lastKeyAt > KEY_EVERY_MS;
    var cur = rgbNow, old = rgbSent, diff = rgbDiff;
    var changed = 0, i, j, r, g, b;
    for (i = 0, j = 0; j < cur.length; i += 4, j += 3) {
      r = rgba[i]; g = rgba[i + 1]; b = rgba[i + 2];
      cur[j] = r; cur[j + 1] = g; cur[j + 2] = b;
      r ^= old[j]; g ^= old[j + 1]; b ^= old[j + 2];
      diff[j] = r; diff[j + 1] = g; diff[j + 2] = b;
      if (r | g | b) changed++;
    }
    // Nothing moved since the last picture: nothing to send.
    if (!key && changed === 0) { encoding = false; return; }

    // When most of the screen changed (fast scrolling), a whole picture can be smaller: try both.
    var jobs = key ? [zip(cur)] : (changed > PIXELS * 0.4 ? [zip(diff), zip(cur)] : [zip(diff)]);
    Promise.all(jobs).then(function (zipped) {
      encoding = false;
      if (ws !== sock || !hostLive()) { wantKey = true; return; }
      var whole = key || (zipped.length === 2 && zipped[1].byteLength < zipped[0].byteLength);
      var body = new Uint8Array(key ? zipped[0] : (whole ? zipped[1] : zipped[0]));
      var out = new Uint8Array(3 + body.length);
      sendSeq = (sendSeq + 1) & 0xffff;
      out[0] = whole ? KEY : CHANGES;
      out[1] = sendSeq >> 8;
      out[2] = sendSeq & 255;
      out.set(body, 3);
      sock.send(out);
      // What we just sent is now "the previous picture" on both devices.
      rgbSent = cur; rgbNow = old;
      if (whole) { wantKey = false; lastKeyAt = now; }
      countFrames++; countBytes += out.length;
    }, function (e) {
      encoding = false;
      canZip = false;              // zip broke on this device: use PNG from now on
      G.errorOnce('net zip', e);
    });
  }

  // ------------------------------------------------------------------
  // guest: pictures from the host
  // ------------------------------------------------------------------
  var screenCanvas = null, screenCtx = null, screenData = null;   // guest: the rebuilt picture
  var haveKey = false, lastSeq = -1;
  var decodeChain = Promise.resolve(), waitingToDecode = 0, skippingToKey = false;
  var lastKeyAsk = 0;

  function askForKey() {
    var now = performance.now();
    if (now - lastKeyAsk < 500) return;
    lastKeyAsk = now;
    sendJson({ t: 'key' });
  }

  function onPicture(data) {
    if (net.role !== 'guest') return;
    var head = new Uint8Array(data, 0, Math.min(3, data.byteLength));
    if (head[0] === KEY || head[0] === CHANGES) { onChanges(data, head[0], (head[1] << 8) | head[2]); return; }
    onPng(data);
  }

  function onChanges(data, kind, seq) {
    // This device can't keep up: throw away "changes" until the next whole picture.
    if (waitingToDecode > 8) { skippingToKey = true; askForKey(); }
    if (kind === KEY) skippingToKey = false;
    else if (skippingToKey) return;
    waitingToDecode++;
    decodeChain = decodeChain.then(function () {
      return unzip(new Uint8Array(data, 3));
    }).then(function (buf) {
      waitingToDecode--;
      if (net.role !== 'guest') return;
      var bytes = new Uint8Array(buf);
      if (bytes.length !== PIXELS * 3) return;
      if (!screenData) {
        screenCanvas = document.createElement('canvas');
        screenCanvas.width = G.W; screenCanvas.height = G.H;
        screenCtx = screenCanvas.getContext('2d');
        screenData = screenCtx.createImageData(G.W, G.H);
      }
      var px = screenData.data, i, j;
      if (kind === KEY) {
        for (i = 0, j = 0; j < bytes.length; i += 4, j += 3) {
          px[i] = bytes[j]; px[i + 1] = bytes[j + 1]; px[i + 2] = bytes[j + 2]; px[i + 3] = 255;
        }
        haveKey = true;
      } else {
        // "Changes" only make sense on top of the exact picture before them.
        if (!haveKey || seq !== ((lastSeq + 1) & 0xffff)) { haveKey = false; askForKey(); return; }
        for (i = 0, j = 0; j < bytes.length; i += 4, j += 3) {
          px[i] ^= bytes[j]; px[i + 1] ^= bytes[j + 1]; px[i + 2] ^= bytes[j + 2];
        }
      }
      lastSeq = seq;
      screenCtx.putImageData(screenData, 0, 0);
      if (picture && picture !== screenCanvas && picture.close) picture.close();
      picture = screenCanvas;
      shownSeq = ++arrivedSeq;
      countFrames++; countBytes += data.byteLength;
    }).catch(function (e) {
      waitingToDecode = Math.max(0, waitingToDecode - 1);
      haveKey = false;
      askForKey();
      G.errorOnce('net unzip', e);
    });
  }

  function onPng(data) {
    var seq = ++arrivedSeq;
    countFrames++; countBytes += data.byteLength || 0;
    var blob = new Blob([data], { type: 'image/png' });
    if (window.createImageBitmap) {
      createImageBitmap(blob).then(function (bmp) { showPicture(bmp, seq); }, function () { /* bad picture: skip */ });
    } else {
      // Older browsers: decode through an <img>.
      var img = new Image();
      var url = URL.createObjectURL(blob);
      img.onload = function () { URL.revokeObjectURL(url); showPicture(img, seq); };
      img.onerror = function () { URL.revokeObjectURL(url); };
      img.src = url;
    }
  }

  function showPicture(pic, seq) {
    if (seq < shownSeq || net.role !== 'guest') { if (pic.close) pic.close(); return; }
    if (picture && picture.close) picture.close();
    picture = pic;
    shownSeq = seq;
  }

  function banner(ctx, line1, line2) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(0, 96, G.W, line2 ? 44 : 30);
    G.text(ctx, line1, G.W / 2, 107, '#ffe840', { align: 'center', shadow: '#000' });
    if (line2) G.text(ctx, line2, G.W / 2, 122, '#fff', { align: 'center', shadow: '#000' });
  }

  G.scenes.register('netguest', {
    enter: function () { this.t = 0; },
    update: function (dt) {
      this.t += dt;
      flushMove();
    },
    draw: function (ctx) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, G.W, G.H);
      if (picture) ctx.drawImage(picture, 0, 0, G.W, G.H);
      var who = (net.peer || 'HOST').toUpperCase();
      var dots = '...'.slice(0, 1 + (Math.floor((this.t || 0) * 2) % 3));
      if (net.state === 'retrying') banner(ctx, 'WAITING FOR ' + who + dots, 'TRYING TO GET BACK IN');
      else if (net.hostHidden) banner(ctx, who + ' STEPPED AWAY', 'BACK IN A MOMENT' + dots);
      else if (!picture) banner(ctx, 'JOINING ' + who + dots);
    }
  });

  // ------------------------------------------------------------------
  // host: tell the guest when this game goes to the background, and keep the screen awake
  // ------------------------------------------------------------------
  document.addEventListener('visibilitychange', function () {
    if (hostLive()) sendJson({ t: 'vis', hidden: !!document.hidden });
    if (!document.hidden && want) keepAwake();
  });

  function keepAwake() {
    if (!navigator.wakeLock || document.hidden) return;
    try {
      navigator.wakeLock.request('screen').then(function (lock) {
        if (!want) { lock.release(); return; }
        wakeLock = lock;
      }, function () { /* not allowed right now */ });
    } catch (e) { /* not supported */ }
  }

  function allowSleep() {
    if (wakeLock) { try { wakeLock.release(); } catch (e) { /* already released */ } }
    wakeLock = null;
  }

  // ------------------------------------------------------------------
  // once a second: numbers for the connection panel, and the guest's delay check
  // ------------------------------------------------------------------
  setInterval(function () {
    if (net.state === 'off') return;
    net.stats.fps = countFrames;
    net.stats.kbps = Math.round(countBytes * 8 / 1000);
    countFrames = 0; countBytes = 0;
    if (guestLive()) sendJson({ t: 'ping', ts: performance.now(), rtt: lastRtt });
    G.events.emit('netStats', net.stats);
  }, 1000);
})();
