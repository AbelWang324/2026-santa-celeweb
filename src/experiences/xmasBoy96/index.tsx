import React from 'react';
import type { ExperienceProps } from '../types';

const XmasBoy96Experience: React.FC<ExperienceProps> = ({ onBack }) => {
  return (
    <div style={{ padding: 32 }}>
      <button onClick={onBack}>Back to Hub</button>
      <h1>XMAS BOY &apos;96</h1>
    </div>
  );
};

export default XmasBoy96Experience;
