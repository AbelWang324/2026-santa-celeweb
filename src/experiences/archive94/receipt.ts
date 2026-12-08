export interface WishReceipt {
  serial: string;
  name: string;
  wish: string;
  nice: string;
  clearance: string;
  sector: string;
}

export const sampleReceipt: WishReceipt = {
  serial: '0824',
  name: 'Polar Night Crew',
  wish: 'A snow day for everyone.',
  nice: '94/100 · HALO',
  clearance: '48 CM / GO',
  sector: 'NP-01 / ARCTIC',
};

const sectors = ['NP-01 / ARCTIC', 'EU-12 / ATLANTIC', 'NA-07 / HUDSON', 'AP-06 / PACIFIC', 'EU-09 / BALTIC', 'AP-03 / EAST ASIA'];

export function makeReceipt(name: string, wish: string): WishReceipt {
  let hash = 2166136261;
  for (const character of `${name}\n${wish}`) {
    hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619);
  }
  const ticket = hash >>> 0;
  const clearance = 24 + (ticket >>> 8) % 61;
  const score = 73 + (ticket >>> 16) % 28;
  const rating = score >= 92 ? 'HALO' : score >= 82 ? 'COOKIE' : 'COAL?';
  return {
    serial: String(ticket % 10000).padStart(4, '0'),
    name,
    wish,
    nice: `${score}/100 · ${rating}`,
    clearance: `${clearance} CM / ${clearance < 40 ? 'SIDE DOOR' : 'GO'}`,
    sector: sectors[(ticket >>> 24) % sectors.length],
  };
}

export function manifest(receipt: WishReceipt) {
  return [
    ['ORIGIN', '90.00°N'],
    ['NICE INDEX', receipt.nice],
    ['CHIMNEY CLEARANCE', receipt.clearance],
    ['SLEIGH SECTOR', receipt.sector],
    ['DISPATCH', 'DEC 24 1994 / 23:59Z'],
  ];
}

// Code 39 widths, including the start/stop symbol and inter-character gaps.
const code39: Record<string, string> = {
  '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw', '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn', '9': 'nnwwnnwnn', '-': 'nwnnnnwnw', '*': 'nwnnwnwnn',
};

export function barcode(serial: string) {
  const bars: { x: number; width: number }[] = [];
  let position = 8;
  for (const character of `*94-${serial}*`) {
    Array.from(code39[character]).forEach((size, index) => {
      const width = size === 'w' ? 3 : 1;
      if (index % 2 === 0) bars.push({ x: position, width });
      position += width;
    });
    position++;
  }
  return { bars, width: position + 7 };
}

function wrapText(context: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/u)) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width <= width) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    for (const character of word) {
      if (line && context.measureText(line + character).width > width) {
        lines.push(line);
        line = '';
      }
      line += character;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function saveReceipt(receipt: WishReceipt) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return false;

  const width = 400;
  const pad = 32;
  const font = '"JetBrains Mono", "Microsoft YaHei", monospace';
  context.font = `15px ${font}`;
  const nameLines = wrapText(context, `TO / ${receipt.name}`, width - pad * 2);
  const wishLines = wrapText(context, receipt.wish, width - pad * 2);
  const rows = manifest(receipt);
  const height = 318 + (nameLines.length + wishLines.length + rows.length) * 23;
  const scale = 3;
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(scale, scale);

  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(width, 0);
  for (let x = width; x >= 0; x -= 5) {
    context.lineTo(x, height - (x % 10 === 0 ? 0 : 7));
  }
  context.closePath();
  const paper = context.createLinearGradient(0, 0, width, height);
  paper.addColorStop(0, '#fffefa');
  paper.addColorStop(1, '#f2eee5');
  context.fillStyle = paper;
  context.fill();
  context.clip();

  const ink = '#181a1b';
  function print(text: string, x: number, y: number, size = 14, weight = 400, align: CanvasTextAlign = 'left') {
    if (!context) return;
    context.fillStyle = ink;
    context.font = `${weight} ${size}px ${font}`;
    context.textAlign = align;
    context.fillText(text, x, y);
  }
  function rule(y: number) {
    if (!context) return;
    context.beginPath();
    context.setLineDash([4, 3]);
    context.strokeStyle = '#6f6a61';
    context.moveTo(pad, y);
    context.lineTo(width - pad, y);
    context.stroke();
    context.setLineDash([]);
  }

  print('NORTH POLE LOGISTICS', pad, 43, 13, 700);
  print(`WISH RECEIPT #94-${receipt.serial}`, pad, 78, 20, 700);
  rule(95);

  let y = 123;
  for (const line of [...nameLines, ...wishLines]) {
    print(line, pad, y, 15);
    y += 23;
  }
  rule(y - 8);
  y += 17;
  for (const [label, value] of rows) {
    print(label, pad, y, 13);
    print(value, width - pad, y, 13, 700, 'right');
    y += 23;
  }
  rule(y - 8);

  const code = barcode(receipt.serial);
  const ratio = 1.53;
  const x = (width - code.width * ratio) / 2;
  context.fillStyle = ink;
  for (const bar of code.bars) {
    context.fillRect(x + bar.x * ratio, y + 13, bar.width * ratio, 51);
  }
  print(`94-${receipt.serial}`, width / 2, y + 81, 11, 400, 'center');

  context.save();
  context.translate(width - pad - 67, y + 117);
  context.rotate(-0.15);
  context.strokeStyle = '#aa3428';
  context.lineWidth = 2.5;
  context.strokeRect(-63, -16, 126, 32);
  context.fillStyle = '#aa3428';
  context.font = `700 20px ${font}`;
  context.textAlign = 'center';
  context.fillText('APPROVED', 0, 7);
  context.restore();
  print('NP-ARCHIVE / THERMAL COPY', pad, height - 31, 10);

  const link = document.createElement('a');
  link.download = `north-pole-wish-94-${receipt.serial}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  return true;
}
