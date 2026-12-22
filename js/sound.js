/* Furnace, breath and the ring of cold glass, all synthesised. Off until asked. */
const Sfx = (() => {
  let ac, out, nb, room, br, fire, on = false;
  const noise = (type, f, q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return { g, b }; };
  const init = () => { if (ac) return; ac = new (window.AudioContext || window.webkitAudioContext)(); nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination); room = noise('lowpass', 150, .7); br = noise('bandpass', 620, .8); fire = noise('lowpass', 420, .6); };
  const to = (p, v, t = .12) => p.setTargetAtTime(v, ac.currentTime, t);
  return {
    set(v) { on = v; if (v) { init(); ac.resume(); } if (ac) to(out.gain, v ? .7 : 0, .1); }, get on() { return on; },
    mood(heat, breath) { if (!on) return; to(room.g.gain, heat * .5, .3); to(br.g.gain, breath * .16); to(br.b.frequency, 480 + breath * 420); },
    fire() { if (!on) return; to(fire.g.gain, .55, .1); setTimeout(() => to(fire.g.gain, 0, .35), 900); },
    ting(size = 1, v = .3) { if (!on) return; const f = 2300 / Math.pow(size, 1.1), t = ac.currentTime; [[1, 1, 2.6], [2.32, .6, 1.7], [4.25, .35, 1], [6.63, .2, .6]].forEach(([m, a, d]) => [0, 2.2].forEach(b => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m + b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a * .5, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .1); })); }
  };
})();
