import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent } from 'react';
import { barcode, makeReceipt, manifest, sampleReceipt, saveReceipt, type WishReceipt } from './receipt';

const presets = [
  ['SNOW DAY', 'A snow day for everyone.'],
  ['WORLD PEACE', 'World peace. Extra batteries if available.'],
  ['MORE COCOA', 'An endless supply of hot cocoa.'],
] as const;

type Phase = 'sample' | 'printing' | 'ready' | 'detached';
type PrinterSound = 'click' | 'print' | 'stamp' | 'tear';
const feedDuration = 1100;
const tearDistance = 70;

function ThermalPaper({ receipt, phase, pull, onDown, onMove, onUp, onCancel }: {
  receipt: WishReceipt;
  phase: Phase;
  pull: number;
  onDown: (event: PointerEvent<HTMLElement>) => void;
  onMove: (event: PointerEvent<HTMLElement>) => void;
  onUp: (event: PointerEvent<HTMLElement>) => void;
  onCancel: (event: PointerEvent<HTMLElement>) => void;
}) {
  const code = barcode(receipt.serial);
  return (
    <article
      className="a94-paper"
      data-phase={phase}
      data-pulling={pull > 0}
      style={{ '--paper-pull': `${pull}px`, '--paper-feed': `${feedDuration}ms` } as CSSProperties}
      aria-label={`Wish receipt number 94-${receipt.serial}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      onLostPointerCapture={onCancel}
    >
      <header>
        <span>NORTH POLE LOGISTICS</span>
        <strong>WISH RECEIPT <span>#94-{receipt.serial}</span></strong>
      </header>
      <div className="a94-paper-wish"><strong>TO / {receipt.name}</strong><p>{receipt.wish}</p></div>
      <dl>
        {manifest(receipt).map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <div className="a94-paper-approval">
        <svg viewBox={`0 0 ${code.width} 35`} aria-hidden="true" shapeRendering="crispEdges">
          {code.bars.map(({ x, width }) => <rect key={x} x={x} y="0" width={width} height="35" />)}
        </svg>
        <span className="a94-stamp">APPROVED</span>
      </div>
      <span className="a94-paper-copy">NP-ARCHIVE / THERMAL COPY</span>
    </article>
  );
}

export function Printer({ play }: { play: (kind: PrinterSound) => void }) {
  const [name, setName] = useState('');
  const [wish, setWish] = useState('');
  const [receipt, setReceipt] = useState(sampleReceipt);
  const [phase, setPhase] = useState<Phase>('sample');
  const [status, setStatus] = useState('STANDBY');
  const [pull, setPull] = useState(0);
  const timer = useRef<number>();
  const generation = useRef(0);
  const drag = useRef<{ pointer: number; top: number } | null>(null);
  const wishField = useRef<HTMLTextAreaElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function dispatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase === 'printing') return;
    const recipient = name.trim();
    const message = wish.trim().replace(/\s+/gu, ' ');
    if (!recipient || !message) {
      setStatus('ENTER A NAME AND WISH');
      return;
    }

    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 140 : feedDuration;
    generation.current++;
    drag.current = null;
    setPull(0);
    setReceipt(makeReceipt(recipient, message));
    setPhase('printing');
    setStatus('PRINTING MANIFEST');
    if (duration === feedDuration) play('print');
    else play('click');
    timer.current = window.setTimeout(() => {
      setPhase('ready');
      setStatus('READY TO TEAR');
      play('stamp');
    }, duration);
  }

  function tearAndSave() {
    if (phase !== 'ready' && phase !== 'detached') return;
    if (phase === 'ready') play('tear');
    setPhase('detached');
    setStatus(saveReceipt(receipt) ? 'PNG EXPORTED' : 'PNG EXPORT UNAVAILABLE');
  }

  function pointerDown(event: PointerEvent<HTMLElement>) {
    if (phase !== 'ready' || event.button !== 0 || drag.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointer: event.pointerId, top: event.clientY };
  }

  function pointerMove(event: PointerEvent<HTMLElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    const distance = Math.max(0, event.clientY - drag.current.top);
    setPull(31 * (1 - Math.exp(-distance / 45)));
  }

  function pointerCancel(event: PointerEvent<HTMLElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    drag.current = null;
    setPull(0);
  }

  function pointerUp(event: PointerEvent<HTMLElement>) {
    if (drag.current?.pointer !== event.pointerId) return;
    const shouldTear = event.clientY - drag.current.top >= tearDistance;
    pointerCancel(event);
    if (shouldTear) tearAndSave();
  }

  return (
    <section className="a94-printer a94-panel" aria-labelledby="a94-printer-heading">
      <header className="a94-panel-header">
        <div><span className="a94-panel-code">TP–94</span><h2 id="a94-printer-heading">Wish Receipt Printer</h2></div>
        <span className="a94-machine-status" aria-live="polite" data-printing={phase === 'printing'}><i />{status}</span>
      </header>
      <div className="a94-printer-body">
        <form className="a94-terminal" onSubmit={dispatch}>
          <label>
            RECIPIENT NAME
            <input spellCheck={false} autoComplete="off" placeholder="Name on the manifest" maxLength={32} required value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label>
            CHRISTMAS WISH
            <textarea ref={wishField} placeholder="Enter a transmission…" maxLength={140} rows={2} required value={wish} onChange={(event) => setWish(event.target.value)} />
          </label>
          <div className="a94-presets" aria-label="Wish presets">
            {presets.map(([label, value]) => (
              <button key={label} type="button" onClick={() => {
                setWish(value);
                wishField.current?.focus();
                play('click');
              }}>{label}</button>
            ))}
          </div>
          <button type="submit" className="a94-dispatch" disabled={phase === 'printing'}>
            {phase === 'printing' ? 'TRANSMITTING' : 'DISPATCH WISH'} <span aria-hidden="true">↗</span>
          </button>
        </form>
        <div className="a94-output">
          <div className="a94-paper-exit" aria-hidden="true"><i /></div>
          <div className="a94-paper-well">
            <ThermalPaper
              key={generation.current}
              receipt={receipt}
              phase={phase}
              pull={pull}
              onDown={pointerDown}
              onMove={pointerMove}
              onUp={pointerUp}
              onCancel={pointerCancel}
            />
          </div>
          {phase === 'ready' || phase === 'detached' ? (
            <button type="button" className="a94-tear" onClick={tearAndSave}>
              <span aria-hidden="true">↓</span> {phase === 'ready' ? 'TEAR & SAVE PNG' : 'SAVE PNG AGAIN'}
            </button>
          ) : (
            <span className="a94-output-caption">{phase === 'sample' ? 'SAMPLE MANIFEST' : 'THERMAL FEED IN PROGRESS'}</span>
          )}
        </div>
      </div>
    </section>
  );
}
