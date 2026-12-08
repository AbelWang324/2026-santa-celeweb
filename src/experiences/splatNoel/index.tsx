import React from 'react';
import type { ExperienceProps } from '../types';

const SplatNoelExperience: React.FC<ExperienceProps> = ({ onBack }) => {
  return (
    <div style={{ padding: 32 }}>
      <button onClick={onBack}>Back to Hub</button>
      <h1>SPLAT NOËL</h1>
    </div>
  );
};

export default SplatNoelExperience;
