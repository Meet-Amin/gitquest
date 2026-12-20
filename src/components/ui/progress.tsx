import { Progress as Base } from "radix-ui";
export function Progress({
  value,
  max,
  label,
}: {
  value: number;
  max: number;
  label: string;
}) {
  return (
    <Base.Root
      value={value}
      max={max}
      aria-label={label}
      className="h-1.5 w-full overflow-hidden rounded-full bg-white/15"
    >
      <Base.Indicator
        className="h-full bg-primary rounded-full transition-transform"
        style={{ transform: "translateX(" + (value / max - 1) * 100 + "%)" }}
      />
    </Base.Root>
  );
}
