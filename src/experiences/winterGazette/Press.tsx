import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { PLATES, plateToneMap, type Plate } from './artwork';
import { DEFAULT_SCREEN, INK, PAPER, lockToInkPalette, makeCanvas, photoToneMap, renderScreen } from './screen';

const WIDTH = 1200;
const HEIGHT = 1600;
const GUTTER = 74;
const MEASURE = WIDTH - GUTTER * 2;
const ART_HEIGHT = 684;
const SERIF = 'Georgia, "Times New Roman", serif';
const MONO = '"Courier New", monospace';

interface FrontPageCopy {
  headline: string;
  recipient: string;
  keyword: string;
  note: string;
  serial: string;
}

type PressMode = 'HALFTONE' | 'BAYER';

interface FrontPage extends FrontPageCopy {
  plate: Plate | 'photo';
  photo: { image: HTMLImageElement; name: string } | null;
  mode: PressMode;
}

const DEFAULT_FRONT_PAGE: FrontPage = {
  headline: 'Silent Night in Black Ink',
  recipient: 'The Ones We Miss',
  keyword: 'Stillness',
  note: 'May the longest nights make room for a little light, and may it find every window still awake.',
  serial: '0024',
  plate: 'stag',
  photo: null,
  mode: 'HALFTONE',
};

const fields = [
  { key: 'headline', label: 'Headline', limit: 90 },
  { key: 'recipient', label: 'Featured name', limit: 56 },
  { key: 'keyword', label: 'Annual keyword / subhead', limit: 56 },
  { key: 'serial', label: 'Edition serial number', limit: 10 },
] as const;

function wrapText(context: CanvasRenderingContext2D, text: string, width: number) {
  return text.split(/\r?\n/).flatMap(paragraph => {
    const lines: string[] = [];
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      const combined = line ? `${line} ${word}` : word;
      if (context.measureText(combined).width <= width) {
        line = combined;
      } else {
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
    }
    return [...lines, line];
  });
}

function fitText(context: CanvasRenderingContext2D, text: string, width: number, maxLines: number,
  maxSize: number, minSize: number, family: string) {
  let size = maxSize;
  for (; size > minSize; size -= 2) {
    context.font = `700 ${size}px ${family}`;
    const lines = wrapText(context, text, width);
    if (lines.length <= maxLines) return { size, lines };
  }
  context.font = `700 ${minSize}px ${family}`;
  return { size: minSize, lines: wrapText(context, text, width) };
}

function rule(context: CanvasRenderingContext2D, y: number, weight = 1) {
  context.fillRect(GUTTER, y, MEASURE, weight);
}

function registration(context: CanvasRenderingContext2D, x: number, y: number) {
  context.beginPath();
  context.arc(x, y, 9, 0, Math.PI * 2);
  context.moveTo(x - 16, y);
  context.lineTo(x + 16, y);
  context.moveTo(x, y - 16);
  context.lineTo(x, y + 16);
  context.stroke();
}

function barcode(context: CanvasRenderingContext2D, value: string, right: number, y: number) {
  const patterns = ['00110', '10001', '01001', '11000', '00101',
    '10100', '01100', '00011', '10010', '01010'];
  const digits = value.length % 2 ? `0${value}` : value;
  const widths = [1, 1, 1, 1];
  for (let index = 0; index < digits.length; index += 2) {
    const bars = patterns[Number(digits[index])];
    const spaces = patterns[Number(digits[index + 1])];
    for (let unit = 0; unit < 5; unit++) {
      widths.push(bars[unit] === '1' ? 3 : 1, spaces[unit] === '1' ? 3 : 1);
    }
  }
  widths.push(3, 1, 1);
  const unit = Math.min(5, Math.floor(232 / widths.reduce((total, width) => total + width, 0)));
  let x = right - widths.reduce((total, width) => total + width * unit, 0);
  widths.forEach((width, index) => {
    if (index % 2 === 0) context.fillRect(x, y, width * unit, 49);
    x += width * unit;
  });
}

