
import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="text-center">
      <h1 className="text-4xl sm:text-5xl font-bold text-white tracking-tight">
        Transistor Loss Calculator
      </h1>
      <p className="mt-4 text-lg text-gray-400 max-w-2xl mx-auto">
        Analyze transistor datasheets with AI to calculate power losses under your specific operating conditions.
      </p>
    </header>
  );
};
