'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = matchMedia('(max-width:60rem)');
const COL = {
  cobalt: { n: 'Cobalt', abs: [6.8, 3, .35], tint: [.16, .32, .86], c: '#1f49c9' }, amber: { n: 'Amber', abs: [.45, 2.9, 9], tint: [.95, .56, .1], c: '#e08a16' },
  moss: { n: 'Bottle green', abs: [6.2, 1.25, 5], tint: [.13, .55, .27], c: '#1f8a45' }, rose: { n: 'Rose', abs: [.5, 4.6, 2.3], tint: [.95, .4, .55], c: '#e0607f' },
  smoke: { n: 'Smoke', abs: [3.4, 3.5, 3.1], tint: [.45, .45, .5], c: '#5c5f69' }, clear: { n: 'Clear', abs: [.5, .22, .34], tint: [.86, .95, .91], c: '#cfe0d8' }
};
const RIB = { plain: ['Plain', 0, 0], ribbed: ['Ribbed', 1, 0], twisted: ['Twisted', 1, 1] };
const PRE = [
  { n: 'Harbor', air: .82, len: 1.75, colour: 'moss', rib: 'plain', m: [.95, .8, .82, .95, 1.02, 1.05, 1.06, 1.06, 1.04, 1.02, 1, .98, .95, .92, .9, .88] },
  { n: 'Tall Ship', air: .42, len: 2.75, colour: 'cobalt', rib: 'twisted', m: [1.5, 1.15, .8, .62, .56, .58, .66, .78, .9, 1, 1.06, 1.08, 1.06, 1, .95, .9] },
  { n: 'Onion', air: .95, len: 1.85, colour: 'amber', rib: 'ribbed', m: [1.15, .8, .5, .4, .42, .58, .8, .98, 1.08, 1.12, 1.12, 1.08, 1.02, .95, .9, .86] },
  { n: 'Bucket', air: .6, len: 1.6, colour: 'rose', rib: 'plain', m: [3.4, 2.7, 1.9, 1.5, 1.28, 1.16, 1.08, 1.03, 1, .97, .95, .93, .91, .9, .9, .9] },
  { n: 'Pear', air: .7, len: 2.2, colour: 'smoke', rib: 'twisted', m: [1.35, 1, .82, .78, .8, .86, .94, 1.02, 1.08, 1.1, 1.08, 1.04, 1, .96, .93, .9] }
];

/* ---------- state ---------- */
let F = newForm(), S = { mode: 'idle', heat: 1, day: 0, breath: 0, sway: 0, sv: 0, swayT: 0, rot: 0, ring: 0, x: 0, xv: 0, pipe: -.16, floor: -9, pulse: 0, inn: 0, outt: 0, k: 0, scroll: 0, z: 0, pl: 0, H: 0, cy: 0, cool: 0, mark: -1, markOn: 0 };
let G, P, dirty = true, need = 3, room = 0, holding = false, micOn = null, seen = true, touched = 0;
const stage = $('#stage'), cv = $('#cv'), say = (t, now) => { const e = $('#say'); if (e.textContent !== t) e.textContent = t; };
const rmaxLimit = () => Math.min(1.35, 1.35);
const inches = u => { const q = Math.round(u * 10 / 2.54 * 4) / 4, w = Math.floor(q), f = ['', '¼', '½', '¾'][Math.round((q - w) * 4)]; return `${w || (f ? '' : 0)}${f} in`; };
const price = () => Math.round((95 + 62 * F.len * P.rmax + (F.rib ? 25 : 0)) / 5) * 5;
const spec = () => `${inches(F.len)} tall, ${inches(P.rmax * 2)} wide, ${COL[F.colour].n.toLowerCase()}`;
const ribKey = () => F.rib ? (F.tw ? 'twisted' : 'ribbed') : 'plain';

/* ---------- the wall behind the glass: letters widen as you blow ---------- */
const wc = document.createElement('canvas'); let wKey = '', wStep = -1;
const STR = ['extra-condensed', 'condensed', 'semi-condensed', 'normal', 'semi-expanded', 'expanded', 'extra-expanded'];
function drawWall(force) {
  const w = stage.clientWidth, h = stage.clientHeight, hotNow = S.mode === 'idle' || S.mode === 'work', step = hotNow || wStep < 0 ? (wStep = hotNow ? Math.round(clamp(F.air * 1.25, 0, 1) * 6) : 6) : wStep, key = w + 'x' + h + ':' + step; if (key === wKey && !force) return; wKey = key;
  const q = Math.min(2, 2300 / w); wc.width = Math.round(w * q); wc.height = Math.round(h * q); const c = wc.getContext('2d'); c.scale(q, q); c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
  const tall = w / h < .85, L = tall ? ['Your', 'breath,', 'in glass'] : ['Your breath,', 'in glass'], pad = Math.max(16, w * .036), maxW = w - pad * 2, top = 70, bot = h * (tall ? (h < 752 ? .5 : .68) : .67);
  const font = z => c.font = `900 ${z}px Anybody, "Arial Black", sans-serif`; const st = i => { if ('fontStretch' in c) c.fontStretch = STR[i]; if ('letterSpacing' in c) c.letterSpacing = '-0.03em'; };
  st(6); font(100); const wide = Math.max(...L.map(t => c.measureText(t).width)), z = Math.min(maxW / wide * 100, (bot - top) / L.length / .86); const lh = Math.min((bot - top) / L.length, z * 1.12);
  st(step); font(z); L.forEach((t, i) => { const tw = c.measureText(t).width, y = top + lh * i + (lh + z * .7) / 2; c.fillText(t, i % 2 ? w - pad - tw : pad, y); });
  G && G.tex('W', wc, true); need = 2;
}

