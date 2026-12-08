import { useEffect, useRef, useState } from 'react';
import { seal } from './engraving';
import { drawThree, downloadTarot, paintCard, type Arcana } from './tarot';

function CardFace({ card }: { card?: Arcana }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (canvas.current) paintCard(canvas.current, card);
  }, [card]);
  return <canvas ref={canvas} width="480" height="768" aria-hidden="true" />;
}

function WaxSeal() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) seal(ctx, 64, 63, 52);
  }, []);
  return <canvas className="sn-wax" ref={canvas} width="128" height="128" aria-hidden="true" />;
}

interface TarotRitualProps {
  onChime: () => void;
  onClose: () => void;
}

export function TarotRitual({ onChime, onClose }: TarotRitualProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [deck, setDeck] = useState(() => ({ cards: drawThree(), draw: 0 }));
  const [chosen, setChosen] = useState<number | null>(null);
  const [dedication, setDedication] = useState('');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const card = chosen === null ? null : deck.cards[chosen];

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  function choose(index: number) {
    if (chosen !== null) return;
    setChosen(index);
    onChime();
  }

  function redraw() {
    setChosen(null);
    setError('');
    setDeck(({ draw }) => ({ cards: drawThree(), draw: draw + 1 }));
    closeButton.current?.focus();
  }

  async function exportCard() {
    if (!card || exporting) return;
    setExporting(true);
    setError('');
    try {
      await downloadTarot(card, dedication);
    } catch {
      setError('The PNG could not be exported. Try again.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <dialog className="sn-tarot" ref={dialog} aria-labelledby="sn-tarot-title" onClose={onClose}>
      <div className="sn-tarot-inner">
        <header className="sn-tarot-header">
          <span className="sn-small sn-tarot-date">XII · XXIV</span>
          <button ref={closeButton} className="sn-plain sn-tarot-close" type="button" onClick={() => dialog.current?.close()}>
            <span aria-hidden="true">×</span> Close
          </button>
          <h2 id="sn-tarot-title">Solstice Tarot</h2>
          <p data-revealed={card !== null} aria-hidden={card !== null}>Choose one of three cards.</p>
        </header>
        <div className="sn-sr-only" role="status">{card && `${card.numeral}. ${card.title}. ${card.prophecy}`}</div>

        <div className="sn-deck" key={deck.draw} data-revealed={card !== null}>
          {deck.cards.map((entry, index) => {
            const revealed = chosen === index;
            return (
              <button
                type="button"
                key={entry.numeral}
                className="sn-tarot-card"
                data-chosen={revealed}
                aria-disabled={revealed || undefined}
                disabled={chosen !== null && !revealed}
                aria-label={revealed ? `${entry.numeral}. ${entry.title}` : `Reveal card ${index + 1}`}
                onClick={() => choose(index)}
              >
                <span className="sn-card-turn">
                  <span className="sn-card-back"><CardFace /></span>
                  <span className="sn-card-front"><CardFace card={entry} /></span>
                </span>
                {revealed && <WaxSeal />}
              </button>
            );
          })}
        </div>

        {card && (
          <div className="sn-reading">
            <h3>{card.numeral}. {card.title}</h3>
            <p>{card.prophecy}</p>
            <label className="sn-small sn-dedication">
              Recipient dedication
              <input value={dedication} onChange={(event) => setDedication(event.target.value)} maxLength={64} placeholder="Optional name or dedication" />
            </label>
            <div className="sn-reading-actions">
              <button className="sn-action" type="button" disabled={exporting} onClick={() => void exportCard()}>
                {exporting ? 'Engraving PNG…' : 'Export Tarot PNG'} <span aria-hidden="true">↓</span>
              </button>
              <button className="sn-plain" type="button" disabled={exporting} onClick={redraw}>Draw again</button>
            </div>
            {error && <p className="sn-export-error" role="alert">{error}</p>}
          </div>
        )}
      </div>
    </dialog>
  );
}
