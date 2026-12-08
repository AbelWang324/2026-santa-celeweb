import React from 'react';
import type { ExperienceProps } from '../types';

const SolsticeNocturneExperience: React.FC<ExperienceProps> = ({ onBack }) => (
  <div style={{ padding: 32 }}>
    <button onClick={onBack}>Back to Hub</button>
    <h1>SOLSTICE NOCTURNE</h1>
  </div>
);

export default SolsticeNocturneExperience;
