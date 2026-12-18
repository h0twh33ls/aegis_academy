import { animate, motion, useInView } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { cn } from '../lib/utils.js';

export const EASE = [0.16, 1, 0.3, 1];

export function Reveal({ children, delay = 0, y = 28, className, once = true }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export function Stagger({ children, className, gap = 0.09 }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-60px' }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 26 },
        show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: EASE } },
      }}
    >
      {children}
    </motion.div>
  );
}

/** Animated counter driven by Framer Motion once in view (writes straight to the DOM node). */
export function Counter({ to, suffix = '', prefix = '', className }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });

  useEffect(() => {
    if (!inView) return undefined;
    const controls = animate(0, to, {
      duration: 1.7,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = `${prefix}${Math.round(v).toLocaleString('en-IN')}${suffix}`;
      },
    });
    return () => controls.stop();
  }, [inView, to, prefix, suffix]);

  return <span ref={ref} className={className}>{prefix}0{suffix}</span>;
}

export function SectionTag({ index, children, className }) {
  return (
    <div className={cn('mb-5 flex items-center gap-3 font-mono text-[11px] font-bold uppercase tracking-[0.3em] text-primary', className)}>
      <span className="inline-block size-2 bg-primary shadow-[0_0_12px_hsl(var(--primary))]" aria-hidden="true" />
      <span className="text-zinc-500">[{index}]</span> {children}
      <span className="h-px flex-1 bg-gradient-to-r from-primary/60 to-transparent" aria-hidden="true" />
    </div>
  );
}