/* ---------- rooms ---------- */
const ROOMS = [['sill', 'Windowsill'], ['kitchen', 'Kitchen'], ['table', 'Dinner table']]; const imgs = {}; let want = 0;
const load = i => imgs[i] || (imgs[i] = new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = `img/room-${ROOMS[i][0]}.jpg`; }));
async function setRoom(i) { want = i; try { const m = await load(i); if (want !== i || !G) return; if (S.k > 0) { G.swap(); S.k = 0; } G.tex('B', m); need = 3; if (S.scroll < .05 || calm) { G.swap(); S.k = 0; room = i; need = 2; return; } S.kgo = true; room = i; } catch (e) {} }

/* ---------- the table: everything you blew, then some of ours ---------- */
let tray = [], mine = [], cur = { own: false }, pKey = '', ver = 0;
const asp = () => stage.clientWidth / stage.clientHeight;
const colH = () => { const n = small.matches, L = Math.max(F.len, ...tray.map(t => t.f.len)), R = P.rmax; return Math.max(1.42, n ? Math.max(F.len / (.74 - limH), L / (.76 - limH)) : L / 1.17, (R + .12) / asp() / .92); };
function lineUp() { const n = asp() > 1.15 ? 4 : 2; tray.forEach(t => { if (t.tex && G) G.gl.deleteTexture(t.tex); }); tray = mine.slice(0, n).map(t => ({ f: t.f, own: true })); const used = [F.colour, ...tray.map(t => t.f.colour)]; for (const p of [PRE[1], PRE[2], PRE[0], PRE[3], PRE[4]].filter(p => !used.includes(p.colour)).concat(PRE)) { if (tray.length >= n) break; if (!tray.some(t => t.p === p)) tray.push({ f: Object.assign(preset(p), { flat: 1 }), p }); } tray.forEach(t => { t.P = profile(Object.assign(t.f, { flat: 1 })); }); ver++; }
function place() { /* two on each side of the one in your hand */
  if (!tray.length) return; const H = colH(), W = H * asp() * .95, sides = [tray.filter((t, i) => i % 2 === 0), tray.filter((t, i) => i % 2)]; S.x = 0; S.xv = 0;
  sides.forEach((s, k) => { const sg = k ? 1 : -1, sum = s.reduce((a, t) => a + t.P.rmax * 2, 0), gap = (W - P.rmax - sum) / s.length; let c = P.rmax; s.forEach((t, i) => { t.z = gap > .12 ? (i ? -.25 : -.7) : (i ? -.3 : -1.1); const w = t.P.rmax * 2; let x = c + gap + w / 2; c += gap + w; if (s.length === 1 && gap < -.25 * w) { x = W * .98; t.z = -1.2; } t.x = sg * x * (1 - t.z * .27 / H); }); }); ver++; }
