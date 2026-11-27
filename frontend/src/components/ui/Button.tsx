import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  isLoading = false,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-bold rounded-xl transition-all duration-150 min-h-[48px] px-5 py-3 cursor-pointer focus-visible:ring-4 focus-visible:ring-yellow-400 focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-95';

  const variants = {
    primary: 'bg-yellow-400 text-black hover:bg-yellow-300 active:bg-yellow-500 shadow-md',
    secondary: 'bg-neutral-800 text-white hover:bg-neutral-700 border-2 border-neutral-600',
    danger: 'bg-red-600 text-white hover:bg-red-500 active:bg-red-700',
    outline: 'bg-transparent text-white border-2 border-white hover:bg-white hover:text-black',
  };

  const sizes = {
    sm: 'text-sm min-h-[44px] px-4 py-2',
    md: 'text-base min-h-[48px] px-6 py-3',
    lg: 'text-xl min-h-[56px] px-8 py-4',
  };

  const widthStyle = fullWidth ? 'w-full' : '';

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${widthStyle} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="flex items-center gap-2">
          <svg
            className="animate-spin h-5 w-5 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v8H4z"
            />
          </svg>
          <span>Loading...</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
};
