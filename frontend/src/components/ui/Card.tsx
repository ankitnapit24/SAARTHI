import React from 'react';

export interface CardProps {
  children: React.ReactNode;
  title?: string;
  className?: string;
  headerAction?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({
  children,
  title,
  className = '',
  headerAction,
}) => {
  return (
    <div
      className={`bg-neutral-900 border-2 border-neutral-700 rounded-2xl p-6 shadow-xl ${className}`}
    >
      {(title || headerAction) && (
        <div className="flex items-center justify-between mb-4 border-b border-neutral-800 pb-3">
          {title && (
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-wide">
              {title}
            </h2>
          )}
          {headerAction && <div>{headerAction}</div>}
        </div>
      )}
      <div>{children}</div>
    </div>
  );
};