function setPlate() {
  if (S.mode !== 'cold' || S.scroll > .1 || !S.still || !tray.length) return; const w = stage.clientWidth, h = stage.clientHeight, rel = S.cy + F.len, key = [w, h, S.H.toFixed(3), rel.toFixed(3), wKey, ver].join(); if (key !== pKey) { pKey = key; G.pk = 0; } if (G.pk >= 10) return;
  const b = { uT: 0, uH: S.H, uCy: S.cy, uX: 1000, uSway: 0, uHeat: 0, uDay: 1, uFloor: -F.len, uPipe: 9, uRot: 0, uRib: 0, uTw: 0, uL: 1, uR: .5, uIn: 0, uOut: 0, uK: 0, uPulse: 0, uMark: 0, uMarkOn: 0, uRing: 0, uZ: 0, uPl: 0, uAbs: [0, 0, 0], uTint: [0, 0, 0] };
  G.plate(w * full, h * full, b, tray.slice().sort((a, c) => a.z - c.z).map(t => { const f = t.f, c = COL[f.colour], q = 2 * S.H * asp() * (1 - t.z * .27 / S.H); if (!t.tex) { t.tex = G.vessel(); G.shape(t.P.pts, t.tex); } return { tex: t.tex, box: [.5 + (t.x - t.P.rmax - .8) / q, .5 + (t.x + t.P.rmax + f.len * 1.5 + .5) / q], u: Object.assign({}, b, { uCy: rel - f.len, uFloor: -f.len, uX: t.x, uZ: t.z, uL: f.len, uR: t.P.rmax, uRib: f.rib, uTw: f.tw, uRot: t.rot || 0, uAbs: c.abs, uTint: c.tint, uPl: 2 }) }; }));
}
const pick = ([x, y]) => { let best = -1; tray.forEach((t, i) => { const k = 1 - t.z * .27 / S.H, X = x * k, Y = (y - S.cy) * k + S.cy + F.len - t.f.len, s = -Y / t.f.len; if (s > -.02 && s < 1.04 && Math.abs(X - t.x) < wallR(t.f, clamp(s, 0, 1)) + .08 && (best < 0 || t.z > tray[best].z)) best = i; }); return best; };
/* put down the one you hold exactly where it is, take the other */
function swap(i, cycle) {
  const t = tray[i], old = { f: F, P, x: S.x, z: S.z, rot: S.rot, own: cur.own, p: cur.p }; if (S.pl < 1) S.pl = 1; if (t.tex) G.gl.deleteTexture(t.tex); tray.splice(i, 1); cycle && i ? tray.unshift(old) : tray.push(old);
  S.cy += F.len - t.f.len; F = t.f; P = t.P; S.x = t.x; S.z = t.z; S.xv = 0; S.rot = t.rot || 0; S.floor = -F.len; S.ring = 1; cur = { own: t.own, p: t.p }; ver++; dirty = true; need = 3; Sfx.ting(F.len * .8, .35); sync(); order(); $('#spec').textContent = spec(); say(t.p ? `${t.p.n}, one of ours. Change its colour if you like.` : 'One of yours. Drag it past the others.');
}

