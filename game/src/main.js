// Lantern Tide — game logic: casting, reading the bite, reeling against
// tension, the catch log, the shop and the one-day goal. Rendering lives in
// render.js, species and gear in config.js, sound in audio.js.

import { SPOTS, PHASES, SPECIES, GEAR, DAY_CASTS, DAY_GOAL } from './config.js';
import { drawScene, W, H } from './render.js';
import { sfx, setMuted, isMuted, updateMusic, wakeAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

// Small seeded RNG so ?seed= gives a repeatable day (and stable screenshots).
let rngState = (parseInt(params.get('seed') || '7', 10) >>> 0) || 7;
function rand() {
  rngState |= 0; rngState = (rngState + 0x6D2B79F5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = arr => arr[Math.floor(rand() * arr.length)];

const S = {
  mode: 'aim', panel: null, started: false,
  spot: 0, castsLeft: DAY_CASTS, coins: 0,
  basket: [], log: {}, gear: { rod: 0, line: 0, lure: 0 },
  power: 0, powerDir: 1, bobber: null, shadow: null, hooked: null,
  waitT: 0, biteT: 0, nibbleT: 0, flightT: 0, flightFrom: null,
  message: '', messageT: 0, lastCatch: null,
  particles: [], ambient: [], rodTipNow: null,
  get phase() {
    const used = DAY_CASTS - this.castsLeft;
    return Math.min(PHASES.length - 1, Math.floor(used / (DAY_CASTS / PHASES.length)));
  },
  basketValue() { return this.basket.reduce((sum, c) => sum + c.value, 0); },
  castTarget() {
    const reach = 0.82 + this.gear.rod * 0.09;
    const x = 430 + this.power * 700 * reach;
    const y = 368 + this.power * 268;
    return { x: Math.min(1180, x), y };
  },
  hint() {
    if (this.panel) return 'Click or press the same key to close';
    switch (this.mode) {
      case 'aim': return 'HOLD mouse / Space to charge a cast · L log · B shop';
      case 'charge': return 'Release to throw — depth decides the fish';
      case 'flight': return '…';
      case 'wait': return 'Watch the shadow. Nibbles lie — wait for the plunge';
      case 'bite': return 'TAP NOW to set the hook!';
      case 'reel': return 'HOLD to reel · ease off when it runs · red snaps';
      case 'caught': return 'Click / Space to cast again';
      case 'dayend': return 'Press R for a new day';
      default: return '';
    }
  },
};

function say(message, seconds = 2.6) { S.message = message; S.messageT = seconds; }

function splash(x, y, count = 22, color = 'rgba(220,245,255,0.9)') {
  for (let i = 0; i < count; i++) {
    S.particles.push({
      x, y, vx: (rand() - 0.5) * 260, vy: -60 - rand() * 220,
      r: 2 + rand() * 3.4, life: 0.55 + rand() * 0.5, color,
    });
  }
}

function seedAmbient() {
  S.ambient = [];
  for (let i = 0; i < 9; i++) {
    const local = SPECIES.filter(sp => sp.spot === S.spot);
    S.ambient.push({
      species: pick(local.length ? local : SPECIES),
      x: 420 + rand() * 780, y: 400 + rand() * 250,
      size: 56 + rand() * 54, dir: rand() < 0.5 ? 1 : -1,
      speed: 14 + rand() * 30, seed: rand() * 9,
    });
  }
}

// Who is down there? Spot first, then phase, then how deep the cast landed.
function rollSpecies(depthFrac) {
  const lureBonus = S.gear.lure * 0.35;
  const pool = [];
  for (const sp of SPECIES) {
    let weight = 0;
    if (sp.spot === S.spot) weight += 10;
    else if (Math.abs(sp.spot - S.spot) === 1) weight += 1.6;
    if (S.phase >= sp.phase[0] && S.phase <= sp.phase[1]) weight += 6;
    else weight *= 0.12;
    const spotDepth = SPOTS[sp.spot].depth;
    const mid = (spotDepth[0] + spotDepth[1]) / 2;
    weight *= Math.max(0.15, 1.25 - Math.abs(depthFrac - mid) * 1.7);
    weight /= Math.pow(sp.rarity, 1.55 - lureBonus * 0.4);
    if (sp.rarity >= 4) weight *= 0.55 + lureBonus;
    if (weight > 0.02) pool.push([sp, weight]);
  }
  let total = pool.reduce((sum, [, w]) => sum + w, 0);
  let roll = rand() * total;
  for (const [sp, w] of pool) { roll -= w; if (roll <= 0) return sp; }
  return pool[pool.length - 1][0];
}

function startCharge() {
  if (S.castsLeft <= 0) { endDay(); return; }
  S.mode = 'charge'; S.power = 0; S.powerDir = 1;
}

function releaseCast() {
  const target = S.castTarget();
  S.castsLeft -= 1;
  S.mode = 'flight'; S.flightT = 0;
  S.flightFrom = { ...(S.rodTipNow || { x: 352, y: 196 }) };
  S.bobber = { ...target, tx: target.x, ty: target.y };
  sfx.cast();
}

function landBobber() {
  S.mode = 'wait';
  const depthFrac = (S.bobber.y - 368) / 268;
  const species = rollSpecies(depthFrac);
  S.shadow = {
    species, x: S.bobber.x + (rand() < 0.5 ? -340 : 340),
    y: S.bobber.y + 44, dir: 1, state: 'approach', t: 0,
  };
  S.shadow.dir = S.shadow.x < S.bobber.x ? 1 : -1;
  const lureSpeed = 1 - S.gear.lure * 0.16;
  S.waitT = (2.2 + rand() * 3.4) * lureSpeed;
  splash(S.bobber.x, S.bobber.y, 26);
  sfx.splash();
}

function hookFish() {
  const sp = S.shadow.species;
  const kg = sp.kg[0] + rand() * (sp.kg[1] - sp.kg[0]);
  const value = Math.max(2, Math.round(sp.price * (0.55 + kg / sp.kg[1])));
  S.hooked = {
    species: sp, kg, value,
    x: S.bobber.x, y: S.bobber.y + 40, dir: S.shadow.dir,
    progress: 0.06, tension: 0.34, running: false, runT: 1 + rand() * 1.6,
    slackT: 0, strainT: 0, vx: 0,
  };
  S.mode = 'reel';
  splash(S.hooked.x, S.hooked.y - 30, 40);
  sfx.hook(); sfx.splash(true);
  say(`Hooked — something ${sp.rarity >= 4 ? 'rare' : sp.fight > 0.9 ? 'strong' : 'lively'}!`);
}

function loseFish(reason) {
  splash(S.hooked ? S.hooked.x : S.bobber.x, (S.hooked ? S.hooked.y : S.bobber.y) - 20, 30);
  S.hooked = null; S.shadow = null; S.bobber = null;
  S.mode = S.castsLeft > 0 ? 'aim' : 'dayend';
  if (S.mode === 'dayend') endDay(false);
  say(reason, 3.2);
}

function landFish() {
  const f = S.hooked;
  const entry = S.log[f.species.id] || { count: 0, best: 0 };
  const isRecord = f.kg > entry.best && entry.count > 0;
  entry.count += 1; entry.best = Math.max(entry.best, f.kg);
  S.log[f.species.id] = entry;
  const caught = { species: f.species, kg: f.kg, value: f.value, isRecord };
  S.basket.push(caught);
  S.lastCatch = caught;
  S.hooked = null; S.shadow = null; S.bobber = null;
  S.mode = 'caught';
  splash(360, 330, 46, 'rgba(255,233,189,0.95)');
  sfx.catchFish(f.species.rarity);
}

function endDay(announce = true) {
  S.mode = 'dayend'; S.panel = null;
  if (announce) say('Dusk — the day is done.');
}

function newDay() {
  S.mode = 'aim'; S.panel = null; S.castsLeft = DAY_CASTS;
  S.coins = 0; S.basket = []; S.log = {};
  S.gear = { rod: 0, line: 0, lure: 0 };
  S.bobber = null; S.shadow = null; S.hooked = null; S.lastCatch = null;
  seedAmbient();
  say('A new dawn. Eighteen casts, one lantern to light.');
}

function sellBasket() {
  if (!S.basket.length) { sfx.denied(); return; }
  S.coins += S.basketValue();
  say(`Sold for ${S.basketValue()} coins. Banked: ${S.coins}c of ${DAY_GOAL}c.`);
  S.basket = [];
  sfx.coin();
}

function buyGear(index) {
  const gear = GEAR[index];
  const tier = S.gear[gear.id];
  if (tier + 1 >= gear.tiers.length) { sfx.denied(); return; }
  const cost = gear.cost[tier + 1];
  if (S.coins < cost) { sfx.denied(); say(`Need ${cost} coins for the ${gear.tiers[tier + 1]}.`); return; }
  S.coins -= cost;
  S.gear[gear.id] = tier + 1;
  sfx.buy();
  say(`${gear.tiers[tier + 1]} fitted. ${gear.blurb}`);
}

function press() {
  wakeAudio();
  if (!S.started) { S.started = true; sfx.click(); return; }
  if (S.panel) { S.panel = null; sfx.click(); return; }
  if (S.mode === 'aim') startCharge();
  else if (S.mode === 'bite') hookFish();
  else if (S.mode === 'wait') {
    // Striking at a nibble scares the fish off.
    if (S.nibbleT > 0) { sfx.snap(); loseFish('Too soon — that was only a nibble. It is gone.'); }
    else say('Nothing yet. Watch the shadow…', 1.4);
  } else if (S.mode === 'caught') {
    S.mode = S.castsLeft > 0 ? 'aim' : 'dayend';
    if (S.mode === 'dayend') endDay();
  } else if (S.mode === 'dayend') newDay();
}

function release() {
  if (S.mode === 'charge') releaseCast();
}

let holding = false;
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}

canvas.addEventListener('pointerdown', event => {
  const p = canvasPoint(event);
  // Spot tabs
  if (p.y > 652 && p.x < 606 && (S.mode === 'aim' || S.mode === 'caught')) {
    const index = Math.floor((p.x - 14) / 196);
    if (index >= 0 && index < 3 && index !== S.spot) {
      S.spot = index; seedAmbient(); sfx.click();
      say(`${SPOTS[index].name} — ${SPOTS[index].note}`, 3.4);
      return;
    }
  }
  if (S.panel === 'shop') {
    if (p.x > 330 && p.x < 950 && p.y > 172 && p.y < 236) { sellBasket(); return; }
    for (let i = 0; i < GEAR.length; i++) {
      const y = 258 + i * 104;
      if (p.x > 716 && p.x < 924 && p.y > y + 16 && p.y < y + 74) { buyGear(i); return; }
    }
  }
  holding = true;
  press();
});
window.addEventListener('pointerup', () => { holding = false; release(); });

window.addEventListener('keydown', event => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') { event.preventDefault(); holding = true; press(); }
  else if (key === '1' || key === '2' || key === '3') {
    if (S.mode === 'aim' || S.mode === 'caught') {
      S.spot = Number(key) - 1; seedAmbient(); sfx.click();
      say(`${SPOTS[S.spot].name} — ${SPOTS[S.spot].note}`, 3.4);
    }
  } else if (key === 'l') { S.panel = S.panel === 'log' ? null : 'log'; S.started = true; }
  else if (key === 'b') { S.panel = S.panel === 'shop' ? null : 'shop'; S.started = true; }
  else if (key === 'h') { S.panel = S.panel === 'help' ? null : 'help'; S.started = true; }
  else if (key === 'm') { setMuted(!isMuted()); say(isMuted() ? 'Sound off.' : 'Sound on.', 1.2); }
  else if (key === 'r' && S.mode === 'dayend') newDay();
  else if (key === 's' && S.panel === 'shop') sellBasket();
  else if (['4', '5', '6'].includes(key) && S.panel === 'shop') buyGear(Number(key) - 4);
  else if (key === 'escape') S.panel = null;
});
window.addEventListener('keyup', event => {
  if (event.key === ' ' || event.key === 'Enter') { holding = false; release(); }
});

function update(dt, t) {
  if (S.messageT > 0) S.messageT -= dt;
  for (const p of S.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt;
  }
  S.particles = S.particles.filter(p => p.life > 0);
  for (const f of S.ambient) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(t * 1.7 + f.seed) * 9 * dt;
    if (f.x > 1240) f.dir = -1;
    if (f.x < 380) f.dir = 1;
  }
  updateMusic(dt, S.started && !S.panel);

  if (S.mode === 'charge') {
    S.power += S.powerDir * dt * 0.85;
    if (S.power >= 1) { S.power = 1; S.powerDir = -1; }
    if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
  } else if (S.mode === 'flight') {
    S.flightT += dt * 1.7;
    const k = Math.min(1, S.flightT);
    const from = S.flightFrom, to = S.bobber;
    S.bobber.x = from.x + (to.tx - from.x) * k;
    S.bobber.y = from.y + (to.ty - from.y) * k - Math.sin(k * Math.PI) * 170;
    if (k >= 1) { S.bobber.x = to.tx; S.bobber.y = to.ty; landBobber(); }
  } else if (S.mode === 'wait' && S.shadow) {
    const sh = S.shadow;
    const dx = S.bobber.x - sh.x;
    sh.dir = dx >= 0 ? 1 : -1;
    if (Math.abs(dx) > 54) sh.x += sh.dir * (66 + sh.species.fight * 30) * dt;
    else sh.x += Math.sin(t * 1.9) * 16 * dt;
    sh.y = S.bobber.y + 46 + Math.sin(t * 2.3) * 7;
    S.waitT -= dt;
    if (S.nibbleT > 0) S.nibbleT -= dt;
    else if (S.waitT > 0.9 && rand() < dt * 0.4) { S.nibbleT = 0.55; sfx.nibble(); }
    if (S.waitT <= 0) {
      S.mode = 'bite';
      // Rare, strong fish give the shortest window; the lure steadies it.
      S.biteT = Math.max(0.6, 1.2 - sh.species.fight * 0.32 + S.gear.lure * 0.05);
      splash(S.bobber.x, S.bobber.y, 18);
      sfx.bite();
    }
  } else if (S.mode === 'bite') {
    S.biteT -= dt;
    if (S.biteT <= 0) { sfx.snap(); loseFish('It spat the hook and melted into the deep.'); }
  } else if (S.mode === 'reel' && S.hooked) {
    updateReel(dt, t);
  }
}