function layoutPoster(context: CanvasRenderingContext2D, press: FrontPage, plate: HTMLCanvasElement,
  inverted: boolean) {
  const ink = inverted ? PAPER : INK;
  const paper = inverted ? INK : PAPER;
  const serial = press.serial || DEFAULT_FRONT_PAGE.serial;
  context.fillStyle = paper;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = ink;
  context.strokeStyle = ink;
  context.lineWidth = 2;
  context.textBaseline = 'alphabetic';
  for (const x of [40, WIDTH - 40]) {
    registration(context, x, 43);
    registration(context, x, HEIGHT - 43);
  }

  context.font = `700 20px ${MONO}`;
  context.textAlign = 'left';
  context.fillText('EDITION NO. 24 · MIDNIGHT PRESS', GUTTER, 75);
  context.textAlign = 'right';
  context.fillText('DEC 24, 2026', WIDTH - GUTTER, 75);
  rule(context, 91, 2);
  context.font = `700 92px ${SERIF}`;
  context.textAlign = 'center';
  context.fillText('THE WINTER GAZETTE', WIDTH / 2, 183, MEASURE);
  rule(context, 203, 4);
  rule(context, 212, 2);
  context.font = `700 21px ${MONO}`;
  context.textAlign = 'left';
  context.fillText('CHRISTMAS EVE · MIDNIGHT SPECIAL', GUTTER, 250);
  context.textAlign = 'right';
  context.fillText(`SERIAL / ${serial}`, WIDTH - GUTTER, 250);

  const headline = (press.headline.trim() || DEFAULT_FRONT_PAGE.headline).toUpperCase();
  let title = fitText(context, headline, MEASURE, 2, 108, 18, SERIF);
  if (title.lines.length > 1 && title.size > 94) {
    title = fitText(context, headline, MEASURE, 2, 94, 18, SERIF);
  }
  const lineHeight = title.size * 0.95;
  const titleBaseline = 391 + title.size * 0.07 - (title.lines.length - 1) * lineHeight / 2;
  context.textAlign = 'center';
  title.lines.forEach((line, index) =>
    context.fillText(line, WIDTH / 2, titleBaseline + index * lineHeight, MEASURE));
  const keyword = (press.keyword.trim() || DEFAULT_FRONT_PAGE.keyword).toUpperCase();
  context.font = `700 24px ${MONO}`;
  context.fillText(keyword, WIDTH / 2, 466, MEASURE);

  context.drawImage(plate, GUTTER, 493);
  context.strokeRect(GUTTER, 493, MEASURE, ART_HEIGHT);
  const plateName = PLATES.find(option => option.id === press.plate)?.name ?? 'Reader Photograph';
  context.font = `700 18px ${MONO}`;
  context.textAlign = 'left';
  context.fillText(`FIG. 01 / ${plateName.toUpperCase()}`, GUTTER, 1206);
  context.textAlign = 'right';
  context.fillText(`${press.mode} PRINT · P.01`, WIDTH - GUTTER, 1206);
  rule(context, 1226, 2);

  context.textAlign = 'left';
  context.font = `700 18px ${MONO}`;
  context.fillText('THIS EDITION IS FOR', GUTTER, 1264);
  const name = press.recipient.trim() || DEFAULT_FRONT_PAGE.recipient;
  context.font = `700 43px ${SERIF}`;
  context.fillText(name, GUTTER, 1315, MEASURE);
  const note = press.note.trim() || DEFAULT_FRONT_PAGE.note;
  const body = fitText(context, note, MEASURE, 4, 28, 15, SERIF);
  context.font = `${body.size}px ${SERIF}`;
  body.lines.forEach((line, index) => context.fillText(line, GUTTER, 1361 + index * (body.size + 4), MEASURE));

  context.setLineDash([6, 6]);
  context.beginPath();
  context.moveTo(GUTTER, 1480);
  context.lineTo(WIDTH - GUTTER, 1480);
  context.stroke();
  context.setLineDash([]);
  context.font = `700 19px ${MONO}`;
  context.fillText('THE WINTER GAZETTE / INDEPENDENT MIDNIGHT PRESS', GUTTER, 1522);
  context.fillText(`DECEMBER 24, 2026 · SERIAL ${serial}`, GUTTER, 1548);
  barcode(context, serial, WIDTH - GUTTER, 1504);
}

interface PressProps {
  inverted: boolean;
  onClick: () => void;
  onStamp: () => void;
}

