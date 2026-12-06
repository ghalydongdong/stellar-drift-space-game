// The renderer: paints the star map, the ship, the planets and the HUD on one canvas.
// The HUD is drawn in screen space: score across the top, hull and fuel bars top-left,
// sector and mission clock top-right, the discovery log down the right side.
import { FIELD, SHIP, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  // A fixed starfield and nebula blobs, seeded once so every frame matches.
  const stars = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 260; i += 1) {
    stars.push({ x: rand() * FIELD.width, y: rand() * FIELD.height, r: rand() * 1.6 + 0.4, a: rand() * 0.55 + 0.25, tw: rand() * 6 });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: rand() * FIELD.width, y: rand() * FIELD.height, r: rand() * 260 + 160,
      hue: [265, 200, 320, 180, 20][i % 5],
    });
  }

  function cameraFor(state) {
    const ship = state.ship;
    return {
      x: Math.max(0, Math.min(FIELD.width - VIEW.width, ship.x - VIEW.width / 2)),
      y: Math.max(0, Math.min(FIELD.height - VIEW.height, ship.y - VIEW.height / 2)),
    };
  }

  function drawBackground(cam, time) {
    ctx.fillStyle = '#05070f';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const neb of nebulae) {
      const nx = neb.x - cam.x;
      const ny = neb.y - cam.y;
      if (nx < -neb.r || nx > VIEW.width + neb.r || ny < -neb.r || ny > VIEW.height + neb.r) continue;
      const grad = ctx.createRadialGradient(nx, ny, 0, nx, ny, neb.r);
      grad.addColorStop(0, `hsla(${neb.hue}, 70%, 45%, 0.16)`);
      grad.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(nx - neb.r, ny - neb.r, neb.r * 2, neb.r * 2);
    }
    for (const star of stars) {
      const sx = star.x - cam.x;
      const sy = star.y - cam.y;
      if (sx < 0 || sx > VIEW.width || sy < 0 || sy > VIEW.height) continue;
      const twinkle = 0.7 + 0.3 * Math.sin(time * 2 + star.tw);
      ctx.globalAlpha = star.a * twinkle;
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Faint map grid so the sector reads as a charted region.
    ctx.strokeStyle = 'rgba(120, 160, 255, 0.07)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= FIELD.width; gx += 200) {
      ctx.beginPath();
      ctx.moveTo(gx - cam.x, 0);
      ctx.lineTo(gx - cam.x, VIEW.height);
      ctx.stroke();
    }
    for (let gy = 0; gy <= FIELD.height; gy += 200) {
      ctx.beginPath();
      ctx.moveTo(0, gy - cam.y);
      ctx.lineTo(VIEW.width, gy - cam.y);
      ctx.stroke();
    }
  }

  function drawPlanet(planet, cam, time) {
    const px = planet.x - cam.x;
    const py = planet.y - cam.y;
    if (px < -140 || px > VIEW.width + 140 || py < -140 || py > VIEW.height + 140) return;
    const grad = ctx.createRadialGradient(px - planet.radius * 0.35, py - planet.radius * 0.35, planet.radius * 0.1, px, py, planet.radius);
    grad.addColorStop(0, `hsl(${planet.hue}, 65%, 62%)`);
    grad.addColorStop(0.7, `hsl(${planet.hue}, 55%, 38%)`);
    grad.addColorStop(1, `hsl(${planet.hue}, 60%, 18%)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    // Surface bands.
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, planet.radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = `hsla(${planet.hue}, 70%, 75%, 0.25)`;
    for (let b = -2; b <= 2; b += 1) {
      ctx.fillRect(px - planet.radius, py + b * planet.radius * 0.36 - 5, planet.radius * 2, 10);
    }
    ctx.restore();
    if (planet.ring) {
      ctx.strokeStyle = 'rgba(220, 230, 255, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(px, py, planet.radius * 1.6, planet.radius * 0.42, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (planet.surveyed) {
      ctx.strokeStyle = '#7dffb0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, planet.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#7dffb0';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('✓', px, py - planet.radius - 20);
    } else {
      // Survey ring: the dashed circle a ship must sit inside to scan.
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(255, 214, 102, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, planet.radius + SHIP.surveyRange, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = '#eaf0ff';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(planet.name.toUpperCase(), px, py + planet.radius + 26);
    if (planet.anomaly && !planet.surveyed) {
      ctx.fillStyle = '#ff9df5';
      ctx.font = '13px monospace';
      ctx.fillText('~ anomaly signal ~', px, py + planet.radius + 44);
    }
  }

  function drawStation(station, cam, time) {
    const sx = station.x - cam.x;
    const sy = station.y - cam.y;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(time * 0.4);
    ctx.strokeStyle = '#8fd8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 26, Math.sin(a) * 26);
      ctx.lineTo(Math.cos(a) * 46, Math.sin(a) * 46);
      ctx.stroke();
    }
    ctx.restore();
    // Label only when the station sits well inside the frame, so it never collides
    // with the HUD panels or gets clipped at a screen edge.
    if (sx > 170 && sx < VIEW.width - 170 && sy > 90 && sy < VIEW.height - 90) {
      ctx.fillStyle = '#8fd8ff';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('RELAY STATION — REFUEL / REPAIR', sx, sy - 62);
    }
  }

  function drawAsteroid(rock, cam) {
    const rx = rock.x - cam.x;
    const ry = rock.y - cam.y;
    if (rx < -60 || rx > VIEW.width + 60 || ry < -60 || ry > VIEW.height + 60) return;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(rock.angle);
    ctx.fillStyle = '#6d6a63';
    ctx.strokeStyle = '#9a958a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < rock.points.length; i += 1) {
      const a = (i / rock.points.length) * Math.PI * 2;
      const r = rock.radius * rock.points[i];
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawOre(ore, cam, time) {
    if (ore.taken) return;
    const ox = ore.x - cam.x;
    const oy = ore.y - cam.y;
    if (ox < -30 || ox > VIEW.width + 30 || oy < -30 || oy > VIEW.height + 30) return;
    const pulse = 1 + 0.15 * Math.sin(time * 3 + ore.phase);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(time + ore.phase);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#4df3ff';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawShip(state, cam) {
    const ship = state.ship;
    const sx = ship.x - cam.x;
    const sy = ship.y - cam.y;
    ctx.save();
    ctx.translate(sx, sy);
    if (ship.thrusting) {
      const flame = 16 + Math.random() * 10;
      ctx.fillStyle = 'rgba(255, 170, 60, 0.9)';
      ctx.beginPath();
      ctx.moveTo(Math.cos(ship.angle + Math.PI) * 10, Math.sin(ship.angle + Math.PI) * 10);
      ctx.lineTo(Math.cos(ship.angle + Math.PI) * (10 + flame) + Math.cos(ship.angle + Math.PI / 2) * 6, Math.sin(ship.angle + Math.PI) * (10 + flame) + Math.sin(ship.angle + Math.PI / 2) * 6);
      ctx.lineTo(Math.cos(ship.angle + Math.PI) * (10 + flame) - Math.cos(ship.angle + Math.PI / 2) * 6, Math.sin(ship.angle + Math.PI) * (10 + flame) - Math.sin(ship.angle + Math.PI / 2) * 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.rotate(ship.angle + Math.PI / 2);
    const blink = state.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    ctx.globalAlpha = blink ? 0.35 : 1;
    ctx.fillStyle = '#f2f5ff';
    ctx.strokeStyle = '#57c8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(12, 12);
    ctx.lineTo(0, 6);
    ctx.lineTo(-12, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#57c8ff';
    ctx.beginPath();
    ctx.arc(0, -4, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
    // Survey progress arc around the ship while scanning.
    if (state.surveyTarget && state.surveyProgress > 0) {
      ctx.strokeStyle = '#ffd666';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx, sy, 30, -Math.PI / 2, -Math.PI / 2 + state.surveyProgress * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd666';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`SCANNING ${state.surveyTarget.name.toUpperCase()} ${Math.floor(state.surveyProgress * 100)}%`, sx, sy - 40);
    }
  }

  function drawBar(x, y, width, label, value, max, color) {
    ctx.fillStyle = 'rgba(5, 10, 25, 0.72)';
    ctx.fillRect(x - 8, y - 8, width + 74, 30);
    ctx.fillStyle = '#cfe0ff';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y + 5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(x + 52, y - 5, width, 12);
    ctx.fillStyle = color;
    ctx.fillRect(x + 52, y - 5, Math.max(0, (value / max) * width), 12);
    ctx.fillStyle = '#eaf0ff';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.ceil(value)}`, x + 52 + width + 14, y + 5);
    ctx.textAlign = 'left';
  }

  function drawHud(state, best) {
    // Top bar.
    ctx.fillStyle = 'rgba(5, 10, 25, 0.78)';
    ctx.fillRect(0, 0, VIEW.width, 64);
    drawBar(16, 26, 150, 'HULL', state.hull, 100, state.hull > 30 ? '#54e07a' : '#ff5d5d');
    drawBar(16, 52, 150, 'FUEL', state.fuel, 100, state.fuel > 25 ? '#57c8ff' : '#ffb02e');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`SCORE ${state.score}`, VIEW.width / 2, 42);
    ctx.font = '14px monospace';
    ctx.fillStyle = '#9fb4dd';
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, VIEW.width / 2, 58);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(`SECTOR ${state.sector}`, VIEW.width - 16, 32);
    ctx.font = '15px monospace';
    ctx.fillStyle = '#9fb4dd';
    ctx.fillText(`TIME ${formatTime(state.time)}`, VIEW.width - 16, 54);
    ctx.textAlign = 'left';

    // Resources, bottom-left.
    ctx.fillStyle = 'rgba(5, 10, 25, 0.72)';
    ctx.fillRect(12, VIEW.height - 52, 420, 40);
    ctx.fillStyle = '#4df3ff';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`◈ ORE ${state.ore}`, 24, VIEW.height - 26);
    ctx.fillStyle = '#ff9df5';
    ctx.fillText(`◆ DATA ${state.data}`, 150, VIEW.height - 26);
    ctx.fillStyle = '#7dffb0';
    ctx.fillText(`● SURVEYED ${state.surveyed}/5`, 276, VIEW.height - 26);

    // Discovery log, right side.
    ctx.fillStyle = 'rgba(5, 10, 25, 0.72)';
    ctx.fillRect(VIEW.width - 308, 76, 296, 24 + state.log.length * 20 + 8);
    ctx.fillStyle = '#ffd666';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('DISCOVERY LOG', VIEW.width - 296, 94);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#d7e2ff';
    state.log.forEach((line, i) => {
      ctx.fillText(`› ${line}`, VIEW.width - 296, 116 + i * 20, 280);
    });

    // Controls hint, bottom-centre.
    ctx.fillStyle = '#8fa3c8';
    ctx.font = '13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / ARROWS thrust  •  hold MOUSE to steer  •  P pause  •  dock at the relay to refuel', VIEW.width / 2, VIEW.height - 64);
    ctx.textAlign = 'left';

    // Banner.
    if (state.bannerTime > 0 && state.banner) {
      ctx.globalAlpha = Math.min(1, state.bannerTime);
      ctx.fillStyle = '#ffd666';
      ctx.font = 'bold 30px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(state.banner, VIEW.width / 2, 150);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(3, 5, 14, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd666';
    ctx.font = 'bold 54px monospace';
    ctx.fillText('STELLAR DRIFT', VIEW.width / 2, 250);
    ctx.fillStyle = '#eaf0ff';
    ctx.font = '22px monospace';
    ctx.fillText('— Surveyor of the Veil —', VIEW.width / 2, 290);
    ctx.font = '17px monospace';
    ctx.fillStyle = '#c4d4f5';
    ctx.fillText('Pilot the survey ship AURORA. Scan all 5 planets in each sector,', VIEW.width / 2, 350);
    ctx.fillText('collect ore and data, dodge the asteroids, and mind your fuel.', VIEW.width / 2, 376);
    ctx.fillText('Dock at the relay station to refuel and repair.', VIEW.width / 2, 402);
    ctx.fillStyle = '#7dffb0';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('Press ENTER or CLICK to launch', VIEW.width / 2, 470);
    ctx.fillStyle = '#9fb4dd';
    ctx.font = '15px monospace';
    ctx.fillText(`WASD / arrows thrust  •  hold mouse to steer  •  P pause     BEST ${Math.max(best, state.score)}`, VIEW.width / 2, 510);
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(3, 5, 14, 0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6d6d';
    ctx.font = 'bold 52px monospace';
    ctx.fillText('MISSION OVER', VIEW.width / 2, 280);
    ctx.fillStyle = '#eaf0ff';
    ctx.font = '20px monospace';
    ctx.fillText(state.overReason, VIEW.width / 2, 322);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(`FINAL SCORE ${state.score}`, VIEW.width / 2, 400);
    ctx.font = '18px monospace';
    ctx.fillStyle = '#9fb4dd';
    ctx.fillText(`Sectors reached: ${state.sector}   •   Planets surveyed: ${state.surveyed}   •   Ore ${state.ore}   •   Data ${state.data}`, VIEW.width / 2, 440);
    ctx.fillText(`Mission time ${formatTime(state.time)}   •   Best ${Math.max(best, state.score)}`, VIEW.width / 2, 468);
    ctx.fillStyle = '#7dffb0';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('Press ENTER or CLICK to fly again', VIEW.width / 2, 530);
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(3, 5, 14, 0.7)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
    ctx.font = '17px monospace';
    ctx.fillStyle = '#9fb4dd';
    ctx.fillText('Press P to resume', VIEW.width / 2, VIEW.height / 2 + 36);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    const cam = cameraFor(state);
    drawBackground(cam, state.time);
    drawStation(state.station, cam, state.time);
    for (const planet of state.planets) drawPlanet(planet, cam, state.time);
    for (const rock of state.asteroids) drawAsteroid(rock, cam);
    for (const ore of state.ores) drawOre(ore, cam, state.time);
    drawShip(state, cam);
    drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw, cameraFor };
}
