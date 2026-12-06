// The screenshot scenes behind ?shot=start|play|survey|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot,
// so the frame is what a short game really looks like and the same seed always gives the same
// frame. The play pilot refuels when low; the end pilot never does, so it strands itself.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 30;
const SURVEY_SECONDS = 55;
const END_LIMIT_SECONDS = 600;

/** Steer toward (tx, ty): keys that push the ship that way, dead zone 24 px. */
function steerToward(state, tx, ty) {
  const ship = state.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const input = { up: false, down: false, left: false, right: false, mouseDown: false };
  if (Math.abs(dx) > 24) {
    if (dx > 0) input.right = true;
    else input.left = true;
  }
  if (Math.abs(dy) > 24) {
    if (dy > 0) input.down = true;
    else input.up = true;
  }
  return input;
}

/** Nearest planet not yet surveyed, or null when the sector is done. */
function nearestUnsurveyed(state) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of state.planets) {
    if (planet.surveyed) continue;
    const d = Math.hypot(planet.x - state.ship.x, planet.y - state.ship.y);
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return best;
}

/**
 * Autopilot: head for the nearest unsurveyed planet (or the relay station when fuel is
 * low), sidestepping any asteroid straight ahead. `reckless` skips the refuel and the
 * sidestep, the way a hurried player flies.
 */
function autopilot(state, reckless) {
  const ship = state.ship;
  let target = nearestUnsurveyed(state);
  if (!reckless && (state.fuel < 30 || target === null)) {
    const stationDist = Math.hypot(state.station.x - ship.x, state.station.y - ship.y);
    if (state.fuel < 30 || stationDist < 200) target = state.station;
  }
  if (target === null) target = { x: FIELD.width / 2, y: FIELD.height / 2 };
  let tx = target.x;
  let ty = target.y;
  if (!reckless) {
    for (const rock of state.asteroids) {
      const dx = rock.x - ship.x;
      const dy = rock.y - ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 150) {
        // Veer perpendicular to the rock.
        const len = dist || 1;
        tx = ship.x + (-dy / len) * 220 + (target.x - ship.x) * 0.4;
        ty = ship.y + (dx / len) * 220 + (target.y - ship.y) * 0.4;
        break;
      }
    }
  }
  // Ease off when already sitting in a survey ring, so the scan can finish.
  if (state.surveyTarget) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed < 40) return { up: false, down: false, left: false, right: false, mouseDown: false };
  }
  return steerToward(state, tx, ty);
}

/** Set `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'survey' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, autopilot(state, false));
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'survey' ? SURVEY_SECONDS : PLAY_SECONDS;
  const reckless = name === 'end';
  for (let i = 0; i < limit / STEP; i += 1) {
    const events = world.step(STEP, autopilot(state, reckless));
    if (events & EVENT_OVER) break;
    if (name === 'survey' && state.surveyed >= 2 && !state.surveyTarget) break;
  }
  const over = state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
}
