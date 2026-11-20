interface Props {
  value: number;
  label?: string;
  // Sur un fond noir, une jauge noire serait invisible : piste translucide et remplissage vert
  onDark?: boolean;
}

export function GameProgress({ value, label = 'Progression de la partie', onDark = false }: Props) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`h-2.5 w-full ${onDark ? 'bg-white/20' : 'bg-chalk'}`}
    >
      <div
        className={`h-full transition-[width] duration-300 motion-reduce:transition-none ${onDark ? 'bg-green' : 'bg-night'}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
