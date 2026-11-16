// Les quatre lieux de l'étudiant, dans l'ordre où il s'en sert. L'onglet actif est marqué ;
// « Mes horaires » n'apparaît qu'une fois une recherche lancée, et le bouton « Préparer » nomme la session.
// Au téléphone, la barre est fixée en bas, sous le pouce ; sur grand écran elle loge dans l'en-tête.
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
    <nav
      aria-label="Navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:static md:-mb-px md:min-w-0 md:border-0 md:bg-transparent md:pb-0 print:hidden"
    >
      <ul className="grid auto-cols-fr grid-flow-col whitespace-nowrap md:flex md:gap-1">
        {lieux.map(([lieu, libelle, court]) => (
          <li key={lieu}>
            <button
              type="button"
              aria-current={actif === lieu ? "page" : undefined}
              onClick={() => onAller(lieu)}
              aria-label={libelle}
              className="-mt-px w-full border-t-2 border-transparent px-1 py-3.5 text-[13px] font-semibold text-muted-foreground hover:text-primary aria-[current=page]:border-primary aria-[current=page]:text-primary md:mt-0 md:w-auto md:border-b-2 md:border-t-0 md:px-3 md:py-3 md:text-sm"
            >
              <span className="hidden md:inline">{libelle}</span>
              <span className="md:hidden">{court}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
