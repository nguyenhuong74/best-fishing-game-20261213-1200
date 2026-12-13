// render.js: everything the player sees, drawn on one canvas with plain
// shapes — no image files, no network. Sky and water carry the time of
// day; the fish are drawn from their species' colours and shapes.

import { VIEW_W, VIEW_H, WATER_Y, PIER_TOP, ANGLER_X, ROD_TIP } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSky(ctx, time, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, time.skyTop);
  g.addColorStop(0.55, time.skyMid);
  g.addColorStop(1, time.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y + 2);
  // The sun, low and warm at dawn and dusk, high at midday.
  const sun = time.sun;
  const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, sun.r * 3.2);
  glow.addColorStop(0, sun.color);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - sun.r * 3.2, sun.y - sun.r * 3.2, sun.r * 6.4, sun.r * 6.4);
  ctx.fillStyle = sun.color;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.r, 0, Math.PI * 2);
  ctx.fill();
  // Slow clouds drifting across the sky.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + t * (6 + i * 2)) % (VIEW_W + 320)) - 160;
    const cy = 52 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 52, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills and a treeline along the far bank.
  ctx.fillStyle = '#5a7a5e';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(220, WATER_Y - 84, 480, WATER_Y - 30);
  ctx.quadraticCurveTo(760, WATER_Y - 96, 1020, WATER_Y - 34);
  ctx.quadraticCurveTo(1160, WATER_Y - 60, VIEW_W, WATER_Y - 26);
  ctx.lineTo(VIEW_W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3f6248';
  for (let x = 0; x < VIEW_W; x += 46) {
    const h = 18 + ((x * 7) % 17);
    ctx.beginPath();
    ctx.arc(x + 20, WATER_Y - 26, h, Math.PI, 0);
    ctx.fill();
  }
}

