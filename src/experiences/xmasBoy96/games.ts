import { createGiftDrop } from './giftDrop';
import { clamp, type Cartridge, type Game, type GameFactory } from './model';
import { frost, hills, house, ink, letters, pine, rect, red, sky, snow, sprite } from './pixels';

const parts = [
  { label: 'HAT', options: ['TOP HAT', 'SANTA', 'EAR MUFFS', 'BARE'] },
  { label: 'SCARF', options: ['RED WOOL', 'STRIPED', 'FROST', 'NONE'] },
  { label: 'EYES', options: ['COAL', 'WINK', 'STARS'] },
  { label: 'NOSE', options: ['CARROT', 'BUTTON', 'ICICLE'] },
  { label: 'SCENE', options: ['PINE WOODS', 'SILENT TOWN', 'MOON HILL'] },
  { label: 'WEATHER', options: ['FLURRIES', 'CLEAR', 'SNOWFALL'] },
];

function snowman(ctx: CanvasRenderingContext2D, options: number[], time: number) {
  const [hat, scarf, eyes, nose, scene, weather] = options;
  sky(ctx, time);
  if (scene === 2) {
    rect(ctx, snow, 119, 23, 16, 20);
    rect(ctx, snow, 116, 28, 22, 10);
    rect(ctx, ink, 126, 21, 14, 14);
  }
  hills(ctx, 71);
  if (scene === 0) {
    [6, 25, 115, 137].forEach((x, i) => pine(ctx, x, 98 + i % 2 * 11, 2));
  } else if (scene === 1) {
    house(ctx, 8, 102, 29, true, time);
    house(ctx, 116, 103, 27, true, time);
    pine(ctx, 35, 97);
    pine(ctx, 140, 113);
  } else {
    pine(ctx, 21, 100, 2, true);
    pine(ctx, 127, 96, 1, true);
  }
  rect(ctx, frost, 49, 108, 61, 3);
  rect(ctx, frost, 59, 111, 44, 2);
  rect(ctx, ink, 43, 82, 19, 2);
  rect(ctx, ink, 43, 77, 2, 6);
  rect(ctx, ink, 39, 78, 6, 2);
  rect(ctx, ink, 97, 82, 21, 2);
  rect(ctx, ink, 114, 77, 2, 6);
  rect(ctx, ink, 114, 78, 7, 2);
  sprite(ctx, [
    '......0000000......', '....00222222200....', '...0222222222210...', '..022222222222210..',
    '.02222222222222210.', '0222222222222222210', '0222222220222222210', '0222222222222222210',
    '0222222220222222210', '.02222222222222210.', '..012222222222110..', '...0011111111100...',
    '.....000000000.....',
  ], 51, 72, 3);
  sprite(ctx, [
    '....0000000....', '..00222222200..', '.0222222222210.', '022222222222210', '022222222222210',
    '022222222222210', '022222222222210', '.0222222222210.', '..00111111100..', '....0000000....',
  ], 58, 46, 3);
  if (hat === 0) {
    rect(ctx, ink, 65, 27, 30, 21);
    rect(ctx, frost, 68, 29, 3, 13);
    rect(ctx, red, 65, 42, 30, 6);
    rect(ctx, ink, 57, 47, 47, 5);
  } else if (hat === 1) {
    sprite(ctx, ['......33333...', '....3333333...', '...33333333...', '..3333333332..', '.333333333.2..', '2222222222.22.'], 61, 29, 4);
  } else if (hat === 2) {
    rect(ctx, ink, 63, 41, 34, 4);
    rect(ctx, ink, 61, 45, 3, 10);
    rect(ctx, ink, 96, 45, 3, 10);
    rect(ctx, red, 57, 51, 8, 12);
    rect(ctx, red, 95, 51, 8, 12);
  }
  if (scarf !== 3) {
    const color = scarf === 2 ? frost : red;
    rect(ctx, ink, 59, 72, 44, 8);
    rect(ctx, color, 61, 72, 40, 6);
    rect(ctx, color, 91, 77, 8, 15);
    if (scarf === 1) {
      for (let x = 64; x < 97; x += 7) rect(ctx, snow, x, 73, 2, 5);
      rect(ctx, snow, 91, 86, 8, 2);
    }
  }
  for (const x of [70, 87]) {
    rect(ctx, ink, x, 56, eyes === 1 && x === 87 ? 6 : 4, eyes === 1 && x === 87 ? 2 : 4);
    if (eyes === 2) {
      rect(ctx, ink, x - 1, 57, 6, 2);
      rect(ctx, snow, x + 1, 57, 1, 1);
    }
  }
  rect(ctx, nose === 2 ? frost : red, 79, 62, nose === 1 ? 4 : 9, 3);
  if (nose === 0) rect(ctx, red, 79, 65, 5, 1);
  rect(ctx, ink, 76, 67, 2, 2);
  rect(ctx, ink, 79, 69, 6, 1);
  rect(ctx, ink, 86, 67, 2, 2);
  if (weather !== 1) {
    const count = weather === 0 ? 20 : 54;
    for (let i = 0; i < count; i++) {
      const x = (i * 43 + time * (weather === 0 ? 3 : 8)) % 160;
      const y = (i * 29 + time * (7 + i % 6)) % 116;
      rect(ctx, y > 87 ? frost : snow, x, y, i % 6 ? 1 : 2, 1);
    }
  }
}

