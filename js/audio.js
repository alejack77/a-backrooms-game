/* WebAudio beds and one-shots. No samples, no external assets. */
(function () {
  "use strict";
  const ABG = (window.ABG = window.ABG || {});

  const MELODY = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 698.46, 659.25, 523.25, 440, 493.88, 523.25];

  const PRESETS = {
    hum:      { osc: [[55, "sawtooth", 0.02], [110, "triangle", 0.008]], noise: 0.02, nf: 420, wet: 0.12, drip: 0, buzz: 1400, song: { notes: [110, 110, 130.8, 98, 110, 146.8, 130.8, 87.3], step: 0.72, wave: "sawtooth", vol: 0.012, bass: true } },
    drip:     { osc: [[48, "sine", 0.03], [72, "triangle", 0.015]], noise: 0.03, nf: 280, wet: 0.22, drip: 2.4 },
    pipe:     { osc: [[42, "sawtooth", 0.035], [63, "sawtooth", 0.02], [97, "triangle", 0.012]], noise: 0.04, nf: 600, wet: 0.38, drip: 1.6, buzz: 180 },
    electric: { osc: [[60, "sawtooth", 0.03], [120, "square", 0.012], [180, "sawtooth", 0.008]], noise: 0.02, nf: 900, wet: 0.2, drip: 0, buzz: 2400 },
    calm:     { osc: [[196, "sine", 0.015], [246.9, "sine", 0.01]], noise: 0.01, nf: 700, wet: 0.55, drip: 1.8, song: { notes: [196, 246.9, 293.7, 246.9, 220, 174.6, 196, 164.8], step: 0.62, wave: "sine", vol: 0.02, bass: true } },
    sublime:  { osc: [[220, "sine", 0.018], [277.2, "sine", 0.012], [329.6, "triangle", 0.01]], noise: 0.008, nf: 900, wet: 0.4, drip: 2.6 },
    office:   { osc: [[70, "triangle", 0.02], [140, "sine", 0.01]], noise: 0.016, nf: 500, wet: 0.14, drip: 0, buzz: 900 },
    hotel:    { osc: [[92, "triangle", 0.02], [110, "sine", 0.016], [138, "sine", 0.008]], noise: 0.02, nf: 350, wet: 0.36, drip: 3.2 },
    dark:     { osc: [[36, "sine", 0.035], [54, "triangle", 0.012]], noise: 0.028, nf: 180, wet: 0.28, drip: 0, song: { notes: [73, 69, 77.8, 65.4, 82.4, 61.7, 73, 55], step: 0.95, wave: "triangle", vol: 0.016, bass: true } },
    hush:     { osc: [[46, "sine", 0.012], [52, "sine", 0.006]], noise: 0.004, nf: 140, wet: 0.45, drip: 0 },
    ocean:    { osc: [[40, "sine", 0.028], [60, "sine", 0.016]], noise: 0.055, nf: 220, wet: 0.55, drip: 1.3, song: { notes: [49, 55, 41.2, 61.7, 49, 36.7, 43.7, 55], step: 1.15, wave: "sine", vol: 0.018, bass: true } },
    cave:     { osc: [[46, "sine", 0.03], [69, "triangle", 0.012]], noise: 0.025, nf: 300, wet: 0.5, drip: 1.1 },
    night:    { osc: [[52, "sine", 0.02], [78, "triangle", 0.012]], noise: 0.035, nf: 500, wet: 0.2, drip: 0 },
    city:     { osc: [[58, "sawtooth", 0.015], [87, "triangle", 0.012]], noise: 0.04, nf: 320, wet: 0.28, drip: 2.8 },
    party:    { osc: [], noise: 0.01, nf: 1200, wet: 0.18, drip: 0, party: true },
    alarm:    { osc: [[46, "sawtooth", 0.03], [92, "square", 0.01]], noise: 0.02, nf: 400, wet: 0.1, drip: 0, song: { notes: [440, 440, 349.2, 349.2, 523.3, 523.3, 349.2, 293.7], step: 0.13, wave: "square", vol: 0.02, siren: true } },
    motion:   { osc: [[196, "triangle", 0.01]], noise: 0.02, nf: 900, wet: 0.2, drip: 0, song: { notes: [523.3, 494, 587.3, 440, 659.3, 415.3, 392, 466.2], step: 0.36, wave: "square", vol: 0.014 } },
    wind:     { osc: [[90, "sine", 0.012], [140, "triangle", 0.008]], noise: 0.045, nf: 700, wet: 0.32, drip: 0, song: { notes: [220, 196, 246.9, 174.6, 220, 164.8], step: 1.35, wave: "sine", vol: 0.012 } },
    end:      { osc: [[174, "sine", 0.016], [220, "sine", 0.01], [261, "triangle", 0.008]], noise: 0.01, nf: 600, wet: 0.42, drip: 4.5 }
  };

  const audio = {
    tension: 0,
    scareKnock: 0,
    scareStep: 0,
    ctx: null,
    master: null,
    delay: null,
    wet: null,
    bed: null,
    mode: "none",
    noise: null,
    nextNote: 0,
    note: 0,
    nextDrip: 0,
    heartNext: 0,
    musicVol: 0.7,
    muted: false
  };
  ABG.audio = audio;

  function ctx() {
    return audio.ctx;
  }

  audio.unlock = function () {
    if (audio.dead) return;
    try {
      if (!audio.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audio.ctx = new AC();
        audio.master = audio.ctx.createGain();
        audio.master.gain.value = 0.42;
        audio.master.connect(audio.ctx.destination);
        audio.music = audio.ctx.createGain();
        audio.music.gain.value = audio.musicVol == null ? 0.7 : audio.musicVol;
        audio.music.connect(audio.master);
        audio.delay = audio.ctx.createDelay(1.0);
        audio.delay.delayTime.value = 0.37;
        const fb = audio.ctx.createGain();
        fb.gain.value = 0.32;
        audio.delay.connect(fb);
        fb.connect(audio.delay);
        audio.wet = audio.ctx.createGain();
        audio.wet.gain.value = 1;
        audio.delay.connect(audio.wet);
        audio.wet.connect(audio.master);
        const n = audio.ctx.sampleRate * 2;
        audio.noise = audio.ctx.createBuffer(1, n, audio.ctx.sampleRate);
        const d = audio.noise.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        const drone = audio.ctx.createOscillator();
        drone.type = "sine";
        drone.frequency.value = 42;
        const dg = audio.ctx.createGain();
        dg.gain.value = 0;
        drone.connect(dg);
        dg.connect(audio.master);
        drone.start();
        audio.droneGain = dg;
        audio.droneOsc = drone;
      }
      if (audio.ctx.state === "suspended") {
        const resumed = audio.ctx.resume();
        if (resumed && resumed.catch) resumed.catch(function () { audio.dead = true; audio.ctx = null; });
      }
    } catch (e) {
      audio.dead = true;
      audio.ctx = null;
    }
  };

  function envGain(t, vol, attack, dur, dest) {
    const g = ctx().createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(dest || audio.master);
    return g;
  }

  function tone(freq, dur, vol, type, dest, slide) {
    if (!ctx()) return;
    const t = ctx().currentTime;
    const o = ctx().createOscillator();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
    const g = envGain(t, vol, 0.02, dur, dest);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function burst(dur, vol, freq, q, dest) {
    if (!ctx() || !audio.noise) return;
    const t = ctx().currentTime;
    const src = ctx().createBufferSource();
    src.buffer = audio.noise;
    const f = ctx().createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    f.Q.value = q || 0.7;
    const g = envGain(t, vol, 0.005, dur, dest);
    src.connect(f);
    f.connect(g);
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.02);
  }

  audio.stop = function () {
    audio.mode = "none";
    audio.tension = 0;
    if (!audio.bed || !ctx()) {
      audio.bed = null;
      return;
    }
    const b = audio.bed;
    audio.bed = null;
    try {
      const t = ctx().currentTime;
      b.gain.gain.cancelScheduledValues(t);
      b.gain.gain.setValueAtTime(b.gain.gain.value, t);
      b.gain.gain.linearRampToValueAtTime(0, t + 0.3);
      setTimeout(function () {
        b.nodes.forEach(function (n) { try { n.stop(); } catch (e) { /* already stopped */ } });
        try { b.gain.disconnect(); } catch (e2) { /* noop */ }
      }, 450);
    } catch (e) { /* noop */ }
  };

  audio.start = function (name) {
    try {
      audio.unlock();
      if (!ctx()) return;
      audio.stop();
      startBed(name);
    } catch (e) {
      audio.bed = null;
    }
  };

  function startBed(name) {
    const preset = PRESETS[name] || PRESETS.hum;
    audio.mode = name;
    const t = ctx().currentTime;
    const gain = ctx().createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(1, t + 0.8);
    gain.connect(audio.music || audio.master);
    const send = ctx().createGain();
    send.gain.value = preset.wet || 0;
    gain.connect(send);
    send.connect(audio.delay);
    const nodes = [];
    if (preset.osc && preset.osc.length) {
      const bus = ctx().createGain();
      bus.gain.value = 1;
      bus.connect(gain);
      preset.osc.forEach(function (spec) {
        const o = ctx().createOscillator();
        o.type = spec[1];
        o.frequency.value = spec[0];
        const g = ctx().createGain();
        g.gain.value = spec[2];
        o.connect(g);
        g.connect(bus);
        o.start();
        nodes.push(o);
      });
      if (preset.buzz) {
        const bp = ctx().createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = preset.buzz;
        bp.Q.value = 4;
        const hg = ctx().createGain();
        hg.gain.value = 0.02;
        bp.connect(hg);
        hg.connect(gain);
        const o = ctx().createOscillator();
        o.type = "sawtooth";
        o.frequency.value = 120;
        o.connect(bp);
        o.start();
        nodes.push(o);
        const lfo = ctx().createOscillator();
        const lg = ctx().createGain();
        lfo.frequency.value = name === "electric" ? 9 : 6.5;
        lg.gain.value = 0.01;
        lfo.connect(lg);
        lg.connect(hg.gain);
        lfo.start();
        nodes.push(lfo);
      }
    }
    if (preset.noise) {
      const src = ctx().createBufferSource();
      src.buffer = audio.noise;
      src.loop = true;
      const f = ctx().createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = preset.nf || 400;
      const g = ctx().createGain();
      g.gain.value = preset.noise;
      src.connect(f);
      f.connect(g);
      g.connect(gain);
      src.start();
      nodes.push(src);
    }
    if (name !== "calm") {
      const bp = ctx().createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = name === "party" ? 1600 : name === "alarm" ? 880 : 2800;
      bp.Q.value = 5;
      const hg = ctx().createGain();
      hg.gain.value = name === "party" || name === "alarm" ? 0.005 : 0.01;
      const buzz = ctx().createOscillator();
      buzz.type = "sawtooth";
      buzz.frequency.value = 120;
      buzz.connect(bp);
      bp.connect(hg);
      hg.connect(gain);
      buzz.start();
      nodes.push(buzz);
      const lfo = ctx().createOscillator();
      const lg = ctx().createGain();
      lfo.frequency.value = 6.5;
      lg.gain.value = hg.gain.value * 0.55;
      lfo.connect(lg);
      lg.connect(hg.gain);
      lfo.start();
      nodes.push(lfo);
    }
    audio.bed = { gain: gain, nodes: nodes, preset: preset };
    audio.nextNote = ctx().currentTime + 0.2;
    audio.nextDrip = ctx().currentTime + 1;
    audio.note = 0;
    audio.scareKnock = ctx().currentTime + 2;
    audio.scareStep = ctx().currentTime + 3;
  };

  function partyNote() {
    const ten = ABG.clamp(audio.tension || 0, 0, 1);
    let freq = MELODY[audio.note % MELODY.length];
    audio.note++;
    if (ten > 0.45 && Math.random() < ten) freq *= ten > 0.75 ? 1.414 : 0.944;
    const dur = 0.16 + (1 - ten) * 0.08;
    const vol = 0.03 + ten * 0.03;
    tone(freq, dur, vol, ten > 0.5 ? "square" : "triangle");
    tone(freq / 2, dur, 0.016, "sine");
    if (ten > 0.35) tone(freq * 1.414, dur * 0.7, 0.02 * ten, "sawtooth");
    return ten > 0.55 ? 0.11 : 0.24;
  }

  audio.tick = function () {
    if (audio.dead || !ctx() || !audio.bed) return;
    try {
      tickBed();
    } catch (e) { /* a dead audio device must not stop the frame */ }
  };

  function tickBed() {
    let t;
    try { t = ctx().currentTime; } catch (e) { return; }
    if (audio.droneGain) {
      const amt = Math.max(0, (audio.dread || 0) - 0.08);
      audio.droneGain.gain.setTargetAtTime(amt * 0.055, t, 0.25);
      if (audio.droneGain.gain.value > 0.01) audio.droneOsc && (audio.droneOsc.frequency.setTargetAtTime(36 + amt * 18, t, 0.4));
    }
    const preset = audio.bed.preset;
    if (preset.party && t > audio.nextNote) {
      audio.nextNote = t + partyNote();
    }
    const generic = { notes: [98, 87.3, 110, 82.4, 98, 73.4, 92.5, 77.8], step: 0.84, wave: "triangle", vol: 0.013, bass: true };
    if (!preset.party && t > audio.nextNote) {
      const song = preset.song || generic;
      const note = song.notes[audio.note % song.notes.length];
      audio.note++;
      const dest = audio.music || audio.master;
      const vol = (song.vol || 0.02) * (audio.muted ? 0 : 1);
      if (vol > 0) {
        tone(note, song.step * 0.85, vol, song.wave || "sine", dest);
        if (song.bass) tone(note / 2, song.step, vol * 0.6, "sine", dest);
        if (song.siren) tone(note * 1.5, 0.08, vol * 0.5, "sawtooth", dest);
      }
      audio.nextNote = t + song.step * (0.92 + Math.random() * 0.12);
    }
    if (preset.drip && t > audio.nextDrip) {
      audio.nextDrip = t + preset.drip * (0.6 + Math.random());
      tone(900 + Math.random() * 1400, 0.12, 0.03, "sine", audio.delay);
    }
    if (audio.mode !== "calm") {
      if (t > audio.scareKnock) {
        audio.scareKnock = t + 5 + Math.random() * 8;
        tone(64 + Math.random() * 36, 0.07, 0.035, "sine");
        burst(0.05, 0.028, 160, 0.7);
      }
      if (t > audio.scareStep) {
        audio.scareStep = t + 2.4 + Math.random() * 5.5;
        burst(0.06, 0.022, 130, 0.45);
        tone(88, 0.05, 0.016, "triangle");
      }
    }
  };

  audio.gun = function () {
    burst(0.09, 0.22, 900, 0.6);
    tone(180, 0.12, 0.06, "square", null, 50);
  };
  audio.hit = function () {
    burst(0.06, 0.12, 1800, 1.2);
    tone(320, 0.08, 0.04, "square", null, 90);
  };
  audio.hurt = function () {
    tone(110, 0.22, 0.08, "sawtooth", null, 48);
    burst(0.1, 0.1, 200, 0.5);
  };
  audio.step = function (wet) {
    burst(wet ? 0.16 : 0.07, wet ? 0.08 : 0.05, wet ? 700 : 220, wet ? 1.2 : 0.6);
  };
  audio.distant = function () {
    burst(0.1, 0.04, 180, 0.8, audio.delay);
  };
  audio.noAmmo = function () { tone(140, 0.05, 0.04, "square"); };
  audio.locked = function () { tone(90, 0.08, 0.05, "square"); burst(0.04, 0.05, 200, 1); };
  audio.door = function () {
    burst(0.3, 0.08, 300, 0.5);
    tone(220, 0.4, 0.04, "sawtooth", null, 70);
  };
  audio.scare = function () {
    tone(280, 0.35, 0.07, "sawtooth", null, 40);
    tone(290, 0.35, 0.05, "square", null, 55);
    burst(0.3, 0.12, 800, 0.4);
  };
  audio.giggle = function () {
    if (!ctx()) return;
    const t0 = ctx().currentTime;
    for (let i = 0; i < 3; i++) {
      const o = ctx().createOscillator();
      const g = ctx().createGain();
      const t = t0 + i * 0.07;
      o.type = "sine";
      o.frequency.value = 680 + Math.random() * 820;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.045, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.connect(g);
      g.connect(audio.master);
      o.start(t);
      o.stop(t + 0.1);
    }
  };
  audio.horn = function () {
    tone(523, 0.18, 0.05, "square");
    tone(659, 0.22, 0.04, "square");
    burst(0.2, 0.06, 1500, 0.4);
  };
  audio.zap = function () {
    burst(0.12, 0.1, 2500, 0.6);
    tone(800, 0.08, 0.04, "square", null, 120);
  };
  audio.heart = function (on, fast) {
    if (!on || !ctx()) return;
    const t = ctx().currentTime;
    if (t < audio.heartNext) return;
    audio.heartNext = t + (fast ? 0.42 : 0.78);
    tone(58, 0.12, 0.07, "sine");
    tone(42, 0.16, 0.04, "sine");
  };
  audio.static = function (amt) {
    if (!ctx() || amt < 0.05) return;
    burst(0.08, 0.03 + amt * 0.05, 1400, 0.4);
  };
  /* One sound each creature keeps. No speech, no gore. */
  audio.voice = function (kind) {
    if (!ctx()) return;
    if (kind === "click") {
      burst(0.03, 0.06, 2200, 2);
      burst(0.02, 0.04, 900, 3);
      return;
    }
    if (kind === "breath") {
      burst(0.35, 0.045, 180, 0.6);
      tone(70, 0.4, 0.03, "sine");
      return;
    }
    if (kind === "whisper") {
      burst(0.22, 0.035, 1600, 0.5, audio.delay);
      return;
    }
    if (kind === "laugh") {
      audio.giggle();
      tone(180, 0.2, 0.03, "sawtooth", null, 90);
      return;
    }
    if (kind === "static") {
      burst(0.16, 0.05, 800, 0.4);
      return;
    }
    if (kind === "squeak") {
      tone(1600, 0.04, 0.025, "square");
      tone(2200, 0.03, 0.015, "square");
      return;
    }
    if (kind === "wet") {
      tone(140, 0.18, 0.04, "sine", audio.delay);
      burst(0.12, 0.04, 500, 1);
    }
  };
  audio.pickup = function (kind) {
    if (kind === "key") {
      tone(523, 0.12, 0.05, "sine");
      tone(784, 0.18, 0.05, "sine");
      return;
    }
    tone(660, 0.08, 0.04, "sine");
    tone(880, 0.12, 0.04, "triangle");
  };
  audio.win = function () {
    tone(261.6, 0.6, 0.05, "sine");
    tone(329.6, 0.7, 0.04, "sine");
    tone(392, 0.9, 0.04, "triangle");
  };
  audio.rumble = function () {
    tone(34, 0.9, 0.07, "sine");
    tone(46, 0.7, 0.04, "sine");
    burst(0.45, 0.05, 90, 0.4);
  };
  audio.ningenGroan = function () {
    if (!ctx()) return;
    const t = ctx().currentTime;
    const g = ctx().createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.15, t + 0.6);
    g.gain.linearRampToValueAtTime(0.09, t + 1.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
    g.connect(audio.master);
    const o = ctx().createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(42, t);
    o.frequency.linearRampToValueAtTime(26, t + 2.4);
    o.frequency.linearRampToValueAtTime(31, t + 3.3);
    o.connect(g);
    o.start(t);
    o.stop(t + 3.7);
    const o2 = ctx().createOscillator();
    o2.type = "sine";
    o2.frequency.setValueAtTime(45.5, t);
    o2.frequency.linearRampToValueAtTime(28, t + 2.6);
    const g2 = ctx().createGain();
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.linearRampToValueAtTime(0.06, t + 0.8);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 3.3);
    o2.connect(g2);
    g2.connect(audio.master);
    o2.start(t);
    o2.stop(t + 3.4);
    if (audio.noise) {
      const src = ctx().createBufferSource();
      src.buffer = audio.noise;
      const f = ctx().createBiquadFilter();
      f.type = "lowpass";
      f.frequency.setValueAtTime(80, t);
      const gn = ctx().createGain();
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.linearRampToValueAtTime(0.035, t + 0.9);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
      src.connect(f);
      f.connect(gn);
      gn.connect(audio.master);
      src.start(t);
      src.stop(t + 2.9);
    }
  };
  audio.belowRumble = function () {
    if (!ctx()) return;
    const t = ctx().currentTime;
    const o = ctx().createOscillator();
    const g = ctx().createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(38, t);
    o.frequency.linearRampToValueAtTime(28, t + 1.2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    o.connect(g);
    g.connect(audio.master);
    o.start(t);
    o.stop(t + 1.45);
  };
  audio.belowScream = function () {
    if (!ctx()) return;
    const t = ctx().currentTime;
    const out = ctx().createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
    out.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    out.connect(audio.master);
    const o = ctx().createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(620, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 0.6);
    o.connect(out);
    o.start(t);
    o.stop(t + 0.7);
    const o2 = ctx().createOscillator();
    o2.type = "square";
    o2.frequency.setValueAtTime(180, t);
    o2.frequency.exponentialRampToValueAtTime(40, t + 0.7);
    o2.connect(out);
    o2.start(t);
    o2.stop(t + 0.75);
  };
  audio.belowSting = function () {
    if (!ctx()) return;
    const t = ctx().currentTime;
    const g = ctx().createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.08, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    g.connect(audio.master);
    const o = ctx().createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(40, t);
    o.frequency.exponentialRampToValueAtTime(60, t + 0.45);
    o.connect(g);
    o.start(t);
    o.stop(t + 0.75);
  };
  audio.whisperName = function () {
    audio.voice("whisper");
    tone(180, 0.25, 0.02, "sine", audio.delay, 90);
    tone(240, 0.3, 0.015, "sine", audio.delay);
  };
  audio.darkMurmur = function () {
    if (!ctx() || audio.muted) return;
    tone(70 + Math.random() * 30, 0.35, 0.008, "sine", audio.delay, 40);
  };
  audio.die = function () {
    tone(196, 0.5, 0.06, "sine", null, 55);
  };
  audio.applyMusic = function () {
    const v = audio.muted ? 0 : audio.musicVol;
    if (audio.music) audio.music.gain.value = v;
    try {
      localStorage.setItem("abg-music", String(audio.musicVol));
      localStorage.setItem("abg-mute", audio.muted ? "1" : "0");
    } catch (e) { /* private mode */ }
  };
  try {
    const saved = localStorage.getItem("abg-music");
    if (saved != null) audio.musicVol = Math.max(0, Math.min(1, Number(saved)));
    audio.muted = localStorage.getItem("abg-mute") === "1";
  } catch (e) { /* ignore */ }
  const vol = document.getElementById("music-vol");
  const mute = document.getElementById("btn-mute");
  if (vol) {
    vol.value = String(Math.round(audio.musicVol * 100));
    vol.addEventListener("input", function () {
      audio.musicVol = Number(vol.value) / 100;
      audio.muted = audio.musicVol <= 0;
      audio.applyMusic();
      if (mute) mute.textContent = audio.muted ? "Music off" : "Mute music";
    });
  }
  if (mute) {
    mute.textContent = audio.muted ? "Music off" : "Mute music";
    mute.addEventListener("click", function (event) {
      event.stopPropagation();
      audio.muted = !audio.muted;
      mute.textContent = audio.muted ? "Music off" : "Mute music";
      audio.applyMusic();
    });
  }
})();
