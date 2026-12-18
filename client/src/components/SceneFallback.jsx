export default function SceneFallback({ className = '' }) {
  return (
    <div className={`relative overflow-hidden bg-[radial-gradient(circle_at_55%_45%,rgba(225,6,0,0.2),transparent_42%),linear-gradient(135deg,#090909,#120606)] ${className}`} aria-hidden="true">
      <div className="absolute left-1/2 top-1/2 size-[min(48vw,22rem)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-red-500/20 shadow-[0_0_70px_-30px_rgba(225,6,0,0.7)]" />
      <div className="absolute left-1/2 top-1/2 size-[min(34vw,15rem)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-400/20" />
    </div>
  );
}
