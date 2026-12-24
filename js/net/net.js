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
 *   G.net.path      how the game travels while 'live':
 *                     'direct'   straight from tablet to tablet over the wifi
 *                     'server'   through the game server (home addresses only)
 *                     'linking'  public address: the direct link is still being made
 *                     'failed'   public address: it could not be made (it keeps trying)
 *   G.net.stats     { fps, kbps, ping, skipped }
 *   G.net.saved()   the details used last time on this device, or null
 *   G.events 'netChanged' fires whenever any of the above changes, 'netStats' once a second.
 *
 * Two roads between the players:
 *   - The ROOM on the server (server.js, /ws). It matches the two players and passes messages along.
 *   - The DIRECT LINK (js/net/direct.js). As soon as both are in the room the host tries to make
 *     one. Once it works everything below goes over it and the room goes quiet, but stays open so
 *     the link can be made again if it breaks. Losing the room does not end a game that has a link.
 * Until there is a link, a game opened from a HOME address runs through the room. On a PUBLIC
 * address it waits for the link instead: pictures never go through a hosted server, because that
 * is what could cost money.
 *
 * Messages about the link itself (always JSON, through the room; the server just passes them on):
 *   dl-offer, dl-answer, dl-ice   see js/net/direct.js
 *   { t:'dl-new', zip, rtc, again }  guest: I'm in the room without a link, please make one
 *   { t:'dl-who' }                host: I'm (back) in the room without a link, please say dl-new
 *   { t:'dl-cant' }               host: one of our browsers can't do direct links
 *   { t:'dl-bye', id }            this link stopped working, or never worked
 *   { t:'dl-gone' }               leaving on purpose (also sent over the link)
 *
 * Messages between the two players (JSON unless noted):
 *   host -> guest   (binary) one PNG picture of the screen
 *                   { t:'hello', name, music, tm, hidden }   sent when the guest arrives
 *                   { t:'a', m, n }      sound: G.audio[m](n)
 *                   { t:'v', text, g }   Verity speaks
 *                   { t:'tm', c, l, d }  on-screen button layout changed
 *                   { t:'vis', hidden }  host's game went to the background / came back
 *                   { t:'pong', ts }
 *   guest -> host   { t:'caps', zip }    what this browser can do
 *                   { t:'held', a, p }   everything held right now: list of buttons, finger on screen (1/0)
 *                   { t:'i', a, d }      button a went down (1) or up (0)
 *                   { t:'p', k, x, y }   screen tap: k = 'd' down, 'm' move, 'u' up; x,y in game pixels
 *                   { t:'ping', ts, rtt }
 */
