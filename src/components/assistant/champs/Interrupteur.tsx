export function Interrupteur({
  libelle,
  aide,
  valeur,
  onChange,
}: {
  libelle: string;
  aide?: string;
  valeur: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={valeur}
      onClick={() => onChange(!valeur)}
      className="flex w-full items-start justify-between gap-4 text-left"
    >
      <span>
        <span className="block text-sm font-semibold text-foreground">{libelle}</span>
        {aide && <span className="block text-sm text-muted-foreground">{aide}</span>}
      </span>
      <span
        aria-hidden
        className={`relative mt-0.5 h-6 w-10 shrink-0 rounded-full transition-colors ${valeur ? "bg-accent-strong" : "bg-input"}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-card shadow-sm transition-transform ${valeur ? "translate-x-[18px]" : "translate-x-0.5"}`}
        />
      </span>
    </button>
  );
}
