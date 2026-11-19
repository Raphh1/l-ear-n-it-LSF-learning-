interface Props {
  value: number;
  max?: number;
  label: string;
}

export function SegmentMeter({ value, max = 3, label }: Props) {
  return (
    <span role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="inline-flex shrink-0 gap-1">
      {Array.from({ length: max }, (_, i) => (
        <span key={i} data-filled={i < value} className={`h-2.5 w-4 -skew-x-[20deg] ${i < value ? 'bg-night' : 'bg-night/15'}`} />
      ))}
    </span>
  );
}