export function drawWater(ctx, time, t, fishing) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  g.addColorStop(0, time.water);
  g.addColorStop(1, time.waterDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);
  // Sunlight shimmering on the surface.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 26; i++) {
    const x = ((i * 197 + t * 24) % (VIEW_W + 80)) - 40;
    const y = WATER_Y + 8 + ((i * 53) % 26);
    ctx.fillRect(x, y, 34 + (i % 3) * 12, 2);
  }
  // Rolling wave lines, darker as they go deeper.
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const y = WATER_Y + 42 + row * 62;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const yy = y + Math.sin(x * 0.02 + t * 1.4 + row * 1.7) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // The cast's splash rings, fading out.
  if (fishing.splash > 0) {
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * fishing.splash})`;
    ctx.lineWidth = 3;
    const r = (1 - fishing.splash) * 46 + 6;
    ctx.beginPath();
    ctx.ellipse(fishing.bobber.x, fishing.bobber.y + 4, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// The wooden pier the angler stands on, jutting into the lake.
export function drawPier(ctx) {
  ctx.fillStyle = '#6b4a2e';
  ctx.fillRect(0, PIER_TOP, 300, 14);
  ctx.fillStyle = '#8a5f3a';
  for (let x = 0; x < 300; x += 34) ctx.fillRect(x + 2, PIER_TOP, 30, 14);
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(20, PIER_TOP + 14, 12, VIEW_H - PIER_TOP);
  ctx.fillRect(260, PIER_TOP + 14, 12, VIEW_H - PIER_TOP);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, PIER_TOP + 14, 300, 6);
}

// The angler: a simple figure in a hat, rod held out over the water.
// The rod bends a little more the harder the fish pulls.
export function drawAngler(ctx, fishing) {
  const bend = fishing.phase === 'fight' ? Math.min(18, fishing.tension * 0.16) : 0;
  const tipX = ROD_TIP.x + bend * 0.4;
  const tipY = ROD_TIP.y + bend;
  // Legs and body.
  ctx.strokeStyle = '#2e3a4a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ANGLER_X - 8, PIER_TOP);
  ctx.lineTo(ANGLER_X - 6, PIER_TOP - 42);
  ctx.moveTo(ANGLER_X + 10, PIER_TOP);
  ctx.lineTo(ANGLER_X + 6, PIER_TOP - 42);
  ctx.stroke();
  ctx.fillStyle = '#b0492e';
  roundRect(ctx, ANGLER_X - 18, PIER_TOP - 96, 38, 56, 8);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(ANGLER_X, PIER_TOP - 110, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8b25e';
  ctx.beginPath();
  ctx.ellipse(ANGLER_X, PIER_TOP - 120, 24, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(ANGLER_X - 11, PIER_TOP - 128, 22, 9);
  // Arms reaching to the rod.
  ctx.strokeStyle = '#b0492e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(ANGLER_X + 8, PIER_TOP - 84);
  ctx.lineTo(ANGLER_X + 34, PIER_TOP - 108);
  ctx.stroke();
  // The rod, from the hands out over the water.
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ANGLER_X + 30, PIER_TOP - 104);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  return { x: tipX, y: tipY };
}

// One fish, drawn from its species: body shape, belly, fins, stripes
// and whiskers where the species has them. `size` scales it; `dir`
// faces it left or right; `alpha` fades it under the water.
export function drawFish(ctx, species, x, y, size, dir, alpha, wiggle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * size, size);
  ctx.globalAlpha = alpha;
  const L = species.shape === 'sunfish' ? 34 : species.shape === 'perch' ? 44 : 62;
  const H = species.shape === 'sunfish' ? 26 : species.shape === 'perch' ? 22 : 18;
  const wag = Math.sin(wiggle) * 3;
  // Tail.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.62, -H * 0.5 + wag);
  ctx.lineTo(-L * 0.62, H * 0.5 + wag);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, L * 0.5, H * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly.
  ctx.fillStyle = species.belly;
  ctx.beginPath();
  ctx.ellipse(2, H * 0.22, L * 0.36, H * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stripes for perch and bass.
  if (species.stripe) {
    ctx.strokeStyle = species.stripe;
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 12, -H * 0.42);
      ctx.lineTo(i * 12 - 6, H * 0.42);
      ctx.stroke();
    }
  }
  // Dorsal fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.1, -H * 0.46);
  ctx.lineTo(L * 0.14, -H * 0.46);
  ctx.lineTo(L * 0.02, -H * 0.78);
  ctx.closePath();
  ctx.fill();
  // Catfish whiskers.
  if (species.shape === 'catfish') {
    ctx.strokeStyle = '#e8e4d8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(L * 0.46, -3);
    ctx.quadraticCurveTo(L * 0.66, -12, L * 0.78, -6);
    ctx.moveTo(L * 0.46, 3);
    ctx.quadraticCurveTo(L * 0.66, 12, L * 0.78, 6);
    ctx.stroke();
  }
  // Eye.
  ctx.fillStyle = '#101418';
  ctx.beginPath();
  ctx.arc(L * 0.32, -H * 0.12, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(L * 0.32 + 1, -H * 0.12 - 1, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The line from the rod tip to the bobber (or to the hooked fish),
// sagging a little, and going taut and straight while the fish runs.
export function drawLine(ctx, tip, fishing) {
  const bob = fishing.bobber;
  const endX = fishing.phase === 'fight' && fishing.hooked ? fishing.hooked.x : bob.x;
  const endY = fishing.phase === 'fight' && fishing.hooked ? fishing.hooked.y : bob.y;
  const taut = fishing.phase === 'fight' && fishing.hooked && fishing.hooked.running;
  ctx.strokeStyle = taut ? '#ff5a3c' : 'rgba(240,240,230,0.9)';
  ctx.lineWidth = taut ? 2.4 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (fishing.phase === 'aim') {
    ctx.lineTo(tip.x + 26, tip.y + 60);
  } else {
    const midX = (tip.x + endX) / 2;
    const midY = Math.max(tip.y, endY) + (taut ? 4 : 34);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
  }
  ctx.stroke();
}

// The red-and-white bobber, dipping under when a fish bites.
export function drawBobber(ctx, fishing, t) {
  const bob = fishing.bobber;
  const bobY = bob.y + Math.sin(t * 2.2) * 2 - bob.dip * 9;
  ctx.fillStyle = '#f2f2ea';
  ctx.beginPath();
  ctx.arc(bob.x, bobY, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d83a2e';
  ctx.beginPath();
  ctx.arc(bob.x, bobY, 8, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#7a1d14';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(bob.x, bobY, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#2a2a22';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(bob.x, bobY - 8);
  ctx.lineTo(bob.x, bobY - 15);
  ctx.stroke();
}

// The top bar: day, time, spot, casts left, coins, catches and what the
// day is worth so far. Always visible, always honest.
export function drawHud(ctx, game) {
  const { ledger, spot, time } = game;
  ctx.fillStyle = 'rgba(12,20,28,0.72)';
  roundRect(ctx, 12, 10, VIEW_W - 24, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#f2e9d8';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Day ${ledger.day}  ·  ${time.name}  ·  ${spot.name}`, 28, 34);
  ctx.textAlign = 'right';
  const right = [
    `Casts ${ledger.castsLeft}`,
    `Coins ${ledger.coins.toFixed(1)}`,
    `Caught ${ledger.totalCaught}`,
    `Day value ${ledger.dayValue.toFixed(1)}`,
  ];
  ctx.font = '15px Georgia, serif';
  let x = VIEW_W - 28;
  for (const item of right) {
    ctx.fillText(item, x, 34);
    x -= ctx.measureText(item).width + 26;
  }
}

