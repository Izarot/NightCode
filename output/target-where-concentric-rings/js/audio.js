/* ============================================================
   Ring Rush - Audio Engine (Web Audio API, no external files)
   ============================================================ */
const Sound = (function () {
  let ctx = null;
  let master = null;
  let ready = false;
  let muted = false;
  let noiseBuf = null;
  let musicGain = null;
  let musicNodes = [];
  let musicTimer = null;
  let musicStep = 0;

  const CHORDS = [
    [110.00, 164.81, 220.00, 329.63],
    [98.00, 146.83, 196.00, 293.66],
    [130.81, 196.00, 261.63, 392.00],
    [87.31, 130.81, 174.61, 261.63]
  ];

  function init() {
    if (ready) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
    } catch (e) {
      return false;
    }
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);

    // noise buffer for whoosh / thud
    const len = Math.floor(ctx.sampleRate * 1.0);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    ready = true;
    return true;
  }

  function resume() {
    if (!ready) init();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
  }

  function now() {
    return ctx ? ctx.currentTime : 0;
  }

  function tone(opts) {
    if (!ready || muted) return;
    const t0 = now() + (opts.delay || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(opts.freq, t0);
    if (opts.toFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, opts.toFreq), t0 + opts.dur);
    }
    const vol = opts.vol === undefined ? 0.25 : opts.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, opts.dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + opts.dur + 0.05);
  }

  function noise(opts) {
    if (!ready || muted) return;
    const t0 = now() + (opts.delay || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = opts.filter || 'bandpass';
    filter.frequency.setValueAtTime(opts.freq || 800, t0);
    if (opts.toFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, opts.toFreq), t0 + opts.dur);
    }
    filter.Q.value = opts.q === undefined ? 1.2 : opts.q;
    const g = ctx.createGain();
    const vol = opts.vol === undefined ? 0.2 : opts.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + opts.dur + 0.05);
  }

  /* ---------- Public SFX ---------- */

  function ding() {
    tone({type: 'sine',
      freq: 880,
      toFreq: 1320,
      dur: 0.12,
      vol: 0.3
    });
    tone({
      type: 'triangle',
      freq: 1760,
      dur: 0.08,
      vol: 0.15,
      delay: 0.04
    });
  }

  function ringPass() {
    tone({ type: 'sine', freq: 660, toFreq: 990, dur: 0.18, vol: 0.22 });
    tone({ type: 'sine', freq: 990, toFreq: 1320, dur: 0.14, vol: 0.14, delay: 0.06 });
  }

  function perfect() {
    tone({ type: 'sine', freq: 880, dur: 0.1, vol: 0.25 });
    tone({ type: 'sine', freq: 1108.73, dur: 0.1, vol: 0.25, delay: 0.07 });
    tone({ type: 'sine', freq: 1318.51, dur: 0.16, vol: 0.25, delay: 0.14 });
  }

  function miss() {
    tone({ type: 'sawtooth', freq: 220, toFreq: 110, dur: 0.25, vol: 0.18 });
    noise({ freq: 400, toFreq: 120, dur: 0.2, vol: 0.12, filter: 'lowpass' });
  }

  function crash() {
    noise({ freq: 1200, toFreq: 200, dur: 0.5, vol: 0.35, filter: 'lowpass', q: 0.7 });
    tone({ type: 'sawtooth', freq: 180, toFreq: 40, dur: 0.5, vol: 0.25 });
  }

  function whoosh() {
    noise({ freq: 300, toFreq: 1800, dur: 0.18, vol: 0.12, filter: 'bandpass', q: 2 });
  }

  function collect() {
    tone({ type: 'sine', freq: 1320, dur: 0.08, vol: 0.2 });
    tone({ type: 'sine', freq: 1760, dur: 0.1, vol: 0.18, delay: 0.05 });
  }

  function start() {
    tone({ type: 'triangle', freq: 440, toFreq: 880, dur: 0.2, vol: 0.25 });
    tone({ type: 'sine', freq: 880, toFreq: 1320, dur: 0.25, vol: 0.2, delay: 0.12 });
  }

  function gameOver() {
    tone({ type: 'sawtooth', freq: 440, toFreq: 110, dur: 0.8, vol: 0.22 });
    tone({ type: 'sine', freq: 330, toFreq: 82, dur: 0.9, vol: 0.18, delay: 0.1 });
  }

  /* ---------- Music ---------- */

  function startMusic() {
    if (!ready || muted) return;
    if (musicTimer) return;
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.0;
    musicGain.connect(master);
    musicGain.gain.linearRampToValueAtTime(0.12, now() + 1.5);
    musicStep = 0;
    const stepDur = 0.42;
    function schedule() {
      if (!ready || muted) return;
      const chord = CHORDS[Math.floor(musicStep / 8) % CHORDS.length];
      const t = now() + 0.05;
      for (let i = 0; i < chord.length; i++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = chord[i] * (i === 3 ? 2 : 1);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.08, t + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, t + stepDur * 1.8);
        osc.connect(g);
        g.connect(musicGain);
        osc.start(t);
        osc.stop(t + stepDur * 2);
        musicNodes.push(osc);
      }
      const arp = chord[musicStep % chord.length] * 2;
      const o2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      o2.type = 'sine';
      o2.frequency.value = arp;
      g2.gain.setValueAtTime(0.0001, t);
      g2.gain.exponentialRampToValueAtTime(0.05, t + 0.02);
      g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      o2.connect(g2);
      g2.connect(musicGain);
      o2.start(t);
      o2.stop(t + 0.3);
      musicNodes.push(o2);
      musicStep++;
      if (musicNodes.length > 40) musicNodes.splice(0, 20);
    }
    schedule();
    musicTimer = setInterval(schedule, stepDur * 1000);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    if (musicGain) {
      try {
        musicGain.gain.linearRampToValueAtTime(0.0001, now() + 0.4);
      } catch (e) {}
      const g = musicGain;
      setTimeout(function () {
        try { g.disconnect(); } catch (e) {}
      }, 600);
      musicGain = null;
    }
    musicNodes.forEach(function (n) {
      try { n.stop(); } catch (e) {}
    });
    musicNodes = [];
  }

  function setMuted(m) {
    muted = !!m;
    if (master) {
      master.gain.value = muted ? 0 : 0.55;
    }
    if (muted) stopMusic();
  }

  function isMuted() {
    return muted;
  }

  return {
    init: init,
    resume: resume,
    ding: ding,
    ringPass: ringPass,
    perfect: perfect,
    miss: miss,
    crash: crash,
    whoosh: whoosh,
    collect: collect,
    start: start,
    gameOver: gameOver,
    startMusic: startMusic,
    stopMusic: stopMusic,
    setMuted: setMuted,
    isMuted: isMuted
  };
})();