/* ---------- frame ---------- */
const setTint = () => { const c = COL[F.colour]; document.documentElement.style.setProperty('--tint', c.c); $('#cname').textContent = c.n; };
function step(dt, now) {
  const hot = S.mode === 'idle' || S.mode === 'work', live = hot && S.heat > .33;
  let b = holding ? 1 : 0; if (micOn) b = Math.max(b, micOn()); if (!live || !(S.mode === 'work' || b > .12)) b = 0;
  if (b > .12 && S.mode === 'idle') start(); S.breath += (b - S.breath) * (1 - Math.exp(-dt * 9)); $('#blow').style.setProperty('--b', S.breath.toFixed(3));
  if (hot) {
    if (S.breath > .04) { const g = S.breath * dt * (S.heat > .5 ? 1 : .55); if (P.rmax < rmaxLimit()) F.air = Math.min(1.08, F.air + g * .19); F.len = Math.min(2.9, F.len + g * .19); dirty = true; }
    if (S.mode === 'work') { S.heat = Math.max(.12, S.heat - dt * (.017 + .012 * F.air)); if (S.heat > .5 && F.len < 2.9) { F.len += dt * .010; dirty = true; } }
    if (S.fire > 0) { S.fire -= dt; S.heat = Math.min(1, S.heat + dt * .85); S.pulse = Math.min(1, S.pulse + dt * 4); for (let i = 1; i < NM - 1; i++) F.m[i] += ((F.m[i - 1] + F.m[i + 1]) / 2 - F.m[i]) * dt * .5; dirty = true; } else S.pulse = Math.max(0, S.pulse - dt * 1.6);
    S.rot += dt * 1.5; const t = calm ? 0 : S.swayT + Math.sin(now * .0011) * .022 + S.breath * Math.sin(now * .02) * .008; S.sv += ((t - S.sway) * 26 - S.sv * 3.2) * dt; S.sway += S.sv * dt;
    status();
  }
  if (S.mode === 'cooling') {
    S.cool += dt / (calm ? .4 : 4.2); const c = S.cool; S.heat = Math.max(0, S.heat0 * (1 - ss(0, .72, c))); S.day = clamp((c - .2) / .55, 0, 1); F.flat = ss(0, .35, c); if (c < .45) dirty = true; S.sway *= Math.exp(-dt * 4); S.sv = 0; S.rot += dt * 1.5 * (1 - ss(.3, .9, c));
    if (!S.knock && c > .78) { S.knock = true; S.ring = 1; Sfx.ting(F.len * .8, .4); } if (S.knock) S.pipe += dt * (1.5 + (S.pipe + .2) * 5); S.floor = -F.len - 5 * (1 - ss(.35, .8, c));
    document.body.classList.toggle('hot', S.day < .42); if (c >= 1.12) done();
  }
  if (S.mode === 'cold') { S.pipe = Math.min(9, S.pipe + dt * 9); if (!drag) { S.x += S.xv * dt; S.xv *= Math.exp(-dt * 3.5); const lim = xl(); if (Math.abs(S.x) > lim) { S.x = clamp(S.x, -lim, lim); S.xv *= -.3; } } S.rot += S.xv * dt * 1.6; }
  if (S.ring > .001) { S.ring *= Math.exp(-dt * 3); } else S.ring = 0;
  if (S.kgo) { S.k = Math.min(1, S.k + dt * 1.5); if (S.k >= 1) { G.swap(); S.k = 0; S.kgo = false; } }
  S.markOn += ((touched > now ? 1 : 0) - S.markOn) * (1 - Math.exp(-dt * 8));
  /* camera */
  const asp = stage.clientWidth / stage.clientHeight, r = ss(.12, .75, S.scroll), narrow = small.matches, floorAt = S.mode === 'idle' || S.mode === 'work' ? 0 : ss(.2, .85, S.mode === 'cold' ? 1 : S.cool);
  let H = Math.max(1.42, F.len / Math.min(narrow ? 1.4 : .99, .66 - limH), F.len / (narrow ? (.74 - limH) : 9), (P.rmax + .12) / asp / .92); if (S.mode === 'cold' || S.mode === 'cooling') H = colH(); const Hr = Math.max(1.5, F.len / (.52 - limR), (P.rmax + .15) / asp / .8); const hangCy = -.66 * H, sitCy = -F.len + (narrow ? -limH - .04 : .5) * H; let cy = mix(hangCy, sitCy, floorAt); H = mix(H, Hr, r); cy = mix(cy, -F.len - limR * Hr, r);
  const e = S.H ? 1 - Math.exp(-dt * 5) : 1; S.H += (H - S.H) * e; S.cy += (cy - S.cy) * e; S.still = Math.abs(H - S.H) + Math.abs(cy - S.cy) < .003; if (S.still) { S.H = H; S.cy = cy; } else need = 2;
  if (S.mode === 'cold') { S.z *= Math.exp(-dt * 7); if (Math.abs(S.z) < .002) S.z = 0; if (S.still && G.pk > 0 && S.pl < 1) { const o = S.pl; S.pl = Math.min(1, S.pl + dt * (calm ? 9 : .75)); if (Math.floor(o * 5) !== Math.floor(S.pl * 5)) Sfx.ting(.9 + S.pl, .12); } }
  S.inn = ss(.06, .42, S.scroll); S.outt = ss(.38, .82, S.scroll);
}
const xl = () => Math.max(0, S.H * stage.clientWidth / stage.clientHeight * .86 - P.rmax);
const active = () => S.mode !== 'cold' || Math.abs(S.xv) > .002 || S.ring || S.kgo || S.pipe < 8.9 || S.markOn > .01 || need > 0 || dirty || S.z || (S.scroll < .1 && (S.pl < 1 || G.pk < 10));
let last = 0, slow = 0, fast = 0, full = Math.min(devicePixelRatio || 1, 1.5), res = full, fpsN = 0, moved = false, tries = 0;
let sw = 0; const fit = r => G.size(stage.clientWidth * r, stage.clientHeight * r);
function resize() { if (!G) return; lay(); fit(res); drawWall(); if (stage.clientWidth !== sw) { sw = stage.clientWidth; if (S.mode === 'cold') place(); } need = 3; }
function render(keep) { const c = COL[F.colour]; G.draw({ uT: (performance.now() / 1000) % 1000, uH: S.H, uCy: S.cy, uX: S.x, uSway: S.sway, uHeat: S.heat, uDay: S.day, uFloor: S.floor, uPipe: S.pipe, uRot: S.rot, uRib: F.rib, uTw: F.tw, uL: F.len, uR: P.rmax, uIn: S.inn, uOut: S.outt, uK: S.k * S.k * (3 - 2 * S.k), uPulse: S.pulse, uMark: S.mark, uMarkOn: S.markOn, uRing: S.ring * Math.sin(performance.now() * .06), uZ: S.z, uPl: S.mode === 'cold' && G.pk > 0 ? S.pl * (1 - ss(.02, .1, S.scroll)) : 0, uAbs: c.abs, uTint: c.tint }, keep); }
function loop(now) {
  requestAnimationFrame(loop); const raw = now - last; last = now; if (!seen || document.hidden || !G) return; const dt = Math.min(.05, raw / 1000 || .016);
  if (!active()) { if (moved) { moved = false; fit(full); render(); } else if (G.n < 32) render(true); return; } const was = moved; if (!moved) { moved = true; fit(res); } if (need > 0) need--;
  step(dt, now); if (dirty) { P = profile(F); G.shape(P.pts); drawWall(); dirty = false; } setPlate(); render(); Sfx.mood(S.mode === 'cold' ? 0 : S.heat, S.breath);
  /* keep it smooth: drop the resolution on slow machines, not the glass */
  if (raw < 200 && was && G.pk !== 1) { if (raw > 27) { slow++; fast = 0; } else { slow = Math.max(0, slow - .5); } if (raw < 19) fast++; if (slow > 18 && res > .65) { res = Math.max(.65, res * .85); slow = 0; tries++; fit(res); } if (fast > 150 && res < full && tries < 4) { res = Math.min(full, res * 1.18); fast = 0; fit(res); } } fpsN++;
}

