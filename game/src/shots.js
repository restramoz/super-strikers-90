// Deterministic screenshot scenes for ?shot=start|play|end&seed=N.
// Everything here runs off the seeded RNG, so the same seed always gives the
// same picture. The caller draws once, then sets window.__shotReady = true.
import { createWorld, step, startMatch, autopilotInput } from './world.js';

const DT = 1 / 60;

export function buildScene(scene, seed = 1) {
  const world = createWorld(seed);
  if (scene === 'start') {
    // Title screen over the kickoff formation; nothing has moved yet.
    world.phase = 'title';
    world.phaseT = 0;
    return world;
  }
  if (scene === 'play') {
    // A clean mid-match attacking moment, placed by hand so the shot reads:
    // blue on the ball near the red box, red closing down, 0-0 at 01:05.
    const place = (team, role, x, y) => {
      const p = world.players.find((q) => q.team === team && q.role === role);
      p.x = x; p.y = y; p.vx = 0; p.vy = 0;
    };
    place('azure', 'GK', 46, 320);
    place('azure', 'DF1', 250, 200);
    place('azure', 'DF2', 250, 440);
    place('azure', 'FW1', 600, 285);
    place('azure', 'FW2', 520, 420);
    place('crimson', 'GK', 914, 320);
    place('crimson', 'DF1', 720, 220);
    place('crimson', 'DF2', 700, 430);
    place('crimson', 'FW1', 680, 320);
    place('crimson', 'FW2', 560, 380);
    world.ball.x = 640; world.ball.y = 300;
    world.ball.vx = 120; world.ball.vy = 10;
    world.time = 65;
    world.score = { azure: 0, crimson: 0 };
    world.phase = 'playing';
    world.phaseT = 0;
    world.controlled = world.players.indexOf(world.players.find((q) => q.team === 'azure' && q.role === 'FW1'));
    return world;
  }
  if (scene === 'end') {
    // A full 90-second match played out on autopilot, frozen at the whistle.
    // Goal banners and kickoffs don't tick the clock, so run until the
    // world actually reaches fulltime rather than for a fixed duration.
    startMatch(world);
    let guard = 0;
    while (world.phase !== 'fulltime' && guard < 30000) {
      step(world, DT, autopilotInput(world));
      guard++;
    }
    return world;
  }
  // Unknown scene: fall back to the title.
  world.phase = 'title';
  return world;
}