const createSnowman: GameFactory = (audio) => {
  const options = [0, 0, 0, 0, 0, 0];
  let part = 0;
  let portraitTime = 0;
  let timeDrawn = 0;
  const game: Game = {
    cardReady: false,
    press(control) {
      if (game.cardReady) {
        if (control === 'start' || control === 'b') game.cardReady = false;
        return;
      }
      if (control === 'start') {
        portraitTime = timeDrawn;
        game.cardReady = true;
        audio.reward();
      } else if (control === 'up' || control === 'down') {
        part = (part + (control === 'up' ? -1 : 1) + parts.length) % parts.length;
      } else if (control === 'select') {
        options[part] = 0;
      } else {
        const total = parts[part].options.length;
        options[part] = (options[part] + (control === 'left' || control === 'b' ? -1 : 1) + total) % total;
      }
    },
    draw(ctx, time) {
      timeDrawn = time;
      snowman(ctx, options, game.cardReady ? portraitTime : time);
      rect(ctx, ink, 0, 0, 160, 13);
      letters(ctx, game.cardReady ? 'XMAS BOY 96 · POSTCARD' : '01 · SNOWMAN STUDIO', 80, 4, snow, 1, true);
      rect(ctx, ink, 0, 117, 160, 27);
      if (game.cardReady) {
        letters(ctx, 'HAPPY HOLIDAYS', 80, 121, snow, 2, true);
        letters(ctx, 'B TO EDIT', 80, 136, frost, 1, true);
      } else {
        letters(ctx, `${parts[part].label} · ${parts[part].options[options[part]]}`, 80, 121, snow, 1, true);
        letters(ctx, 'UP/DN PART · A/B STYLE · START CARD', 80, 134, frost, 1, true);
      }
    },
  };
  return game;
};

const songs = [
  { name: 'JINGLE', lead: [76, 76, 76, 0, 76, 76, 76, 0, 76, 79, 72, 74, 76, 0, 0, 0], bass: [48, 48, 53, 55] },
  { name: 'SILENT', lead: [67, 0, 69, 67, 64, 0, 0, 67, 0, 69, 67, 64, 0, 0, 0, 0], bass: [48, 55, 48, 52] },
  { name: 'BELLS', lead: [76, 75, 76, 72, 76, 75, 76, 72, 79, 77, 79, 76, 79, 77, 79, 76], bass: [57, 57, 53, 52] },
];
const tracks = ['P1', 'P2', 'WAV', 'NOI'];

const createCarolMix: GameFactory = (audio) => {
  const edits = songs.map(({ lead }) => [
    lead.map(Boolean),
    lead.map((_, step) => step % 4 === 2),
    lead.map((_, step) => step % 4 === 0),
    lead.map((_, step) => step % 2 === 0),
  ]);
  let song = 0;
  let column = 0;
  let row = 0;
  let bpm = 112;
  let playing = false;
  let step = -1;
  let timeToStep = 0;
  let fillFlash = 0;

  function note(channel: number, index: number) {
    const pattern = songs[song];
    if (channel === 2) return pattern.bass[Math.floor(index / 4)];
    if (channel === 1) return pattern.bass[Math.floor(index / 4)] + (index % 4 === 2 ? 19 : 24);
    return pattern.lead[index] || pattern.bass[Math.floor(index / 4)] + 24;
  }

  return {
    press(control) {
      if (control === 'left' || control === 'right') {
        column = (column + (control === 'left' ? -1 : 1) + 16) % 16;
      } else if (control === 'up' || control === 'down') {
        row = (row + (control === 'up' ? -1 : 1) + 5) % 5;
      } else if (control === 'a' && row < 4) {
        const channel = edits[song][row];
        channel[column] = !channel[column];
        if (channel[column]) audio.track(row, note(row, column), 0.14, column);
      } else if (row === 4 && (control === 'a' || control === 'b')) {
        bpm = clamp(bpm + (control === 'a' ? 4 : -4), 68, 172);
      } else if (control === 'b') {
        fillFlash = 0.44;
        audio.fill();
      } else if (control === 'start') {
        playing = !playing;
        step = -1;
        timeToStep = 0;
      } else if (control === 'select') {
        song = (song + 1) % songs.length;
        step = -1;
        timeToStep = 0;
      }
    },
    update(dt) {
      fillFlash -= dt;
      if (!playing) return;
      timeToStep -= dt;
      if (timeToStep > 0) return;
      const length = 30 / bpm;
      timeToStep += length;
      step = (step + 1) % 16;
      edits[song].forEach((channel, index) => {
        if (channel[step]) audio.track(index, note(index, step), length, step);
      });
    },
    draw(ctx) {
      rect(ctx, ink, 0, 0, 160, 144);
      letters(ctx, '02 · CAROL MIX', 8, 7, snow, 2);
      rect(ctx, frost, 8, 22, 144, 1);
      letters(ctx, songs[song].name, 8, 29, red);
      letters(ctx, playing ? 'PLAYING' : 'STOPPED', 119, 29, playing ? snow : frost);
      for (let channel = 0; channel < 4; channel++) {
        const y = 44 + channel * 15;
        letters(ctx, tracks[channel], 8, y + 2, row === channel ? snow : frost);
        for (let col = 0; col < 16; col++) {
          const x = 25 + col * 8;
          const on = edits[song][channel][col];
          rect(ctx, col === step ? snow : frost, x, y, 6, 9);
          rect(ctx, on ? (step === col ? red : snow) : ink, x + 1, y + 1, 4, 7);
          if (row === channel && column === col) {
            rect(ctx, red, x - 1, y - 2, 8, 1);
            rect(ctx, red, x - 1, y + 10, 8, 1);
          }
        }
      }
      rect(ctx, row === 4 ? red : frost, 8, 105, 144, 15);
      rect(ctx, ink, 9, 106, 142, 13);
      letters(ctx, `TEMPO ${bpm} BPM`, 14, 110);
      letters(ctx, row === 4 ? 'B - / A +' : fillFlash > 0 ? 'FILL!' : '4 CHANNELS', 144 - (row === 4 ? 35 : 40), 110, row === 4 ? red : snow);
      letters(ctx, 'A STEP · B FILL · SEL SONG', 80, 126, frost, 1, true);
      letters(ctx, 'START PLAY/STOP', 80, 135, snow, 1, true);
    },
  };
};

