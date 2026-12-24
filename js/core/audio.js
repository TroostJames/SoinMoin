/*
 * audio.js  (CORE)
 * ----------------
 * A safe "front door" for sound. Everyone calls these; they silently do nothing
 * until the audio task (js/audio/*.js) installs a real implementation.
 *
 *   G.audio.playMusic('overworld')   start a looping song (no restart if already playing)
 *   G.audio.stopMusic()
 *   G.audio.sfx('jump')              one-shot sound effect
 *   G.audio.jingle('died')           short non-looping tune (stops music first)
 *
 * For the audio task:
 *   G.audio.install({ playMusic(name), stopMusic(), sfx(name), jingle(name) })
 *   G.audio.ctx        the AudioContext (null until the first key press!)
 *   G.audio.musicBus   GainNode - connect music voices here
 *   G.audio.sfxBus     GainNode - connect sound-effect voices here
 *   G.audio.onUnlock(fn)  run fn once the AudioContext exists
 * Mute (M key) is handled here via the master gain.
 */
(function () {
  'use strict';

  var impl = null;
  var unlockFns = [];

  var A = G.audio = {
    ctx: null, master: null, musicBus: null, sfxBus: null,
    muted: !!G.params.mute,
    currentMusic: null,     // name of the song that should be playing

    install: function (implementation) {
      impl = implementation;
      // If a song was requested before the impl loaded, start it now.
      if (A.ctx && A.currentMusic) call('playMusic', A.currentMusic);
    },

    // Called on the first key press / click (browsers require a user gesture).
    unlock: function () {
      if (A.ctx) {
        if (A.ctx.state === 'suspended') A.ctx.resume();
        return;
      }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        A.ctx = new AC();
        A.master = A.ctx.createGain();
        A.master.gain.value = A.muted ? 0 : 0.5;
        A.master.connect(A.ctx.destination);
        A.musicBus = A.ctx.createGain(); A.musicBus.gain.value = 0.5; A.musicBus.connect(A.master);
        A.sfxBus = A.ctx.createGain(); A.sfxBus.gain.value = 1.6; A.sfxBus.connect(A.master);
      } catch (e) { G.errorOnce('audio unlock', e); A.ctx = null; return; }
      unlockFns.forEach(function (fn) { G.util.safe('audio onUnlock', fn); });
      unlockFns = [];
      if (A.currentMusic) call('playMusic', A.currentMusic);
    },

    onUnlock: function (fn) { if (A.ctx) G.util.safe('audio onUnlock', fn); else unlockFns.push(fn); },

    toggleMute: function () {
      A.muted = !A.muted;
      if (A.master) A.master.gain.value = A.muted ? 0 : 0.5;
      if (A.muted && G.verity && G.verity.stopVoice) G.verity.stopVoice();
    },

    playMusic: function (name) {
      if (A.currentMusic === name) return;
      A.currentMusic = name;
      if (A.ctx) call('playMusic', name);
    },
    stopMusic: function () {
      A.currentMusic = null;
      if (A.ctx) call('stopMusic');
    },
    sfx: function (name) { if (A.ctx) call('sfx', name); },
    jingle: function (name) {
      A.stopMusic();
      if (A.ctx) call('jingle', name);
    }
  };

  function call(method, arg) {
    if (!impl || typeof impl[method] !== 'function') return;
    G.util.safe('audio.' + method + '(' + (arg || '') + ')', impl[method], impl, [arg]);
  }
})();
