import React from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from './Button';

export interface ErrorMessageProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorMessage: React.FC<ErrorMessageProps> = ({
  title = 'An Error Occurred',
  message,
  onRetry,
}) => {
  return (
    <div
      className="bg-red-950/80 border-2 border-red-500 rounded-2xl p-6 text-white my-4 shadow-lg"
      role="alert"
    >
      <div className="flex items-start gap-4">
        <AlertCircle className="w-8 h-8 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1">
          <h3 className="text-xl font-bold text-red-200">{title}</h3>
          <p className="mt-2 text-base text-neutral-200 leading-relaxed">{message}</p>
          {onRetry && (
            <div className="mt-4">
              <Button variant="danger" size="sm" onClick={onRetry}>
                Try Again
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