/* ---------- making ---------- */
function start() { S.mode = 'work'; if (!holding) kit(); }
const kit = () => { if ($('#kit').hidden && S.mode === 'work') { $('#kit').hidden = false; lay(); } };
/* how much of the screen the controls leave for the glass, from -1 at the bottom to 1 at the top */
let limH = -.4, limR = -.6; const lay = () => { const h = stage.clientHeight, top = e => e.getBoundingClientRect().top - stage.getBoundingClientRect().top, n = y => 1 - 2 * y / h; if (small.matches) { limH = n(top($('#hud')) - 14); limR = n(top($('#rooms h2')) - 22); } else { limH = -.34; limR = -.56; } need = 3; };
let lastSay = '';
function status() { if (S.mode === 'idle') return; const t = S.fire > 0 ? 'In the fire.' : S.heat < .34 ? 'Too cold to move. Put it back in the fire.' : S.heat < .5 ? 'It’s getting stiff. Heat it again soon.' : F.air < .12 ? 'Keep blowing. The first bubble is the hardest.' : F.air >= 1.07 || P.rmax >= 1.34 || F.len >= 2.89 ? 'That’s as big as Ines can hold.' : touched ? 'Good. Squeeze it, pull it, or blow again.' : 'Now drag the glass sideways to squeeze or widen it.'; if (t !== lastSay) { say(t); lastSay = t; } $('#blow').disabled = S.heat < .34 && !(S.fire > 0); }
function cool() { if (S.mode !== 'work' && S.mode !== 'idle') return; stopMic(); if (F.air < .2) { F.air = .2; F.len = Math.max(F.len, 1.15); dirty = true; } holding = false; cur = { own: true }; S.mode = 'cooling'; lineUp(); S.cool = 0; S.heat0 = S.heat; S.knock = false; S.fire = 0; S.pulse = 0; $('#kit').hidden = true; $('.blowbox').hidden = true; say('You only see the true colour once it cools.'); lastSay = ''; }
function done() { S.mode = 'cold'; S.heat = 0; S.day = 1; S.floor = -F.len; F.flat = 1; P = profile(F); S.breath = 0; document.body.classList.remove('hot'); $('#kit').hidden = true; $('.blowbox').hidden = true; $('#after').hidden = false; $('#spec').textContent = spec(); say(shared ? 'Somebody blew this one and sent it to you. Drag it along the words.' : 'This one is yours, the others are ours. Pick up any of them and drag it.'); $('#rooms').inert = false; lay(); place(); dirty = true; need = 4; order(); setTimeout(() => { need = 2; }, 900); }
function again(f, colour) { if (cur.own && S.mode === 'cold') { mine.unshift({ f: F, own: true }); mine.length = Math.min(mine.length, 4); } cur = { own: false }; S.pl = 0; S.z = 0; F = f || Object.assign(newForm(), { colour: F.colour, rib: F.rib, tw: F.tw }); shared = false; Object.assign(S, { mode: f ? 'work' : 'idle', heat: 1, day: 0, x: 0, xv: 0, pipe: -.16, floor: -9, cool: 0, ring: 0, fire: 0, sv: .5 }); document.body.classList.add('hot'); $('#after').hidden = true; $('.blowbox').hidden = false; $('#kit').hidden = !f; $('#blow').disabled = false; touched = 0; lastSay = ''; say('Fresh glass, 2,100 degrees. Hold to blow.'); $('#rooms').inert = true; lay(); sync(); dirty = true; if (location.hash.startsWith('#v=')) history.replaceState(null, '', location.pathname); }
let shared = false;
function finishNow(f) { F = f; P = profile(F); cur = { own: false }; lineUp(); S.pipe = 9; done(); sync(); }

