/*
 * music.js  (TASK F owns this file)
 * ---------------------------------
 * All the songs, written as text. Every tune here is an original composition.
 *
 * How to read a note list:   'C5 8, E5 8, G5 4, R 4'
 *   note + octave (C5, F#4, Bb3), R = rest, K/S/H = kick/snare/hat (drum track only).
 *   Length: 1 whole, 2 half, 4 quarter, 8 eighth, 16 sixteenth, '4.' = dotted quarter.
 *   Leave the length out and the previous length is reused.
 * A bar of 4/4 adds up to 4 quarters; every track of a song should add up to the same
 * total so the loop lines up (run `node tools/check.js` or look at checkLengths below).
 *
 * To add a song: G.synth.addSong('name', { bpm: 120, tracks: [ ... ] }) and then
 * G.audio.playMusic('name').  Track = { wave: 'pulse'|'tri', duty: 0.125|0.25|0.5,
 * vol: 0.0-0.3, gate: how much of each note sounds (0.5 = short and plinky), notes: '...' }.
 */
(function () {
  'use strict';
  if (!G.synth) return;

  // ---- little helpers so bass / stabs / drums don't have to be typed out for every bar ----

  // chord name -> [bass root, bass fifth, a middle note for off-beat stabs]
  var CH = {
    C: ['C3', 'G3', 'E4'], F: ['F3', 'C4', 'A4'], G: ['G3', 'D4', 'B4'], D: ['D3', 'A3', 'F#4'],
    Am: ['A2', 'E3', 'E4'], Em: ['E3', 'B3', 'G4'], Dm: ['D3', 'A3', 'F4'], Bm: ['B2', 'F#3', 'D4'],
    Gm: ['G2', 'D3', 'Bb3'], Bb: ['Bb2', 'F3', 'D4'], A: ['A2', 'E3', 'C#4'], E: ['E3', 'B3', 'G#4']
  };

  function chords(list) { return list.split(' ').map(function (c) { return CH[c]; }); }
  function repeat(s, n) { var out = []; for (var i = 0; i < n; i++) out.push(s); return out.join(', '); }
  function perBar(list, fn) { return chords(list).map(fn).join(', '); }

  // oom-pah bass: root, fifth, root, fifth ... (a bar of 4/4)
  function bounceBass(list) {
    return perBar(list, function (c) { return repeat(c[0] + ' 8, R 8, ' + c[1] + ' 8, R 8', 2); });
  }
  // off-beat stabs: rest, note, rest, note ...  (a bar of 4/4)
  function stabs(list) {
    return perBar(list, function (c) { return repeat('R 8, ' + c[2] + ' 8', 4); });
  }
  var BEAT = 'K 8, H 8, S 8, H 8, K 8, H 8, S 8, H 8';      // basic rock beat, one 4/4 bar
  var FILL = 'K 8, H 8, S 8, H 8, S 16, S 16, S 16, S 16, K 8, S 8';

  // ================================================================= TITLE  (bright, hopeful)
  G.synth.addSong('title', { bpm: 126, tracks: [
    { wave: 'pulse', duty: 0.5, vol: 0.17, gate: 0.9, notes: [
      'C5 4, E5 8, G5 8, C6 4, G5 4',
      'A5 8, G5 8, F5 8, A5 8, C6 2',
      'E5 8, G5 8, E5 8, C5 8, D5 4, G4 4',
      'C5 4, E5 4, G5 2',
      'A5 4, A5 8, G5 8, E5 4, C5 4',
      'F5 8, A5 8, C6 8, A5 8, F5 4, A5 4',
      'G5 4, B5 4, D6 4, B5 4',
      'C6 2., R 4' ].join(', ') },
    { wave: 'pulse', duty: 0.125, vol: 0.09, gate: 0.6, notes: stabs('C F C C Am F G C') },
    { wave: 'tri', vol: 0.32, gate: 0.9, notes: bounceBass('C F C C Am F G C') },
    { wave: 'noise', vol: 0.07, notes: [BEAT, BEAT, BEAT, FILL, BEAT, BEAT, BEAT, FILL].join(', ') }
  ] });

  // ================================================================= MAP  (a skippy walk)
  G.synth.addSong('map', { bpm: 118, tracks: [
    { wave: 'pulse', duty: 0.25, vol: 0.15, gate: 0.85, notes: [
      'A4 8, C5 8, F5 4, E5 8, C5 8, A4 4',
      'G4 8, C5 8, E5 4, D5 8, C5 8, G4 4',
      'D5 8, F5 8, A5 4, G5 8, F5 8, D5 4',
      'D5 8, F5 8, Bb5 4, A5 8, F5 8, D5 4',
      'C5 8, F5 8, A5 8, C6 8, A5 4, F5 4',
      'G5 8, E5 8, C5 8, E5 8, G5 4, E5 4',
      'D5 8, F5 8, Bb5 8, F5 8, D5 4, F5 4',
      'E5 8, G5 8, C6 4, G5 4, E5 4' ].join(', ') },
    { wave: 'pulse', duty: 0.125, vol: 0.08, gate: 0.5, notes: (function () {
        var stab = ['A4', 'E4', 'F4', 'D4', 'A4', 'E4', 'D4', 'E4'];
        return stab.map(function (n) { return repeat('R 8, ' + n + ' 8', 4); }).join(', ');
      })() },
    { wave: 'tri', vol: 0.3, gate: 0.9, notes: [
      'F3 8, R 8, C4 8, R 8, F3 8, R 8, C4 8, R 8',
      'C3 8, R 8, G3 8, R 8, C3 8, R 8, G3 8, R 8',
      'D3 8, R 8, A3 8, R 8, D3 8, R 8, A3 8, R 8',
      'Bb2 8, R 8, F3 8, R 8, Bb2 8, R 8, F3 8, R 8',
      'F3 8, R 8, C4 8, R 8, F3 8, R 8, C4 8, R 8',
      'C3 8, R 8, G3 8, R 8, C3 8, R 8, G3 8, R 8',
      'Bb2 8, R 8, F3 8, R 8, Bb2 8, R 8, F3 8, R 8',
      'C3 8, R 8, G3 8, R 8, C3 8, R 8, G3 8, R 8' ].join(', ') },
    { wave: 'noise', vol: 0.05, notes: repeat('K 4, H 8, H 8, S 4, H 8, H 8', 8) }
  ] });

  // ================================================================= OVERWORLD  (bouncy, happy)
  var ovA = 'C F C G C Am F G', ovB = 'F C G C F Em G G';
  G.synth.addSong('overworld', { bpm: 150, tracks: [
    { wave: 'pulse', duty: 0.5, vol: 0.16, gate: 0.8, notes: [
      // A part
      'E5 8, G5 8, E5 8, C5 8, D5 8, E5 8, G5 4',
      'F5 8, A5 8, F5 8, C5 8, A4 8, C5 8, F5 4',
      'E5 8, G5 8, C6 8, G5 8, E5 8, G5 8, E5 4',
      'D5 8, F5 8, G5 8, B5 8, G5 4, R 4',
      'C6 8, B5 8, G5 8, E5 8, G5 8, E5 8, C5 4',
      'A5 8, C6 8, E6 8, C6 8, A5 4, E5 4',
      'F5 8, G5 8, A5 8, C6 8, A5 8, F5 8, A5 4',
      'G5 8, B5 8, D6 8, B5 8, G5 4, D5 4',
      // B part
      'A5 16, C6 16, A5 8, F5 8, A5 8, C6 8, A5 8, F5 8, A5 8',
      'G5 8, E5 8, G5 8, C6 8, B5 8, G5 8, E5 4',
      'D5 8, G5 8, B5 8, D6 8, C6 8, B5 8, A5 8, G5 8',
      'C6 4, G5 4, E5 4, G5 4',
      'F5 8, A5 8, C6 4, A5 8, F5 8, C6 8, A5 8',
      'E5 8, G5 8, B5 4, G5 8, E5 8, B5 8, G5 8',
      'G5 8, B5 8, D6 8, G6 8, D6 8, B5 8, G5 4',
      'D6 4, B5 4, G5 4, R 4' ].join(', ') },
    { wave: 'pulse', duty: 0.125, vol: 0.09, gate: 0.55, notes: stabs(ovA + ' ' + ovB) },
    { wave: 'tri', vol: 0.32, gate: 0.85, notes: bounceBass(ovA + ' ' + ovB) },
    { wave: 'noise', vol: 0.07, notes: [BEAT, BEAT, BEAT, BEAT, BEAT, BEAT, BEAT, FILL,
                                        BEAT, BEAT, BEAT, BEAT, BEAT, BEAT, BEAT, FILL].join(', ') }
  ] });

  // ================================================================= UNDERGROUND  (plinky, mysterious)
  var ugProg = 'Dm C Bb A Dm Gm A A';
  G.synth.addSong('underground', { bpm: 112, tracks: [
    { wave: 'pulse', duty: 0.125, vol: 0.17, gate: 0.5, notes: [
      'D4 8, F4 8, A4 8, D5 8, A4 8, F4 8, D4 4',
      'E4 8, G4 8, Bb4 8, E5 8, Bb4 8, G4 8, E4 4',
      'D4 8, F4 8, Bb4 8, D5 8, Bb4 8, F4 8, D4 4',
      'C#4 8, E4 8, A4 8, C#5 8, E5 4, R 4',
      'A4 8, D5 8, F5 8, D5 8, A4 8, D5 8, F5 4',
      'G4 8, Bb4 8, D5 8, G5 8, D5 8, Bb4 8, G4 4',
      'A4 4, C#5 8, E5 8, A5 4, E5 4',
      'D5 4, C#5 4, A4 4, R 4' ].join(', ') },
    { wave: 'pulse', duty: 0.25, vol: 0.08, gate: 0.4, notes: perBar(ugProg, function (c) {
        return repeat('R 4, ' + c[2] + ' 4', 2); }) },
    { wave: 'tri', vol: 0.3, gate: 0.5, notes: perBar(ugProg, function (c) {
        return repeat(c[0] + ' 8, R 8', 3) + ', ' + c[0] + ' 4'; }) },
    { wave: 'noise', vol: 0.04, notes: repeat('K 4, H 4, S 4, H 8, H 8', 8) }
  ] });

  // ================================================================= TREETOPS  (breezy waltz, 3/4)
  var ttProg = 'G Em C D G Bm C D Em C G D Em Am D G';
  G.synth.addSong('treetops', { bpm: 150, tracks: [
    { wave: 'pulse', duty: 0.25, vol: 0.15, gate: 0.85, notes: [
      'B4 4, D5 8, G5 8, D5 4',
      'E5 4, B4 8, G4 8, B4 4',
      'C5 8, E5 8, G5 4, E5 4',
      'F#5 4, A5 4, D5 4',
      'B4 8, D5 8, G5 8, B5 8, A5 4',
      'B5 4, F#5 8, D5 8, F#5 4',
      'E5 8, G5 8, C6 4, G5 4',
      'D5 8, F#5 8, A5 8, D6 8, C#6 4',
      'G5 4, E5 8, G5 8, B5 4',
      'C6 4, G5 8, E5 8, G5 4',
      'B5 8, A5 8, G5 4, D5 4',
      'F#5 8, E5 8, D5 4, A4 4',
      'E5 8, G5 8, B5 8, G5 8, E5 4',
      'A5 4, E5 8, C5 8, E5 4',
      'D5 8, F#5 8, A5 8, F#5 8, D5 4',
      'G5 4., D5 8, R 4' ].join(', ') },
    { wave: 'pulse', duty: 0.125, vol: 0.08, gate: 0.5, notes: perBar(ttProg, function (c) {
        return 'R 4, ' + c[2] + ' 4, ' + c[2] + ' 4'; }) },
    { wave: 'tri', vol: 0.3, gate: 0.85, notes: perBar(ttProg, function (c) {
        return c[0] + ' 4, R 4, ' + c[1] + ' 4'; }) },
    { wave: 'noise', vol: 0.04, notes: repeat('K 4, H 4, H 4', 16) }
  ] });

  // ================================================================= CASTLE  (tense, minor)
  var caProg = 'Am Am F E Am Dm E E';
  G.synth.addSong('castle', { bpm: 100, tracks: [
    { wave: 'pulse', duty: 0.25, vol: 0.15, gate: 0.9, notes: [
      'A4 4, C5 4, E5 4, Eb5 4',
      'D5 4, C5 4, B4 2',
      'C5 4, F5 4, E5 4, C5 4',
      'B4 4, G#4 4, B4 2',
      'A4 8, C5 8, E5 8, A5 8, G5 4, E5 4',
      'F5 4, D5 4, A4 4, D5 4',
      'E5 8, G#4 8, B4 8, E5 8, D5 4, B4 4',
      'E5 2, R 2' ].join(', ') },
    { wave: 'pulse', duty: 0.125, vol: 0.05, gate: 0.6, notes: perBar(caProg, function (c) {
        return repeat(c[2] + ' 16', 16); }) },
    { wave: 'tri', vol: 0.3, gate: 0.8, notes: perBar(caProg, function (c) {
        return c[0] + ' 4, ' + c[0] + ' 4, R 4, ' + c[0] + ' 4'; }) },
    { wave: 'noise', vol: 0.06, notes: repeat('K 4, R 4, R 4, K 8, K 8', 7) + ', K 4, R 4, S 8, S 8, S 4' }
  ] });

  // ================================================================= OH NO  (old-school metal, E minor)
  // Chug = palm-muted gallop on the low pulse. M[chord] = [chug root, chug fifth, bass note]
  var M = { E: ['E3', 'B3', 'E2'], C: ['C3', 'G3', 'C2'], D: ['D3', 'A3', 'D2'], B: ['B2', 'F#3', 'B1'] };
  function metal(list, fn) { return list.split(' ').map(function (n) { return fn(M[n]); }).join(', '); }
  function gallop(c) {     // 3 galloping beats then a double-hit finish
    return repeat(c[0] + ' 8, ' + c[0] + ' 16, ' + c[0] + ' 16', 3) + ', ' + c[1] + ' 8, ' + c[0] + ' 8';
  }
  var ohProg = 'E E C D E E C B E E C D E C D B';
  var METAL = 'K 8, K 8, S 8, K 8, K 8, K 8, S 8, K 8';
  var METAL_FILL = 'K 8, K 8, S 8, K 8, S 16, S 16, S 16, S 16, K 8, S 8';
  G.synth.addSong('ohno', { bpm: 168, tracks: [
    { wave: 'pulse', duty: 0.125, vol: 0.13, gate: 0.85, notes: [
      'E4 8, E4 8, G4 8, E4 8, B4 8, E4 8, A4 8, G4 8',
      'E4 8, E4 8, G4 8, E4 8, B4 4, A4 8, G4 8',
      'C5 8, C5 8, G4 8, C5 8, E5 8, C5 8, B4 8, G4 8',
      'D5 8, D5 8, A4 8, D5 8, F#5 8, D5 8, E5 8, D5 8',
      'B4 4, E5 4, G5 4, F#5 8, E5 8',
      'E5 8, G5 8, B5 4, A5 8, G5 8, E5 4',
      'G5 8, E5 8, C5 4, E5 8, G5 8, C6 4',
      'B4 8, B4 8, D#5 8, F#5 8, B5 4, F#5 4',
      'E5 16, G5 16, B5 16, G5 16, E5 8, B4 8, E5 4, G5 8, E5 8',
      'E5 16, G5 16, B5 16, G5 16, E5 8, B4 8, E5 4, F#5 8, G5 8',
      'C6 8, G5 8, E5 8, G5 8, C6 4, B5 8, G5 8',
      'D6 8, A5 8, F#5 8, A5 8, D6 4, C6 8, A5 8',
      'E5 8, E5 16, E5 16, G5 8, G5 16, G5 16, B5 8, B5 16, B5 16, E6 8, D6 8',
      'C6 8, B5 8, A5 8, G5 8, F#5 8, E5 8, D#5 8, E5 8',
      'B5 4, A5 4, F#5 4, D#5 4',
      'B4 4, R 4, B4 8, B4 8, B4 4' ].join(', ') },
    { wave: 'pulse', duty: 0.25, vol: 0.14, gate: 0.45, notes: metal(ohProg, gallop) },
    { wave: 'tri', vol: 0.36, gate: 0.9, notes: metal(ohProg, function (c) { return repeat(c[2] + ' 8', 8); }) },
    { wave: 'noise', vol: 0.07, notes: repeat(METAL, 7) + ', ' + METAL_FILL + ', ' + repeat(METAL, 7) + ', ' + METAL_FILL }
  ] });

  // ================================================================= ENDING  (warm, proud)
  var enProg = 'G D Em C G Am D G';
  function arp(c) { return repeat(c[0].replace(/\d/, function (d) { return +d + 1; }) + ' 8, ' + c[1] + ' 8, ' + c[2] + ' 8, ' + c[1] + ' 8', 2); }
  G.synth.addSong('ending', { bpm: 112, tracks: [
    { wave: 'pulse', duty: 0.5, vol: 0.16, gate: 0.95, notes: [
      'B4 4, D5 4, G5 2',
      'F#5 4, A5 4, D5 2',
      'E5 4, G5 4, B5 2',
      'C6 4, B5 4, G5 2',
      'B5 8, A5 8, G5 8, D5 8, G5 4, B5 4',
      'C6 4, A5 4, E5 4, C5 4',
      'D5 8, F#5 8, A5 8, C6 8, B5 4, A5 4',
      'G5 1' ].join(', ') },
    { wave: 'pulse', duty: 0.25, vol: 0.08, gate: 0.6, notes: perBar(enProg, arp) },
    { wave: 'tri', vol: 0.3, gate: 0.9, notes: perBar(enProg, function (c) {
        return repeat(c[0] + ' 4, ' + c[1] + ' 4', 2); }) },
    { wave: 'noise', vol: 0.05, notes: repeat('K 4, H 4, S 4, H 4', 8) }
  ] });

  // ================================================================= SPACE  (sparkly, cosmic adventure)
  var spProg = 'Am F C G Am F Dm E';
  G.synth.addSong('space', { bpm: 138, tracks: [
    { wave: 'pulse', duty: 0.25, vol: 0.16, gate: 0.85, notes: [
      'E5 8, A5 8, C6 8, B5 8, A5 4, E5 4',
      'F5 8, A5 8, C6 8, E6 8, C6 4, A5 4',
      'G5 8, C6 8, E6 8, D6 8, C6 4, G5 4',
      'D5 8, G5 8, B5 8, D6 8, B5 2',
      'A5 8, C6 8, E6 8, C6 8, B5 8, A5 8, E5 4',
      'C6 8, A5 8, F5 8, A5 8, C6 4, F5 4',
      'D5 8, F5 8, A5 8, D6 8, C6 4, A5 4',
      'B5 4, G#5 4, E5 4, R 4' ].join(', ') },
    { wave: 'pulse', duty: 0.125, vol: 0.08, gate: 0.5, notes: stabs(spProg) },
    { wave: 'tri', vol: 0.32, gate: 0.85, notes: bounceBass(spProg) },
    { wave: 'noise', vol: 0.06, notes: [BEAT, BEAT, BEAT, BEAT, BEAT, BEAT, BEAT, FILL].join(', ') }
  ] });

  // ================================================================= VOLCANO  (fiery, energetic)
  var voProg = 'Dm Bb C A Dm Gm Bb A';
  G.synth.addSong('volcano', { bpm: 146, tracks: [
    { wave: 'pulse', duty: 0.125, vol: 0.16, gate: 0.85, notes: [
      'D5 8, F5 8, A5 8, F5 8, D5 4, A4 4',
      'Bb4 8, D5 8, F5 8, D5 8, G5 4, F5 4',
      'E5 8, G5 8, C6 8, G5 8, E5 4, C5 4',
      'C#5 8, E5 8, A5 8, E5 8, C#5 4, A4 4',
      'D5 8, A5 8, F5 8, D5 8, F5 4, A5 4',
      'G5 8, Bb5 8, D6 8, Bb5 8, G5 4, D5 4',
      'F5 8, D5 8, Bb4 8, D5 8, F5 4, Bb5 4',
      'A5 4, E5 4, C#5 4, R 4' ].join(', ') },
    { wave: 'pulse', duty: 0.25, vol: 0.08, gate: 0.5, notes: stabs(voProg) },
    { wave: 'tri', vol: 0.34, gate: 0.85, notes: bounceBass(voProg) },
    { wave: 'noise', vol: 0.07, notes: [BEAT, BEAT, BEAT, FILL, BEAT, BEAT, BEAT, FILL].join(', ') }
  ] });

  // ================================================================= VENUS  (hazy golden adventure)
  var veProg = 'Em C G D Em C Am Bm';
  G.synth.addSong('venus', { bpm: 132, tracks: [
    { wave: 'pulse', duty: 0.5, vol: 0.15, gate: 0.9, notes: [
      'G5 8, E5 8, B4 8, E5 8, G5 4, F#5 4',
      'E5 8, C5 8, G4 8, C5 8, E5 4, D5 4',
      'D5 8, G5 8, B5 8, A5 8, G5 4, D5 4',
      'F#5 8, A5 8, D6 8, C6 8, A5 4, F#5 4',
      'B5 8, G5 8, E5 8, G5 8, B5 4, A5 4',
      'G5 8, E5 8, C5 8, E5 8, G5 4, E5 4',
      'A5 8, E5 8, C5 8, E5 8, C6 4, A5 4',
      'B5 4, F#5 4, D5 4, R 4' ].join(', ') },
    { wave: 'pulse', duty: 0.125, vol: 0.07, gate: 0.55, notes: stabs(veProg) },
    { wave: 'tri', vol: 0.32, gate: 0.85, notes: bounceBass(veProg) },
    { wave: 'noise', vol: 0.05, notes: [BEAT, BEAT, BEAT, BEAT, BEAT, BEAT, BEAT, FILL].join(', ') }
  ] });

  // ================================================================= OCEAN  (bright, sunny tropical)
  var ocProg = 'G C D G Em C D G';
  G.synth.addSong('ocean', { bpm: 136, tracks: [
    { wave: 'pulse', duty: 0.5, vol: 0.16, gate: 0.85, notes: [
      'G5 8, B5 8, D6 8, B5 8, G5 4, D5 4',
      'C6 8, E6 8, G6 8, E6 8, C6 4, G5 4',
      'D6 8, A5 8, F#5 8, A5 8, D6 4, A5 4',
      'B5 8, G5 8, D5 8, G5 8, B5 2',
      'E5 8, G5 8, B5 8, G5 8, E5 4, B4 4',
      'C5 8, E5 8, G5 8, C6 8, E6 4, C6 4',
      'D6 8, C6 8, A5 8, F#5 8, D5 4, F#5 4',
      'G5 4, B5 4, G5 4, R 4' ].join(', ') },
    { wave: 'pulse', duty: 0.125, vol: 0.08, gate: 0.55, notes: stabs(ocProg) },
    { wave: 'tri', vol: 0.32, gate: 0.85, notes: bounceBass(ocProg) },
    { wave: 'noise', vol: 0.06, notes: [BEAT, BEAT, BEAT, BEAT, BEAT, BEAT, BEAT, FILL].join(', ') }
  ] });

  // ================================================================= UNDERWATER  (gentle, bubbly)
  var uwProg = 'C Am F G C Am Dm G';
  G.synth.addSong('underwater', { bpm: 108, tracks: [
    { wave: 'pulse', duty: 0.25, vol: 0.15, gate: 0.9, notes: [
      'E5 4, G5 8, C6 8, B5 4, G5 4',
      'E5 4, A5 8, C6 8, A5 4, E5 4',
      'F5 4, A5 8, C6 8, A5 4, F5 4',
      'G5 4, B5 8, D6 8, B5 4, G5 4',
      'E5 8, G5 8, C6 8, G5 8, E5 4, C5 4',
      'A5 8, E5 8, C5 8, E5 8, A4 4, C5 4',
      'D5 8, F5 8, A5 8, F5 8, D5 4, F5 4',
      'G5 4, D5 4, B4 4, R 4' ].join(', ') },
    { wave: 'pulse', duty: 0.125, vol: 0.07, gate: 0.5, notes: stabs(uwProg) },
    { wave: 'tri', vol: 0.3, gate: 0.9, notes: bounceBass(uwProg) },
    { wave: 'noise', vol: 0.03, notes: repeat('K 4, H 4, H 4, H 4', 8) }
  ] });

  // ================================================================= CRAZY LAND  (hyper-fun synthwave arcade)
  var czProg = 'C G Am F C G Dm G';
  G.synth.addSong('crazy', { bpm: 156, tracks: [
    { wave: 'pulse', duty: 0.5, vol: 0.16, gate: 0.85, notes: [
      'E5 8, G5 8, C6 8, G5 8, E6 8, D6 8, C6 4',
      'D5 8, G5 8, B5 8, G5 8, D6 8, B5 8, G5 4',
      'C5 8, E5 8, A5 8, E5 8, C6 8, B5 8, A5 4',
      'F5 8, A5 8, C6 8, A5 8, F5 4, C6 4',
      'G5 8, C6 8, E6 8, C6 8, G6 8, E6 8, C6 4',
      'B5 8, D6 8, G6 8, D6 8, B5 4, G5 4',
      'A5 8, F5 8, D5 8, F5 8, A5 8, C6 8, D6 4',
      'B5 8, G5 8, D5 8, G5 8, G6 4, R 4' ].join(', ') },
    { wave: 'pulse', duty: 0.125, vol: 0.09, gate: 0.55, notes: stabs(czProg) },
    { wave: 'tri', vol: 0.34, gate: 0.85, notes: bounceBass(czProg) },
    { wave: 'noise', vol: 0.07, notes: [BEAT, BEAT, BEAT, FILL, BEAT, BEAT, BEAT, FILL].join(', ') }
  ] });

  // ================================================================= CRAZY BOSS  (funky DJ Oh No disco battle!)
  var cbProg = 'Em C D Bm Em C A Bm';
  G.synth.addSong('crazyboss', { bpm: 162, tracks: [
    { wave: 'pulse', duty: 0.25, vol: 0.17, gate: 0.8, notes: [
      'E5 8, E5 8, G5 8, A5 8, B5 8, A5 8, G5 8, E5 8',
      'C5 8, E5 8, G5 8, C6 8, B5 4, G5 4',
      'D5 8, F#5 8, A5 8, D6 8, C6 8, B5 8, A5 4',
      'B5 8, F#5 8, D5 8, F#5 8, B5 4, R 4',
      'G5 8, E5 8, B5 8, E5 8, E6 8, D6 8, B5 8, G5 8',
      'C6 8, G5 8, E5 8, G5 8, C6 8, D6 8, E6 4',
      'C#5 8, E5 8, A5 8, C#6 8, B5 4, A5 4',
      'F#5 8, B5 8, D6 8, F#6 8, B5 4, R 4' ].join(', ') },
    { wave: 'pulse', duty: 0.125, vol: 0.09, gate: 0.5, notes: stabs(cbProg) },
    { wave: 'tri', vol: 0.36, gate: 0.85, notes: bounceBass(cbProg) },
    { wave: 'noise', vol: 0.08, notes: [BEAT, BEAT, BEAT, FILL, BEAT, BEAT, BEAT, FILL].join(', ') }
  ] });

  // ================================================================= JINGLES (play once)
  G.synth.addSong('levelclear', { bpm: 150, loop: false, tracks: [
    { wave: 'pulse', duty: 0.5, vol: 0.17, gate: 0.9, notes:
      'C5 8, E5 8, G5 8, C6 8, G5 8, C6 8, E6 4, D6 8, E6 8, C6 2' },
    { wave: 'pulse', duty: 0.125, vol: 0.09, gate: 0.7, notes:
      'E4 8, G4 8, C5 8, E5 8, C5 8, E5 8, G5 4, F5 8, G5 8, E5 2' },
    { wave: 'tri', vol: 0.3, gate: 0.9, notes: 'C3 4, G3 4, C3 4, G3 4, C3 2.' }
  ] });

  G.synth.addSong('gameover', { bpm: 90, loop: false, tracks: [
    { wave: 'pulse', duty: 0.25, vol: 0.16, gate: 0.9, notes: 'A4 4, E4 4, C4 4, D4 8, E4 8, C4 2' },
    { wave: 'pulse', duty: 0.5, vol: 0.07, gate: 0.9, notes: 'E4 4, C4 4, A3 4, B3 8, C4 8, A3 2' },
    { wave: 'tri', vol: 0.3, gate: 0.95, notes: 'A2 2, F2 2, E2 2' }
  ] });

  G.synth.addSong('victory', { bpm: 140, loop: false, tracks: [
    { wave: 'pulse', duty: 0.5, vol: 0.17, gate: 0.9, notes:
      'G4 8, C5 8, E5 8, G5 8, C6 4, B5 8, A5 8, G5 4, A5 8, B5 8, C6 2., R 4' },
    { wave: 'pulse', duty: 0.25, vol: 0.09, gate: 0.8, notes:
      'E4 8, G4 8, C5 8, E5 8, G5 4, G5 8, F5 8, E5 4, F5 8, G5 8, E5 2., R 4' },
    { wave: 'tri', vol: 0.3, gate: 0.9, notes: 'C3 4, C3 4, G3 4, G3 4, C3 4, F3 4, G3 4, C3 2.' },
    { wave: 'noise', vol: 0.06, notes: 'K 4, S 4, K 4, S 4, K 4, S 4, K 4, S 8, S 8, K 2' }
  ] });

  // "Oh no, I died": a sad, silly descending wah-wah (done by hand with slides + vibrato)
  G.synth.addJingle('died', function (bus, t) {
    var steps = [[392, 0.25], [370, 0.25], [349, 0.25]];       // G4, F#4, F4 - each one droops
    steps.forEach(function (s, i) {
      var st = t + i * 0.3;
      G.synth.tone(bus, { wave: 'pulse', duty: 0.25, f0: s[0], f1: s[0] * 0.93, t: st, dur: s[1], vol: 0.18, hold: 0.7, vib: [9, 0.02] });
    });
    G.synth.tone(bus, { wave: 'pulse', duty: 0.25, f0: 330, f1: 98, t: t + 0.95, dur: 1.5, vol: 0.18, hold: 0.8, vib: [7, 0.05] });
    G.synth.tone(bus, { wave: 'tri', f0: 165, f1: 55, t: t + 0.95, dur: 1.5, vol: 0.25, hold: 0.8 });
  });

  // ---- development helper: print loop lengths so tracks can be checked by ear-free arithmetic ----
  G.synth.checkLengths = function () {
    Object.keys(G.synth.songs).forEach(function (n) {
      var s = G.synth.songs[n];
      console.log(n, s.tracks.map(function (t) { return t.quarters; }).join(' / '), 'quarters,',
        (s.tracks[0].quarters * 60 / s.bpm).toFixed(1) + 's');
    });
  };
})();
