export default function SceneFallback({ className = '' }) {
  return (
    <div className={`relative overflow-hidden bg-[radial-gradient(circle_at_62%_45%,rgba(225,6,0,0.16),transparent_46%),linear-gradient(135deg,#090909,#120606)] ${className}`} aria-hidden="true">
      {/* concentric targeting rings */}
      <div className="absolute left-[62%] top-1/2 size-[min(52vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-red-500/25" />
      <div className="absolute left-[62%] top-1/2 size-[min(36vw,18rem)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-400/25" />
      <div className="absolute left-[62%] top-1/2 size-[min(20vw,10rem)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-red-500/40" />
      {/* rotating radar sweep */}
      <div className="animate-spin-slow absolute left-[62%] top-1/2 size-[min(52vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-full [background:conic-gradient(from_0deg,rgba(225,6,0,0.22),transparent_20%)]" />
      {/* orbiting blip */}
      <div className="animate-spin-slow absolute left-[62%] top-1/2 size-[min(52vw,26rem)] -translate-x-1/2 -translate-y-1/2 [animation-direction:reverse]">
        <span className="absolute left-1/2 top-0 size-2 -translate-x-1/2 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(0,229,255,0.9)]" />
      </div>
      {/* core */}
      <div className="absolute left-[62%] top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full bg-red-500 shadow-[0_0_24px_rgba(225,6,0,0.9)]" />
    </div>
  );
}
