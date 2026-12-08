import React from 'react';
import type { ExperienceProps } from '../types';

const PixelExpressExperience: React.FC<ExperienceProps> = ({ onBack }) => {
  return (
    <div style={{ padding: 32 }}>
      <button onClick={onBack}>Back to Hub</button>
      <h1>SILENT PIXEL EXPRESS</h1>
    </div>
  );
};

export default PixelExpressExperience;
