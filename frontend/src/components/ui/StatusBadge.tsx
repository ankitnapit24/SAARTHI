import React from 'react';

export interface StatusBadgeProps {
  status: 'online' | 'offline' | 'warning' | 'active';
  label: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label }) => {
  const styles = {
    online: 'bg-emerald-950 text-emerald-300 border-emerald-600',
    active: 'bg-yellow-950 text-yellow-300 border-yellow-500 animate-pulse',
    warning: 'bg-amber-950 text-amber-300 border-amber-600',
    offline: 'bg-neutral-800 text-neutral-400 border-neutral-600',
  };

  const dotStyles = {
    online: 'bg-emerald-400',
    active: 'bg-yellow-400',
    warning: 'bg-amber-400',
    offline: 'bg-neutral-500',
  };

  return (
    <span
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold border ${styles[status]}`}
      role="status"
    >
      <span className={`w-2.5 h-2.5 rounded-full ${dotStyles[status]}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};
