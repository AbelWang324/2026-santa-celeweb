import React from 'react';
import type { ExperienceProps } from '../types';

const WinterGazetteExperience: React.FC<ExperienceProps> = ({ onBack }) => (
  <div style={{ padding: 32 }}>
    <button onClick={onBack}>Back to Hub</button>
    <h1>THE WINTER GAZETTE</h1>
  </div>
);

export default WinterGazetteExperience;
