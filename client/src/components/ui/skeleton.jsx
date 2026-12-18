export default function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-zinc-800/80 ${className}`} aria-hidden="true" />;
}
