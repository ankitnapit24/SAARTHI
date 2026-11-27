import React from 'react';

export interface LoadingSpinnerProps {
  label?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  label = 'Loading...',
}) => {
  return (
    <div
      className="flex flex-col items-center justify-center p-8 gap-4"
      role="status"
      aria-live="polite"
    >
      <div
        className="w-12 h-12 border-4 border-neutral-700 border-t-yellow-400 rounded-full animate-spin"
        aria-hidden="true"
      />
      <span className="text-lg font-medium text-neutral-300">{label}</span>
    </div>
  );
};