(function () {
  'use strict';

  var SAVE_KEY = 'soinmoin.net';
  var RETRY_MS = 2000;            // how often to try again after losing the connection
  var GIVE_UP_MS = 90000;         // ...and for how long
  var QUIET_RETRY_MS = 5000;      // the same, when only the room is lost and the direct link still works
  var MAX_SEND_BACKLOG = 200000;  // bytes waiting to leave this device before pictures get skipped
  var MAX_LINK_BACKLOG = 60000;   // ...the same for the direct link, where all of the waiting happens here
  var LINK_SILENT_SECS = 6;       // nothing heard over the direct link for this long: it is broken
  var LINK_DOUBT_SECS = 2;        // ...or this long, when the server has just said the other side is gone
  var LINK_SHORT_MS = 30000;      // a link that breaks sooner than this counts as a failed try
  var HOME_TRIES = 3;             // home address: failed tries before staying with the server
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

  // Is this page being served from inside the house? Only then may pictures go through the server.
  var atHome = /^(localhost|\[::1\]|127(\.\d+){3}|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2}|.+\.local)$/i
    .test(location.hostname);

  var inRoom = false;             // the server has let us in (and the connection is still there)
  var peerInRoom = false;         // host: the guest is in the room too
  var nextPeer = '';              // host: name of whoever just came into the room while a link is open
  var link = null;                // the direct link: being made, or in use (link.open)
  var linkMissed = false;         // the last try to make one failed
  var linkTries = 0;              // failed tries in a row
  var linkOpenedAt = 0;
  var linkQuiet = 0;              // seconds since anything arrived over the link
  var relinkTimer = null;
  var guestCanLink = false;       // host: the guest's browser can make direct links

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
    permission: '',              // public address: may this site reach the home network? 'granted', 'prompt', 'denied', '' = no such rule

    get path() {
      if (net.state !== 'live') return null;
      if (linkOpen()) return 'direct';
      if (atHome) return 'server';
      return linkMissed ? 'failed' : 'linking';
    },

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
      var wanted = want;
      setTimeout(function () {                  // a moment to get "CONNECTING..." onto the screen
        if (want !== wanted) return;            // changed their mind already
        G.directLink.warmUp();
        open();
      }, 50);
    },

    leave: function () {
      if (linkOpen()) link.sendText(JSON.stringify({ t: 'dl-gone' }));
      tellRoom({ t: 'dl-gone' });
      tellRoom({ t: 'leave' });
      teardown(true);
      net.error = '';
      setState('off');
    },

    // Called by the main loop after every drawn frame; `steps` = game updates since the last one.
    frameDrawn: function (steps) {
      if (!steps || !hostLive()) return;
      var to = road();
      var behind = to === ws ? ws.bufferedAmount > MAX_SEND_BACKLOG : to.waiting() > MAX_LINK_BACKLOG;
      if (encoding || behind) { net.stats.skipped++; return; }
      encoding = true;
      try {
        if (canZip && guestCanZip) sendChanges(to);
        else sendPng(to);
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

  function linkOpen() { return !!(link && link.open); }

  // What the game travels over right now: the direct link, else (at home) the room, else nothing.
  function road() {
    if (linkOpen()) return link;
    return atHome && inRoom && ws && ws.readyState === 1 ? ws : null;
  }

  function hostLive() { return net.role === 'host' && net.state === 'live' && !!road(); }
  function guestLive() { return net.role === 'guest' && net.state === 'live' && !!road(); }

  function changed() { G.events.emit('netChanged', net); }

  function setState(state) {
    net.state = state;
    changed();
  }

  // To the other player, by whichever road is in use.
  function sendJson(obj) {
    var to = road();
    if (!to) return;
    if (to === ws) ws.send(JSON.stringify(obj));
    else to.sendText(JSON.stringify(obj));
  }

  function sendPictureOver(to, bytes) {
    if (to === ws) ws.send(bytes);
    else to.sendPicture(bytes);
  }

  // To the server, or through it to the other player: only for getting into the room and
  // for messages about the direct link.
  function tellRoom(obj) {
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
    sock.onopen = function () { if (ws === sock && want) tellRoom(roomRequest()); };
    sock.onmessage = function (ev) {
      if (ws !== sock) return;
      if (typeof ev.data === 'string') G.util.safe('net message', onText, null, [ev.data, false]);
      else if (!linkOpen()) onPicture(ev.data);     // with a link open this is a leftover: skip it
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
    inRoom = peerInRoom = false;
    if (linkOpen()) { doubtLink(); scheduleRetry(); return; }  // only the room is gone: the game carries on
    closeLink();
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
    inRoom = false;
    clearTimeout(retryTimer);
    if (linkOpen()) {
      // Still playing over the direct link: get back into the room quietly, however long it takes.
      retryTimer = setTimeout(knock, QUIET_RETRY_MS);
      return;
    }
    if (!retrySince) retrySince = Date.now();
    if (Date.now() - retrySince > GIVE_UP_MS) { stop(everJoined ? 'lost' : 'noroom'); return; }
    var state = everJoined ? 'retrying' : 'connecting';
    if (net.state !== state || net.waitingForRoom !== !everJoined) {
      net.waitingForRoom = !everJoined;
      setState(state);
    }
    retryTimer = setTimeout(knock, RETRY_MS);
  }

  function knock() {
    if (!want || inRoom) return;
    if (ws && ws.readyState === 1) tellRoom(roomRequest());
    else if (!ws) open();
    else scheduleRetry();             // still connecting: look again shortly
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
    closeLink();
    inRoom = peerInRoom = guestCanLink = linkMissed = false;
    linkTries = 0;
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
  // the direct link (js/net/direct.js): when to make one, and what to do when it breaks
  // ------------------------------------------------------------------
  function closeLink() {
    clearTimeout(relinkTimer);
    var old = link;
    link = null;
    if (old) old.close();
  }

  // The room says the other side has gone, but the link still looks open. Either they only lost
  // the room, or they are really gone and the link has not noticed yet. A working link hears
  // something every second, so give it a moment instead of the usual wait.
  function doubtLink() { linkQuiet = Math.max(linkQuiet, LINK_SILENT_SECS - LINK_DOUBT_SECS); }

  function newLink(id, first) {
    closeLink();
    var mine = link = G.directLink.make({
      id: id,
      first: first,
      signal: tellRoom,
      onOpen: function () { if (link === mine) onLinkOpen(); },
      onEnd: function (wasOpen) { if (link === mine) onLinkEnd(wasOpen, true); },
      onText: function (text) {
        if (link !== mine) return;
        linkQuiet = 0;
        G.util.safe('net message', onText, null, [text, true]);
      },
      onPicture: function (data) {
        if (link !== mine) return;
        linkQuiet = 0;
        onPicture(data);
      }
    });
  }

  // Host: try to make a link with the guest who is in the room.
  function startLink() {
    clearTimeout(relinkTimer);
    if (net.role !== 'host' || !inRoom || !peerInRoom || linkOpen()) return;
    if (!G.directLink.supported || !guestCanLink) {
      linkMissed = true;
      tellRoom({ t: 'dl-cant' });
    } else {
      newLink(Math.random().toString(36).slice(2, 12), true);
    }
    changed();
  }

  function startLinkSoon(wasOpen) {
    if (atHome && linkTries >= HOME_TRIES) return;    // the server does the job: leave it at that
    clearTimeout(relinkTimer);
    relinkTimer = setTimeout(startLink, wasOpen ? 1000 : (atHome ? 15000 : 5000));
  }

  // Guest: ask the host for a link. again = we had one and it broke.
  function askForLink(again) {
    tellRoom({ t: 'dl-new', zip: canZip ? 1 : 0, rtc: G.directLink.supported ? 1 : 0, again: again ? 1 : 0 });
  }

  // Both sides now switch over to the link. Anything still on its way through the room is
  // ignored from here on, so each side says afresh how things stand.
  function onLinkOpen() {
    linkMissed = false;
    linkOpenedAt = performance.now();
    linkQuiet = 0;
    if (net.role === 'host') { wantKey = true; sendHello(); }
    else sayHowThingsStand();
    changed();
  }

  // The link broke (wasOpen), or could not be made. tell = the other side may not know yet.
  function onLinkEnd(wasOpen, tell) {
    var old = link;
    closeLink();
    if (tell && old) tellRoom({ t: 'dl-bye', id: old.id });
    if (wasOpen && performance.now() - linkOpenedAt > LINK_SHORT_MS) linkTries = 0; else linkTries++;
    if (!wasOpen) linkMissed = true;

    if (wasOpen) {
      if (!inRoom) {                      // no link and no room: now the connection really is lost
        G.input.remoteClear();
        releaseRemotePointer();
        retrySince = 0;
        scheduleRetry();
        return;
      }
      if (net.role === 'host' && !peerInRoom) { guestLeft(); return; }
      // At home the game carries on through the server while a new link is made.
      if (net.role === 'host') {
        if (!atHome) { G.input.remoteClear(); releaseRemotePointer(); }
        wantKey = true;
        sendHello();
      } else {
        askForLink(true);
        sayHowThingsStand();
      }
    }
    changed();
    if (net.role === 'host') startLinkSoon(wasOpen);
  }

  // Host: a guest came into the room.
  function guestArrived(name) {
    net.peer = name;
    linkMissed = false;
    linkTries = 0;
    guestCanZip = false;        // until the new guest tells us otherwise
    wantKey = true;
    G.input.remoteClear();
    releaseRemotePointer();
    setState('live');
    sendHello();
    if (G.audio && G.audio.sfx) G.audio.sfx('powerup');
  }

  // Host: the guest is gone, by every road.
  function guestLeft() {
    closeLink();
    net.peer = null;
    G.input.remoteClear();
    releaseRemotePointer();
    setState('waiting');
  }

  // Newer browsers only let a public website reach other devices on the home network if the
  // player allows it. When that changes, try again straight away.
  function watchPermission(names) {
    if (atHome || !names.length || !navigator.permissions || !navigator.permissions.query) return;
    var tryNext = function () { watchPermission(names.slice(1)); };
    try {
      navigator.permissions.query({ name: names[0] }).then(function (status) {
        var note = function () { net.permission = status.state; changed(); };
        status.onchange = function () {
          note();
          if (status.state !== 'granted' || net.state !== 'live' || linkOpen()) return;
          if (net.role === 'host') startLink(); else askForLink(false);
        };
        note();
      }, tryNext);              // this browser calls it something else, or has no such rule
    } catch (e) { tryNext(); }
  }
  watchPermission(['local-network-access', 'local-network']);

  // Messages about the link. Returns true if msg was one of them.
  function onLinkMessage(msg) {
    var host = net.role === 'host';
    switch (msg.t) {
      case 'dl-offer':
        if (host || !G.directLink.supported) return true;
        newLink(String(msg.id), false);
        link.hear(msg);
        return true;
      case 'dl-answer': case 'dl-ice':
        if (link && msg.id === link.id) link.hear(msg);
        return true;
      case 'dl-bye':
        if (link && msg.id === link.id) onLinkEnd(link.open, false);
        return true;
      case 'dl-cant':
        if (host) return true;
        linkMissed = true;
        changed();
        return true;
      case 'dl-who':
        if (host) return true;
        closeLink();
        askForLink(false);
        return true;
      case 'dl-new':
        if (!host) return true;
        // A link we still thought was open: the guest has started afresh.
        if (linkOpen()) { closeLink(); guestArrived(nextPeer || net.peer || 'PLAYER 2'); }
        guestCanZip = !!msg.zip;
        guestCanLink = !!msg.rtc;
        wantKey = true;
        sendHello();            // they may have skipped an earlier one, thinking an old link still worked
        if (msg.again) startLinkSoon(true); else startLink();
        return true;
      case 'dl-gone':
        if (host) { peerInRoom = false; if (net.peer) guestLeft(); }
        else { closeLink(); net.hostHidden = false; retrySince = 0; scheduleRetry(); }
        return true;
    }
    return false;
  }

  // ------------------------------------------------------------------
  // messages
  // ------------------------------------------------------------------
  function onText(text, overLink) {
    var msg = JSON.parse(text);
    if (!msg || typeof msg.t !== 'string' || !want) return;
    if (onLinkMessage(msg)) return;
    if (!overLink && onServerMessage(msg)) return;

    // ---- from the other player ----
    if (!overLink && linkOpen()) return;      // left over from before the link opened
    if (net.role === 'host') fromGuest(msg);
    else if (net.role === 'guest') fromHost(msg);
  }

  // Messages from the server itself. Returns true if msg was one of them.
  function onServerMessage(msg) {
    switch (msg.t) {
      case 'ok':
        everJoined = true;
        inRoom = true;
        peerInRoom = !!msg.peer;
        retrySince = 0;
        clearTimeout(retryTimer);
        if (linkOpen()) return true;          // quietly back in the room; the game never stopped
        net.waitingForRoom = false;
        net.role = msg.role === 'host' ? 'host' : 'guest';
        net.peer = msg.peer ? String(msg.peer) : null;
        net.error = '';
        saveDetails();
        keepAwake();
        if (net.role === 'host') {
          setState(net.peer ? 'live' : 'waiting');
          if (net.peer) { sendHello(); tellRoom({ t: 'dl-who' }); }
        } else {
          if (G.scenes.currentName !== 'netguest') G.scenes.go('netguest');
          setState('live');
          askForLink(false);
          sayHowThingsStand();
        }
        return true;
      case 'err':
        // Guest and no such room: the host has not opened it (again) yet, so keep knocking.
        // The same goes for any reason while the game is still running over the direct link.
        if (linkOpen() || (msg.code === 'noroom' && want.role === 'guest')) { scheduleRetry(); return true; }
        stop(String(msg.code || 'error'));
        return true;
      case 'peer-join':
        if (net.role !== 'host') return true;
        peerInRoom = true;
        nextPeer = String(msg.name || 'PLAYER 2');
        // With a link open this is usually the same guest, quietly back in the room. If it is a
        // fresh start instead, the guest's 'dl-new' comes next.
        if (!linkOpen()) guestArrived(nextPeer);
        return true;
      case 'peer-leave':
        if (net.role !== 'host') return true;
        peerInRoom = false;
        if (linkOpen()) doubtLink(); else guestLeft();
        return true;
      case 'host-left':
        if (net.role !== 'guest') return true;
        if (linkOpen()) doubtLink(); else { closeLink(); net.hostHidden = false; }
        scheduleRetry();
        return true;
      case 'host-back':
        if (net.role !== 'guest') return true;
        inRoom = true;
        clearTimeout(retryTimer);
        if (linkOpen()) return true;          // if the host started afresh, its 'dl-who' comes next
        net.peer = String(msg.name || net.peer || 'HOST');
        retrySince = 0;
        setState('live');
        sayHowThingsStand();
        return true;
    }
    return false;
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
      case 'held':                 // everything the guest is holding down at this moment
        G.input.ACTIONS.forEach(function (a) {
          if (msg.a && msg.a.indexOf(a) >= 0) G.input.remotePress(a); else G.input.remoteRelease(a);
        });
        if (!msg.p) releaseRemotePointer();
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
        sayWhatIsHeld();        // the host may have missed a button being let go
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

  // Guest, just (re)connected or changed roads: say what this browser can do, and what is held right now.
  function sayHowThingsStand() {
    haveKey = false;
    skippingToKey = false;
    sendJson({ t: 'caps', zip: canZip ? 1 : 0 });
    sayWhatIsHeld();
  }

  function sayWhatIsHeld() {
    if (guestLive()) sendJson({ t: 'held', a: G.input.ACTIONS.filter(G.input.localDown), p: Object.keys(tapping).length ? 1 : 0 });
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

  // `to` is the road the picture was started for. If that changes while the picture is being
  // squeezed, the picture is dropped and the next one is a whole one.
  function sendPng(to) {
    G.canvas.toBlob(function (blob) {
      if (!blob) { encoding = false; return; }
      new Response(blob).arrayBuffer().then(function (bytes) {
        encoding = false;
        if (road() !== to || !hostLive()) return;
        sendPictureOver(to, bytes);
        countFrames++; countBytes += bytes.byteLength;
      }, function () { encoding = false; });
    }, 'image/png');
  }

  function sendChanges(to) {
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
      if (road() !== to || !hostLive()) { wantKey = true; return; }
      var whole = key || (zipped.length === 2 && zipped[1].byteLength < zipped[0].byteLength);
      var body = new Uint8Array(key ? zipped[0] : (whole ? zipped[1] : zipped[0]));
      var out = new Uint8Array(3 + body.length);
      sendSeq = (sendSeq + 1) & 0xffff;
      out[0] = whole ? KEY : CHANGES;
      out[1] = sendSeq >> 8;
      out[2] = sendSeq & 255;
      out.set(body, 3);
      sendPictureOver(to, out);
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
      else if (net.path === 'failed') banner(ctx, 'COULD NOT LINK DIRECTLY', 'PLAY FROM THE HOME ADDRESS');
      else if (net.path === 'linking') banner(ctx, 'LINKING TO ' + who + dots, 'IF ASKED ABOUT WIFI, TAP ALLOW');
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
    // The guest's ping and the host's answer cross a working link every second.
    if (linkOpen() && ++linkQuiet > LINK_SILENT_SECS) onLinkEnd(true, true);
    G.events.emit('netStats', net.stats);
  }, 1000);
})();
