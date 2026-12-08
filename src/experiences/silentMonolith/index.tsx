import React from 'react';
import type { ExperienceProps } from '../types';

const SilentMonolithExperience: React.FC<ExperienceProps> = ({ onBack }) => (
  <div style={{ padding: 32 }}>
    <button onClick={onBack}>Back to Hub</button>
    <h1>SILENT MONOLITH // 24.12</h1>
  </div>
);

export default SilentMonolithExperience;
