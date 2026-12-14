// Scene rendering for Lantern Tide: sky, water, pier, angler, line, fish
// shadows, HUD, catch card, catch log and the harbour shop. Everything is
// drawn with canvas paths; there are no image assets.

import { SPOTS, PHASES, SPECIES, GEAR, DAY_GOAL } from './config.js';
import { drawFish, rarityStars } from './fish-art.js';

export const W = 1280;
export const H = 720;
export const HORIZON = 302;
export const ANGLER = { x: 218, y: 318 };
export const ROD_TIP = { x: 352, y: 196 };

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size = 20, color = '#eaf6f2', align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawScene(ctx, S, t) {
  const spot = SPOTS[S.spot];
  drawSky(ctx, S, spot, t);
  drawWater(ctx, S, spot, t);
  drawShadows(ctx, S, t);
  drawPierAndAngler(ctx, S, t);
  drawLineAndBobber(ctx, S, t);
  drawParticles(ctx, S);
  drawHud(ctx, S);
  if (S.mode === 'charge') drawPowerMeter(ctx, S);
  if (S.mode === 'reel') drawReelMeters(ctx, S);
  if (S.mode === 'bite') drawBitePrompt(ctx, t);
  if (S.mode === 'caught' && S.lastCatch) drawCatchCard(ctx, S, t);
  if (S.panel === 'log') drawLogPanel(ctx, S, t);
  if (S.panel === 'shop') drawShopPanel(ctx, S);
  if (S.panel === 'help' || !S.started) drawHelpPanel(ctx, S);
  if (S.mode === 'dayend') drawDayEnd(ctx, S);
  if (S.message && S.messageT > 0 && S.mode !== 'caught') {
    ctx.save();
    ctx.globalAlpha = Math.min(1, S.messageT);
    roundRect(ctx, 390, 86, 500, 46, 23);
    ctx.fillStyle = 'rgba(6,32,44,0.82)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.6)'; ctx.stroke();
    text(ctx, S.message, 640, 110, 21, '#ffe9bd', 'center');
    ctx.restore();
  }
}

function drawSky(ctx, S, spot, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, HORIZON);
  grad.addColorStop(0, spot.sky[0]);
  grad.addColorStop(0.55, spot.sky[1]);
  grad.addColorStop(1, spot.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HORIZON + 2);
  // Sun travelling with the phase, moon at dusk on the reef.
  const dayT = S.phase / (PHASES.length - 1);
  const sunX = 180 + dayT * 900;
  const sunY = 210 - Math.sin(dayT * Math.PI) * 130;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,236,180,0.95)');
  glow.addColorStop(0.25, 'rgba(255,205,120,0.45)');
  glow.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = S.phase >= 5 ? '#f4ecd8' : '#fff3c4';
  ctx.beginPath(); ctx.arc(sunX, sunY, S.phase >= 5 ? 30 : 38, 0, Math.PI * 2); ctx.fill();
  if (S.phase >= 5) {
    ctx.fillStyle = spot.sky[0];
    ctx.beginPath(); ctx.arc(sunX + 16, sunY - 8, 26, 0, Math.PI * 2); ctx.fill();
  }
  // Clouds
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (6 + i * 2)) % (W + 260)) - 130;
    const cy = 52 + (i % 3) * 44;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Distant hills and, on the reef, a lighthouse.
  ctx.fillStyle = 'rgba(20,60,70,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  ctx.quadraticCurveTo(240, 218, 520, HORIZON);
  ctx.quadraticCurveTo(820, 232, 1080, HORIZON);
  ctx.quadraticCurveTo(1200, 256, W, HORIZON);
  ctx.closePath(); ctx.fill();
  if (S.spot === 2) {
    ctx.fillStyle = '#e8e2d2';
    ctx.fillRect(1146, 176, 30, 126);
    ctx.fillStyle = '#c65b3a';
    ctx.fillRect(1146, 206, 30, 22); ctx.fillRect(1146, 252, 30, 22);
    ctx.fillStyle = '#22303c'; ctx.fillRect(1140, 158, 42, 20);
    const beam = ctx.createRadialGradient(1161, 168, 2, 1161, 168, 90);
    beam.addColorStop(0, 'rgba(255,224,150,0.9)'); beam.addColorStop(1, 'rgba(255,224,150,0)');
    ctx.fillStyle = beam; ctx.fillRect(1060, 70, 200, 200);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(1161, 168, 9, 0, Math.PI * 2); ctx.fill();
  }
  // Birds
  ctx.strokeStyle = 'rgba(20,40,50,0.65)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 310 + t * 22) % (W + 120)) - 60;
    const by = 92 + (i % 3) * 34 + Math.sin(t * 2 + i) * 5;
    const flap = Math.sin(t * 7 + i * 2) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx, by - 5, bx + 1, by);
    ctx.quadraticCurveTo(bx + 8, by - 5, bx + 15, by + flap);
    ctx.stroke();
  }
}

