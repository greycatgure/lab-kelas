/* Kantor Lab Bisnis: the background music (see KANTOR.md, section 9).

   There is no music file. The tune is written here as notes, and the page
   plays it itself with the browser's own sound (Web Audio): nothing to
   download, nothing to convert for old iPhones, and it loops without a seam.
   It is a calm tune of 16 bars, about 42 seconds, in C major.

   The first half of this file is the tune as data, with no sound in it, so
   that kantor/tests.js can check it in Node. The second half, Player, turns
   the notes into sound on an AudioContext that kantor/office.js hands it.
   office.js loads this file only after the student's first touch, and only
   when sound is on. */
var KantorMusic = (function () {
  "use strict";

  var BPM = 92, PER_BAR = 8;                 // a bar is 8 steps (eighth notes)
  var STEP = 60 / BPM / 2;                   // seconds per step

  /* Notes are MIDI numbers: 60 is middle C, 12 more is an octave up.
     A chord here is its three notes for the keys, and its root for the bass. */
  var CHORDS = {
    C:  { keys: [60, 64, 67], bass: 48 },
    Am: { keys: [57, 60, 64], bass: 45 },
    F:  { keys: [57, 60, 65], bass: 53 },
    G:  { keys: [59, 62, 67], bass: 55 },
    Dm: { keys: [57, 62, 65], bass: 50 },
    Em: { keys: [59, 64, 67], bass: 52 }
  };
  // One chord per bar; two names mean the bar changes chord half-way.
  var BARS = ["C", "Am", "F", "G",
              "C", "Am", "Dm", "G",
              "F", "G", "Em", "Am",
              "F", "G", "C", ["C", "G"]];

  // The melody, bar by bar: [step in the bar, note, how many steps long].
  var MELODY = [
    [[0, 76, 2], [2, 79, 1], [3, 76, 1], [4, 74, 2], [6, 72, 2]],
    [[0, 69, 3], [3, 72, 1], [4, 76, 2], [6, 74, 2]],
    [[0, 72, 2], [2, 69, 1], [3, 72, 1], [4, 74, 2], [6, 72, 2]],
    [[0, 71, 2], [2, 74, 2], [4, 67, 4]],
    [[0, 76, 2], [2, 79, 1], [3, 76, 1], [4, 74, 2], [6, 72, 2]],
    [[0, 69, 2], [2, 72, 2], [4, 76, 1], [5, 79, 1], [6, 76, 2]],
    [[0, 77, 3], [3, 76, 1], [4, 74, 2], [6, 69, 2]],
    [[0, 71, 2], [2, 74, 2], [4, 79, 3]],
    [[0, 81, 2], [2, 79, 2], [4, 77, 2], [6, 72, 2]],
    [[0, 71, 1], [1, 74, 1], [2, 79, 2], [4, 74, 2], [6, 71, 2]],
    [[0, 79, 2], [2, 76, 2], [4, 71, 2], [6, 76, 2]],
    [[0, 72, 3], [3, 76, 1], [4, 69, 4]],
    [[0, 69, 1], [1, 72, 1], [2, 77, 2], [4, 76, 2], [6, 72, 2]],
    [[0, 74, 2], [2, 71, 2], [4, 74, 1], [5, 76, 1], [6, 74, 2]],
    [[0, 72, 4], [4, 76, 2], [6, 79, 2]],
    [[0, 72, 4], [4, 67, 2], [6, 71, 2]]
  ];

  var STEPS = BARS.length * PER_BAR;

  /* What sounds at each step of the loop, worked out once:
       { voice: "melodi" | "kunci" | "bas" | "tik", note, steps }
     Under the melody, every bar has the same quiet pattern: the bass on the
     first beat, on the third and before the next bar; the chord on beats two
     and four; a soft tick on beats two and four. */
  var EVENTS = (function () {
    var out = [], k;
    for (k = 0; k < STEPS; k++) out.push([]);
    BARS.forEach(function (name, bar) {
      var first = CHORDS[typeof name === "string" ? name : name[0]], second = CHORDS[typeof name === "string" ? name : name[1]];
      var at = bar * PER_BAR;
      out[at].push({ voice: "bas", note: first.bass, steps: 3 });
      out[at + 4].push({ voice: "bas", note: second.bass, steps: 2 });
      out[at + 6].push({ voice: "bas", note: second.bass + 7, steps: 2 });
      [[2, first], [6, second]].forEach(function (c) {
        c[1].keys.forEach(function (n) { out[at + c[0]].push({ voice: "kunci", note: n, steps: 2 }); });
        out[at + c[0]].push({ voice: "tik", note: 0, steps: 1 });
      });
      MELODY[bar].forEach(function (m) { out[at + m[0]].push({ voice: "melodi", note: m[1], steps: m[2] }); });
    });
    return out;
  })();
  function at(step) { return EVENTS[((step % STEPS) + STEPS) % STEPS]; }
  function hertz(note) { return 440 * Math.pow(2, (note - 69) / 12); }

  /* ---- The player ----------------------------------------------------------
     new Player(ctx) plays the loop on an AudioContext. Notes are handed to the
     browser a little ahead of time (AHEAD seconds), by a timer; the browser
     then plays each at its exact moment, so the beat stays even when the page
     is busy drawing.

       start()   play, from where it stopped, coming in softly
       pause()   go quiet at once; nothing more is handed over
       stop()    pause, and let go of the timer
     LEVEL is how loud the whole tune is: background music, well below a click. */
  var AHEAD = 0.6, EVERY = 150, LEVEL = 0.2;

  function Player(ctx) {
    var out = ctx.createGain();
    out.gain.value = 0;
    out.connect(ctx.destination);
    // The chords go through a filter that takes their edge off.
    var soft = ctx.createBiquadFilter();
    soft.type = "lowpass";
    soft.frequency.value = 1800;
    soft.connect(out);
    var noise = null, step = 0, next = 0, timer = null, playing = false, count = 0;

    // One note: a wave that comes in over `attack` seconds, falls to `hold` of its
    // loudness by the end of the note, and dies away over `release` seconds.
    function tone(wave, freq, t, dur, loud, attack, hold, release, to) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = wave;
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(loud, t + attack);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, loud * hold), t + dur);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release);
      o.connect(g);
      g.connect(to);
      o.start(t);
      o.stop(t + dur + release + 0.05);
      count++;
    }
    // A soft tick: a very short hiss.
    function tick(t) {
      if (!noise) {
        noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.04), ctx.sampleRate);
        var d = noise.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      }
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise;
      f.type = "highpass";
      f.frequency.value = 5000;
      g.gain.value = 0.09;
      s.connect(f); f.connect(g); g.connect(out);
      s.start(t);
      count++;
    }
    var VOICES = {
      // A plucked, bell-like tone: the note and, quietly, the note an octave up.
      melodi: function (n, t) {
        var dur = n.steps * STEP;
        tone("sine", hertz(n.note), t, dur, 0.5, 0.012, 0.25, 0.3, out);
        tone("triangle", hertz(n.note + 12), t, dur * 0.6, 0.1, 0.008, 0.1, 0.15, out);
      },
      kunci: function (n, t) { tone("triangle", hertz(n.note), t, n.steps * STEP * 0.9, 0.13, 0.03, 0.7, 0.25, soft); },
      // Not too low: a phone's small speaker cannot play a deep bass.
      bas: function (n, t) { tone("triangle", hertz(n.note), t, n.steps * STEP * 0.92, 0.4, 0.015, 0.55, 0.12, out); },
      tik: function (n, t) { tick(t); }
    };

    // Hand over every step that begins within the next AHEAD seconds.
    function schedule() {
      if (!playing) return;
      var until = ctx.currentTime + AHEAD;
      while (next < until) {
        var list = at(step);
        for (var i = 0; i < list.length; i++) VOICES[list[i].voice](list[i], next);
        next += STEP;
        step = (step + 1) % STEPS;
      }
    }

    this.start = function () {
      if (playing) return;
      playing = true;
      // Begin after anything that was handed over before a pause has passed, unheard.
      var t = ctx.currentTime + AHEAD + 0.1;
      if (next < t) next = t;
      out.gain.cancelScheduledValues(ctx.currentTime);
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.03);       // whatever is still sounding from before fades out
      out.gain.setValueAtTime(0, next);
      out.gain.linearRampToValueAtTime(LEVEL, next + 1.2);
      schedule();
      if (!timer) timer = setInterval(schedule, EVERY);
    };
    this.pause = function () {
      if (!playing) return;
      playing = false;
      out.gain.cancelScheduledValues(ctx.currentTime);
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    };
    this.stop = function () {
      this.pause();
      if (timer) { clearInterval(timer); timer = null; }
    };
    this.schedule = schedule;
    // For checks by script.
    this.state = function () { return { playing: playing, step: step, next: next, notes: count }; };
  }

  var api = { BPM: BPM, PER_BAR: PER_BAR, STEP: STEP, STEPS: STEPS, BARS: BARS, CHORDS: CHORDS, MELODY: MELODY,
              AHEAD: AHEAD, LEVEL: LEVEL, at: at, hertz: hertz, Player: Player };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return api;
})();
