import { useEffect, useRef, useState } from 'react';
import { ArrowDown, X } from 'lucide-react';
import { drawCard, editionNumber, loadCardFonts, type CardDraft } from './cardArtwork';

const INITIAL_CARD: CardDraft = {
  recipient: '',
  message: 'May the longest night bring a little stillness.',
  edition: '42',
  angle: 315,
};

export function EmbossDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const recipient = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(INITIAL_CARD);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      recipient.current?.focus({ preventScroll: true });
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  useEffect(() => {
    const canvas = preview.current;
    if (!open || !canvas) return;
    drawCard(canvas, draft);
    let current = true;
    void loadCardFonts().then(() => {
      if (current) drawCard(canvas, draft);
    });
    return () => { current = false; };
  }, [draft, open]);

  async function exportPng() {
    setExporting(true);
    setError('');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 1600;
      await loadCardFonts();
      if (!drawCard(canvas, draft)) throw new Error('Canvas unavailable');
      const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!png) throw new Error('PNG encoding failed');
      const url = URL.createObjectURL(png);
      const link = document.createElement('a');
      link.href = url;
      link.download = `silent-monolith-ed-${editionNumber(draft.edition)}.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError('The PNG could not be exported. Try again.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <dialog
      className="sm-emboss"
      ref={dialog}
      aria-labelledby="sm-emboss-title"
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="sm-emboss-layout">
        <header className="sm-emboss-header">
          <span className="sm-micro">Silent Monolith / Paper edition</span>
          <button type="button" className="sm-icon-button" aria-label="Close card editor" onClick={onClose}>
            <X size={19} strokeWidth={1.25} aria-hidden="true" />
          </button>
        </header>
        <form className="sm-card-form" onSubmit={(event) => { event.preventDefault(); void exportPng(); }}>
          <h2 id="sm-emboss-title">Emboss card</h2>
          <label className="sm-field">
            <span>Recipient name</span>
            <input ref={recipient} type="text" placeholder="Name" maxLength={40} value={draft.recipient} onChange={(event) => setDraft({ ...draft, recipient: event.target.value })} />
          </label>
          <label className="sm-field">
            <span>Winter message</span>
            <textarea rows={3} maxLength={140} value={draft.message} onChange={(event) => setDraft({ ...draft, message: event.target.value })} />
          </label>
          <div className="sm-card-settings">
            <label className="sm-field">
              <span>Edition no.</span>
              <input type="number" min={1} max={999} value={draft.edition} onChange={(event) => setDraft({ ...draft, edition: event.target.value })} onBlur={() => setDraft((current) => ({ ...current, edition: editionNumber(current.edition) }))} />
            </label>
            <label className="sm-field">
              <span>Shadow angle <output>{draft.angle}°</output></span>
              <input className="sm-range" type="range" min={0} max={359} value={draft.angle} aria-valuetext={`${draft.angle} degrees`} onChange={(event) => setDraft({ ...draft, angle: event.target.valueAsNumber })} />
            </label>
          </div>
          <button className="sm-export" type="submit" disabled={exporting}>
            <ArrowDown size={16} strokeWidth={1.5} aria-hidden="true" />
            {exporting ? 'Exporting…' : 'Export PNG'}
          </button>
          {error && <p className="sm-export-error" role="status">{error}</p>}
        </form>
        <figure className="sm-card-preview">
          <canvas ref={preview} width={540} height={720} role="img" aria-label={`Debossed winter card, edition ${editionNumber(draft.edition)}`} />
          <figcaption className="sm-micro">Blind deboss · 1200 × 1600 px</figcaption>
        </figure>
      </div>
    </dialog>
  );
}
