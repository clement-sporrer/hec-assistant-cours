// Les quatre lieux de l'étudiant, dans l'ordre où il s'en sert. L'onglet actif est marqué ;
// « Mes horaires » n'apparaît qu'une fois une recherche lancée, et le bouton « Préparer » nomme la session.
export type LieuEtudiant = "accueil" | "saisie" | "resultats" | "dossier";

export function NavigationEtudiant({
  actif,
  libellePreparer,
  estResultatsDisponibles,
  onAller,
}: {
  actif: LieuEtudiant | null;
  libellePreparer: string;
  estResultatsDisponibles: boolean;
  onAller: (lieu: LieuEtudiant) => void;
}) {
  // Libellé complet, puis libellé court pour un écran de téléphone.
  const lieux: [LieuEtudiant, string, string][] = [
    ["accueil", "Où j'en suis", "Bilan"],
    ["saisie", libellePreparer, "Préparer"],
    ...(estResultatsDisponibles
      ? [["resultats", "Mes horaires", "Horaires"] as [LieuEtudiant, string, string]]
      : []),
    ["dossier", "Mon dossier", "Dossier"],
  ];
  return (
    <nav aria-label="Navigation" className="-mb-px min-w-0 overflow-x-auto [scrollbar-width:none]">
      <ul className="flex whitespace-nowrap min-[360px]:gap-1">
        {lieux.map(([lieu, libelle, court]) => (
          <li key={lieu} className="shrink-0">
            <button
              type="button"
              aria-current={actif === lieu ? "page" : undefined}
              onClick={() => onAller(lieu)}
              aria-label={libelle}
              className="shrink-0 border-b-2 border-transparent px-1.5 py-3 text-[13px] font-semibold text-muted-foreground hover:text-primary aria-[current=page]:border-accent-strong aria-[current=page]:text-primary min-[360px]:px-2.5 min-[360px]:text-sm sm:px-3"
            >
              <span className="hidden sm:inline">{libelle}</span>
              <span className="sm:hidden">{court}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
