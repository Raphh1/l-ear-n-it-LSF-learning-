export function GameProgress({ value, label = 'Progression de la partie' }: { value: number; label?: string }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-2.5 w-full bg-chalk">
      <div className="h-full bg-night transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${percent}%` }} />
    </div>
  );
}
