import React from 'react';

export const SkipToContent: React.FC = () => {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-6 focus:py-3 focus:bg-yellow-400 focus:text-black focus:font-bold focus:rounded-lg focus:shadow-2xl focus:ring-4 focus:ring-white"
    >
      Skip to main content
    </a>
  );
};
