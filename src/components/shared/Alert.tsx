import React from 'react';
import { cn } from '@/lib/utils';

interface AlertProps {
  type?: 'error' | 'success' | 'info';
  children: React.ReactNode;
  className?: string;
}

export const Alert: React.FC<AlertProps> = ({ type = 'info', children, className }) => {
  const styles = {
    error: 'bg-red-50 border-red-200 text-red-700',
    success: 'bg-green-50 border-green-200 text-green-700',
    info: 'bg-blue-50 border-blue-200 text-blue-700',
  };

  return (
    <div className={cn('border rounded-lg px-4 py-3 text-sm', styles[type], className)} role="alert">
      {children}
    </div>
  );
};
