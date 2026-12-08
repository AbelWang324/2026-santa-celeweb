import { clamp, type GameFactory } from './model';
import { frost, giftPixels, hills, house, ink, letters, pine, rect, red, sky, sleighPixels, snow, sprite } from './pixels';

const highScoreKey = 'xmas-boy-96:gift-drop-best';
const birdPixels = ['1......1', '11....11', '.11..11.', '..0220..', '...00...'];

interface Rooftop {
  x: number;
  base: number;
  width: number;
  delivered: boolean;
}

export const createGiftDrop: GameFactory = (audio) => {
  let best = 0;
  try {
    best = Number(window.localStorage.getItem(highScoreKey)) || 0;
  } catch {
    // The arcade still runs if storage is unavailable.
  }
  let phase: 'ready' | 'playing' | 'over' = 'ready';
  let player = { x: 43, y: 44 };
  let roofs: Rooftop[] = [];
  let hazards: { x: number; y: number; kind: 'gust' | 'bird' }[] = [];
  let presents: { x: number; y: number }[] = [];
  let distance = 0;
  let hazardClock = 0;
  let cooldown = 0;
  let invincible = 0;
  let score = 0;
  let combo = 0;
  let hearts = 3;
  let clock = 0;
  let deliveries = 0;
  let notice = '';
  let noticeClock = 0;

  function start() {
    phase = 'playing';
    player = { x: 43, y: 44 };
    roofs = [
      { x: 74, base: 115, width: 32, delivered: false },
      { x: 136, base: 127, width: 29, delivered: false },
    ];
    hazards = [];
    presents = [];
    distance = 0;
    hazardClock = 2.8;
    cooldown = 0;
    invincible = 0;
    score = 0;
    combo = 0;
    hearts = 3;
    clock = 40;
    deliveries = 0;
    notice = '';
    noticeClock = 0;
  }

  function recordScore() {
    if (score <= best) return;
    best = score;
    try {
      window.localStorage.setItem(highScoreKey, String(best));
    } catch {
      // Keep the session high score in memory.
    }
  }

  return {
    press(control) {
      if (control === 'start') {
        start();
      } else if (control === 'a' && phase === 'playing' && cooldown <= 0) {
        presents.push({ x: player.x + 8, y: player.y + 10 });
        cooldown = 0.39;
        audio.drop();
      }
    },
    update(dt, held) {
      if (phase !== 'playing') return;
      clock = Math.max(0, clock - dt);
      if (clock === 0) {
        phase = 'over';
        return;
      }
      const speed = 26 + Math.min(deliveries * 1.7, 18);
      const xAxis = Number(held.has('right')) - Number(held.has('left'));
      const yAxis = Number(held.has('down')) - Number(held.has('up'));
      player.x = clamp(player.x + xAxis * dt * 75, 4, 137);
      player.y = clamp(player.y + yAxis * dt * 66, 22, 65);
      cooldown -= dt;
      invincible -= dt;
      noticeClock -= dt;
      distance += speed * dt;
      for (const roof of roofs) roof.x -= speed * dt;
      roofs = roofs.filter((roof) => roof.x + roof.width > -5);
      const last = roofs[roofs.length - 1];
      if (last.x + 65 < 177) {
        roofs.push({
          x: last.x + 65,
          width: 27 + Math.floor(Math.random() * 10),
          base: 111 + Math.floor(Math.random() * 18),
          delivered: false,
        });
      }
      hazardClock -= dt;
      if (hazardClock <= 0) {
        hazards.push({ x: 165, y: 24 + Math.random() * 44, kind: Math.random() < 0.5 ? 'gust' : 'bird' });
        hazardClock = Math.max(0.9, 2.6 - deliveries * 0.13) + Math.random() * 0.55;
      }
      for (const hazard of hazards) {
        hazard.x -= (speed + 17) * dt;
        if (invincible > 0 || Math.abs(hazard.x - player.x - 6) > 10 || Math.abs(hazard.y - player.y - 3) > 6) continue;
        hearts--;
        combo = 0;
        invincible = 1.4;
        audio.bump();
        if (hearts === 0) {
          phase = 'over';
          return;
        }
      }
      hazards = hazards.filter((hazard) => hazard.x > -18);
      presents = presents.filter((present) => {
        const previousY = present.y;
        present.y += 95 * dt;
        const landed = roofs.find((roof) => {
          const opening = roof.x + roof.width - 6;
          return !roof.delivered && Math.abs(present.x + 1 - opening) <= 6
            && previousY + 5 <= roof.base - 25 && present.y + 5 >= roof.base - 25;
        });
        if (landed) {
          landed.delivered = true;
          combo++;
          deliveries++;
          score += 100 * combo;
          recordScore();
          notice = combo > 1 ? `COMBO X${combo}!` : 'DELIVERED!';
          noticeClock = 1.1;
          audio.reward();
          return false;
        }
        if (present.y < 139) return true;
        combo = 0;
        return false;
      });
    },
    draw(ctx, time) {
      sky(ctx, time);
      hills(ctx, 86, distance * 0.4);
      for (let i = 0; i < 15; i++) {
        const x = ((i * 13 - distance * 0.62) % 195 + 195) % 195 - 12;
        pine(ctx, x, 101 + i % 4 * 5, 1, true);
      }
      for (const roof of roofs) {
        house(ctx, roof.x, roof.base, roof.width, !roof.delivered, time);
        const chimney = roof.x + roof.width - 7;
        rect(ctx, roof.delivered ? frost : snow, chimney - 1, roof.base - 25, 6, 2);
      }
      for (const hazard of hazards) {
        if (hazard.kind === 'bird') {
          sprite(ctx, birdPixels, hazard.x, hazard.y + Math.sin(hazard.x / 7) * 2);
        } else {
          rect(ctx, frost, hazard.x, hazard.y, 13, 1);
          rect(ctx, snow, hazard.x - 4, hazard.y + 2, 11, 1);
          rect(ctx, frost, hazard.x + 3, hazard.y + 4, 7, 1);
        }
      }
      for (const present of presents) sprite(ctx, giftPixels, present.x - 2, present.y - 3);
      if (phase !== 'ready' && (invincible <= 0 || Math.floor(time * 13) % 2 === 0)) {
        sprite(ctx, sleighPixels, player.x, player.y);
      }
      rect(ctx, ink, 0, 0, 160, 15);
      rect(ctx, frost, 0, 14, 160, 1);
      letters(ctx, `PTS ${String(score).padStart(4, '0')}`, 5, 5);
      letters(ctx, `TIME ${Math.ceil(clock)}`, 78, 5, snow, 1, true);
      letters(ctx, `LIFE ${hearts}`, 131, 5, red);
      if (noticeClock > 0) letters(ctx, notice, 80, 71, snow, 1, true);
      if (phase === 'playing') {
        rect(ctx, ink, 0, 133, 160, 11);
        letters(ctx, `A DROP   BEST ${Math.max(best, score)}`, 80, 136, snow, 1, true);
        return;
      }
      rect(ctx, ink, 14, 44, 132, 65);
      rect(ctx, frost, 16, 46, 128, 61);
      rect(ctx, ink, 18, 48, 124, 57);
      letters(ctx, phase === 'ready' ? 'GIFT DROP' : 'ROUTE OVER', 80, 55, snow, 2, true);
      letters(ctx, phase === 'ready' ? 'FLY · AIM · A TO DROP' : `SCORE ${score} · BEST ${best}`, 80, 74, snow, 1, true);
      letters(ctx, phase === 'ready' ? 'START TO FLY' : 'START TO RETRY', 80, 90, red, 1, true);
    },
  };
};
