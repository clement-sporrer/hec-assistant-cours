import { Minus, Plus } from "lucide-react";

export function Compteur({
  label,
  valeur,
  min,
  max,
  onChange,
}: {
  label: string;
  valeur: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div
      className="inline-flex items-center rounded-xl border border-input bg-card"
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        aria-label={`${label} : un de moins`}
        className="grid h-11 w-11 place-items-center rounded-l-xl text-primary hover:bg-muted disabled:opacity-30"
        disabled={valeur <= min}
        onClick={() => onChange(valeur - 1)}
      >
        <Minus className="h-4 w-4" />
      </button>
      <span
        className="chiffres w-10 text-center text-xl font-semibold text-primary"
        aria-live="polite"
      >
        {valeur}
      </span>
      <button
        type="button"
        aria-label={`${label} : un de plus`}
        className="grid h-11 w-11 place-items-center rounded-r-xl text-primary hover:bg-muted disabled:opacity-30"
        disabled={valeur >= max}
        onClick={() => onChange(valeur + 1)}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