function drawWater(ctx, S, spot, t) {
  const grad = ctx.createLinearGradient(0, HORIZON, 0, H);
  grad.addColorStop(0, spot.water[0]);
  grad.addColorStop(0.45, spot.water[1]);
  grad.addColorStop(1, spot.water[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);
  // Sun glitter path
  const dayT = S.phase / (PHASES.length - 1);
  const sunX = 180 + dayT * 900;
  ctx.fillStyle = 'rgba(255,225,160,0.20)';
  for (let i = 0; i < 46; i++) {
    const y = HORIZON + 12 + i * 9;
    const spread = 24 + i * 3.4;
    const x = sunX + Math.sin(i * 12.9898 + Math.floor(t * 2) * 0.7) * spread;
    ctx.fillRect(x - 14 - i * 0.4, y, 28 + i * 0.8, 2.6);
  }
  // Wavelets
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const y = HORIZON + 34 + row * 46;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const yy = y + Math.sin(x * 0.02 + t * 1.6 + row * 1.7) * 3.2;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Reeds at Reed Hollow, lanterns bobbing on the reef.
  if (S.spot === 1) {
    ctx.strokeStyle = '#2e6b45'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = 880 + (i % 13) * 30 + Math.sin(i * 7) * 8;
      const base = 640 + Math.floor(i / 13) * 44;
      const sway = Math.sin(t * 1.3 + i) * 7;
      ctx.beginPath(); ctx.moveTo(x, base);
      ctx.quadraticCurveTo(x + sway * 0.4, base - 90, x + sway, base - 150 - (i % 4) * 18);
      ctx.stroke();
      ctx.fillStyle = '#7a5230';
      ctx.beginPath(); ctx.ellipse(x + sway, base - 158 - (i % 4) * 18, 6, 17, sway * 0.02, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (S.spot === 2) {
    for (let i = 0; i < 7; i++) {
      const x = 520 + i * 108 + Math.sin(i * 9) * 20;
      const y = 392 + (i % 3) * 86 + Math.sin(t * 1.4 + i * 2) * 5;
      const halo = ctx.createRadialGradient(x, y, 2, x, y, 46);
      halo.addColorStop(0, 'rgba(255,205,110,0.75)'); halo.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = halo; ctx.fillRect(x - 48, y - 48, 96, 96);
      ctx.fillStyle = '#ffdf9e';
      roundRect(ctx, x - 8, y - 11, 16, 22, 5); ctx.fill();
      ctx.fillStyle = '#8f3c22'; ctx.fillRect(x - 10, y - 15, 20, 5);
    }
  }
  // Depth bands the player reads before casting.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText('shallows', W - 18, 392);
  ctx.fillText('weed beds', W - 18, 512);
  ctx.fillText('the deep', W - 18, 640);
}

function drawShadows(ctx, S, t) {
  // Ambient fish silhouettes drifting under the surface.
  for (const f of S.ambient) {
    drawFish(ctx, f.species, f.x, f.y, f.size, f.dir, t * 3 + f.seed, 0.34);
  }
  // The fish reading your bobber.
  if ((S.mode === 'wait' || S.mode === 'bite') && S.shadow) {
    drawFish(ctx, S.shadow.species, S.shadow.x, S.shadow.y, 92 + S.shadow.species.rarity * 9,
      S.shadow.dir, t * 4, 0.62);
  }
  if (S.mode === 'reel' && S.hooked) {
    const f = S.hooked;
    drawFish(ctx, f.species, f.x, f.y, 104 + f.species.rarity * 11, f.dir, t * 9, 0.92);
    // Wake and spray where the fish fights near the surface.
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(f.x, f.y - 26, 34 + i * 22 + Math.sin(t * 6 + i) * 5, 9 + i * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawPierAndAngler(ctx, S, t) {
  // Pier
  ctx.fillStyle = '#6e4a2f';
  ctx.fillRect(0, 330, 330, 20);
  ctx.fillStyle = '#845a38';
  for (let x = 4; x < 330; x += 42) ctx.fillRect(x, 326, 36, 10);
  ctx.fillStyle = '#54371f';
  for (const x of [36, 150, 282]) ctx.fillRect(x, 348, 20, 150);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  for (const x of [46, 160, 292]) {
    ctx.beginPath(); ctx.ellipse(x, 500, 34 + Math.sin(t * 2 + x) * 5, 8, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Bucket of the day's catch beside the angler.
  ctx.fillStyle = '#3f6d7a';
  ctx.beginPath(); ctx.moveTo(96, 296); ctx.lineTo(142, 296); ctx.lineTo(134, 330); ctx.lineTo(104, 330);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fd8d2'; ctx.fillRect(98, 292, 42, 8);
  if (S.basket.length) {
    drawFish(ctx, S.basket[S.basket.length - 1].species, 119, 288, 44, 1, t * 2, 0.95);
  }
  text(ctx, `${S.basket.length} caught`, 119, 352, 16, '#ffe9bd', 'center');
  // Angler: oilskin coat, hat, boots; the rod bends with tension.
  const ax = ANGLER.x, ay = ANGLER.y;
  const lean = S.mode === 'reel' ? S.hooked.tension * 10 : S.mode === 'charge' ? -S.power * 8 : 0;
  ctx.fillStyle = '#22303c';
  ctx.fillRect(ax - 16, ay - 52, 13, 52); ctx.fillRect(ax + 6, ay - 52, 13, 52);
  ctx.fillStyle = '#141e26';
  ctx.fillRect(ax - 20, ay - 8, 22, 9); ctx.fillRect(ax + 4, ay - 8, 22, 9);
  ctx.fillStyle = '#d98a2b';
  ctx.beginPath();
  ctx.moveTo(ax - 24, ay - 48); ctx.quadraticCurveTo(ax - 26 + lean, ay - 112, ax - 6 + lean, ay - 128);
  ctx.lineTo(ax + 20 + lean, ay - 124); ctx.quadraticCurveTo(ax + 30, ay - 84, ax + 24, ay - 48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b56f1e'; ctx.fillRect(ax - 24, ay - 62, 50, 9);
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(ax + 6 + lean, ay - 146, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31566b';
  ctx.beginPath(); ctx.ellipse(ax + 6 + lean, ay - 158, 31, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(ax - 12 + lean, ay - 182, 37, 26);
  ctx.fillStyle = '#e2603f'; ctx.fillRect(ax - 12 + lean, ay - 164, 37, 7);
  // Arms to the rod grip.
  ctx.strokeStyle = '#d98a2b'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax + 14 + lean, ay - 112); ctx.lineTo(ax + 62, ay - 96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 10 + lean, ay - 96); ctx.lineTo(ax + 48, ay - 82); ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(ax + 64, ay - 96, 8, 0, Math.PI * 2); ctx.fill();
  // Rod, bent by charge or by a fighting fish.
  const bend = S.mode === 'reel' ? S.hooked.tension * 46 : S.mode === 'charge' ? -S.power * 30 : 8;
  ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(ax + 34, ay - 78);
  ctx.quadraticCurveTo(ax + 112, ay - 168 - bend * 0.3, ROD_TIP.x, ROD_TIP.y + bend);
  ctx.stroke();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(ax + 70, ay - 122 - bend * 0.15);
  ctx.quadraticCurveTo(ax + 112, ay - 168 - bend * 0.3, ROD_TIP.x, ROD_TIP.y + bend);
  ctx.stroke();
  S.rodTipNow = { x: ROD_TIP.x, y: ROD_TIP.y + bend };
}

function drawLineAndBobber(ctx, S, t) {
  const tip = S.rodTipNow || ROD_TIP;
  ctx.strokeStyle = 'rgba(240,248,255,0.9)'; ctx.lineWidth = 1.8;
  if (S.mode === 'flight' && S.bobber) {
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + S.bobber.x) / 2, Math.min(tip.y, S.bobber.y) - 60, S.bobber.x, S.bobber.y);
    ctx.stroke();
    drawBobber(ctx, S.bobber.x, S.bobber.y, 0);
  } else if ((S.mode === 'wait' || S.mode === 'bite') && S.bobber) {
    const dip = S.mode === 'bite' ? 13 : Math.sin(t * 2.4) * 3 + (S.nibbleT > 0 ? 6 : 0);
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + S.bobber.x) / 2, (tip.y + S.bobber.y) / 2 + 34, S.bobber.x, S.bobber.y + dip);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = `rgba(255,255,255,${0.5 - i * 0.13})`; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(S.bobber.x, S.bobber.y + 8, 18 + i * 17 + Math.sin(t * 3 + i) * 4, 5 + i * 2.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawBobber(ctx, S.bobber.x, S.bobber.y + dip, S.mode === 'bite' ? 0.5 : 0);
    if (S.mode === 'bite') text(ctx, '!', S.bobber.x, S.bobber.y - 44, 44, '#ffd166', 'center');
  } else if (S.mode === 'reel' && S.hooked) {
    const f = S.hooked;
    ctx.strokeStyle = f.tension > 0.82 ? 'rgba(255,120,90,0.95)' : 'rgba(240,248,255,0.95)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + f.x) / 2, (tip.y + f.y) / 2 - f.tension * 26, f.x + f.dir * 44, f.y - 8);
    ctx.stroke();
  } else if (S.mode === 'aim' || S.mode === 'charge') {
    // Aim arc preview while charging.
    if (S.mode === 'charge') {
      const target = S.castTarget();
      ctx.strokeStyle = 'rgba(255,233,189,0.75)'; ctx.setLineDash([7, 9]); ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.min(tip.y, target.y) - 150, target.x, target.y);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,209,102,0.9)';
      ctx.beginPath(); ctx.ellipse(target.x, target.y, 30, 9, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(240,248,255,0.7)';
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 26, tip.y + 66, tip.x + 12, tip.y + 118 + Math.sin(t * 2) * 4);
    ctx.stroke();
    drawBobber(ctx, tip.x + 12, tip.y + 124 + Math.sin(t * 2) * 4, 0);
  }
}

function drawBobber(ctx, x, y, tilt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  ctx.fillStyle = '#e2603f';
  ctx.beginPath(); ctx.arc(0, 0, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fdf6e3';
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#22303c'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, -22); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, -24, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, S) {
  for (const p of S.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, S) {
  roundRect(ctx, 14, 12, 1252, 58, 16);
  ctx.fillStyle = 'rgba(6,32,44,0.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.45)'; ctx.stroke();
  text(ctx, '🏮 Lantern Tide', 34, 41, 27, '#ffe9bd');
  text(ctx, `${PHASES[S.phase]} · ${SPOTS[S.spot].name}`, 330, 41, 20, '#bfe8dc');
  text(ctx, `🎣 ${S.castsLeft} casts`, 640, 41, 20, '#eaf6f2', 'center');
  text(ctx, `🧺 ${S.basket.length} fish · ${S.basketValue()}c`, 820, 41, 20, '#eaf6f2', 'center');
  text(ctx, `🪙 ${S.coins}c  /  goal ${DAY_GOAL}c`, 1080, 41, 20, '#ffd166', 'center');
  // Spot tabs
  SPOTS.forEach((spot, i) => {
    const x = 14 + i * 196;
    roundRect(ctx, x, 652, 186, 54, 14);
    ctx.fillStyle = i === S.spot ? 'rgba(255,209,102,0.92)' : 'rgba(6,32,44,0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.5)'; ctx.stroke();
    text(ctx, `${spot.key}  ${spot.name}`, x + 93, 679, 18, i === S.spot ? '#3a2a10' : '#eaf6f2', 'center');
  });
  roundRect(ctx, 612, 652, 654, 54, 14);
  ctx.fillStyle = 'rgba(6,32,44,0.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.35)'; ctx.stroke();
  text(ctx, S.hint(), 939, 679, 18, '#ffe9bd', 'center', 'normal');
}

function meter(ctx, x, y, w, frac, color, label) {
  roundRect(ctx, x, y, w, 24, 12);
  ctx.fillStyle = 'rgba(6,32,44,0.85)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.stroke();
  if (frac > 0) {
    roundRect(ctx, x + 3, y + 3, Math.max(10, (w - 6) * Math.min(1, frac)), 18, 9);
    ctx.fillStyle = color; ctx.fill();
  }
  text(ctx, label, x + w / 2, y + 13, 16, '#ffffff', 'center');
}

function drawPowerMeter(ctx, S) {
  const target = S.castTarget();
  const depth = target.y < 450 ? 'shallows' : target.y < 560 ? 'weed beds' : 'the deep';
  meter(ctx, 440, 596, 400, S.power, S.power > 0.86 ? '#e2603f' : '#ffd166',
    `CAST POWER — landing in ${depth}`);
}

function drawReelMeters(ctx, S) {
  const f = S.hooked;
  meter(ctx, 390, 556, 500, f.progress, '#6fd68a',
    `REELING IN ${f.species.name.toUpperCase()} — ${Math.round(f.progress * 100)}%`);
  const color = f.tension > 0.82 ? '#e2603f' : f.tension > 0.6 ? '#ffb84d' : '#7ec8c0';
  meter(ctx, 390, 592, 500, f.tension, color,
    f.running ? 'IT RUNS! EASE OFF!' : f.tension < 0.18 ? 'TOO SLACK — HOLD TO REEL' : 'LINE TENSION');
  // Safe band marker on the tension bar.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(390 + 500 * 0.82, 590, 3, 28);
}

function drawBitePrompt(ctx, t) {
  const pulse = 1 + Math.sin(t * 14) * 0.05;
  ctx.save(); ctx.translate(640, 150); ctx.scale(pulse, pulse);
  roundRect(ctx, -230, -34, 460, 68, 34);
  ctx.fillStyle = 'rgba(226,96,63,0.95)'; ctx.fill();
  ctx.strokeStyle = '#ffe9bd'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '🐟 BITE! TAP NOW!', 0, 2, 36, '#ffffff', 'center');
  ctx.restore();
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(4,18,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  roundRect(ctx, x, y, w, h, 22);
  ctx.fillStyle = 'rgba(8,38,52,0.97)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.75)'; ctx.lineWidth = 2.4; ctx.stroke();
  text(ctx, title, x + w / 2, y + 40, 32, '#ffe9bd', 'center');
}

function drawCatchCard(ctx, S, t) {
  const c = S.lastCatch;
  panel(ctx, 340, 108, 600, 470, c.isRecord ? '🏆 New record catch!' : '🎣 Caught!');
  const halo = ctx.createRadialGradient(640, 300, 10, 640, 300, 210);
  halo.addColorStop(0, 'rgba(255,214,130,0.4)'); halo.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = halo; ctx.fillRect(420, 90, 440, 420);
  drawFish(ctx, c.species, 640, 298, 300, 1, t * 3, 1);
  text(ctx, c.species.name, 640, 408, 40, '#ffffff', 'center');
  text(ctx, `${rarityStars(c.species.rarity)}   ${c.kg.toFixed(2)} kg   ·   worth ${c.value} coins`,
    640, 452, 24, '#ffd166', 'center');
  text(ctx, `Catch #${S.basket.length} today · basket now worth ${S.basketValue()}c`,
    640, 492, 20, '#bfe8dc', 'center', 'normal');
  text(ctx, 'Click or press Space to cast again', 640, 540, 19, '#eaf6f2', 'center', 'normal');
}

function drawLogPanel(ctx, S, t) {
  panel(ctx, 130, 78, 1020, 564, '📖 Catch Log — what the day was worth');
  const found = SPECIES.filter(sp => S.log[sp.id]);
  text(ctx, `${found.length} of ${SPECIES.length} species · ${S.basket.length} fish in the basket (${S.basketValue()}c) · ${S.coins}c banked`,
    640, 140, 20, '#bfe8dc', 'center', 'normal');
  SPECIES.forEach((sp, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 168 + col * 244, y = 176 + row * 132;
    const entry = S.log[sp.id];
    roundRect(ctx, x, y, 228, 118, 14);
    ctx.fillStyle = entry ? 'rgba(255,233,189,0.13)' : 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.35)'; ctx.stroke();
    if (entry) {
      drawFish(ctx, sp, x + 114, y + 42, 104, 1, t * 2 + i, 1);
      text(ctx, sp.name, x + 114, y + 82, 18, '#ffffff', 'center');
      text(ctx, `×${entry.count} · best ${entry.best.toFixed(2)} kg · ${rarityStars(sp.rarity)}`,
        x + 114, y + 104, 15, '#ffd166', 'center', 'normal');
    } else {
      text(ctx, '?', x + 114, y + 42, 40, 'rgba(255,255,255,0.35)', 'center');
      text(ctx, 'not yet caught', x + 114, y + 84, 17, 'rgba(255,255,255,0.5)', 'center', 'normal');
      text(ctx, `${SPOTS[sp.spot].name} · ${PHASES[sp.phase[0]]}–${PHASES[sp.phase[1]]}`,
        x + 114, y + 104, 14, 'rgba(255,255,255,0.45)', 'center', 'normal');
    }
  });
  text(ctx, 'Press L or click to close', 640, 618, 17, '#eaf6f2', 'center', 'normal');
}

function drawShopPanel(ctx, S) {
  panel(ctx, 250, 84, 780, 552, '🛖 Harbour Shop');
  text(ctx, `You have ${S.coins} coins · basket of ${S.basket.length} fish is worth ${S.basketValue()}c`,
    640, 146, 21, '#bfe8dc', 'center', 'normal');
  // Sell row
  roundRect(ctx, 330, 172, 620, 64, 16);
  ctx.fillStyle = S.basket.length ? 'rgba(111,214,138,0.9)' : 'rgba(255,255,255,0.12)';
  ctx.fill();
  text(ctx, S.basket.length ? `💰 Sell the whole basket — +${S.basketValue()} coins  [S]` : 'Basket is empty — catch something first',
    640, 205, 23, S.basket.length ? '#12351d' : '#9fb8b2', 'center');
  GEAR.forEach((gear, i) => {
    const tier = S.gear[gear.id];
    const y = 258 + i * 104;
    const next = tier + 1;
    const maxed = next >= gear.tiers.length;
    roundRect(ctx, 330, y, 620, 90, 16);
    ctx.fillStyle = 'rgba(255,233,189,0.10)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.4)'; ctx.stroke();
    text(ctx, `${gear.name}: ${gear.tiers[tier]}`, 356, y + 30, 23, '#ffffff');
    text(ctx, gear.blurb, 356, y + 62, 17, '#bfe8dc', 'left', 'normal');
    if (maxed) {
      text(ctx, 'BEST IN THE HARBOUR', 924, y + 46, 18, '#ffd166', 'right');
    } else {
      const afford = S.coins >= gear.cost[next];
      roundRect(ctx, 716, y + 16, 208, 58, 14);
      ctx.fillStyle = afford ? 'rgba(255,209,102,0.95)' : 'rgba(255,255,255,0.14)';
      ctx.fill();
      text(ctx, `[${i + 4}] ${gear.tiers[next]}`, 820, y + 36, 17, afford ? '#3a2a10' : '#9fb8b2', 'center');
      text(ctx, `${gear.cost[next]} coins`, 820, y + 60, 17, afford ? '#3a2a10' : '#9fb8b2', 'center');
    }
  });
  text(ctx, 'Press B or click outside to close · goal: bank 500 coins before dusk',
    640, 606, 17, '#eaf6f2', 'center', 'normal');
}

function drawHelpPanel(ctx, S) {
  panel(ctx, 290, 96, 700, 528, '🏮 Lantern Tide');
  const lines = [
    ['One day, three waters, eighteen casts.', 23, '#ffffff'],
    ['Bank 500 coins before dusk to light the harbour lantern.', 20, '#ffd166'],
    ['', 12, '#fff'],
    ['HOLD mouse / Space — charge the cast, watch where it lands', 20, '#eaf6f2'],
    ['RELEASE — throw. Depth and spot decide who is down there', 20, '#eaf6f2'],
    ['Wait for the shadow… nibbles lie. TAP when the bobber plunges!', 20, '#eaf6f2'],
    ['HOLD to reel, EASE OFF when it runs — red tension snaps the line', 20, '#eaf6f2'],
    ['', 12, '#fff'],
    ['1 / 2 / 3 — Dawn Pier · Reed Hollow · Lantern Reef', 20, '#bfe8dc'],
    ['L — catch log      B — harbour shop      M — mute', 20, '#bfe8dc'],
    ['Rare fish keep office hours: dusk on the reef glows.', 20, '#bfe8dc'],
  ];
  lines.forEach(([str, size, color], i) => {
    if (str) text(ctx, str, 640, 190 + i * 36, size, color, 'center', i < 2 ? 'bold' : 'normal');
  });
  text(ctx, S.started ? 'Press H or click to close' : 'Click or press Space to start fishing',
    640, 592, 21, '#ffd166', 'center');
}

function drawDayEnd(ctx, S) {
  const won = S.coins + S.basketValue() >= DAY_GOAL;
  panel(ctx, 320, 130, 640, 440, won ? '🏮 The lantern is lit!' : '🌙 Dusk settles');
  text(ctx, won ? 'The harbour glows because of your day.' : 'The lantern stays dark tonight — fish again tomorrow.',
    640, 220, 21, '#ffffff', 'center', 'normal');
  text(ctx, `${S.basket.length} fish caught · ${Object.keys(S.log).length} species in the log`,
    640, 278, 23, '#bfe8dc', 'center');
  text(ctx, `Basket ${S.basketValue()}c + banked ${S.coins}c = ${S.coins + S.basketValue()}c of ${DAY_GOAL}c`,
    640, 324, 25, '#ffd166', 'center');
  const best = S.basket.reduce((a, c) => (!a || c.value > a.value ? c : a), null);
  if (best) {
    drawFish(ctx, best.species, 640, 414, 190, 1, 1, 1);
    text(ctx, `Best of the day: ${best.species.name}, ${best.kg.toFixed(2)} kg, ${best.value}c`,
      640, 478, 20, '#ffffff', 'center', 'normal');
  }
  text(ctx, 'Press R for a new day', 640, 532, 21, '#ffe9bd', 'center');
}