/* ---------- controls ---------- */
const radios = (box, name, list, on, cls = '') => { list.forEach(([v, t, c], i) => { const l = document.createElement('label'); l.className = 'opt ' + cls; if (c) l.style.setProperty('--c', c); l.innerHTML = `<input type="radio" name="${name}" value="${v}"><span><b>${t}</b></span>`; l.firstChild.onchange = () => on(v, i); box.append(l); }); };
$('#colours').innerHTML = '<span id="cname"></span>'; radios($('#colours'), 'colour', Object.entries(COL).map(([k, c]) => [k, c.n, c.c]), v => { F.colour = v; setTint(); need = 2; }, 'dot');
radios($('#recolour'), 'colour2', Object.entries(COL).map(([k, c]) => [k, c.n, c.c]), v => { F.colour = v; sync(); order(); $('#spec').textContent = spec(); need = 3; }, 'dot');
radios($('#ribs'), 'rib', Object.entries(RIB).map(([k, r]) => [k, r[0]]), v => { [, F.rib, F.tw] = RIB[v]; need = 2; });
radios($('#roomb'), 'room', ROOMS.map((r, i) => [i, r[1]]), (v, i) => setRoom(i)); $('[name=room]').checked = true;
const sync = () => { const c = $(`[name=colour][value=${F.colour}]`), r = $(`[name=rib][value=${ribKey()}]`); c.checked = r.checked = $(`[name=colour2][value=${F.colour}]`).checked = true; setTint(); };
const bl = $('#blow'), hold = v => { holding = v; if (v && S.mode === 'idle') start(); if (!v) kit(); $('#blowt').textContent = v ? 'Blowing' : 'Hold to blow'; };
bl.addEventListener('pointerdown', e => { bl.setPointerCapture(e.pointerId); hold(true); }); ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(t => bl.addEventListener(t, () => hold(false)));
bl.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) hold(true); } }); bl.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') hold(false); }); bl.addEventListener('contextmenu', e => e.preventDefault());
$('#fire').onclick = () => { if (S.mode === 'work') { S.fire = 1.1; Sfx.fire(); } }; $('#cool').onclick = cool; $('#again').onclick = () => again(); $('#sound').onchange = e => { Sfx.set(e.target.checked); if (S.mode === 'cold') Sfx.ting(F.len * .8); };
$('#save').onclick = () => { for (let i = 0; i < 24; i++) render(i > 0); cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-longbreath-vase.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'); };

/* the microphone: only loudness is read, nothing is recorded or sent */
let micStream; const stopMic = () => { if (micStream) micStream.getTracks().forEach(t => t.stop()); micStream = null; micOn = null; $('#mic').setAttribute('aria-pressed', false); $('#mic').textContent = 'Use my real breath'; };
$('#mic').onclick = async () => {
  if (micOn) return stopMic(); if (!navigator.mediaDevices) return say('This browser has no microphone here. Hold the button instead.');
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); const ac = new (window.AudioContext || window.webkitAudioContext)(), an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(micStream).connect(an); const d = new Float32Array(1024); let base = .01, n = 0;
    micStream.getTracks()[0].addEventListener('ended', stopMic); micOn = () => { an.getFloatTimeDomainData(d); let s = 0; for (const x of d) s += x * x; s = Math.sqrt(s / 1024); if (n++ < 30) { base = Math.max(base, s * 1.3); return 0; } return clamp((s - base - .012) * 9, 0, 1); };
    $('#mic').setAttribute('aria-pressed', true); $('#mic').textContent = 'Stop listening'; say('Now blow at your microphone. The sound never leaves this device.');
  } catch (e) { say('No microphone, no problem. Hold the button instead.'); }
};

