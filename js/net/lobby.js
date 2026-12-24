/*
 * lobby.js  (PLAY TOGETHER - connection screen)
 * ---------------------------------------------
 * The round "2P" button and the panel it opens: HOST A GAME / JOIN A GAME, with a
 * player name, room name and password. Plain HTML on top of the game (see index.html)
 * so tablet keyboards work. All the real work is done by js/net/net.js.
 */
(function () {
  'use strict';

  var net = G.net;
  var panel = document.getElementById('net');
  var button = document.getElementById('netbtn');
  var toast = document.getElementById('nettoast');
  if (!net || !panel || !button) return;

  var el = {};
  ['home', 'form', 'live'].forEach(function (v) { el[v] = panel.querySelector('[data-view="' + v + '"]'); });
  ['quick', 'msg', 'formtitle', 'name', 'room', 'pass', 'go', 'status', 'detail', 'path', 'numbers', 'leave'].forEach(function (id) {
    el[id] = document.getElementById('net-' + id);
  });

  var open = false;
  var view = 'home';
  var formRole = 'guest';
  var busy = false;            // waiting to hear back after pressing a connect button

  var ERRORS = {
    missing: 'FILL IN ALL THREE BOXES.',
    taken: 'THAT ROOM NAME IS ALREADY IN USE. PICK ANOTHER ONE.',
    full: 'THE SERVER IS FULL RIGHT NOW. TRY AGAIN LATER.',
    slow: 'TOO MANY WRONG TRIES. WAIT A MINUTE.',
    noroom: 'NO ROOM WITH THAT NAME. THE HOST HAS TO START FIRST.',
    badpass: 'WRONG PASSWORD.',
    nonet: 'CAN\'T REACH THE GAME SERVER FROM HERE.',
    lost: 'THE CONNECTION WAS LOST.'
  };

  // Which way the game is travelling (see G.net.path).
  var PATHS = {
    direct: 'DIRECT (WIFI)',
    server: 'VIA SERVER',
    linking: 'LINKING THE TWO DEVICES...',
    failed: 'COULD NOT LINK DIRECTLY - PLAY FROM THE HOME ADDRESS'
  };

  function pathText() {
    var text = PATHS[net.path] || '';
    var blocked = net.permission === 'prompt' || net.permission === 'denied';
    if (net.path === 'linking' && blocked) text += ' IF YOU ARE ASKED ABOUT DEVICES ON YOUR NETWORK, TAP ALLOW.';
    if (net.path === 'failed' && blocked) {
      text += '. OR LET THIS SITE USE YOUR LOCAL NETWORK: TAP THE ICON LEFT OF THE ADDRESS, THEN PERMISSIONS.';
    }
    return text;
  }

  function show(which) {
    view = which;
    ['home', 'form', 'live'].forEach(function (v) { el[v].hidden = v !== which; });
  }

  function setMsg(text) { el.msg.textContent = text || ''; }

  function showHome() {
    var s = net.saved();
    if (s) {
      el.quick.hidden = false;
      el.quick.textContent = (s.role === 'host' ? 'HOST ' : 'JOIN ') + '"' + s.room.toUpperCase() + '"' +
        (s.name ? ' AS ' + s.name.toUpperCase() : '');
    } else {
      el.quick.hidden = true;
    }
    show('home');
    if (!net.available) setMsg('OPEN THE GAME FROM ITS WEB ADDRESS TO PLAY TOGETHER.');
  }

  function showForm(role) {
    formRole = role;
    var s = net.saved() || {};
    el.formtitle.textContent = role === 'host' ? 'HOST A GAME' : 'JOIN A GAME';
    el.go.textContent = role === 'host' ? 'START HOSTING' : 'JOIN';
    if (!el.name.value) el.name.value = s.name || '';
    if (!el.room.value) el.room.value = s.room || '';
    if (!el.pass.value) el.pass.value = s.pass || '';
    show('form');
  }

  function showLive() {
    var peer = (net.peer || '').toUpperCase();
    var room = (net.room || '').toUpperCase();
    var status = '', detail = '';
    if (net.state === 'connecting') {
      if (net.waitingForRoom) {
        status = 'WAITING FOR THE HOST...';
        detail = 'ROOM "' + room + '" IS NOT OPEN YET. YOU WILL JOIN AS SOON AS IT IS.';
      } else {
        status = 'CONNECTING...';
      }
    } else if (net.state === 'waiting') {
      status = 'ROOM "' + room + '" IS OPEN';
      detail = 'WAITING FOR PLAYER 2. ON THE OTHER DEVICE: TAP 2P, THEN JOIN A GAME, AND USE THE SAME ROOM NAME AND PASSWORD.';
    } else if (net.state === 'live') {
      status = net.role === 'host' ? (peer + ' IS PLAYING WITH YOU!') : ('YOU ARE PLAYING WITH ' + peer + '!');
      detail = net.role === 'host'
        ? 'YOUR DEVICE RUNS THE GAME. KEEP THIS SCREEN ON.'
        : 'ROOM "' + room + '"';
    } else if (net.state === 'retrying') {
      status = 'CONNECTION LOST';
      detail = 'TRYING TO GET BACK IN...';
    }
    el.status.textContent = status;
    el.detail.textContent = detail;
    el.path.textContent = pathText();
    el.path.className = net.path || '';
    el.leave.textContent = net.role === 'host' || (net.state !== 'live' && formRole === 'host') ? 'STOP HOSTING' : 'LEAVE';
    updateNumbers();
    show('live');
  }

  function updateNumbers() {
    if (net.state !== 'live') { el.numbers.textContent = ''; return; }
    var s = net.stats;
    el.numbers.textContent = s.fps + ' PICTURES/S   ' + s.kbps + ' KBPS' + (s.ping ? '   DELAY ' + s.ping + ' MS' : '');
  }

  function openPanel() {
    open = true;
    panel.hidden = false;
    setMsg('');
    if (net.state === 'off') showHome(); else showLive();
  }

  function closePanel() {
    open = false;
    panel.hidden = true;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  function start(role, name, room, pass) {
    if (G.audio && G.audio.unlock) G.audio.unlock();   // this tap is what lets a tablet play sound
    name = String(name || '').trim();
    room = String(room || '').trim();
    pass = String(pass || '').trim();
    if (!name || !room || !pass) { setMsg(ERRORS.missing); return; }
    formRole = role;
    busy = true;
    setMsg('');
    net.connect({ role: role, name: name, room: room, pass: pass });
  }

  function flash(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(flash.timer);
    flash.timer = setTimeout(function () { toast.hidden = true; }, 3500);
  }

  // ---- buttons ----
  button.addEventListener('click', function () {
    if (open) closePanel(); else openPanel();
  });

  panel.addEventListener('click', function (e) {
    var target = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!target) return;
    switch (target.getAttribute('data-act')) {
      case 'quick': {
        var s = net.saved();
        if (s) start(s.role, s.name, s.room, s.pass);
        break;
      }
      case 'host': setMsg(''); showForm('host'); break;
      case 'join': setMsg(''); showForm('guest'); break;
      case 'go': start(formRole, el.name.value, el.room.value, el.pass.value); break;
      case 'back': setMsg(''); showHome(); break;
      case 'leave': busy = false; net.leave(); setMsg(''); showHome(); break;
      case 'close': closePanel(); break;
    }
  });

  // While the panel is open, keys are for typing: keep them away from the game.
  function onKey(e) {
    if (!open) return;
    e.stopImmediatePropagation();
    if (e.type !== 'keydown') return;
    if (e.key === 'Escape') { closePanel(); }
    else if (e.key === 'Enter' && view === 'form') { e.preventDefault(); start(formRole, el.name.value, el.room.value, el.pass.value); }
  }
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKey, true);

  // ---- follow what net.js is doing ----
  var lastState = 'off', lastPeer = null, lastPath = null;

  G.events.on('netChanged', function () {
    button.className = net.state === 'off' ? '' : net.state;

    // little pop-up messages over the game
    if (net.state === 'live' && lastState !== 'live') {
      flash(net.role === 'host' ? (net.peer || 'PLAYER 2').toUpperCase() + ' JOINED!' : 'JOINED ' + (net.peer || 'THE GAME').toUpperCase() + '!');
    } else if (net.state === 'waiting' && lastState === 'live') {
      flash((lastPeer || 'PLAYER 2').toUpperCase() + ' LEFT');
    } else if (net.state === 'retrying' && lastState !== 'retrying') {
      flash('CONNECTION LOST - TRYING AGAIN');
    } else if (net.state === 'off' && lastState !== 'off' && net.error && !open) {
      flash(ERRORS[net.error] || 'PLAY TOGETHER STOPPED');
    } else if (net.path === 'failed' && lastPath !== 'failed') {
      flash(PATHS.failed);
    }

    if (open) {
      if (net.state === 'off') {
        if (busy || view === 'live') {
          if (view === 'live') { if (net.saved() && !busy) showHome(); else showForm(formRole); }
          setMsg(net.error ? (ERRORS[net.error] || 'SOMETHING WENT WRONG. TRY AGAIN.') : '');
        }
        busy = false;
      } else {
        showLive();
        // The joining player goes straight into the game.
        if (busy && net.state === 'live' && net.role === 'guest') closePanel();
        if (net.state === 'live' || net.state === 'waiting') busy = false;
      }
    } else if (net.state === 'off') {
      busy = false;
    }

    lastState = net.state;
    lastPath = net.path;
    lastPeer = net.peer || lastPeer;
  });

  G.events.on('netStats', function () { if (open && view === 'live') updateNumbers(); });
})();
