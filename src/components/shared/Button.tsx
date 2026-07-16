import React from 'react';
import { cn } from '@/lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className,
  children,
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-medium cursor-pointer transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-primary text-white hover:bg-primary/90 focus:ring-primary rounded-[40px]',
    secondary: 'bg-secondary text-white hover:bg-secondary/90 focus:ring-secondary rounded-[40px]',
    outline:
      'border-2 border-primary text-primary hover:bg-primary hover:text-white focus:ring-primary rounded-[40px]',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-600 rounded-[40px]',
  };

  const sizes = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg',
  };

  return (
    <button className={cn(baseStyles, variants[variant], sizes[size], className)} disabled={disabled} {...props}>
      {children}
    </button>
  );
};