/* hands on the glass */
let drag = null; const at = e => { const r = cv.getBoundingClientRect(), n = [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; return [n[0] * S.H * r.width / r.height, S.cy + n[1] * S.H]; };
const onGlass = ([x, y], pad) => { const s = -y / F.len; return s > -.03 && s < 1.06 && Math.abs(x - S.x - S.sway * (y * y / 4)) < wallR(F, clamp(s, 0, 1)) + pad; };
const mould = (s, f) => { for (let i = 0; i < NM; i++) { const w = Math.exp(-Math.pow((i / (NM - 1) - s) / .13, 2)), n = F.m[i] * (1 + f * w); F.m[i] = clamp(n, i < 2 ? .8 : .3, i < 3 ? 3.6 : 2.2); } if (profile(F).rmax > 1.36) for (let i = 0; i < NM; i++) F.m[i] *= .985; dirty = true; };
cv.addEventListener('pointerdown', e => { const p = at(e); if (!onGlass(p, e.pointerType === 'touch' ? .3 : .15)) { const i = S.mode === 'cold' && S.scroll < .1 ? pick(p) : -1; if (i < 0) return; swap(i); } drag = { p, x0: S.x, t: performance.now(), mv: 0, side: Math.sign(p[0] - S.x - S.sway) || 1 }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => {
  if (!drag) { cv.style.cursor = onGlass(at(e), .1) ? (S.mode === 'cold' ? 'grab' : 'ew-resize') : S.mode === 'cold' && S.scroll < .1 && pick(at(e)) >= 0 ? 'pointer' : 'default'; return; } const p = at(e), dx = p[0] - drag.p[0], dy = p[1] - drag.p[1], now = performance.now(); drag.mv += Math.abs(dx) + Math.abs(dy);
  if (S.mode === 'cold') { const v = dx / Math.max(.008, (now - drag.t) / 1000); S.xv = mix(S.xv, v, .4); S.x = clamp(S.x + dx, -xl(), xl()); S.rot += dx * 1.6; need = 2; }
  else if (S.mode === 'work' || S.mode === 'idle') { if (S.mode === 'idle') start(); if (S.heat > .33) { const s = clamp(-p[1] / F.len, 0, 1); mould(s, clamp(dx * drag.side / Math.max(.25, wallR(F, s)), -.3, .3) * .9); if (e.pointerType !== 'touch') { F.len = clamp(F.len - dy * .5, .8, 2.9); } S.sv += dx * .5; S.mark = p[1]; touched = now + 900; } }
  drag.p = p; drag.t = now;
});
const drop = () => { if (!drag) return; if (S.mode === 'cold' && drag.mv < .03) { S.ring = 1; Sfx.ting(F.len * .8, .4); } if (performance.now() - drag.t > 90) S.xv = 0; drag = null; need = 2; }; cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
cv.addEventListener('keydown', e => { const k = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!k) return; e.preventDefault(); if (S.mode === 'cold') { if (k[1] && tray.length) return swap(k[1] > 0 ? tray.length - 1 : 0, true); S.x = clamp(S.x + k[0] * .12, -xl(), xl()); S.rot += k[0] * .2; need = 2; return; } if (S.mode === 'cooling') return; if (S.mode === 'idle') start(); if (S.mark > 0 || S.mark < -F.len) S.mark = -F.len / 2; S.mark = clamp(S.mark + k[1] * .08, -F.len, 0); if (k[0] && S.heat > .33) mould(-S.mark / F.len, k[0] * .06); touched = performance.now() + 1500; });

/* ---------- scroll: the room appears inside the glass first, then outside ---------- */
const run = $('.run'); function onScroll() { const r = run.getBoundingClientRect(), h = r.height - innerHeight, p = clamp(-r.top / h, 0, 1); seen = r.bottom > 0; S.scroll = p; if (p > .05 && S.mode !== 'cold') { if (S.mode === 'idle') { finishNow(preset(PRE[1])); } else if (S.mode === 'work') { cool(); } if (S.mode === 'cooling' && p > .2) { S.pipe = 9; done(); } } const a = ss(.08, .22, p), b = ss(.5, .72, p); $('#hud').style.opacity = 1 - a; $('#hud').inert = a > .6; $('#rooms').style.opacity = b; $('#rooms').style.pointerEvents = b > .5 ? 'auto' : 'none'; $('#rooms').inert = b < .5; $('.bar').style.opacity = 1 - ss(.1, .3, p); $('.snd').style.opacity = 1 - a; need = Math.max(need, 3); }
addEventListener('scroll', onScroll, { passive: true });

/* ---------- ours, class, order ---------- */
const preset = p => ({ air: p.air, len: p.len, m: p.m.slice(), flat: 0, colour: p.colour, rib: RIB[p.rib][1], tw: RIB[p.rib][2] });
const outline = (f, k, cx, y0) => { const pr = profile(Object.assign({}, f, { flat: 1 })).pts; let a = '', b = ''; for (let i = 0; i <= M; i++) { const x = pr[i * 2] * k, y = -pr[i * 2 + 1] * k + y0; a += `${i ? 'L' : 'M'}${(cx + x).toFixed(1)} ${y.toFixed(1)}`; b = `L${(cx - x).toFixed(1)} ${y.toFixed(1)}` + b; } return a + b + 'Z'; };
PRE.forEach(p => { const b = document.createElement('button'); b.type = 'button'; const f = preset(p); b.innerHTML = `<svg viewBox="-60 0 120 145" aria-hidden="true"><path d="${outline(f, 50, 0, 145 - p.len * 50)}" fill="${COL[p.colour].c}"/></svg>${p.n}`; b.onclick = () => { again(preset(p)); scrollTo({ top: 0, behavior: 'instant' }); onScroll(); bl.focus({ preventScroll: true }); say('Hot again. Change whatever you like.'); }; $('#shapes').append(b); });
{ const D = [], d = new Date(); while (D.length < 4) { d.setDate(d.getDate() + 1); if (d.getDay() === 6 || d.getDay() === 4) { const k = d.getMonth() + '/' + d.getDate(); if (!['11/24', '11/25', '11/31', '0/1'].includes(k)) D.push(new Date(d)); } } radios($('#dates'), 'date', D.map((x, i) => [i, x.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })]), (v, i) => { $('#got').textContent = `${D[i].toLocaleDateString('en-US', { weekday: 'long' })} at ${D[i].getDay() === 6 ? '11 am' : '6 pm'}, ${1 + (i * 2) % 3} of 3 places left. Booking is off on this concept site.`; }); }
function order() {
  const k = Math.min(400 / F.len, 330 / (P.rmax * 2)) * .98, cx = 230, y0 = 70, h = F.len * k, w = P.rmax * k, c = COL[F.colour].c; const r0 = P.pts[0] * k;
  $('#plan').innerHTML = `<path d="${outline(F, k, cx, y0)}" fill="${c}" fill-opacity=".86"/><g stroke="#0b0f16" stroke-width="2" fill="none"><path d="M${cx + w + 34} ${y0}v${h}m-8 0h16M${cx + w + 26} ${y0}h16M${cx - w} ${y0 + h + 34}h${2 * w}m0 -8v16M${cx - w} ${y0 + h + 26}v16M${cx - r0} ${y0 - 22}h${2 * r0}m0 -7v14M${cx - r0} ${y0 - 29}v14"/></g><g fill="#0b0f16"><text x="${cx + w + 54}" y="${y0 + h / 2 + 6}">${inches(F.len)}</text><text x="${cx}" y="${y0 + h + 62}" text-anchor="middle">${inches(P.rmax * 2)}</text><text x="${cx + r0 + 16}" y="${y0 - 16}">${inches(P.pts[0] * 2)} neck</text></g>`;
  $('#sum').innerHTML = [['Colour', COL[F.colour].n], ['Surface', RIB[ribKey()][0]], ['Size', `${inches(F.len)} tall, ${inches(P.rmax * 2)} wide`], ['Ready', 'in about 3 weeks'], ['Price', '$' + price() + ' with US shipping']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
}
const code = () => { const b = [Math.round(F.air * 200), Math.round(F.len * 80), Object.keys(COL).indexOf(F.colour), F.rib + F.tw, ...F.m.map(x => Math.round(x * 60))]; return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const decode = h => { try { const b = [...atob(h.replace(/-/g, '+').replace(/_/g, '/'))].map(c => c.charCodeAt(0)); if (b.length !== 4 + NM) return null; const c = Object.keys(COL)[b[2]]; if (!c || b[3] > 2) return null; return { air: clamp(b[0] / 200, .1, 1.08), len: clamp(b[1] / 80, .8, 2.9), colour: c, rib: b[3] ? 1 : 0, tw: b[3] > 1 ? 1 : 0, flat: 1, m: b.slice(4).map(x => clamp(x / 60, .3, 3.6)) }; } catch (e) { return null; } };
$('#link').onclick = async () => { const u = location.origin + location.pathname + '#v=' + code(); try { await navigator.clipboard.writeText(u); $('#done').textContent = 'Copied. Whoever opens it sees your vase.'; } catch (e) { $('#done').textContent = u; } };
$('#form').onsubmit = e => { e.preventDefault(); const n = $('#nm'), m = $('#em'), a = n.value.trim().length > 0, b = /^\S+@\S+\.\S+$/.test(m.value.trim()); n.setAttribute('aria-invalid', !a); m.setAttribute('aria-invalid', !b); $('#err').textContent = !a ? 'Tell us your name, Ines writes it on the drawing.' : !b ? 'Check the email, it looks incomplete.' : ''; if (!a) return n.focus(); if (!b) return m.focus(); $('#done').textContent = `Thank you, ${n.value.trim().slice(0, 40)}. On a real site Ines would now have your drawing. Nothing was sent.`; };

/* ---------- go ---------- */
(async () => {
  P = profile(F); try { G = new Glass(cv); } catch (e) { console.warn('Longbreath: ' + e.message); document.body.classList.add('nogl'); document.body.classList.remove('hot'); $('#still').hidden = false; say('Your browser can’t draw live glass, but Ines can blow it. Pick a shape below or order one.'); F = preset(PRE[1]); P = profile(F); order(); G = null; return; }
  G.onrestore = () => { tray.forEach(t => t.tex = null); pKey = ''; wKey = ''; dirty = true; resize(); drawWall(true); setRoom(room); };
  sync(); const h = location.hash.startsWith('#v=') && decode(location.hash.slice(3)); if (h) { shared = true; finishNow(h); shared = true; } else order();
  try { await Promise.race([document.fonts.load('900 100px Anybody', 'Your breath'), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  resize(); drawWall(true); setRoom(0); addEventListener('resize', resize); onScroll(); requestAnimationFrame(loop); setTimeout(() => { load(1); load(2); }, 2500);
})();
