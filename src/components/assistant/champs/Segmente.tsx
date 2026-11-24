import { surToucheGroupe, tabIndexItinerant } from "@/lib/interaction/navigation-fleches";

interface Option<T extends string> {
  valeur: T;
  libelle: string;
}

// Choix unique compact, pour 2 à 4 options courtes.
export function Segmente<T extends string>({
  label,
  options,
  valeur,
  onChange,
}: {
  label: string;
  options: readonly Option<T>[];
  valeur: T | null;
  onChange: (v: T) => void;
}) {
  const indexChoisi = options.findIndex((o) => o.valeur === valeur);
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={surToucheGroupe}
      className="segment flex-wrap"
    >
      {options.map((o, i) => (
        <button
          key={o.valeur}
          type="button"
          role="radio"
          aria-checked={valeur === o.valeur}
          tabIndex={tabIndexItinerant(i, indexChoisi)}
          onClick={() => onChange(o.valeur)}
        >
          {o.libelle}
        </button>
      ))}
    </div>
  );
}
