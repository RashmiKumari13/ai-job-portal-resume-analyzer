import React from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '@/utils/cn';

export const Logo: React.FC<{ light?: boolean; className?: string }> = ({ light = false, className }) => (
  <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm">
      <Sparkles className="h-5 w-5" />
    </div>
    <div className="leading-tight">
      <span
        className={cn(
          'text-base font-extrabold tracking-tight',
          light ? 'text-white' : 'text-navy-900 dark:text-white',
        )}
      >
        CareerPilot
      </span>
      <span className="ml-1 text-xs font-bold uppercase tracking-wider text-brand-500">AI</span>
    </div>
  </div>
);
