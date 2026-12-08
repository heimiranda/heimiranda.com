/* Ambient sound for heimiranda.com: wind, cicadas, birds and distant thunder,
   all generated live in the browser. Nothing is downloaded. */
/* ───────── sound: all generated live with Web Audio, nothing downloaded ───────── */
window.Sound = (() => {
  let ctx = null, master, amb, sfx, on = false, noiseBuf, brownBuf;
  const R = (a, b) => a + Math.random() * (b - a);
  // schedulers keep their place while sound is off, and simply wait until it's back on
  const later = (fn, ms) => setTimeout(function tick() { if (on) fn(); else setTimeout(tick, 2000); }, ms);

  function makeBuffers() {
    const len = ctx.sampleRate * 4;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const w = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) w[i] = Math.random() * 2 - 1;
    brownBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const b = brownBuf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.5; }
  }
  function noise(buf = noiseBuf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = Math.random(); return s; }
  function lfo(freq, depth, target, type = "sine") {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = freq; g.gain.value = depth;
    o.connect(g).connect(target); o.start(); return o;
  }

  /* wind + leaves: low rushing air that swells in gusts, with a crisp leafy hiss on top */
  function wind() {
    const src = noise(brownBuf), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    lp.type = "lowpass"; lp.frequency.value = 700; g.gain.value = 0.16;
    lfo(0.06, 350, lp.frequency); lfo(0.045, 0.07, g.gain);
    src.connect(lp).connect(g).connect(amb); src.start();
    const leaves = noise(), hp = ctx.createBiquadFilter(), bp = ctx.createBiquadFilter(), lg = ctx.createGain();
    hp.type = "highpass"; hp.frequency.value = 2400; bp.type = "peaking"; bp.frequency.value = 5200; bp.gain.value = 4;
    lg.gain.value = 0.0;
    leaves.connect(hp).connect(bp).connect(lg).connect(amb); leaves.start();
    const gust = () => {
      const t = ctx.currentTime, peak = R(0.018, 0.045), up = R(1.5, 3), hold = R(1, 3), down = R(2.5, 5);
      lg.gain.cancelScheduledValues(t); lg.gain.setValueAtTime(lg.gain.value, t);
      // leaves flutter: tiny random wobbles while the gust passes
      lg.gain.linearRampToValueAtTime(peak, t + up);
      for (let k = 0; k < 10; k++) lg.gain.linearRampToValueAtTime(peak * R(0.6, 1.15), t + up + (hold * k) / 10);
      lg.gain.linearRampToValueAtTime(0.004, t + up + hold + down);
      later(gust, (up + hold + down) * 1000 + R(3000, 9000));
    };
    later(gust, 800);
  }

  /* cicadas: buzzy high choruses that rise and fade */
  function cicadas() {
    [[5100, 46, -0.5], [4300, 38, 0.6]].forEach(([f, rate, pan], i) => {
      const src = noise(), bp = ctx.createBiquadFilter(), buzz = ctx.createGain(), vol = ctx.createGain(), p = ctx.createStereoPanner();
      bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = 9;
      buzz.gain.value = 0.5; lfo(rate, 0.5, buzz.gain, "square");
      vol.gain.value = 0; p.pan.value = pan;
      src.connect(bp).connect(buzz).connect(vol).connect(p).connect(amb); src.start();
      const chorus = () => {
        const t = ctx.currentTime, peak = R(0.05, 0.11), up = R(3, 6), hold = R(3, 8), down = R(4, 7);
        vol.gain.cancelScheduledValues(t); vol.gain.setValueAtTime(vol.gain.value, t);
        vol.gain.linearRampToValueAtTime(peak, t + up);
        vol.gain.setValueAtTime(peak, t + up + hold);
        vol.gain.linearRampToValueAtTime(0.004, t + up + hold + down);
        later(chorus, (up + hold + down) * 1000 + R(4000, 14000));
      };
      later(chorus, 1500 + i * 4000);
    });
  }

  /* birds: short sweeping chirps in little phrases, from random spots in the stereo field */
  function chirp(t, f0, f1, dur, pan, vol = 0.05) {
    const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
    o.type = "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    p.pan.value = pan; o.connect(g).connect(p).connect(amb); o.start(t); o.stop(t + dur + 0.05);
  }
  function birds() {
    const sing = () => {
      const t = ctx.currentTime + 0.05, pan = R(-0.8, 0.8), kind = Math.floor(R(0, 3));
      if (kind === 0) { const n = Math.floor(R(3, 6)); for (let k = 0; k < n; k++) chirp(t + k * 0.13, R(2600, 3100), R(3800, 4600), 0.09, pan); }
      else if (kind === 1) { chirp(t, 4200, 2600, 0.22, pan, 0.04); chirp(t + 0.3, 4400, 2500, 0.22, pan, 0.04); }
      else { for (let k = 0; k < 7; k++) chirp(t + k * 0.06, 3400 + k * 120, 3000 + k * 100, 0.05, pan, 0.03); }
      later(sing, R(2500, 9000));
    };
    later(sing, 2500);
  }

  /* thunder: a soft, distant rumble now and then */
  function thunder() {
    const roll = () => {
      const t = ctx.currentTime, src = noise(brownBuf), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      lp.type = "lowpass"; lp.frequency.value = R(120, 200); g.gain.value = 0;
      src.connect(lp).connect(g).connect(amb); src.start(t);
      const peak = R(0.5, 0.85), dur = R(4, 7);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak * 0.6, t + 0.5);
      g.gain.linearRampToValueAtTime(peak, t + 1.1); g.gain.linearRampToValueAtTime(peak * 0.5, t + 1.8);
      g.gain.linearRampToValueAtTime(peak * 0.8, t + 2.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.stop(t + dur + 0.1);
      later(roll, R(35000, 80000));
    };
    later(roll, R(14000, 24000));
  }

  /* one-shot sounds for interactions */
  function burst({ dur, type = "bandpass", f0, f1, q = 1, vol = 0.3, shape = "swoosh", buf }) {
    if (!on) return;
    const t = ctx.currentTime, src = noise(buf), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t);
    if (shape === "swoosh") { g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.linearRampToValueAtTime(vol * 0.35, t + dur * 0.6); g.gain.linearRampToValueAtTime(vol * 0.6, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
    else { g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
    src.connect(f).connect(g).connect(sfx); src.start(t); src.stop(t + dur + 0.05);
  }
  const fx = {
    flip() { burst({ dur: 0.55, f0: 900, f1: 3200, q: 0.8, vol: 0.35 }); },
    scratch(len = 1.1) {
      if (!on) return;
      const t = ctx.currentTime, src = noise(), hp = ctx.createBiquadFilter(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      hp.type = "highpass"; hp.frequency.value = 2500; bp.type = "bandpass"; bp.frequency.value = 5500; bp.Q.value = 1.2;
      g.gain.setValueAtTime(0, t);
      for (let s = 0; s < len; s += 0.06) g.gain.linearRampToValueAtTime(Math.random() < 0.25 ? 0.005 : R(0.04, 0.11), t + s);
      g.gain.linearRampToValueAtTime(0.0001, t + len);
      src.connect(hp).connect(bp).connect(g).connect(sfx); src.start(t); src.stop(t + len + 0.05);
    },
    flick() {
      burst({ dur: 0.09, type: "highpass", f0: 2500, vol: 0.35, shape: "tick" });
      setTimeout(() => burst({ dur: 0.3, f0: 1400, f1: 3500, q: 0.7, vol: 0.18 }), 60);
    },
    fold() {
      [0, 140, 300].forEach((d, k) => setTimeout(() => burst({ dur: 0.18, f0: 1200 + k * 500, f1: 2600, q: 1.5, vol: 0.25, shape: "tick" }), d));
    }
  };

  async function enable() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ctx = new AC(); makeBuffers();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      amb = ctx.createGain(); amb.gain.value = 0; amb.connect(master);
      sfx = ctx.createGain(); sfx.gain.value = 0.8; sfx.connect(master);
    }
    await ctx.resume(); on = true;
    if (!amb._built) { wind(); cicadas(); birds(); thunder(); amb._built = true; }
    const t = ctx.currentTime; amb.gain.cancelScheduledValues(t); amb.gain.setValueAtTime(amb.gain.value, t); amb.gain.linearRampToValueAtTime(1, t + 3);
    return true;
  }
  function disable() {
    on = false;
    if (!ctx) return;
    const t = ctx.currentTime; amb.gain.cancelScheduledValues(t); amb.gain.setValueAtTime(amb.gain.value, t); amb.gain.linearRampToValueAtTime(0, t + 0.6);
    setTimeout(() => { if (!on) ctx.suspend(); }, 700);
  }
  return { enable, disable, fx, get on() { return on; } };
})();