const createStarlight: GameFactory = (audio) => {
  const cursor = { x: 80, y: 59 };
  const bursts: { x: number; y: number; age: number; color: string }[] = [];
  let style = 0;
  let finale = 0;
  const palettes = [frost, red, snow];

  function flourish() {
    bursts.push({ ...cursor, age: 0, color: palettes[style] });
    audio.bell();
  }

  return {
    press(control) {
      if (control === 'a') flourish();
      if (control === 'b') {
        bursts.length = 0;
        finale = 0;
      }
      if (control === 'select') style = (style + 1) % palettes.length;
      if (control === 'start') {
        finale = 2;
        flourish();
      }
    },
    update(dt, held) {
      cursor.x = clamp(cursor.x + (Number(held.has('right')) - Number(held.has('left'))) * 67 * dt, 8, 151);
      cursor.y = clamp(cursor.y + (Number(held.has('down')) - Number(held.has('up'))) * 67 * dt, 24, 92);
      for (const burst of bursts) burst.age += dt;
      while (bursts[0]?.age > 1.65) bursts.shift();
      if (finale <= 0) return;
      const tick = Math.ceil(finale * 4);
      finale -= dt;
      if (Math.ceil(finale * 4) < tick) {
        bursts.push({ x: 16 + Math.random() * 128, y: 26 + Math.random() * 64, age: 0, color: palettes[tick % 3] });
        audio.bell();
      }
    },
    draw(ctx, time) {
      sky(ctx, time);
      for (let x = 0; x < 160; x += 2) {
        const wave = 41 + Math.sin(x / 23 + time) * 13 + Math.cos(x / 17 - time) * 7;
        rect(ctx, palettes[style], x, wave, 2, 2 + Math.floor((1 + Math.cos(x * 0.6)) * 3));
        rect(ctx, frost, x, wave + 7, 1, 6 + Math.floor((1 + Math.sin(x * 0.4)) * 4));
      }
      hills(ctx, 93);
      for (let i = 0; i < 10; i++) pine(ctx, i * 18 - 2, 121 + (i * 3) % 12, 1 + i % 2);
      for (const { x, y, age, color } of bursts) {
        for (let point = 0; point < 28; point++) {
          const angle = point / 28 * Math.PI * 2;
          const radius = (1 - Math.exp(-age * 3)) * (17 + point % 4 * 3);
          rect(ctx, point % 3 === 0 ? snow : color, x + Math.sin(angle) * radius, y + Math.cos(angle) * radius + age * age * 10, age < 1 ? 2 : 1, 1);
        }
      }
      rect(ctx, snow, cursor.x - 3, cursor.y, 7, 1);
      rect(ctx, snow, cursor.x, cursor.y - 3, 1, 7);
      rect(ctx, ink, cursor.x, cursor.y, 1, 1);
      rect(ctx, ink, 0, 0, 160, 14);
      letters(ctx, '04 · STARLIGHT', 80, 5, snow, 1, true);
      rect(ctx, ink, 0, 127, 160, 17);
      letters(ctx, 'A BURST · B CLEAR · SEL AURORA', 80, 130, snow, 1, true);
      letters(ctx, 'START FINALE', 80, 137, frost, 1, true);
    },
  };
};

export const gameFactories: Record<Cartridge, GameFactory> = {
  snowman: createSnowman,
  carol: createCarolMix,
  gift: createGiftDrop,
  starlight: createStarlight,
};
