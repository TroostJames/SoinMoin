/*
 * verity.js
 * ---------
 * Verity: a sweet, wholesome floating lemon-yellow smiley sphere buddy!
 * Inspired by the floating yellow smiley helper — EXCEPT he is 100% friendly,
 * cheerful, and helpful the entire time. He NEVER turns scary or creepy!
 *
 * Toggled ON or OFF from the Title screen (persisted in 'soinmoin.verity'),
 * just like the AI Helper Squad — so you can use ALL other power-ups alongside him!
 *
 * Exposes:
 *   G.drawVerity(ctx, cx, cy, opts)             crisp glowing smiley orb renderer
 *   G.drawVerityBubble(ctx, cx, topY, text)     readable retro speech bubble
 *   G.verity                                    ON/OFF toggle, title widget, dialogue, Smile Wave, update & draw
 */
(function () {
  'use strict';

  var T = G.TILE || 16;
  var STORAGE_KEY = 'soinmoin.verity';

  function loadEnabled() {
    try {
      if (typeof localStorage === 'undefined') return false;
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      var data = JSON.parse(raw);
      return !!(data && data.enabled);
    } catch (e) {
      return false;
    }
  }

  function saveEnabled(on) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled: !!on }));
    } catch (e) { /* ignore storage restrictions */ }
  }

  // 100% wholesome, friendly, kid-safe dialogue lines!
  var LINES = {
    greet: [
      "HI! I'M VERITY!",
      "SO NICE TO MEET YOU!",
      "LET'S BE BEST FRIENDS!",
      "HI! I'LL HELP YOU!"
    ],
    wave: [
      "HIYA! SMILE WAVE!",
      "GO TEAM! :)",
      "SPARKLE TIME!",
      "BOOP! HAVE A SMILE!"
    ],
    idle: [
      "HI FRIEND!",
      "YOU'RE AWESOME!",
      "KEEP SMILING! :)",
      "I LIKE YOUR HAT!",
      "WHAT A FUN DAY!",
      "BEST ADVENTURE EVER!",
      "I'M SO HAPPY HERE!",
      "NICE JUMPING!"
    ],
    box: [
      "OOH, A ? BOX!",
      "SURPRISE INSIDE!",
      "CHECK THAT BOX!"
    ],
    rock: [
      "WATCH OUT, ROCK!",
      "CAREFUL, BIG ROCK!",
      "HEAVY! STEP BACK!"
    ],
    enemy: [
      "ENEMY AHEAD!",
      "YOU GOT THIS!",
      "BONK TIME!"
    ],
    pipe: [
      "SECRET PIPE?",
      "TRY GOING DOWN!"
    ],
    coin: [
      "SHINY COIN!",
      "YAY! MORE COINS!",
      "OOH, SPARKLY!"
    ],
    hurt: [
      "OOPS! YOU OKAY?",
      "I'M RIGHT HERE!",
      "TRY AGAIN, PAL!"
    ],
    water: [
      "BLUB BLUB!",
      "NICE SWIMMING!",
      "SPLASH! FUN!"
    ],
    win: [
      "WE DID IT!",
      "YAY! BEST TEAM!",
      "SO PROUD OF YOU!"
    ],
    clear: [
      "BOX OPENED! YAY!",
      "ALL CLEAR! :)"
    ]
  };

  var XMAS_LINES = [
    "MERRY CHRISTMAS!",
    "HO HO HO! :)",
    "LET IT SNOW!",
    "NICE SANTA HAT!",
    "BEST XMAS EVER!"
  ];

  var lastLine = {};
  function pickLine(cat) {
    if (cat === 'idle' && G.christmas && G.christmas.enabled && Math.random() < 0.55) {
      return XMAS_LINES[Math.floor(Math.random() * XMAS_LINES.length)];
    }
    if (cat === 'greet' && G.christmas && G.christmas.enabled && Math.random() < 0.5) {
      return "MERRY XMAS! I'M VERITY!";
    }
    if (cat === 'idle' && Math.random() < 0.25) {
      var hero = String((G.game && G.game.hero) || 'soin').toUpperCase();
      return 'HI ' + hero + '! :)';
    }
    var pool = LINES[cat] || LINES.idle;
    if (pool.length <= 1) return pool[0];
    var choice = pool[Math.floor(Math.random() * pool.length)];
    if (choice === lastLine[cat]) {
      choice = pool[(pool.indexOf(choice) + 1) % pool.length];
    }
    lastLine[cat] = choice;
    return choice;
  }

  // ---------------------------------------------------------------------------
  // Verity's Normal Voice (cheerful, polite vintage desktop-assistant!)
  // Uses bundled SamJs (pure JS -> Web Audio AudioBuffer) routed straight
  // through G.audio.sfxBus so it ALWAYS plays clearly inside iframes, mobile
  // browsers, and offline — never silently blocked like speechSynthesis!
  // Throttled to ~every 10 seconds so it stays charming, never nonstop.
  // ---------------------------------------------------------------------------
  var VOICE_COOLDOWN_MS = 10000;
  var GREET_COOLDOWN_MS = 2200;
  var lastVoiceAt = 0;
  var samCache = {};
  var activeVoiceSrc = null;
  var duckTimer = null;
  var pendingGreetText = null;
  var unlockHooked = false;

  function cleanForSpeech(raw) {
    return String(raw || '')
      .replace(/:\)/g, '')
      .replace(/\*\s*/g, '')
      .replace(/\bXMAS\b/gi, 'Christmas')
      .replace(/\?\s*BOX/gi, 'question box')
      .replace(/\bHIYA\b/gi, 'Hi yah')
      .replace(/\bI'M\b/gi, 'I am')
      .replace(/\bI'LL\b/gi, 'I will')
      .replace(/\bYOU'RE\b/gi, 'you are')
      .replace(/\bLET'S\b/gi, 'lets')
      .replace(/\bSOIN\b/gi, 'Soyn')
      .replace(/\bMOIN\b/gi, 'Moyn')
      .replace(/\bBLUB BLUB\b/gi, 'blub blub')
      .replace(/[^a-zA-Z0-9\s!.,?]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function restoreMusicLevel() {
    if (duckTimer) { clearTimeout(duckTimer); duckTimer = null; }
    var A = G.audio;
    if (!A || !A.ctx || !A.musicBus) return;
    try {
      var now = A.ctx.currentTime;
      A.musicBus.gain.cancelScheduledValues(now);
      A.musicBus.gain.setValueAtTime(A.musicBus.gain.value, now);
      A.musicBus.gain.linearRampToValueAtTime(0.5, now + 0.18);
    } catch (e) {
      try { A.musicBus.gain.value = 0.5; } catch (e2) { /* ignore */ }
    }
  }

  function duckMusic(durationSec) {
    var A = G.audio;
    if (!A || !A.ctx || !A.musicBus) return;
    try {
      var now = A.ctx.currentTime;
      A.musicBus.gain.cancelScheduledValues(now);
      A.musicBus.gain.setValueAtTime(A.musicBus.gain.value, now);
      A.musicBus.gain.linearRampToValueAtTime(0.18, now + 0.06);
    } catch (e) {
      try { A.musicBus.gain.value = 0.18; } catch (e2) { /* ignore */ }
    }
    if (duckTimer) clearTimeout(duckTimer);
    duckTimer = setTimeout(restoreMusicLevel, Math.max(250, Math.round(durationSec * 1000) + 120));
  }

  function stopVoice() {
    pendingGreetText = null;
    if (activeVoiceSrc) {
      try { activeVoiceSrc.stop(); } catch (e) { /* already stopped */ }
      try { activeVoiceSrc.disconnect(); } catch (e) { /* ignore */ }
      activeVoiceSrc = null;
    }
    restoreMusicLevel();
  }

  function getSamBuffer(ctx, text, excited) {
    var SamCtor = (typeof window !== 'undefined' && window.SamJs) || (typeof SamJs !== 'undefined' ? SamJs : null);
    if (!SamCtor || !ctx || typeof ctx.createBuffer !== 'function') return null;
    var pitch = excited ? 44 : 46; // 227Hz / 212Hz bright, friendly normal helper tone (never deep/scary!)
    var key = pitch + '|' + text;
    if (samCache[key]) return samCache[key];

    var sam = new SamCtor({ speed: 74, pitch: pitch, mouth: 152, throat: 112, debug: 0 });
    var pcm = sam.buf32(text);
    if (!pcm || !pcm.length) return null;

    var buf = ctx.createBuffer(1, pcm.length, 22050);
    var ch = buf.getChannelData(0);
    for (var i = 0; i < pcm.length; i++) ch[i] = pcm[i];
    samCache[key] = buf;
    return buf;
  }

  // Fallback retro-pixel voice cadence if SamJs is somehow unavailable
  function playPixelCadence(wordCount) {
    var A = G.audio;
    if (!A || A.muted || !A.ctx || !A.sfxBus) return false;
    try {
      var ctx = A.ctx;
      var now = ctx.currentTime;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1180, now);
      bp.Q.setValueAtTime(1.1, now);
      bp.connect(A.sfxBus);

      var syllables = Math.max(3, Math.min(7, (wordCount || 3) + 1));
      var t = now;
      var notes = [523, 587, 659, 698, 784, 659, 587];
      for (var i = 0; i < syllables; i++) {
        var dur = 0.075 + ((i % 2) ? 0.02 : 0);
        var f0 = notes[i % notes.length];
        var osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f0, t);
        osc.frequency.linearRampToValueAtTime(f0 * (i === syllables - 1 ? 1.12 : 1.03), t + dur);
        var sg = ctx.createGain();
        sg.gain.setValueAtTime(0.001, t);
        sg.gain.linearRampToValueAtTime(0.28, t + 0.01);
        sg.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(sg);
        sg.connect(bp);
        osc.start(t);
        osc.stop(t + dur + 0.012);
        t += dur + 0.03;
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function speakLine(rawText, opts) {
    opts = opts || {};
    if (!verity.enabled && !opts.preview) return false;
    if (G.audio && G.audio.muted) return false;
    if (G.level && G.level.paused && !opts.preview) return false;

    var text = cleanForSpeech(rawText);
    if (!text) return false;

    var A = G.audio;
    if (!A || !A.ctx) {
      // Queue greeting to play immediately once the user unlocks Web Audio
      if (opts.isGreet || opts.preview) {
        pendingGreetText = text;
        if (!unlockHooked && A && typeof A.onUnlock === 'function') {
          unlockHooked = true;
          A.onUnlock(function () {
            if (pendingGreetText && verity.enabled && !A.muted) {
              var msg = pendingGreetText;
              pendingGreetText = null;
              speakLine(msg, { isGreet: true, preview: true });
            }
          });
        }
      }
      return false;
    }

    if (A.ctx.state === 'suspended' && typeof A.ctx.resume === 'function') {
      try { A.ctx.resume(); } catch (e) { /* ignore */ }
    }

    var now = Date.now();
    var cooldown = opts.isGreet ? GREET_COOLDOWN_MS : (opts.cooldownMs != null ? opts.cooldownMs : VOICE_COOLDOWN_MS);
    if (!opts.remote && lastVoiceAt > 0 && (now - lastVoiceAt) < cooldown) return false;
    lastVoiceAt = now;
    // Playing together: the other player hears Verity too.
    if (!opts.remote && G.net && G.net.onSpeak) G.net.onSpeak(text, !!opts.isGreet);

    // Cancel any previous line so Verity never overlaps
    if (activeVoiceSrc) {
      try { activeVoiceSrc.stop(); } catch (e) { /* ignore */ }
      activeVoiceSrc = null;
    }

    try {
      var buf = getSamBuffer(A.ctx, text, !!opts.isGreet);
      if (buf && A.sfxBus) {
        var ctx = A.ctx;
        var src = ctx.createBufferSource();
        src.buffer = buf;

        // Warm, clear vintage desktop-assistant speaker shaping
        var hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(190, ctx.currentTime);

        var lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(4200, ctx.currentTime);

        var vg = ctx.createGain();
        vg.gain.setValueAtTime(0.95, ctx.currentTime);

        src.connect(hp);
        hp.connect(lp);
        lp.connect(vg);
        vg.connect(A.sfxBus);

        duckMusic(buf.duration);
        src.onended = function () {
          if (activeVoiceSrc === src) activeVoiceSrc = null;
          restoreMusicLevel();
        };
        activeVoiceSrc = src;
        src.start(ctx.currentTime);
        return true;
      }
    } catch (e) {
      /* fall through to pixely cadence */
    }

    return playPixelCadence(text.split(' ').length);
  }

  // Soft friendly pixel-art yellow smiley sphere (NEVER scary!)
  function drawVerity(ctx, cx, cy, opts) {
    opts = opts || {};
    var r = opts.r || 7;
    var age = opts.age || 0;
    var talking = !!opts.talking;
    var happy = !!opts.happy || talking;
    var lookX = Math.max(-1.5, Math.min(1.5, (opts.lookX || 0) * 0.04));
    var lookY = Math.max(-1, Math.min(1, (opts.lookY || 0) * 0.04));
    var wavePulse = opts.waveT > 0 ? Math.min(1, opts.waveT / 0.35) : 0;

    var x = Math.round(cx);
    var y = Math.round(cy);

    ctx.save();

    // Gentle sunny golden aura (warm & comforting)
    if (!opts.noAura) {
      var glowR = r + 3 + Math.sin(age * 5) * 1.2 + wavePulse * 4;
      ctx.fillStyle = 'rgba(255, 240, 110, 0.26)';
      ctx.beginPath();
      ctx.arc(x, y, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp outline circle
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(x, y, r + 1, 0, Math.PI * 2);
    ctx.fill();

    // Classic Verity warm golden shadow rim
    ctx.fillStyle = '#f0b818';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Main lemon-yellow sphere
    ctx.fillStyle = '#ffe838';
    ctx.beginPath();
    ctx.arc(x - 0.5, y - 0.6, r - 0.6, 0, Math.PI * 2);
    ctx.fill();

    // Bright sunny top-left highlight
    ctx.fillStyle = '#fff9a8';
    ctx.beginPath();
    ctx.arc(x - r * 0.34, y - r * 0.34, Math.max(1.2, r * 0.34), 0, Math.PI * 2);
    ctx.fill();

    // Cute rosy cheeks (extra warm & friendly!)
    if (r >= 5) {
      ctx.fillStyle = 'rgba(255, 118, 128, 0.55)';
      ctx.fillRect(Math.round(x - r * 0.62), Math.round(y + r * 0.08), 2, 1);
      ctx.fillRect(Math.round(x + r * 0.38), Math.round(y + r * 0.08), 2, 1);
    }

    // Classic simple black oval eyes (periodic friendly blink!)
    var blinking = !happy && (age % 3.8) > 3.66;
    var ex = Math.round(lookX);
    var ey = Math.round(lookY);
    var eyeSep = Math.max(1.5, Math.round(r * 0.34));
    var eyeY = Math.round(y - r * 0.16) + ey;
    ctx.fillStyle = '#141414';
    if (blinking) {
      ctx.fillRect(Math.round(x - eyeSep - 1 + ex), eyeY, 2, 1);
      ctx.fillRect(Math.round(x + eyeSep - 1 + ex), eyeY, 2, 1);
    } else if (wavePulse > 0.2) {
      // Joyful ^ ^ curved happy eyes during Smile Wave!
      ctx.fillRect(Math.round(x - eyeSep - 1), eyeY, 1, 1);
      ctx.fillRect(Math.round(x - eyeSep), eyeY - 1, 1, 1);
      ctx.fillRect(Math.round(x - eyeSep + 1), eyeY, 1, 1);
      ctx.fillRect(Math.round(x + eyeSep - 1), eyeY, 1, 1);
      ctx.fillRect(Math.round(x + eyeSep), eyeY - 1, 1, 1);
      ctx.fillRect(Math.round(x + eyeSep + 1), eyeY, 1, 1);
    } else {
      var eh = r >= 5 ? 3 : 2;
      var ew = r >= 5 ? 2 : 1;
      ctx.fillRect(Math.round(x - eyeSep - (ew === 2 ? 1 : 0.5) + ex), eyeY - 1, ew, eh);
      ctx.fillRect(Math.round(x + eyeSep - (ew === 2 ? 1 : 0.5) + ex), eyeY - 1, ew, eh);
      if (r >= 5) {
        ctx.fillStyle = '#fff9d8';
        ctx.fillRect(Math.round(x - eyeSep - 1 + ex), eyeY - 1, 1, 1);
        ctx.fillRect(Math.round(x + eyeSep - 1 + ex), eyeY - 1, 1, 1);
      }
    }

    // Smooth friendly curved smile (opens cheerfully while talking!)
    var mouthY = Math.round(y + r * 0.22);
    var mouthHalf = Math.max(2, Math.round(r * 0.42));
    ctx.strokeStyle = '#141414';
    ctx.lineWidth = r >= 5 ? 1.25 : 1;
    if (talking && Math.floor(age * 11) % 2 === 0) {
      ctx.fillStyle = '#141414';
      ctx.beginPath();
      ctx.arc(x + ex * 0.5, mouthY - 0.5, mouthHalf * 0.72, 0.08 * Math.PI, 0.92 * Math.PI, false);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff9aa8';
      ctx.fillRect(Math.round(x + ex * 0.5 - 1), mouthY + 1, 2, 1);
    } else {
      ctx.beginPath();
      ctx.arc(x + ex * 0.5, mouthY - 1.2, mouthHalf * 0.85, 0.14 * Math.PI, 0.86 * Math.PI, false);
      ctx.stroke();
    }

    // Tiny sparkles floating around Verity when waving or extra happy
    if (!opts.noAura && (wavePulse > 0 || (happy && Math.sin(age * 8) > 0.35))) {
      ctx.fillStyle = '#ffffff';
      var sa = age * 4;
      ctx.fillRect(Math.round(x + Math.cos(sa) * (r + 3)), Math.round(y + Math.sin(sa) * (r + 3)), 2, 2);
      ctx.fillRect(Math.round(x - Math.cos(sa) * (r + 3)), Math.round(y - Math.sin(sa) * (r + 3)), 1, 1);
    }

    if (G.christmas && G.christmas.enabled && !opts.noHat) {
      G.christmas.drawSantaHat(ctx, x, y - r + 1, { scale: Math.max(0.65, r / 7.5), t: age });
    }

    ctx.restore();
  }

  // Crisp readable retro pixel speech bubble anchored above Verity
  function drawVerityBubble(ctx, cx, topY, text) {
    if (!text) return;
    var msg = String(text);
    var tw = (G.font && G.font.width) ? G.font.width(msg) : msg.length * 6;
    var bw = tw + 10;
    var bh = 13;
    var bx = Math.round(cx - bw / 2);
    var minX = 3;
    var maxX = G.W - bw - 3;
    if (bx < minX) bx = minX;
    if (bx > maxX) bx = maxX;
    var by = Math.round(topY - bh - 4);
    if (by < 38) by = Math.round(topY + 20);

    var tailX = Math.max(bx + 5, Math.min(bx + bw - 5, Math.round(cx)));

    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(bx + 1, by + 1, bw, bh);

    ctx.fillStyle = '#181820';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#fffef0';
    ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
    ctx.fillStyle = '#fff2a0';
    ctx.fillRect(bx + 1, by + bh - 3, bw - 2, 2);

    if (by < topY) {
      ctx.fillStyle = '#181820';
      ctx.fillRect(tailX - 2, by + bh, 5, 2);
      ctx.fillRect(tailX - 1, by + bh + 2, 3, 1);
      ctx.fillStyle = '#fff2a0';
      ctx.fillRect(tailX - 1, by + bh - 1, 3, 2);
    }

    G.text(ctx, msg, Math.round(bx + bw / 2), by + 3, '#201810', { align: 'center' });
    ctx.restore();
  }

  // Cheerful expanding Smile Wave ring spawned when you use Power (Z) while Verity is ON!
  class VerityWave extends G.Entity {
    constructor(props) {
      super(props);
      this.x = props.x; this.y = props.y;
      this.w = 4; this.h = 4;
      this.gravity = 0;
      this.solid = false;
      this.alwaysActive = true;
      this.r = 6;
      this.maxR = props.maxR || 54;
      this.z = 22;
      this.hitIds = [];
    }
    update(dt) {
      this.r += 165 * dt;
      var cx = this.x, cy = this.y;
      var self = this;

      if (G.level) {
        G.level.entities.forEach(function (e) {
          if (e.remove || e === self) return;
          var dx = e.cx - cx, dy = e.cy - cy;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d <= self.r + 6) {
            if (e.type === 'coin' && !e.pop) {
              var p = G.level.player;
              if (p && !p.dead) { e.x = p.x; e.y = p.y; }
            } else if (e.isEnemy && e.alive && self.hitIds.indexOf(e) < 0) {
              self.hitIds.push(e);
              if (e.hitBy && e.hitBy('sword', self)) {
                G.level.spawn('popup', { x: e.cx, y: e.y - 4, text: ':)', color: '#ffe840', altColor: '#ff78b8', life: 0.55 });
              }
            }
          }
        });

        if (G.level.map && G.level.bumpTile) {
          var x0 = Math.max(0, Math.floor((cx - this.r) / T));
          var x1 = Math.min(G.level.map.w - 1, Math.floor((cx + this.r) / T));
          var y0 = Math.max(0, Math.floor((cy - this.r) / T));
          var y1 = Math.min(G.level.map.h - 1, Math.floor((cy + this.r) / T));
          for (var ty = y0; ty <= y1; ty++) {
            for (var tx = x0; tx <= x1; tx++) {
              var bd = G.level.map.def(tx, ty);
              if (bd && bd.item) {
                var bx = tx * T + T / 2, by = ty * T + T / 2;
                if (Math.hypot(bx - cx, by - cy) <= this.r + 4) {
                  G.level.bumpTile(tx, ty, G.level.player);
                }
              }
            }
          }
        }
      }

      if (this.r >= this.maxR) this.remove = true;
    }
    draw(ctx, cam) {
      var a = Math.max(0, 1 - this.r / this.maxR);
      var sx = Math.round(this.x) - cam.ox;
      var sy = Math.round(this.y) - cam.oy;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#ffe838';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, this.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fff9c0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1, this.r - 2), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  if (G.entities && G.entities.register) {
    G.entities.register('veritywave', VerityWave);
  }

  function say(state, catOrText, opts) {
    if (!state) return '';
    opts = opts || {};
    var isCat = !!LINES[catOrText];
    var text = isCat ? pickLine(catOrText) : String(catOrText);
    if (!opts.force && state.talkT > 0) return state.talkText;
    state.talkText = text;
    state.talkT = opts.duration || 2.2;
    state.happyT = Math.max(state.happyT || 0, opts.duration || 2.2);
    if (!opts.noVoice) {
      speakLine(text, { isGreet: catOrText === 'greet' || catOrText === 'win' });
    }
    if (!opts.quiet && G.audio && G.audio.sfx) G.audio.sfx('coin');
    return text;
  }

  function ensureState(holder) {
    if (!holder._verity) {
      holder._verity = {
        active: false,
        x: 0, y: 0,
        age: 0,
        talkText: '',
        talkT: 0,
        happyT: 0,
        waveT: 0,
        waveCool: 0,
        idleTimer: 5.5,
        reactCool: 0,
        lastCoinCount: null,
        lastHurtInvuln: 0,
        spotBox: null,
        orbs: []
      };
    }
    return holder._verity;
  }

  var verity = {
    enabled: loadEnabled(),
    LINES: LINES,
    pickLine: pickLine,
    say: say,
    speak: speakLine,
    // A line spoken in the other player's game (js/net/net.js): play it here whatever the local setting.
    speakRemote: function (text, isGreet) {
      return speakLine(text, { preview: true, remote: true, isGreet: !!isGreet });
    },
    stopVoice: stopVoice,
    ensureState: ensureState,

    setEnabled: function (on) {
      this.enabled = !!on;
      saveEnabled(this.enabled);
      if (!this.enabled) stopVoice();
      return this.enabled;
    },

    toggle: function () {
      this.enabled = !this.enabled;
      saveEnabled(this.enabled);
      if (this.enabled) {
        if (G.audio && G.audio.unlock) G.audio.unlock();
        speakLine(pickLine('greet'), { preview: true, isGreet: true });
      } else {
        stopVoice();
      }
      return this.enabled;
    },

    // Top-left Title screen toggle button (opposite top-right AI Helpers widget)
    handleTitleTap: function (px, py) {
      if (py < 0 || py > 22) return false;
      var w = this.enabled ? 78 : 82;
      if (px >= 1 && px <= 3 + w + 2) {
        this.toggle();
        if (G.audio && G.audio.unlock) G.audio.unlock();
        if (G.audio && G.audio.sfx) G.audio.sfx(this.enabled ? 'powerup' : 'select');
        return true;
      }
      return false;
    },

    drawTitleWidget: function (ctx, t) {
      var on = !!this.enabled;
      var bx = 3, by = 2, bw = on ? 78 : 82, bh = 15;
      var border = on ? (Math.floor(t * 6) % 2 === 0 ? '#ffe838' : '#fcfcfc') : '#606880';
      var bg = on ? '#382a08' : '#181c30';
      ctx.fillStyle = '#000';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = border;
      ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
      ctx.fillStyle = bg;
      ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      // Tiny smiling Verity orb icon right on the button!
      drawVerity(ctx, bx + 9, by + 7.5, { r: 4, age: t || 0, happy: on, noAura: true });
      G.text(ctx, on ? 'VERITY:ON' : 'VERITY:OFF', bx + 17, by + 4, on ? '#ffe838' : '#c0c8dc', { shadow: '#000' });
    },

    waveFromPlayer: function (player) {
      if (!this.enabled || !G.level || !player) return false;
      var st = ensureState(G.level);
      if (st.waveCool > 0) return false;
      st.waveCool = 0.85;
      st.waveT = 0.45;
      say(st, 'wave', { force: true, duration: 1.9, quiet: true });
      if (G.audio && G.audio.sfx) G.audio.sfx('powerup_appear');

      var bodies = player.bodies ? player.bodies() : [player];
      bodies.forEach(function (b) {
        var side = (b.facing || 1) >= 0 ? 1 : -1;
        var ox = b.cx + side * (b.w * 0.55 + 9);
        var oy = b.y - 3;
        G.level.spawn('veritywave', { x: ox, y: oy, maxR: 56 });
      });
      return true;
    },

    updateLevel: function (level, dt) {
      if (!level || !level.player) return;
      var st = ensureState(level);
      var p = level.player;

      if (!this.enabled || p.dead) {
        st.active = false;
        st.spotBox = null;
        return;
      }
      if (level.paused) {
        stopVoice();
        return;
      }

      st.age += dt;
      if (st.talkT > 0) st.talkT -= dt;
      if (st.happyT > 0) st.happyT -= dt;
      if (st.waveT > 0) st.waveT -= dt;
      if (st.waveCool > 0) st.waveCool -= dt;
      if (st.reactCool > 0) st.reactCool -= dt;

      var bodies = p.bodies ? p.bodies() : [p];
      while (st.orbs.length < bodies.length) {
        var idx = st.orbs.length;
        var tb = bodies[idx] || p;
        st.orbs.push({ x: tb.cx + 14, y: tb.y - 6 });
      }
      if (st.orbs.length > bodies.length) st.orbs.length = bodies.length;

      // First frame active: cheerful greeting!
      if (!st.active) {
        st.active = true;
        st.lastCoinCount = G.game.coins || 0;
        st.idleTimer = 6.5;
        for (var fi = 0; fi < bodies.length; fi++) {
          var fb = bodies[fi];
          st.orbs[fi].x = fb.cx + ((fb.facing || 1) >= 0 ? -1 : 1) * (fb.w * 0.55 + 10);
          st.orbs[fi].y = fb.y - 5;
        }
        say(st, 'greet', { force: true, duration: 2.5, quiet: true });
      }

      // Bonus Smile Wave whenever player presses Power (Z), alongside ANY equipped power-up!
      if (G.input && G.input.pressed && G.input.pressed('power') && !level.lockInput && st.waveCool <= 0) {
        this.waveFromPlayer(p);
      }

      // Smoothly float each Verity orb beside its player/clone body
      for (var i = 0; i < bodies.length; i++) {
        var b = bodies[i];
        var orb = st.orbs[i];
        var dir = (b.facing || 1) >= 0 ? -1 : 1;
        var tx = b.cx + dir * (b.w * 0.52 + 11);
        var ty = b.y + 2 + Math.sin(st.age * 3.8 + i * 1.4) * 3.5;
        var k = Math.min(1, dt * 7.5);
        orb.x += (tx - orb.x) * k;
        orb.y += (ty - orb.y) * k;

        // Passive friendly coin magnet (pulls nearby coins gently to you!)
        level.entities.forEach(function (e) {
          if (e.remove || e.type !== 'coin' || e.pop) return;
          var dx = b.cx - e.cx, dy = b.cy - e.cy;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d > 2 && d < 46) {
            var pull = 105 * dt;
            e.x += (dx / d) * pull;
            if (e.baseY != null) e.baseY += (dy / d) * pull;
            else e.y += (dy / d) * pull;
          }
        });
      }

      st.x = st.orbs[0].x;
      st.y = st.orbs[0].y;

      // Context-aware friendly reactions!
      var curCoins = G.game.coins || 0;
      if (st.lastCoinCount != null && curCoins > st.lastCoinCount) {
        if (st.reactCool <= 0 && st.talkT <= 0) {
          say(st, 'coin', { duration: 1.6, quiet: true });
          st.reactCool = 4.5;
        }
      }
      st.lastCoinCount = curCoins;

      if (p.invuln > 0.8 && st.lastHurtInvuln <= 0.8) {
        say(st, 'hurt', { force: true, duration: 2.0, quiet: true });
        st.reactCool = 3.0;
      }
      st.lastHurtInvuln = p.invuln || 0;

      // Spot nearest unopened '?' box to highlight with a sparkle ring
      st.spotBox = null;
      if (level.map) {
        var bx0 = Math.max(0, Math.floor((p.cx - 88) / T));
        var bx1 = Math.min(level.map.w - 1, Math.floor((p.cx + 88) / T));
        var by0 = Math.max(0, Math.floor((p.cy - 72) / T));
        var by1 = Math.min(level.map.h - 1, Math.floor((p.cy + 48) / T));
        var bestD = 999999;
        for (var ty2 = by0; ty2 <= by1; ty2++) {
          for (var tx2 = bx0; tx2 <= bx1; tx2++) {
            var bd = level.map.def(tx2, ty2);
            if (bd && bd.item) {
              var d2 = Math.hypot(tx2 * T + 8 - p.cx, ty2 * T + 8 - p.cy);
              if (d2 < bestD) { bestD = d2; st.spotBox = { tx: tx2, ty: ty2 }; }
            }
          }
        }
      }

      if (level.state === 'won' && st.talkText !== 'WE DID IT!') {
        say(st, 'win', { force: true, duration: 3.0, quiet: true });
        st.reactCool = 99;
      } else if (st.reactCool <= 0 && st.talkT <= 0) {
        var sawRock = false, sawEnemy = false;
        for (var ei = 0; ei < level.entities.length; ei++) {
          var en = level.entities[ei];
          if (!en.isEnemy || !en.alive) continue;
          var ed = Math.hypot(en.cx - p.cx, en.cy - p.cy);
          if (en.type === 'rock' && ed < 92) { sawRock = true; break; }
          if (ed < 68) sawEnemy = true;
        }
        if (sawRock) {
          say(st, 'rock', { duration: 2.1, quiet: true });
          st.reactCool = 7.5;
        } else if (level.onPipe && !level.onPipe.isExit) {
          say(st, 'pipe', { duration: 2.1, quiet: true });
          st.reactCool = 7.0;
        } else if (st.spotBox) {
          say(st, 'box', { duration: 2.0, quiet: true });
          st.reactCool = 8.0;
        } else if (sawEnemy) {
          say(st, 'enemy', { duration: 1.9, quiet: true });
          st.reactCool = 7.5;
        } else if (level.theme === 'ocean' && Math.random() < dt * 0.2) {
          say(st, 'water', { duration: 2.0, quiet: true });
          st.reactCool = 8.5;
        }
      }

      // Sweet idle friendly chat every ~9-12s (voice matches ~10s pacing!)
      st.idleTimer -= dt;
      if (st.idleTimer <= 0 && st.talkT <= 0) {
        say(st, 'idle', { duration: 2.3, quiet: true });
        st.idleTimer = 9.5 + Math.random() * 3.0;
      }
    },

    drawLevel: function (level, ctx, cam) {
      if (!this.enabled || !level || !level._verity || !level._verity.active) return;
      var st = level._verity;
      var p = level.player;

      if (st.spotBox) {
        var sx = st.spotBox.tx * T - cam.ox;
        var sy = st.spotBox.ty * T - cam.oy;
        var pulse = Math.floor(st.age * 8) % 2 === 0;
        ctx.strokeStyle = pulse ? '#ffe838' : '#fff9a8';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx + 0.5, sy + 0.5, T - 1, T - 1);
      }

      var bodies = p && p.bodies ? p.bodies() : (p ? [p] : []);
      for (var i = 0; i < st.orbs.length; i++) {
        var orb = st.orbs[i];
        var b = bodies[i] || p;
        var lookX = b ? (b.facing || 1) * 20 : 0;
        drawVerity(ctx, orb.x - cam.ox, orb.y - cam.oy, {
          r: i === 0 ? 7 : 6,
          age: st.age + i * 0.6,
          talking: i === 0 && st.talkT > 0,
          happy: st.happyT > 0,
          waveT: st.waveT,
          lookX: lookX
        });
      }

      if (st.talkT > 0 && st.talkText && st.orbs[0]) {
        drawVerityBubble(ctx, st.orbs[0].x - cam.ox, st.orbs[0].y - cam.oy - 8, st.talkText);
      }
    }
  };

  G.drawVerity = drawVerity;
  G.drawVerityBubble = drawVerityBubble;
  G.verity = verity;
})();
