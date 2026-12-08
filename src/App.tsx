import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Hub } from './pages/Hub';
import { EXPERIENCES, type ExperienceId } from './experiences/types';

const Archive94Experience = lazy(() => import('./experiences/archive94'));
const PixelExpressExperience = lazy(() => import('./experiences/pixelExpress'));
const XmasBoy96Experience = lazy(() => import('./experiences/xmasBoy96'));
const SplatNoelExperience = lazy(() => import('./experiences/splatNoel'));
const SilentMonolithExperience = lazy(() => import('./experiences/silentMonolith'));
const WinterGazetteExperience = lazy(() => import('./experiences/winterGazette'));
const SolsticeNocturneExperience = lazy(() => import('./experiences/solsticeNocturne'));
const MonolithSplatExperience = lazy(() => import('./experiences/monolithSplat'));

const VALID_IDS = new Set<ExperienceId>(EXPERIENCES.map((e) => e.id));

function parseHash(): ExperienceId | null {
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as ExperienceId;
  return VALID_IDS.has(raw) ? raw : null;
}

export const App: React.FC = () => {
  const [active, setActive] = useState<ExperienceId | null>(() => parseHash());

  useEffect(() => {
    const onHashChange = () => setActive(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openExperience = useCallback((id: ExperienceId) => {
    window.location.hash = `/${id}`;
    setActive(id);
  }, []);

  const goHome = useCallback(() => {
    window.location.hash = '/';
    setActive(null);
  }, []);

  if (!active) {
    return <Hub onSelect={openExperience} />;
  }

  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            background: '#080a0f',
            color: '#f3efe6',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 13,
            letterSpacing: '0.16em',
          }}
        >
          LOADING EXPERIENCE...
        </div>
      }
    >
      {active === 'archive94' && <Archive94Experience onBack={goHome} />}
      {active === 'pixel-express' && <PixelExpressExperience onBack={goHome} />}
      {active === 'xmas-boy-96' && <XmasBoy96Experience onBack={goHome} />}
      {active === 'splat-noel' && <SplatNoelExperience onBack={goHome} />}
      {active === 'silent-monolith' && <SilentMonolithExperience onBack={goHome} />}
      {active === 'winter-gazette' && <WinterGazetteExperience onBack={goHome} />}
      {active === 'solstice-nocturne' && <SolsticeNocturneExperience onBack={goHome} />}
      {active === 'monolith-splat' && <MonolithSplatExperience onBack={goHome} />}
    </Suspense>
  );
};

export default App;
