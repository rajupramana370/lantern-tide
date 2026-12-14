// Procedural fish portraits: each species is drawn from its own colours,
// pattern and silhouette, so a Paper Koi never looks like a Reed Pike.

export function drawFish(ctx, fish, x, y, size, facing = 1, wiggle = 0, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * size / 100, size / 100);
  ctx.globalAlpha = alpha;
  ctx.rotate(Math.sin(wiggle) * 0.06);
  if (fish.glow) {
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 78);
    halo.addColorStop(0, 'rgba(255,214,130,0.55)');
    halo.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 78, 0, Math.PI * 2); ctx.fill();
  }
  const tailSwing = Math.sin(wiggle * 2.2) * 10;
  if (fish.ray) drawRay(ctx, fish, tailSwing);
  else if (fish.eel) drawEel(ctx, fish, wiggle);
  else drawBody(ctx, fish, tailSwing);
  ctx.restore();
}

function drawBody(ctx, fish, tailSwing) {
  // Tail fin
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.moveTo(-38, 0);
  ctx.lineTo(-66, -26 + tailSwing);
  ctx.quadraticCurveTo(-56, 0, -66, 26 + tailSwing);
  ctx.closePath(); ctx.fill();
  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(-14, -20); ctx.quadraticCurveTo(8, -42, 26, -18);
  ctx.quadraticCurveTo(4, -12, -14, -20); ctx.fill();
  // Body
  const grad = ctx.createLinearGradient(0, -26, 0, 26);
  grad.addColorStop(0, fish.body); grad.addColorStop(0.62, fish.body);
  grad.addColorStop(1, fish.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-44, 0);
  ctx.quadraticCurveTo(-16, -30, 22, -22);
  ctx.quadraticCurveTo(52, -10, 56, 0);
  ctx.quadraticCurveTo(52, 12, 20, 24);
  ctx.quadraticCurveTo(-18, 30, -44, 0);
  ctx.fill();
  drawPattern(ctx, fish);
  // Pectoral fin
  ctx.fillStyle = fish.fin; ctx.globalAlpha *= 0.85;
  ctx.beginPath();
  ctx.moveTo(16, 8); ctx.quadraticCurveTo(2, 30, -12, 26);
  ctx.quadraticCurveTo(2, 12, 16, 8); ctx.fill();
  ctx.globalAlpha = 1;
  // Gill and eye
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(30, 0, 17, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#10222e';
  ctx.beginPath(); ctx.arc(42, -6, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(43.6, -7.6, 1.6, 0, Math.PI * 2); ctx.fill();
  // Mouth
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(53, 4, 5, 0.4, 2.2); ctx.stroke();
  if (fish.whiskers) {
    ctx.strokeStyle = fish.belly; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(52, 4 + s * 3);
      ctx.quadraticCurveTo(72, 8 + s * 12, 84, 2 + s * 20); ctx.stroke();
    }
  }
}

function drawPattern(ctx, fish) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-44, 0);
  ctx.quadraticCurveTo(-16, -30, 22, -22);
  ctx.quadraticCurveTo(52, -10, 56, 0);
  ctx.quadraticCurveTo(52, 12, 20, 24);
  ctx.quadraticCurveTo(-18, 30, -44, 0);
  ctx.clip();
  if (fish.pattern === 'bars') {
    ctx.fillStyle = 'rgba(90,50,10,0.45)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-34 + i * 17, -30, 8, 60);
  } else if (fish.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(-48, -4, 108, 7);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(-48, 5, 108, 4);
  } else if (fish.pattern === 'spots') {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    const spots = [[-28,-10],[-12,4],[2,-14],[14,8],[-20,12],[26,-6],[-36,2],[6,14]];
    for (const [sx, sy] of spots) { ctx.beginPath(); ctx.arc(sx, sy, 4.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (fish.pattern === 'patch') {
    ctx.fillStyle = fish.fin;
    ctx.beginPath(); ctx.ellipse(-16, -8, 20, 13, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(22, 10, 15, 10, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(38, -14, 10, 8, 0.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawEel(ctx, fish, wiggle) {
  // A ribbon body: dark outline pass, pale core, fin fringe along the back.
  const spine = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    spine.push([-66 + t * 124, Math.sin(wiggle * 2 + t * 5.6) * 15 * (1 - t * 0.35), t]);
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [style, scale] of [[fish.fin, 1.35], [fish.body, 1], [fish.belly, 0.45]]) {
    ctx.strokeStyle = style;
    for (let i = 0; i < spine.length - 1; i++) {
      const [x1, y1, t] = spine[i];
      const [x2, y2] = spine[i + 1];
      ctx.lineWidth = Math.max(1.6, 15 * scale * (0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 1.12))));
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
  }
  // Glowing spots down the flank and a proper head.
  ctx.fillStyle = '#ffe9a8';
  for (let i = 3; i < spine.length - 3; i += 3) {
    ctx.beginPath(); ctx.arc(spine[i][0], spine[i][1], 2.6, 0, Math.PI * 2); ctx.fill();
  }
  const [hx, hy] = spine[spine.length - 1];
  ctx.fillStyle = fish.body;
  ctx.beginPath(); ctx.ellipse(hx + 4, hy, 13, 9, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10222e';
  ctx.beginPath(); ctx.arc(hx + 8, hy - 3, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(hx + 13, hy + 3, 4, 0.3, 2.1); ctx.stroke();
}

function drawRay(ctx, fish, tailSwing) {
  ctx.fillStyle = fish.body;
  ctx.beginPath();
  ctx.moveTo(58, 0);
  ctx.quadraticCurveTo(10, -46, -44, -30 + tailSwing * 0.4);
  ctx.quadraticCurveTo(-20, 0, -44, 30 + tailSwing * 0.4);
  ctx.quadraticCurveTo(10, 46, 58, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (const [sx, sy] of [[-10,-16],[12,10],[24,-8],[-24,12],[2,0]]) {
    ctx.beginPath(); ctx.arc(sx, sy, 4.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = fish.fin; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-40, 0);
  ctx.quadraticCurveTo(-78, 10 + tailSwing, -98, -6 + tailSwing); ctx.stroke();
  ctx.fillStyle = '#10222e';
  ctx.beginPath(); ctx.arc(44, -7, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(44, 7, 4, 0, Math.PI * 2); ctx.fill();
}

export function rarityStars(rarity) {
  return '★'.repeat(rarity) + '☆'.repeat(5 - rarity);
}
