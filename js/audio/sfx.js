/*
 * sfx.js  (TASK F owns this file)
 * -------------------------------
 * Sound effects. Each one is a small function(bus, t): "play these beeps starting at time t".
 * Building blocks (from synth.js):
 *   tone(bus, { wave:'pulse'|'tri'|'sine'|'saw', duty, f0, f1, t, dur, vol, hold, vib:[hz, depth] })
 *       f0 = start pitch in Hz, f1 = slide to this pitch, hold = share of dur before fade-out
 *   noise(bus, { type:'lowpass'|'highpass'|'bandpass', f0, f1, t, dur, vol })
 * Volumes are small on purpose (0.1 - 0.25); sfxBus and master add their own.
 */
(function () {
  'use strict';
  if (!G.synth) return;

  var tone = G.synth.tone, noise = G.synth.noise, add = G.synth.addSfx;

  // a run of quick notes: freqs = Hz list, step = seconds between notes
  function run(bus, t, freqs, step, o) {
    freqs.forEach(function (f, i) {
      tone(bus, { wave: o.wave || 'pulse', duty: o.duty || 0.5, f0: f, t: t + i * step,
                  dur: o.dur || step * 1.4, vol: o.vol || 0.15, hold: o.hold == null ? 0.5 : o.hold });
    });
  }

  add('jump', function (bus, t) {
    tone(bus, { duty: 0.25, f0: 260, f1: 640, t: t, dur: 0.16, vol: 0.14, hold: 0.6 });
  });

  add('sword', function (bus, t) {
    noise(bus, { type: 'bandpass', f0: 3500, f1: 700, t: t, dur: 0.14, vol: 0.28 });
    tone(bus, { duty: 0.125, f0: 900, f1: 400, t: t, dur: 0.08, vol: 0.07, hold: 0.3 });
  });

  add('stomp', function (bus, t) {
    tone(bus, { duty: 0.5, f0: 330, f1: 90, t: t, dur: 0.12, vol: 0.18, hold: 0.4 });
    noise(bus, { type: 'lowpass', f0: 1500, f1: 300, t: t, dur: 0.07, vol: 0.18 });
  });

  add('bump', function (bus, t) {
    tone(bus, { wave: 'tri', f0: 150, f1: 70, t: t, dur: 0.1, vol: 0.3, hold: 0.5 });
    noise(bus, { type: 'lowpass', f0: 600, t: t, dur: 0.05, vol: 0.12 });
  });

  add('break', function (bus, t) {
    noise(bus, { type: 'lowpass', f0: 4000, f1: 300, t: t, dur: 0.3, vol: 0.3 });
    [0.03, 0.08, 0.14].forEach(function (d, i) {
      tone(bus, { duty: 0.125, f0: 900 - i * 220, f1: 200, t: t + d, dur: 0.07, vol: 0.08, hold: 0.2 });
    });
  });

  add('powerup_appear', function (bus, t) {
    run(bus, t, [262, 330, 392, 523, 659, 784], 0.045, { duty: 0.25, vol: 0.12, hold: 0.7 });
  });

  add('powerup', function (bus, t) {
    run(bus, t, [523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.05, { duty: 0.5, vol: 0.14, hold: 0.7 });
  });

  add('oneup', function (bus, t) {
    run(bus, t, [659, 784, 1319, 1047, 1175, 1568], 0.065, { duty: 0.25, vol: 0.16, dur: 0.12, hold: 0.75 });
  });

  add('hurt', function (bus, t) {
    tone(bus, { duty: 0.125, f0: 520, f1: 110, t: t, dur: 0.35, vol: 0.18, hold: 0.5, vib: [30, 0.03] });
    noise(bus, { type: 'bandpass', f0: 1200, t: t, dur: 0.1, vol: 0.12 });
  });

  add('hit', function (bus, t) {
    noise(bus, { type: 'bandpass', f0: 2500, f1: 800, t: t, dur: 0.1, vol: 0.25 });
    tone(bus, { duty: 0.5, f0: 700, f1: 300, t: t, dur: 0.09, vol: 0.14, hold: 0.3 });
  });

  add('cloud', function (bus, t) {          // airy puff
    noise(bus, { type: 'bandpass', f0: 500, f1: 2200, t: t, dur: 0.25, vol: 0.2 });
    tone(bus, { wave: 'tri', f0: 400, f1: 900, t: t, dur: 0.2, vol: 0.14, hold: 0.5 });
  });

  add('destroyer', function (bus, t) {
    noise(bus, { type: 'lowpass', f0: 5000, f1: 200, t: t, dur: 0.45, vol: 0.32 });
    tone(bus, { duty: 0.125, f0: 600, f1: 50, t: t, dur: 0.4, vol: 0.16, hold: 0.4, vib: [40, 0.05] });
  });

  add('clone', function (bus, t) {          // bloop-bloop
    tone(bus, { wave: 'tri', f0: 500, f1: 1000, t: t, dur: 0.08, vol: 0.25, hold: 0.7 });
    tone(bus, { wave: 'tri', f0: 1000, f1: 400, t: t + 0.08, dur: 0.12, vol: 0.25, hold: 0.6 });
  });

  add('pipe', function (bus, t) {           // down the pipe
    tone(bus, { duty: 0.5, f0: 300, f1: 80, t: t, dur: 0.35, vol: 0.15, hold: 0.8 });
    tone(bus, { wave: 'tri', f0: 150, f1: 50, t: t, dur: 0.35, vol: 0.2, hold: 0.8 });
  });

  add('boom', function (bus, t) {           // big and satisfying
    noise(bus, { type: 'lowpass', f0: 2200, f1: 50, t: t, dur: 1.2, vol: 0.55 });
    tone(bus, { wave: 'sine', f0: 110, f1: 28, t: t, dur: 1.0, vol: 0.5, hold: 0.4 });
    tone(bus, { wave: 'tri', f0: 70, f1: 30, t: t + 0.05, dur: 0.8, vol: 0.3, hold: 0.5 });
  });

  add('axe', function (bus, t) {            // swoosh then chop
    noise(bus, { type: 'bandpass', f0: 800, f1: 4000, t: t, dur: 0.15, vol: 0.2 });
    tone(bus, { wave: 'saw', f0: 1000, f1: 200, t: t, dur: 0.15, vol: 0.06, hold: 0.3 });
    noise(bus, { type: 'lowpass', f0: 1800, f1: 200, t: t + 0.15, dur: 0.25, vol: 0.4 });
    tone(bus, { wave: 'tri', f0: 160, f1: 50, t: t + 0.15, dur: 0.25, vol: 0.35, hold: 0.4 });
  });

  add('roar', function (bus, t) {           // Oh No is cross
    tone(bus, { duty: 0.125, f0: 110, f1: 55, t: t, dur: 1.0, vol: 0.2, hold: 0.7, vib: [22, 0.06] });
    tone(bus, { duty: 0.25, f0: 165, f1: 80, t: t, dur: 1.0, vol: 0.1, hold: 0.7, vib: [18, 0.08] });
    noise(bus, { type: 'bandpass', f0: 500, f1: 250, t: t, dur: 1.0, vol: 0.2 });
  });

  add('checkpoint', function (bus, t) {
    run(bus, t, [784, 1047, 1319], 0.08, { duty: 0.25, vol: 0.14, dur: 0.14, hold: 0.7 });
  });

  add('select', function (bus, t) {
    tone(bus, { duty: 0.5, f0: 660, t: t, dur: 0.05, vol: 0.12, hold: 0.8 });
  });

  add('confirm', function (bus, t) {
    run(bus, t, [660, 990], 0.06, { duty: 0.5, vol: 0.13, dur: 0.1, hold: 0.7 });
  });

  add('pause', function (bus, t) {
    run(bus, t, [660, 440], 0.07, { duty: 0.25, vol: 0.12, dur: 0.1, hold: 0.7 });
  });

  add('beep', function (bus, t) {
    tone(bus, { duty: 0.5, f0: 880, t: t, dur: 0.12, vol: 0.15, hold: 0.75 });
  });

  add('launch', function (bus, t) {
    noise(bus, { type: 'lowpass', f0: 2600, f1: 300, t: t, dur: 1.6, vol: 0.42 });
    tone(bus, { wave: 'saw', f0: 120, f1: 520, t: t, dur: 1.4, vol: 0.12, hold: 0.65 });
    tone(bus, { wave: 'tri', f0: 65, f1: 220, t: t, dur: 1.3, vol: 0.25, hold: 0.7 });
  });

  add('crash', function (bus, t) {
    tone(bus, { wave: 'saw', f0: 760, f1: 90, t: t, dur: 0.55, vol: 0.14, hold: 0.6 });
    noise(bus, { type: 'lowpass', f0: 3200, f1: 60, t: t + 0.25, dur: 1.1, vol: 0.55 });
    tone(bus, { wave: 'sine', f0: 130, f1: 26, t: t + 0.25, dur: 0.9, vol: 0.5, hold: 0.4 });
  });

  add('laser', function (bus, t) {
    tone(bus, { wave: 'saw', f0: 1600, f1: 320, t: t, dur: 0.16, vol: 0.14, hold: 0.4 });
    tone(bus, { duty: 0.125, f0: 1200, f1: 420, t: t, dur: 0.14, vol: 0.1, hold: 0.5 });
  });

  add('shieldpop', function (bus, t) {
    run(bus, t, [1047, 784, 523, 392], 0.04, { duty: 0.25, vol: 0.16, dur: 0.08, hold: 0.5 });
    noise(bus, { type: 'highpass', f0: 1800, t: t, dur: 0.14, vol: 0.2 });
  });

  add('jet', function (bus, t) {
    noise(bus, { type: 'bandpass', f0: 900, f1: 2600, t: t, dur: 0.18, vol: 0.26 });
    tone(bus, { wave: 'tri', f0: 220, f1: 580, t: t, dur: 0.14, vol: 0.16, hold: 0.5 });
  });

  add('fire', function (bus, t) {
    tone(bus, { wave: 'pulse', duty: 0.25, f0: 520, f1: 1180, t: t, dur: 0.08, vol: 0.14, hold: 0.45 });
    noise(bus, { type: 'bandpass', f0: 2200, f1: 800, t: t, dur: 0.07, vol: 0.18 });
  });

  add('splash', function (bus, t) {
    noise(bus, { type: 'bandpass', f0: 1400, f1: 350, t: t, dur: 0.75, vol: 0.42 });
    tone(bus, { wave: 'sine', f0: 240, f1: 80, t: t, dur: 0.35, vol: 0.22, hold: 0.4 });
  });

  add('flip', function (bus, t) {
    tone(bus, { wave: 'tri', f0: 220, f1: 880, t: t, dur: 0.14, vol: 0.22, hold: 0.55 });
    tone(bus, { duty: 0.125, f0: 440, f1: 1120, t: t + 0.02, dur: 0.11, vol: 0.09, hold: 0.4 });
  });

  add('bumper', function (bus, t) {
    tone(bus, { wave: 'sine', f0: 320, f1: 980, t: t, dur: 0.13, vol: 0.26, hold: 0.45 });
    tone(bus, { duty: 0.5, f0: 660, f1: 1320, t: t + 0.03, dur: 0.1, vol: 0.13, hold: 0.4 });
  });

  add('ring', function (bus, t) {
    run(bus, t, [587, 880, 1175, 1760], 0.04, { duty: 0.25, vol: 0.15, dur: 0.12, hold: 0.7 });
  });

  add('star', function (bus, t) {
    run(bus, t, [784, 1047, 1319], 0.032, { duty: 0.5, vol: 0.13, dur: 0.08, hold: 0.65 });
  });

  add('fliptrick', function (bus, t) {
    run(bus, t, [523, 659, 784, 1047, 1568], 0.04, { duty: 0.25, vol: 0.15, dur: 0.1, hold: 0.7 });
  });

  add('megabomb', function (bus, t) {
    noise(bus, { type: 'lowpass', f0: 4200, f1: 80, t: t, dur: 0.9, vol: 0.48 });
    tone(bus, { wave: 'saw', f0: 920, f1: 55, t: t, dur: 0.75, vol: 0.16, hold: 0.45 });
    run(bus, t + 0.08, [523, 784, 1047, 1319, 1568], 0.05, { duty: 0.5, vol: 0.12, dur: 0.14, hold: 0.6 });
  });

  add('confetti', function (bus, t) {
    noise(bus, { type: 'highpass', f0: 1400, t: t, dur: 0.18, vol: 0.24 });
    run(bus, t, [659, 880, 1047, 1319], 0.045, { duty: 0.5, vol: 0.14, dur: 0.11, hold: 0.65 });
  });

  add('coin', function (bus, t) {
    tone(bus, { duty: 0.5, f0: 988, t: t, dur: 0.075, vol: 0.15, hold: 0.85 });
    tone(bus, { duty: 0.5, f0: 1319, t: t + 0.065, dur: 0.24, vol: 0.15, hold: 0.45 });
  });
})();
