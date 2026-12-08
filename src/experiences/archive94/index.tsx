import React from 'react';
import type { ExperienceProps } from '../types';

const Archive94Experience: React.FC<ExperienceProps> = ({ onBack }) => {
  return (
    <div style={{ padding: 32 }}>
      <button onClick={onBack}>Back to Hub</button>
      <h1>NORTH POLE ARCHIVE &apos;94</h1>
    </div>
  );
};

export default Archive94Experience;
