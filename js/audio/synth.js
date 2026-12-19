/*
 * synth.js  (TASK F owns this file)
 * ---------------------------------
 * The chiptune engine. Voices: 2 pulse (12.5 / 25 / 50 % duty), 1 triangle, 1 drum channel.
 *
 * Songs are written as text (see music.js):   'C4 8, E4 8, G4 4, R 4'
 *   note name + octave (C4, F#5, Bb3)  or  R = rest  or  K S H = kick snare hat (drum tracks)
 *   length = 1 whole, 2 half, 4 quarter, 8 eighth, 16 sixteenth; add a '.' for dotted (4.)
 *   a note with no length repeats the previous length.
 *
 * Public bits other files use:
 *   G.synth.addSong(name, { bpm, loop, tracks: [ { wave, duty, vol, gate, notes } ] })
 *   G.synth.addSfx(name, function (bus, t) { ... })      // plays a sound effect at time t
 *   G.synth.addJingle(name, function (bus, t) { ... })   // same, but stops the music first
 *   G.synth.tone(...) and G.synth.noise(...)             // building blocks for effects
 */
(function () {
  'use strict';

  var LOOKAHEAD = 1.1;      // seconds scheduled ahead (generous: background tabs throttle timers to ~1s)
  var TICK_MS = 50;         // how often the scheduler wakes up

  var songs = {};           // name -> parsed song
  var sfxFns = {};          // name -> function(bus, t)
  var jingleFns = {};       // name -> function(bus, t)  (or a song with loop:false)

  var current = null;       // the thing playing now: { bus, timer, ... }
  var pulseWaves = {};      // duty -> PeriodicWave (made on first use)
  var noiseBuffer = null;

  // ---------------------------------------------------------------- notation

  var SEMITONE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  function noteFreq(name) {
    var m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
    if (!m) return null;
    var semis = SEMITONE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) + 1) * 12;
    return 440 * Math.pow(2, (semis - 69) / 12);     // MIDI 69 = A4 = 440 Hz
  }

  // Turn 'C4 8, E4 8, R 4' into [{ freq, drum, q }]  (q = length in quarter notes)
  function parseNotes(text, label) {
    var events = [], lastLen = '4', bad = false;
    String(text).split(',').forEach(function (tok) {
      var parts = tok.trim().split(/\s+/);
      if (!parts[0]) return;
      var len = parts[1] || lastLen;
      var m = /^(\d+)(\.?)$/.exec(len);
      if (!m) { bad = true; return; }
      lastLen = len;
      var q = 4 / parseInt(m[1], 10) * (m[2] ? 1.5 : 1);
      var name = parts[0], ev = { q: q, freq: 0, drum: null };
      if (name === 'K' || name === 'S' || name === 'H') ev.drum = name;
      else if (name !== 'R') {
        ev.freq = noteFreq(name);
        if (!ev.freq) { bad = true; return; }
      }
      events.push(ev);
    });
    if (bad) G.warnOnce('synth-bad-' + label, 'Bad note in song "' + label + '"');
    return events;
  }

  function addSong(name, def) {
    var tracks = def.tracks.map(function (t) {
      var events = parseNotes(t.notes, name);
      var total = 0;
      events.forEach(function (e) { total += e.q; });
      return { wave: t.wave || 'pulse', duty: t.duty || 0.5, vol: t.vol == null ? 0.2 : t.vol,
               gate: t.gate || 0.85, events: events, quarters: total };
    });
    var song = { bpm: def.bpm, loop: def.loop !== false, tracks: tracks };
    if (song.loop) songs[name] = song; else jingleFns[name] = song;
  }

  // ---------------------------------------------------------------- sound building blocks

  function pulseWave(duty) {
    var ac = G.audio.ctx;
    if (!pulseWaves[duty]) {
      var N = 32, real = new Float32Array(N), imag = new Float32Array(N);
      for (var n = 1; n < N; n++) {          // Fourier series of a pulse wave
        real[n] = 2 / (n * Math.PI) * Math.sin(2 * Math.PI * n * duty);
        imag[n] = 2 / (n * Math.PI) * (1 - Math.cos(2 * Math.PI * n * duty));
      }
      pulseWaves[duty] = ac.createPeriodicWave(real, imag);
    }
    return pulseWaves[duty];
  }

  function getNoise() {
    var ac = G.audio.ctx;
    if (!noiseBuffer) {
      noiseBuffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      var d = noiseBuffer.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  function setWave(osc, wave, duty) {
    if (wave === 'tri') osc.type = 'triangle';
    else if (wave === 'sine') osc.type = 'sine';
    else if (wave === 'saw') osc.type = 'sawtooth';
    else osc.setPeriodicWave(pulseWave(duty || 0.5));
  }

  /* One tonal beep. o = { wave:'pulse'|'tri'|'sine'|'saw', duty, f0, f1 (slide to), t (start),
     dur, vol, hold (0-1: how long the volume stays before fading), vib: [hz, depth 0-1] } */
  function tone(bus, o) {
    var ac = G.audio.ctx; if (!ac) return;
    var t = o.t, end = t + o.dur, vol = o.vol == null ? 0.2 : o.vol;
    var osc = ac.createOscillator(), g = ac.createGain();
    setWave(osc, o.wave, o.duty);
    osc.frequency.setValueAtTime(o.f0, t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, end);
    if (o.vib) {
      var lfo = ac.createOscillator(), lg = ac.createGain();
      lfo.frequency.value = o.vib[0];
      lg.gain.value = o.f0 * o.vib[1];
      lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(t); lfo.stop(end + 0.02);
    }
    var holdEnd = t + o.dur * (o.hold == null ? 0.5 : o.hold);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.setValueAtTime(vol, holdEnd);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(g); g.connect(bus);
    osc.start(t); osc.stop(end + 0.02);
  }

  /* A burst of noise through a filter. o = { type:'lowpass'|'highpass'|'bandpass', f0, f1, t, dur, vol } */
  function noise(bus, o) {
    var ac = G.audio.ctx; if (!ac) return;
    var t = o.t, end = t + o.dur;
    var src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = getNoise(); src.loop = true;
    f.type = o.type || 'lowpass';
    f.frequency.setValueAtTime(o.f0, t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, end);
    g.gain.setValueAtTime(o.vol == null ? 0.2 : o.vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    src.connect(f); f.connect(g); g.connect(bus);
    src.start(t, Math.random()); src.stop(end + 0.02);
  }

  // ---------------------------------------------------------------- the sequencer

  function playNote(bus, track, ev, t, secPerQ, vol) {
    var dur = ev.q * secPerQ;
    if (ev.drum) { playDrum(bus, ev.drum, t, vol); return; }
    if (!ev.freq) return;
    var sound = Math.max(0.03, dur * track.gate);
    tone(bus, { wave: track.wave, duty: track.duty, f0: ev.freq, t: t, dur: sound, vol: vol,
                hold: track.wave === 'tri' ? 0.95 : 0.35 });
  }

  function playDrum(bus, kind, t, vol) {
    var v = vol * 3;
    if (kind === 'K') {
      tone(bus, { wave: 'sine', f0: 170, f1: 45, t: t, dur: 0.13, vol: v * 0.9, hold: 0.1 });
    } else if (kind === 'S') {
      noise(bus, { type: 'bandpass', f0: 2200, t: t, dur: 0.13, vol: v * 0.8 });
      tone(bus, { wave: 'tri', f0: 220, f1: 140, t: t, dur: 0.07, vol: v * 0.3, hold: 0.1 });
    } else {
      noise(bus, { type: 'highpass', f0: 7500, t: t, dur: 0.045, vol: v * 0.45 });
    }
  }

  function stopCurrent() {
    if (!current) return;
    var ac = G.audio.ctx;
    if (current.timer) clearInterval(current.timer);
    var bus = current.bus;
    current = null;
    if (ac && bus) {      // fade out quickly, then cut every note still scheduled
      try { bus.gain.cancelScheduledValues(ac.currentTime); bus.gain.setValueAtTime(bus.gain.value, ac.currentTime);
            bus.gain.linearRampToValueAtTime(0, ac.currentTime + 0.03); } catch (e) { /* ignore */ }
      setTimeout(function () { try { bus.disconnect(); } catch (e) { /* ignore */ } }, 80);
    }
  }

  function newBus(dest) {
    var g = G.audio.ctx.createGain();
    g.connect(dest);
    return g;
  }

  function startSong(song, dest) {
    var ac = G.audio.ctx;
    stopCurrent();
    var me = { bus: newBus(dest), timer: null };
    current = me;
    var secPerQ = 60 / song.bpm;
    var start = ac.currentTime + 0.06;
    var cursors = song.tracks.map(function () { return { i: 0, t: start, done: false }; });

    function tick() {
      if (current !== me) return;
      var horizon = ac.currentTime + LOOKAHEAD, allDone = true;
      song.tracks.forEach(function (track, n) {
        var c = cursors[n];
        if (!track.events.length) return;
        while (!c.done && c.t < horizon) {
          var ev = track.events[c.i];
          playNote(me.bus, track, ev, c.t, secPerQ, track.vol);
          c.t += ev.q * secPerQ;
          c.i++;
          if (c.i >= track.events.length) { c.i = 0; if (!song.loop) c.done = true; }
        }
        if (!c.done) allDone = false;
      });
      if (allDone) {            // one-shot song: let the last notes ring out, then tidy up
        clearInterval(me.timer); me.timer = null;
        var lastEnd = Math.max.apply(null, cursors.map(function (c) { return c.t; }));
        setTimeout(function () { if (current === me) stopCurrent(); }, Math.max(0, (lastEnd - ac.currentTime) * 1000) + 100);
      }
    }
    me.timer = setInterval(tick, TICK_MS);
    tick();
  }

  // ---------------------------------------------------------------- the front door

  function playMusic(name) {
    var song = songs[name];
    if (!song) { stopCurrent(); return; }        // unknown name: silence
    startSong(song, G.audio.musicBus);
  }

  function jingle(name) {
    var j = jingleFns[name];
    if (!j) return;
    if (typeof j === 'function') {
      stopCurrent();
      var bus = newBus(G.audio.musicBus);
      current = { bus: bus, timer: null };
      j(bus, G.audio.ctx.currentTime + 0.05);
      var me = current;
      setTimeout(function () { if (current === me) stopCurrent(); }, 6000);
    } else {
      startSong(j, G.audio.musicBus);
    }
  }

  function sfx(name) {
    var fn = sfxFns[name];
    if (!fn || !G.audio.ctx) return;
    var bus = newBus(G.audio.sfxBus);
    fn(bus, G.audio.ctx.currentTime + 0.005);
    setTimeout(function () { try { bus.disconnect(); } catch (e) { /* ignore */ } }, 3000);
  }

  G.synth = {
    songs: songs, sfxFns: sfxFns, jingleFns: jingleFns,
    parseNotes: parseNotes, noteFreq: noteFreq,
    addSong: addSong,
    addSfx: function (name, fn) { sfxFns[name] = fn; },
    addJingle: function (name, fn) { jingleFns[name] = fn; },
    tone: tone, noise: noise
  };

  G.audio.install({
    playMusic: playMusic,
    stopMusic: stopCurrent,
    sfx: sfx,
    jingle: jingle
  });
})();
