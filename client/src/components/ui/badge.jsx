import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils.js';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.18em] transition-colors',
  {
    variants: {
      variant: {
        default: 'border-primary/60 bg-primary/10 text-red-300',
        secondary: 'border-zinc-700 bg-zinc-900 text-zinc-300',
        destructive: 'border-red-500/70 bg-red-950/60 text-red-200',
        outline: 'border-zinc-700 text-zinc-300',
        cyan: 'border-cyan-400/50 bg-cyan-400/10 text-cyan-200',
        green: 'border-emerald-400/50 bg-emerald-400/10 text-emerald-200',
        amber: 'border-amber-400/50 bg-amber-400/10 text-amber-200',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
