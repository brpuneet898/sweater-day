/* Generative soundtrack made with WebAudio (no audio files needed):
   warm pads + music-box melody + wind + fire crackle. */
K.audio = (function () {
  let ctx, master, wet, dry, windGain, fireGain, noiseBuf, muted = false, started = false;
  let mood = 'welcome', chordIdx = 0, nextChord = 0, nextNote = 0;
  const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

  const MOODS = {
    welcome: { chords: [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59]], scale: [72, 74, 76, 79, 81, 84], notes: 0.5, wind: 0.05, fire: 0, pad: 0.07 },
    forest:  { chords: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]], scale: [69, 72, 74, 76, 79], notes: 0.22, wind: 0.5, fire: 0, pad: 0.06 },
    romance: { chords: [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]], scale: [74, 76, 78, 81, 83, 86], notes: 0.6, wind: 0.12, fire: 0.5, pad: 0.085 },
    reveal:  { chords: [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59]], scale: [72, 76, 79, 81, 84], notes: 0.45, wind: 0.08, fire: 0, pad: 0.06 },
    lake:    { chords: [[41, 48, 53, 57], [46, 53, 58, 62], [43, 50, 55, 60], [48, 55, 60, 64]], scale: [72, 74, 77, 79, 81, 84], notes: 0.5, wind: 0.1, fire: 0, pad: 0.08 },
    finale:  { chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 62]], scale: [72, 74, 76, 79, 81, 84, 86], notes: 0.8, wind: 0.04, fire: 0, pad: 0.1 }
  };

  function makeReverb() {
    const len = ctx.sampleRate * 3.2, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    const conv = ctx.createConvolver(); conv.buffer = buf; return conv;
  }

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination);
    dry = ctx.createGain(); dry.gain.value = 0.7; dry.connect(master);
    const rev = makeReverb(); wet = ctx.createGain(); wet.gain.value = 0.9; rev.connect(wet); wet.connect(master);
    wet.input = rev;

    // noise buffer
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // wind
    const ws = ctx.createBufferSource(); ws.buffer = noiseBuf; ws.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 450; bp.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11; const lg = ctx.createGain(); lg.gain.value = 250;
    lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
    ws.connect(bp); bp.connect(windGain); windGain.connect(master); ws.start();

    fireGain = ctx.createGain(); fireGain.gain.value = 0; fireGain.connect(master);
    setInterval(schedule, 200);
  }

  function pad(freq, t0, dur, vol) {
    [-6, 5].forEach((det) => {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq; o.detune.value = det;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.4);
      g.gain.linearRampToValueAtTime(0, t0 + dur + 2);
      o.connect(f); f.connect(g); g.connect(dry); g.connect(wet.input);
      o.start(t0); o.stop(t0 + dur + 2.2);
    });
  }

  function pluck(freq, t0, vol) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = freq * 2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);
    const g2 = ctx.createGain(); g2.gain.value = 0.25;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dry); g.connect(wet.input);
    o.start(t0); o2.start(t0); o.stop(t0 + 2.5); o2.stop(t0 + 2.5);
  }

  function crackle(t0) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2200 + Math.random() * 3000;
    const g = ctx.createGain(); const v = Math.random() * 0.5;
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.03 + Math.random() * 0.05);
    s.connect(hp); hp.connect(g); g.connect(fireGain);
    s.start(t0, Math.random() * 2, 0.12);
  }

  function schedule() {
    if (!started || ctx.state !== 'running') return;
    const m = MOODS[mood], now = ctx.currentTime;
    if (now >= nextChord - 0.3) {
      const ch = m.chords[chordIdx++ % m.chords.length];
      ch.forEach((n, i) => pad(midi(n), Math.max(now, nextChord) + i * 0.08, 7.5, m.pad));
      nextChord = Math.max(now, nextChord) + 8;
    }
    while (nextNote < now + 0.5) {
      if (nextNote < now) nextNote = now;
      if (Math.random() < m.notes) pluck(midi(K.pick(m.scale)), nextNote, 0.05 + Math.random() * 0.04);
      nextNote += 0.55 + Math.random() * 0.9;
    }
    windGain.gain.setTargetAtTime(m.wind * 0.12, now, 2);
    fireGain.gain.setTargetAtTime(m.fire, now, 2);
    if (m.fire > 0) for (let i = 0; i < 3; i++) if (Math.random() < 0.55) crackle(now + Math.random() * 0.2);
  }

  return {
    start() {
      if (started) { if (ctx.state === 'suspended') ctx.resume(); return; }
      try { init(); ctx.resume(); started = true; nextChord = ctx.currentTime; nextNote = ctx.currentTime; } catch (e) { console.warn('audio unavailable', e); }
    },
    setMood(m) { if (MOODS[m]) { mood = m; if (started) nextChord = Math.max(ctx.currentTime, nextChord - 4); } },
    setMuted(v) { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : 0.9, ctx.currentTime, 0.1); },
    get muted() { return muted; },
    chime() { // little celebration arpeggio
      if (!started) return;
      [72, 76, 79, 84, 88].forEach((n, i) => pluck(midi(n), ctx.currentTime + i * 0.11, 0.09));
    },
    blip() { if (started) pluck(midi(K.pick([84, 86, 88, 91])), ctx.currentTime, 0.05); }
  };
})();