// The tension meter, shown only while a fish is on: green to amber to
// red, with the line's limit marked. Let go before it fills.
export function drawTension(ctx, fishing) {
  if (fishing.phase !== 'fight' || !fishing.hooked) return;
  const fish = fishing.hooked;
  const w = 420;
  const h = 20;
  const x = (VIEW_W - w) / 2;
  const y = VIEW_H - 108;
  const frac = Math.min(1, fishing.tension / fishing.tensionLimit);
  ctx.fillStyle = 'rgba(12,20,28,0.78)';
  roundRect(ctx, x - 12, y - 34, w + 24, h + 58, 10);
  ctx.fill();
  ctx.fillStyle = '#f2e9d8';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${fish.species.name} — ${fish.running ? 'IT IS RUNNING! Let go!' : 'Hold SPACE / mouse to reel'}`, VIEW_W / 2, y - 18);
  ctx.fillStyle = '#1d2a33';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  const col = frac < 0.55 ? '#4caf6d' : frac < 0.8 ? '#e8a33a' : '#d83a2e';
  ctx.fillStyle = col;
  if (frac > 0.01) {
    roundRect(ctx, x, y, Math.max(8, w * frac), h, 6);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#f2e9d8';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`Line ${Math.round(fishing.tension)} / ${fishing.tensionLimit}   ·   ${Math.max(0, Math.ceil(fish.distance))} away`, VIEW_W / 2, y + h + 14);
}

// The bite alert: a big "!" over the bobber and a flashing hint.
export function drawBiteAlert(ctx, fishing, t) {
  if (fishing.phase !== 'bite') return;
  const bob = fishing.bobber;
  const pulse = 1 + Math.sin(t * 10) * 0.12;
  ctx.save();
  ctx.translate(bob.x, bob.y - 52);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffd23a';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#7a1d14';
  ctx.lineWidth = 6;
  ctx.strokeText('!', 0, 0);
  ctx.fillText('!', 0, 0);
  ctx.restore();
  ctx.fillStyle = 'rgba(12,20,28,0.78)';
  roundRect(ctx, VIEW_W / 2 - 150, VIEW_H - 160, 300, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd23a';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BITE! Press SPACE or CLICK now!', VIEW_W / 2, VIEW_H - 142);
}

// The catch log on the right: every fish today, its weight and worth,
// and the day's total at the bottom. This is what the day was worth.
export function drawLog(ctx, ledger) {
  const x = VIEW_W - 268;
  const y = 66;
  const w = 256;
  const h = 218;
  ctx.fillStyle = 'rgba(12,20,28,0.72)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = '#f2e9d8';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText("Today's catch log", x + 14, y + 22);
  ctx.font = '13px Georgia, serif';
  if (ledger.log.length === 0) {
    ctx.fillStyle = '#b8c4c4';
    ctx.fillText('No fish yet — cast and wait', x + 14, y + 52);
    ctx.fillText('for the bobber to dip.', x + 14, y + 72);
  } else {
    ledger.log.slice(0, 5).forEach((entry, i) => {
      ctx.fillStyle = '#f2e9d8';
      ctx.fillText(entry.species, x + 14, y + 50 + i * 24);
      ctx.textAlign = 'right';
      ctx.fillText(`${entry.kg.toFixed(2)} kg · ${entry.value.toFixed(1)}`, x + w - 14, y + 50 + i * 24);
      ctx.textAlign = 'left';
    });
  }
  ctx.strokeStyle = 'rgba(242,233,216,0.4)';
  ctx.beginPath();
  ctx.moveTo(x + 14, y + h - 36);
  ctx.lineTo(x + w - 14, y + h - 36);
  ctx.stroke();
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = '#ffd23a';
  ctx.fillText(`Day ${ledger.day} worth: ${ledger.dayValue.toFixed(1)} coins`, x + 14, y + h - 14);
}

// A dimmed panel with a title, used by the shop and the day summary.
export function drawPanel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(10,16,22,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#f7efdd';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.fillStyle = '#22303a';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, x + w / 2, y + 44);
  return { x, y, w, h };
}

export function drawTitle(ctx, game, t) {
  drawSky(ctx, game.time, t);
  drawWater(ctx, game.time, t, game.fishing);
  drawPier(ctx);
  drawAngler(ctx, game.fishing);
  ctx.fillStyle = 'rgba(10,16,22,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#f7efdd';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Stillwater', VIEW_W / 2, 128);
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('A quiet day on the lake — cast, wait, read the bite, land the fish.', VIEW_W / 2, 166);
  // Spot cards.
  game.spotCards = [];
  game.timeCards = [];
  ctx.font = 'bold 16px Georgia, serif';
  game.spots.forEach((spot, i) => {
    const x = 150 + i * 340;
    const y = 220;
    const w = 310;
    const h = 120;
    game.spotCards.push({ x, y, w, h, id: spot.id });
    ctx.fillStyle = game.spot.id === spot.id ? '#ffd23a' : '#f7efdd';
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.fillStyle = '#22303a';
    ctx.textAlign = 'center';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(spot.name, x + w / 2, y + 34);
    ctx.font = '14px Georgia, serif';
    wrapText(ctx, spot.blurb, x + w / 2, y + 60, w - 28, 19);
  });
  // Time cards.
  game.times.forEach((time, i) => {
    const x = 260 + i * 280;
    const y = 372;
    const w = 250;
    const h = 64;
    game.timeCards.push({ x, y, w, h, id: time.id });
    ctx.fillStyle = game.time.id === time.id ? '#ffd23a' : '#f7efdd';
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.fillStyle = '#22303a';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(time.name, x + w / 2, y + 28);
    ctx.font = '13px Georgia, serif';
    ctx.fillText(time.blurb.split('.')[0] + '.', x + w / 2, y + 48);
  });
  // Start button.
  const bx = VIEW_W / 2 - 160;
  const by = 480;
  game.startButton = { x: bx, y: by, w: 320, h: 56 };
  ctx.fillStyle = '#2e7d4f';
  roundRect(ctx, bx, by, 320, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Start the day  (Enter)', VIEW_W / 2, by + 36);
  ctx.fillStyle = '#f2e9d8';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Move the mouse to aim · Click or Space to cast · Space / hold mouse to reel · B to open the shop', VIEW_W / 2, 590);
  ctx.fillText('Watch the bobber: strike when it dips. Reel in bursts — a red line snaps.', VIEW_W / 2, 616);
}

function wrapText(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, yy);
      line = word;
      yy += lineH;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, cx, yy);
}

// The tackle shop overlay: three gear rows, costs, and the player's
// coins. Click a row (or press 1/2/3) to buy.
export function drawShop(ctx, game) {
  const panel = drawPanel(ctx, 300, 120, 680, 440, 'Tackle Shop');
  game.shopRows = [];
  ctx.textAlign = 'left';
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#22303a';
  ctx.fillText(`Your coins: ${game.ledger.coins.toFixed(1)}`, panel.x + 36, panel.y + 78);
  game.shopRows = game.shopRowsData.map((row, i) => {
    const x = panel.x + 36;
    const y = panel.y + 104 + i * 96;
    const w = panel.w - 72;
    const h = 78;
    const soldOut = row.cost === null;
    ctx.fillStyle = soldOut ? '#d8d2c2' : row.affordable ? '#e8f2e4' : '#f2e4e0';
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.fillStyle = '#22303a';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(`${i + 1}. ${row.name}  ·  level ${row.level}/${row.maxLevel}`, x + 16, y + 28);
    ctx.font = '14px Georgia, serif';
    ctx.fillText(row.blurb, x + 16, y + 52);
    ctx.textAlign = 'right';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillStyle = soldOut ? '#6a6a5e' : row.affordable ? '#2e7d4f' : '#a03a2e';
    ctx.fillText(soldOut ? 'MAXED' : `${row.cost} coins`, x + w - 16, y + 40);
    ctx.textAlign = 'left';
    return { x, y, w, h, kind: row.kind };
  });
  ctx.fillStyle = '#22303a';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press B or click outside the shop to go back to fishing.', panel.x + panel.w / 2, panel.y + panel.h - 24);
}

// The landed-fish card: the fish big, its name, weight and worth.
export function drawCaught(ctx, game) {
  const caught = game.lastCatch;
  if (!caught) return;
  const panel = drawPanel(ctx, 380, 130, 520, 400, 'Caught!');
  const species = caught.species;
  drawFish(ctx, species, panel.x + panel.w / 2, panel.y + 150, 2.2, 1, 1, 0.4);
  ctx.fillStyle = '#22303a';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(species.name, panel.x + panel.w / 2, panel.y + 250);
  ctx.font = '17px Georgia, serif';
  ctx.fillText(`${caught.kg.toFixed(2)} kg  ·  worth ${caught.value.toFixed(1)} coins`, panel.x + panel.w / 2, panel.y + 284);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = '#5a6a72';
  wrapText(ctx, species.blurb, panel.x + panel.w / 2, panel.y + 314, panel.w - 90, 20);
  ctx.fillStyle = '#2e7d4f';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('Click or press Space to keep fishing', panel.x + panel.w / 2, panel.y + panel.h - 26);
}

// The end-of-day summary: what the day was worth, best catch, and
// the choice to fish another day or start over.
export function drawDayEnd(ctx, game) {
  const panel = drawPanel(ctx, 330, 120, 620, 440, `Day ${game.ledger.day} on Stillwater`);
  const l = game.ledger;
  ctx.fillStyle = '#22303a';
  ctx.textAlign = 'center';
  ctx.font = '22px Georgia, serif';
  ctx.fillText(`You caught ${l.dayCaught} fish today.`, panel.x + panel.w / 2, panel.y + 100);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillStyle = '#2e7d4f';
  ctx.fillText(`The day was worth ${l.dayValue.toFixed(1)} coins`, panel.x + panel.w / 2, panel.y + 150);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#22303a';
  if (l.bestCatch) {
    ctx.fillText(`Best catch: ${l.bestCatch.species}, ${l.bestCatch.kg.toFixed(2)} kg (${l.bestCatch.value.toFixed(1)} coins)`, panel.x + panel.w / 2, panel.y + 196);
  }
  ctx.fillText(`All-time: ${l.totalCaught} fish, ${l.totalValue.toFixed(1)} coins earned.`, panel.x + panel.w / 2, panel.y + 228);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#5a6a72';
  ctx.fillText('Your gear and coins carry over — spend them in the shop (B) before the next day.', panel.x + panel.w / 2, panel.y + 268);
  const bx = panel.x + panel.w / 2 - 170;
  const by = panel.y + 310;
  game.nextDayButton = { x: bx, y: by, w: 340, h: 56 };
  ctx.fillStyle = '#2e7d4f';
  roundRect(ctx, bx, by, 340, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('Fish another day  (Enter)', panel.x + panel.w / 2, by + 36);
}

// Small hints at the bottom of the screen while playing.
export function drawHints(ctx, game) {
  ctx.fillStyle = 'rgba(12,20,28,0.66)';
  roundRect(ctx, 12, VIEW_H - 40, 560, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#f2e9d8';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const phase = game.fishing.phase;
  const hint =
    phase === 'aim'
      ? 'Aim with the mouse — click or Space to cast  ·  B shop  ·  M mute'
      : phase === 'wait'
        ? 'Waiting… watch the bobber. A bite is coming.'
        : phase === 'bite'
          ? 'STRIKE! Space or click, now!'
          : phase === 'fight'
            ? 'Hold to reel, release to rest the line. Never let it go red.'
            : 'Nice catch!';
  ctx.fillText(hint, 24, VIEW_H - 25);
  ctx.textAlign = 'right';
  ctx.fillText('End day: E', VIEW_W - 292, VIEW_H - 25);
}