function updateReel(dt, t) {
  const f = S.hooked;
  const rodEase = 1 - S.gear.rod * 0.13;
  const lineStrength = 1 + S.gear.line * 0.22;
  f.runT -= dt;
  if (f.runT <= 0) {
    f.running = !f.running;
    f.runT = f.running ? 0.8 + rand() * 1.1 : 1.1 + rand() * 1.8;
    if (f.running) { f.dir = rand() < 0.72 ? 1 : -1; splash(f.x, f.y - 28, 16); }
  }
  const fishPull = f.species.fight * (f.running ? 0.62 : 0.2) * rodEase;
  if (holding) {
    f.progress += dt * (f.running ? 0.028 : 0.115) * (1 + S.gear.rod * 0.12);
    f.tension += dt * (0.34 + fishPull) / lineStrength;
    if (rand() < dt * 9) sfx.reelTick();
  } else {
    f.progress -= dt * (f.running ? 0.05 : 0.012);
    f.tension -= dt * 0.55;
  }
  if (f.running && !holding) f.tension += dt * fishPull * 0.35 / lineStrength;
  f.tension = Math.max(0, Math.min(1.12, f.tension));
  f.progress = Math.max(0, Math.min(1, f.progress));
  // The fish is dragged toward the pier as progress grows; it darts sideways.
  const homeX = 430 + (1 - f.progress) * 560;
  f.x += (homeX - f.x) * dt * 1.6 + (f.running ? f.dir * 130 * dt : Math.sin(t * 3.1) * 26 * dt);
  f.x = Math.max(392, Math.min(1170, f.x));
  f.y = 452 + Math.sin(t * 2.6) * 26 - f.progress * 52;
  if (f.tension > 0.84) {
    f.strainT += dt;
    if (rand() < dt * 4) sfx.strain();
    if (f.strainT > 0.75 / lineStrength) {
      sfx.snap();
      loseFish('SNAP! The line parted — ease off when it runs.');
      return;
    }
  } else f.strainT = Math.max(0, f.strainT - dt * 2);
  if (f.tension < 0.1 && !holding) {
    f.slackT += dt;
    if (f.slackT > 2.6) { sfx.snap(); loseFish('Too much slack — it shook the hook free.'); return; }
  } else f.slackT = 0;
  if (f.progress >= 1) landFish();
  else if (f.progress > 0.9 && rand() < dt * 2) splash(f.x, f.y - 24, 8);
}

