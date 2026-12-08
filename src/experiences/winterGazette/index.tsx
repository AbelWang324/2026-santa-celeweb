import React, { useRef, useState, type KeyboardEvent } from 'react';
import type { ExperienceProps } from '../types';
import { usePressAudio } from './audio';
import HalftoneLens from './HalftoneLens';
import Press from './Press';
import { DEFAULT_SCREEN, type ScreenSettings } from './screen';
import SnowLab from './SnowLab';
import './winterGazette.css';

const pages = [
  { id: 'front', folio: 'P.01', title: 'Front Page & Halftone Lens' },
  { id: 'snow', folio: 'P.04', title: 'Snowfall Dither Lab' },
  { id: 'press', folio: 'P.08', title: 'Front Page Typesetter' },
] as const;

type Page = (typeof pages)[number]['id'];

const contents = [
  { page: pages[0], title: 'Halftone Lens' },
  { page: pages[1], title: 'Snowfall Dither & Midnight Edition' },
  { page: pages[2], title: 'Custom Front Page' },
] as const;

const WinterGazetteExperience: React.FC<ExperienceProps> = ({ onBack }) => {
  const [page, setPage] = useState<Page>('front');
  const [inverted, setInverted] = useState(false);
  const [screen, setScreen] = useState(DEFAULT_SCREEN);
  const [pressOpened, setPressOpened] = useState(false);
  const tabs = useRef<Partial<Record<Page, HTMLButtonElement | null>>>({});
  const audio = usePressAudio();

  const showPage = (next: Page, focus = false) => {
    if (next !== page) {
      audio.playSound('page');
      if (next === 'press') setPressOpened(true);
      setPage(next);
    }
    if (focus) tabs.current[next]?.focus();
  };

  const changeTab = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let target: number;
    switch (event.key) {
      case 'ArrowLeft': target = (index + pages.length - 1) % pages.length; break;
      case 'ArrowRight': target = (index + 1) % pages.length; break;
      case 'Home': target = 0; break;
      case 'End': target = pages.length - 1; break;
      default: return;
    }
    event.preventDefault();
    showPage(pages[target].id, true);
  };

  const changeScreen = (next: ScreenSettings) => {
    audio.playSound();
    setScreen(next);
  };

  return (
    <main className="winter-gazette" data-inverted={inverted}>
      <div className="wg-newspaper">
        <header>
          <div className="wg-meta">
            <a href="#/" onClick={event => {
              event.preventDefault();
              onBack();
            }}>← HUB</a>
            <span className="wg-edition">EDITION NO. 24 · MIDNIGHT PRESS</span>
            <time dateTime="2026-12-24">DEC 24 2026</time>
            <div className="wg-meta-controls">
              <button type="button" aria-pressed={audio.enabled} onClick={audio.toggle}>
                AUDIO {audio.enabled ? 'ON' : 'OFF'}
              </button>
              <button type="button" aria-pressed={inverted} onClick={() => {
                audio.playSound('click');
                setInverted(current => !current);
              }}>INVERT INK</button>
            </div>
          </div>
          <h1 className="wg-masthead">THE WINTER GAZETTE</h1>
          <div className="wg-tabs" role="tablist" aria-label="Gazette pages">
            {pages.map((entry, index) => (
              <button key={entry.id} type="button" role="tab" id={`wg-tab-${entry.id}`}
                aria-selected={page === entry.id} aria-controls={`wg-page-${entry.id}`}
                tabIndex={page === entry.id ? 0 : -1} ref={element => { tabs.current[entry.id] = element; }}
                onClick={() => showPage(entry.id)} onKeyDown={event => changeTab(event, index)}>
                <b>{entry.folio}</b><span>{entry.title}</span>
              </button>
            ))}
          </div>
        </header>
        <section role="tabpanel" id="wg-page-front" aria-labelledby="wg-tab-front" hidden={page !== 'front'}>
          {page === 'front' && (
            <div className="wg-spread">
              <HalftoneLens screen={screen} inverted={inverted} onScreenChange={changeScreen} />
              <section className="wg-column wg-front" aria-labelledby="wg-front-title">
                <p className="wg-kicker"><span>VOL. XXVI</span><span>CHRISTMAS EVE</span></p>
                <h2 className="wg-column-title" id="wg-front-title">Silent Night<br />in Black Ink</h2>
                <p className="wg-lead">Tonight the snow has muffled the road into the pines. Beyond the last lamplight, a stag pauses at the edge of the clearing.</p>
                <ol className="wg-contents">
                  {contents.map(({ page: item, title }, index) => (
                    <li key={item.id}>
                      <button type="button" onClick={() => showPage(item.id, true)}>
                        <b>0{index + 1}</b><span>{title}</span>
                        <span className="wg-leader" aria-hidden="true" /><b>{item.folio}</b>
                      </button>
                    </li>
                  ))}
                </ol>
                <button type="button" className="wg-action" onClick={() => showPage('press', true)}>
                  <span>SET YOUR FRONT PAGE</span><span aria-hidden="true">→</span>
                </button>
              </section>
            </div>
          )}
        </section>
        <section role="tabpanel" id="wg-page-snow" aria-labelledby="wg-tab-snow" hidden={page !== 'snow'}>
          {page === 'snow' && <SnowLab inverted={inverted} playing={audio.playing} onTune={audio.tune} />}
        </section>
        <section role="tabpanel" id="wg-page-press" aria-labelledby="wg-tab-press" hidden={page !== 'press'}>
          {pressOpened && <Press inverted={inverted} onClick={audio.playSound}
            onStamp={() => audio.playSound('stamp')} />}
        </section>
      </div>
    </main>
  );
};

export default WinterGazetteExperience;
