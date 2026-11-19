const tones = {
  night: { on: 'bg-night', off: 'bg-night/15' },
  white: { on: 'bg-white', off: 'bg-white/30' },
  yellow: { on: 'bg-yellow', off: 'bg-yellow/30' },
};

interface Props {
  value: number;
  max?: number;
  label: string;
  // Couleur des segments, à accorder au fond sur lequel la jauge est posée
  tone?: keyof typeof tones;
}

export function SegmentMeter({ value, max = 3, label, tone = 'night' }: Props) {
  return (
    <span role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="inline-flex shrink-0 gap-1">
      {Array.from({ length: max }, (_, i) => (
        <span key={i} data-filled={i < value} className={`h-2.5 w-4 -skew-x-[20deg] ${i < value ? tones[tone].on : tones[tone].off}`} />
      ))}
    </span>
  );
}
