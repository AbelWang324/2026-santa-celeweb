import React from 'react';
import type { ExperienceProps } from '../types';

const MonolithSplatExperience: React.FC<ExperienceProps> = ({ onBack }) => (
  <div style={{ padding: 32 }}>
    <button onClick={onBack}>Back to Hub</button>
    <h1>MONOLITH SPLAT // NOIR 3DGS</h1>
  </div>
);

export default MonolithSplatExperience;