// Staged states for screenshots (?shot=cast|reel|catch|shop&seed=7): the real
// game rendered in a real moment of play, never a mock-up.
function stageShot(name) {
  S.started = true;
  S.castsLeft = 11;
  S.coins = 145;
  const demo = [
    { species: SPECIES[1], kg: 0.84, value: 10 },
    { species: SPECIES[4], kg: 2.31, value: 29 },
    { species: SPECIES[0], kg: 0.38, value: 5 },
    { species: SPECIES[8], kg: 5.42, value: 79 },
  ];
  S.basket = demo.slice();
  for (const c of demo) {
    const e = S.log[c.species.id] || { count: 0, best: 0 };
    e.count += 1; e.best = Math.max(e.best, c.kg); S.log[c.species.id] = e;
  }
  if (name === 'cast') {
    S.spot = 0; seedAmbient();
    S.mode = 'wait';
    S.bobber = { x: 884, y: 512 };
    S.shadow = { species: SPECIES[3], x: 796, y: 560, dir: 1 };
    say('A shadow circles the bobber…', 9);
  } else if (name === 'reel') {
    S.spot = 2; seedAmbient();
    S.mode = 'reel';
    S.hooked = {
      species: SPECIES[10], kg: 3.86, value: 132,
      x: 806, y: 452, dir: 1, progress: 0.58, tension: 0.71,
      running: true, runT: 9, slackT: 0, strainT: 0,
    };
    say('Ember Ray — it runs for the deep!', 9);
  } else if (name === 'catch') {
    S.spot = 2; seedAmbient();
    S.mode = 'caught';
    S.lastCatch = { species: SPECIES[9], kg: 2.14, value: 71, isRecord: false };
    S.basket.push(S.lastCatch);
    const e = { count: 1, best: 2.14 }; S.log[SPECIES[9].id] = e;
  } else if (name === 'shop') {
    S.spot = 1; seedAmbient();
    S.mode = 'aim'; S.panel = 'shop';
    S.gear = { rod: 1, line: 1, lure: 0 };
  } else if (name === 'log') {
    S.spot = 0; seedAmbient();
    S.mode = 'aim'; S.panel = 'log';
  }
}

seedAmbient();
const shot = params.get('shot');
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (!shot) update(dt, t);
  else { S.messageT = 9; for (const p of S.particles) { p.x += p.vx * dt; p.y += p.vy * dt; } }
  drawScene(ctx, S, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
