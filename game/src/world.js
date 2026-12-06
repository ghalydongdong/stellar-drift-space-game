// The world: one survey sector at a time. The ship thrusts through a star map, surveys
// planets, collects ore and data, dodges asteroids and refuels at the relay station.
// Surveying every planet in a sector opens the next, richer sector.
import { FIELD, LOG_LINES, PLANET_HUES, PLANET_NAMES, SCORE, SHIP } from './config.js';

export const EVENT_OVER = 1;
export const EVENT_SURVEYED = 2;
export const EVENT_SECTOR = 4;

const TWO_PI = Math.PI * 2;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function makeAsteroid(random) {
  const points = [];
  const count = random.int(7, 10);
  for (let i = 0; i < count; i += 1) {
    points.push(random.range(0.7, 1.15));
  }
  return {
    x: random.range(120, FIELD.width - 120),
    y: random.range(120, FIELD.height - 120),
    radius: random.range(16, 34),
    vx: random.range(-24, 24),
    vy: random.range(-18, 18),
    spin: random.range(-0.6, 0.6),
    angle: random.range(0, TWO_PI),
    points,
  };
}

export function createWorld(random) {
  const state = {
    sector: 1,
    score: 0,
    ore: 0,
    data: 0,
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    time: 0,
    ship: { x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    planets: [],
    asteroids: [],
    ores: [],
    station: { x: 0, y: 0 },
    log: [],
    surveyed: 0,
    surveyTarget: null,
    surveyProgress: 0,
    banner: '',
    bannerTime: 0,
    invulnerable: 0,
    over: false,
    overReason: '',
  };

  function addLog(text) {
    state.log.unshift(text);
    if (state.log.length > LOG_LINES) state.log.length = LOG_LINES;
  }

  function buildSector() {
    const names = [...PLANET_NAMES];
    state.planets = [];
    for (let i = 0; i < 5; i += 1) {
      const name = names.splice(random.int(0, names.length - 1), 1)[0];
      state.planets.push({
        name,
        x: random.range(220, FIELD.width - 220),
        y: random.range(220, FIELD.height - 220),
        radius: random.range(42, 72),
        hue: PLANET_HUES[random.int(0, PLANET_HUES.length - 1)],
        ring: random.next() < 0.45,
        surveyed: false,
        anomaly: random.next() < 0.4,
      });
    }
    state.station = { x: FIELD.width / 2, y: FIELD.height / 2 };
    const asteroidCount = 6 + state.sector * 2;
    state.asteroids = [];
    for (let i = 0; i < asteroidCount; i += 1) state.asteroids.push(makeAsteroid(random));
    state.ores = [];
    for (let i = 0; i < 8; i += 1) {
      state.ores.push({
        x: random.range(140, FIELD.width - 140),
        y: random.range(140, FIELD.height - 140),
        taken: false,
        phase: random.range(0, TWO_PI),
      });
    }
    state.surveyed = 0;
    state.surveyTarget = null;
    state.surveyProgress = 0;
    state.ship.x = state.station.x;
    state.ship.y = state.station.y + 130;
    state.ship.vx = 0;
    state.ship.vy = 0;
  }

  function reset() {
    state.sector = 1;
    state.score = 0;
    state.ore = 0;
    state.data = 0;
    state.fuel = SHIP.fuelMax;
    state.hull = SHIP.hullMax;
    state.time = 0;
    state.log = [];
    state.banner = '';
    state.bannerTime = 0;
    state.invulnerable = 0;
    state.over = false;
    state.overReason = '';
    buildSector();
    addLog('Survey ship AURORA launched.');
    addLog(`Sector ${state.sector}: survey all 5 planets.`);
  }

  function endGame(reason) {
    state.over = true;
    state.overReason = reason;
    addLog(reason);
  }

  function nextSector() {
    state.sector += 1;
    const bonus = SCORE.sectorBonus + state.sector * 50;
    state.score += bonus;
    state.banner = `SECTOR ${state.sector - 1} COMPLETE  +${bonus}`;
    state.bannerTime = 3;
    addLog(`Sector ${state.sector - 1} fully surveyed. +${bonus} pts.`);
    addLog(`Entering sector ${state.sector} — denser asteroid field.`);
    state.fuel = Math.min(SHIP.fuelMax, state.fuel + 50);
    buildSector();
  }

  /** Advance the world one fixed step. `input` is the live input state. Returns event flags. */
  function step(dt, input) {
    if (state.over) return 0;
    let events = 0;
    state.time += dt;
    if (state.bannerTime > 0) state.bannerTime -= dt;
    if (state.invulnerable > 0) state.invulnerable -= dt;

    const ship = state.ship;
    let tx = 0;
    let ty = 0;
    if (input.up) ty -= 1;
    if (input.down) ty += 1;
    if (input.left) tx -= 1;
    if (input.right) tx += 1;
    if (input.mouseDown && tx === 0 && ty === 0) {
      // Mouse hold steers the ship toward the cursor (screen coords become world coords
      // in the renderer; here the caller passes the world point via input.mouseWorld).
      const wx = input.mouseWorldX ?? ship.x;
      const wy = input.mouseWorldY ?? ship.y;
      const dx = wx - ship.x;
      const dy = wy - ship.y;
      const len = Math.hypot(dx, dy);
      if (len > 30) {
        tx = dx / len;
        ty = dy / len;
      }
    }
    const thrusting = (tx !== 0 || ty !== 0) && state.fuel > 0;
    ship.thrusting = thrusting;
    if (thrusting) {
      const len = Math.hypot(tx, ty) || 1;
      ship.vx += (tx / len) * SHIP.thrust * dt;
      ship.vy += (ty / len) * SHIP.thrust * dt;
      ship.angle = Math.atan2(ty, tx);
      state.fuel = Math.max(0, state.fuel - SHIP.fuelBurn * dt);
    }
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.x = Math.max(SHIP.radius, Math.min(FIELD.width - SHIP.radius, ship.x));
    ship.y = Math.max(SHIP.radius, Math.min(FIELD.height - SHIP.radius, ship.y));

    // Relay station: refuel and repair while docked close.
    const stationDist = distance(ship.x, ship.y, state.station.x, state.station.y);
    if (stationDist < 130) {
      state.fuel = Math.min(SHIP.fuelMax, state.fuel + 30 * dt);
      state.hull = Math.min(SHIP.hullMax, state.hull + 8 * dt);
    }

    // Survey: hold still-ish inside a planet's survey ring to scan it.
    let nearest = null;
    let nearestDist = Infinity;
    for (const planet of state.planets) {
      if (planet.surveyed) continue;
      const d = distance(ship.x, ship.y, planet.x, planet.y) - planet.radius;
      if (d < nearestDist) {
        nearestDist = d;
        nearest = planet;
      }
    }
    if (nearest !== null && nearestDist < SHIP.surveyRange) {
      if (state.surveyTarget !== nearest) {
        state.surveyTarget = nearest;
        state.surveyProgress = 0;
      }
      state.surveyProgress += dt / SHIP.surveyTime;
      if (state.surveyProgress >= 1) {
        nearest.surveyed = true;
        state.surveyed += 1;
        state.score += SCORE.survey;
        const oreFound = 2 + Math.floor(random.next() * 4);
        const dataFound = nearest.anomaly ? 2 : 1;
        state.ore += oreFound;
        state.data += dataFound;
        state.score += oreFound * SCORE.ore + dataFound * SCORE.data;
        addLog(`Surveyed ${nearest.name}: +${oreFound} ore, +${dataFound} data.`);
        if (nearest.anomaly) addLog(`Anomaly on ${nearest.name}: alien signal logged!`);
        state.banner = `DISCOVERED ${nearest.name.toUpperCase()}`;
        state.bannerTime = 2;
        state.surveyTarget = null;
        state.surveyProgress = 0;
        events |= EVENT_SURVEYED;
        if (state.surveyed >= state.planets.length) {
          nextSector();
          events |= EVENT_SECTOR;
        }
      }
    } else {
      state.surveyTarget = null;
      state.surveyProgress = 0;
    }

    // Ore crystals: fly over them to collect.
    for (const ore of state.ores) {
      if (ore.taken) continue;
      if (distance(ship.x, ship.y, ore.x, ore.y) < SHIP.radius + 24) {
        ore.taken = true;
        state.ore += 1;
        state.score += SCORE.ore;
        addLog('Ore crystal recovered. +25 pts.');
      }
    }

    // Asteroids drift, spin and hurt on impact.
    for (const rock of state.asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.angle += rock.spin * dt;
      if (rock.x < rock.radius) { rock.x = rock.radius; rock.vx = Math.abs(rock.vx); }
      if (rock.x > FIELD.width - rock.radius) { rock.x = FIELD.width - rock.radius; rock.vx = -Math.abs(rock.vx); }
      if (rock.y < rock.radius) { rock.y = rock.radius; rock.vy = Math.abs(rock.vy); }
      if (rock.y > FIELD.height - rock.radius) { rock.y = FIELD.height - rock.radius; rock.vy = -Math.abs(rock.vy); }
      if (state.invulnerable <= 0 && distance(ship.x, ship.y, rock.x, rock.y) < rock.radius + SHIP.radius - 2) {
        state.hull -= 12;
        state.invulnerable = 1;
        const dx = ship.x - rock.x;
        const dy = ship.y - rock.y;
        const len = Math.hypot(dx, dy) || 1;
        ship.vx += (dx / len) * 220;
        ship.vy += (dy / len) * 220;
        addLog(`Hull hit! Asteroid impact. Hull ${Math.max(0, Math.round(state.hull))}%.`);
        if (state.hull <= 0) {
          state.hull = 0;
          endGame('Ship destroyed by asteroid impact.');
          return events | EVENT_OVER;
        }
      }
    }

    // Out of fuel away from the station means stranded in the Veil.
    if (state.fuel <= 0 && stationDist >= 130 && speed < 12) {
      endGame('Out of fuel — stranded in the Veil.');
      return events | EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
