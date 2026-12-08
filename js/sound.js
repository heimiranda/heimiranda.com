/* Ambient sound for heimiranda.com: wind in the trees, a distant owl, cicadas, birds and distant thunder,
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

  /* wind in the trees: a soft breeze that comes and goes at its own pace (never in regular
     swells, which is what makes wind sound like waves), carrying a rustle of leaves */
  function wind() {
    // the air itself: a gentle mid-range whoosh, with the deep rumble filtered away
    const air = noise(), ahp = ctx.createBiquadFilter(), abp = ctx.createBiquadFilter(), ag = ctx.createGain();
    ahp.type = "highpass"; ahp.frequency.value = 320;
    abp.type = "bandpass"; abp.frequency.value = 750; abp.Q.value = 0.6;
    ag.gain.value = 0.012;
    air.connect(ahp).connect(abp).connect(ag).connect(amb); air.start();
    // the leaves: a papery rustle, split left and right like branches on both sides
    const leaf = [-0.55, 0.55].map(pan => {
      const src = noise(), bp = ctx.createBiquadFilter(), shelf = ctx.createBiquadFilter(), g = ctx.createGain(), flut = ctx.createGain(), p = ctx.createStereoPanner();
      bp.type = "bandpass"; bp.frequency.value = R(2600, 3400); bp.Q.value = 0.7;
      shelf.type = "highshelf"; shelf.frequency.value = 5000; shelf.gain.value = -6;
      g.gain.value = 0.003; flut.gain.value = 1; p.pan.value = pan;
      src.connect(bp).connect(shelf).connect(flut).connect(g).connect(p).connect(amb); src.start();
      return { g, flut, bp };
    });
    // leaves don't hiss steadily: they patter and flutter, so their loudness jitters very quickly
    const flutter = () => {
      const t = ctx.currentTime;
      leaf.forEach(({ flut }) => {
        flut.gain.cancelScheduledValues(t); flut.gain.setValueAtTime(flut.gain.value, t);
        for (let s = 0.05; s < 2.1; s += R(0.03, 0.09)) flut.gain.linearRampToValueAtTime(Math.random() < 0.15 ? R(0.2, 0.45) : R(0.65, 1.2), t + s);
      });
      later(flutter, 2000);
    };
    // the breeze: picks a new strength every few seconds and drifts there smoothly
    const breeze = () => {
      const t = ctx.currentTime, x = Math.random() < 0.3 ? R(0, 0.15) : R(0.25, 1), ease = R(0.8, 2.2);
      ag.gain.setTargetAtTime(0.012 + 0.05 * x, t, ease);
      leaf.forEach(({ g, bp }) => {
        g.gain.setTargetAtTime(0.003 + R(0.03, 0.045) * x, t + R(0, 0.6), ease);
        bp.frequency.setTargetAtTime(2400 + 1400 * x + R(-200, 200), t, ease * 1.5);
      });
      later(breeze, R(1800, 5200));
    };
    later(flutter, 300); later(breeze, 500);
  }

  /* an owl somewhere far off in the trees: a soft "hoo, hoo-hoo… hooo" now and then */
  function owl() {
    const far = ctx.createBiquadFilter(), echo = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(), bus = ctx.createGain();
    far.type = "lowpass"; far.frequency.value = 900;              // distance softens the edges
    echo.delayTime.value = 0.28; fb.gain.value = 0.28; wet.gain.value = 0.22;
    bus.connect(far).connect(amb);
    far.connect(echo); echo.connect(fb).connect(echo); echo.connect(wet).connect(amb);
    function hoo(t, f, dur, vol, pan) {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), h2 = ctx.createGain(), g = ctx.createGain(), p = ctx.createStereoPanner();
      const breath = noise(), bp = ctx.createBiquadFilter(), bg = ctx.createGain();
      o.type = "sine"; o2.type = "sine";
      o.frequency.setValueAtTime(f * 0.96, t); o.frequency.linearRampToValueAtTime(f * 1.02, t + dur * 0.3); o.frequency.linearRampToValueAtTime(f * 0.93, t + dur);
      o2.frequency.setValueAtTime(f * 1.92, t); o2.frequency.linearRampToValueAtTime(f * 2.04, t + dur * 0.3); o2.frequency.linearRampToValueAtTime(f * 1.86, t + dur);
      h2.gain.value = 0.12;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.08, dur * 0.3));
      g.gain.setValueAtTime(vol * 0.9, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = 4; bg.gain.value = vol * 0.35;  // a little breath in the hoot
      p.pan.value = pan;
      o.connect(g); o2.connect(h2).connect(g); breath.connect(bp).connect(bg).connect(g);
      g.connect(p).connect(bus);
      [o, o2, breath].forEach(n => { n.start(t); n.stop(t + dur + 0.05); });
    }
    const call = () => {
      const t = ctx.currentTime + 0.1, f = R(310, 360), pan = Math.random() < 0.5 ? R(-0.85, -0.45) : R(0.45, 0.85), v = R(0.05, 0.08);
      // the classic rhythm: hoo … hoo-hoo … hooo
      hoo(t, f, 0.42, v * 0.8, pan);
      hoo(t + 0.75, f * 1.04, 0.2, v, pan);
      hoo(t + 1.0, f * 1.04, 0.22, v, pan);
      hoo(t + 1.45, f * 0.97, 0.7, v * 0.9, pan);
      // sometimes it calls again a little later, from the same tree
      later(call, Math.random() < 0.35 ? R(5000, 9000) : R(28000, 60000));
    };
    later(call, R(9000, 15000));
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
      const peak = R(0.16, 0.28), dur = R(4, 7);   // kept far away, so it never swells like surf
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
    if (!amb._built) { wind(); owl(); cicadas(); birds(); thunder(); amb._built = true; }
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