export default function Press({ inverted, onClick, onStamp }: PressProps) {
  const [press, setPress] = useState(DEFAULT_FRONT_PAGE);
  const preview = useRef<HTMLCanvasElement>(null);
  const uploadSequence = useRef(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const [printing, setPrinting] = useState(false);
  const [printStatus, setPrintStatus] = useState('');

  useEffect(() => () => { uploadSequence.current++; }, []);

  const plate = useMemo(() => {
    if (press.plate === 'photo' && press.photo) {
      return photoToneMap(press.photo.image, MEASURE, ART_HEIGHT);
    }
    return plateToneMap(press.plate === 'photo' ? 'stag' : press.plate, MEASURE, ART_HEIGHT);
  }, [press.plate, press.photo]);

  const impression = useMemo(() => {
    const canvas = makeCanvas(MEASURE, ART_HEIGHT);
    renderScreen(canvas.getContext('2d')!, plate, { ...DEFAULT_SCREEN, mode: press.mode }, inverted);
    return canvas;
  }, [plate, press.mode, inverted]);

  useLayoutEffect(() => {
    const context = preview.current?.getContext('2d');
    if (context) layoutPoster(context, press, impression, inverted);
  }, [press, impression, inverted]);

  const selectPlate = (plate: FrontPage['plate']) => {
    uploadSequence.current++;
    setUploadStatus('');
    onClick();
    setPress(current => ({ ...current, plate }));
  };

  const upload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const sequence = ++uploadSequence.current;
    const url = URL.createObjectURL(file);
    const image = new Image();
    setUploadStatus('Reading photo…');
    image.onload = () => {
      URL.revokeObjectURL(url);
      if (sequence !== uploadSequence.current) return;
      onClick();
      setPress(current => ({ ...current, plate: 'photo', photo: { image, name: file.name } }));
      setUploadStatus('');
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      if (sequence === uploadSequence.current) setUploadStatus('This image could not be opened.');
    };
    image.src = url;
  };

  const print = () => {
    if (printing) return;
    onStamp();
    setPrinting(true);
    setPrintStatus('');
    const output = makeCanvas(WIDTH, HEIGHT);
    const context = output.getContext('2d')!;
    layoutPoster(context, press, impression, inverted);
    lockToInkPalette(context);
    output.toBlob(blob => {
      setPrinting(false);
      if (!blob) {
        setPrintStatus('The press could not make a PNG. Try printing again.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const download = document.createElement('a');
      download.href = url;
      download.download = `winter-gazette-${press.serial || DEFAULT_FRONT_PAGE.serial}.png`;
      document.body.append(download);
      download.click();
      download.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setPrintStatus('Front page PNG ready.');
    }, 'image/png');
  };

  return (
    <div className="wg-spread wg-typesetter">
      <section className="wg-composer" aria-labelledby="wg-typesetter-title">
        <p className="wg-kicker">P.08 / FRONT PAGE TYPESETTER</p>
        <h2 className="wg-column-title" id="wg-typesetter-title">Set your<br />front page</h2>
        <div className="wg-fields">
          {fields.map(({ key, label, limit }) => (
            <label key={key}>
              <span>{label}</span>
              <input type="text" value={press[key]} maxLength={limit}
                inputMode={key === 'serial' ? 'numeric' : undefined}
                onChange={event => {
                  const value = key === 'serial' ? event.target.value.replace(/\D/g, '') : event.target.value;
                  setPress(current => ({ ...current, [key]: value }));
                }} />
            </label>
          ))}
          <label className="wg-note">
            <span>Editorial note</span>
            <textarea value={press.note} maxLength={220} rows={2}
              onChange={event => {
                const note = event.target.value.replace(/\r?\n/g, ' ');
                setPress(current => ({ ...current, note }));
              }} />
          </label>
        </div>
        <fieldset className="wg-plate-picker">
          <legend>ARTWORK PLATE</legend>
          {PLATES.map(option => (
            <button key={option.id} type="button" aria-pressed={press.plate === option.id}
              onClick={() => selectPlate(option.id)}>{option.name}</button>
          ))}
          {press.photo && (
            <button type="button" className="wg-photo-option" aria-pressed={press.plate === 'photo'}
              title={press.photo.name} onClick={() => selectPlate('photo')}>{press.photo.name}</button>
          )}
        </fieldset>
        <label className="wg-upload">
          <span>↑ UPLOAD A PHOTO</span>
          <input type="file" accept="image/*" onChange={upload} />
        </label>
        {uploadStatus && <p className="wg-status" role="status">{uploadStatus}</p>}
        <fieldset className="wg-plate-picker">
          <legend>PRINT SCREEN</legend>
          {(['HALFTONE', 'BAYER'] as const).map(mode => (
            <button key={mode} type="button" aria-pressed={press.mode === mode} onClick={() => {
              onClick();
              setPress(current => ({ ...current, mode }));
            }}>{mode}</button>
          ))}
        </fieldset>
        <button type="button" className="wg-action" onClick={print} disabled={printing}>
          <span>{printing ? 'PRINTING…' : 'PRINT FRONT PAGE PNG'}</span><span aria-hidden="true">↓</span>
        </button>
        {printStatus && <p className="wg-status" role="status">{printStatus}</p>}
      </section>
      <figure className="wg-figure wg-proof">
        <div className="wg-proof-frame">
          <canvas ref={preview} width={WIDTH} height={HEIGHT} role="img"
            aria-label={`Front page proof: ${press.headline || DEFAULT_FRONT_PAGE.headline}`} />
        </div>
        <figcaption className="wg-caption"><span>FRONT PAGE PROOF</span><span>1200 × 1600 PNG</span></figcaption>
      </figure>
    </div>
  );
}
