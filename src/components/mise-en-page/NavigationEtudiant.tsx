import { CalendarCheck, CalendarRange, ChevronRight, GraduationCap } from "lucide-react";

// Le parcours de l'étudiant est une suite, pas quatre lieux à plat : son dossier, sa semaine, ses horaires.
// Les trois étapes sont toujours là, dans cet ordre, avec le même nom sur téléphone et sur ordinateur ;
// « Horaires » reste éteint tant qu'aucune recherche n'a été lancée, pour qu'on sache qu'il vient après.
// Au téléphone, une barre d'onglets fixée en bas, sous le pouce ; sur grand écran, un fil dans l'en-tête.
export type LieuEtudiant = "accueil" | "saisie" | "resultats" | "dossier";

const ETAPES = [
  { lieu: "accueil", libelle: "Dossier", Icone: GraduationCap },
  { lieu: "saisie", libelle: "Semaine", Icone: CalendarRange },
  { lieu: "resultats", libelle: "Horaires", Icone: CalendarCheck },
] as const;

// Modifier son dossier, c'est encore être à l'étape « Dossier ».
const etapeDe = (lieu: LieuEtudiant | null) => (lieu === "dossier" ? "accueil" : lieu);

export function NavigationEtudiant({
  actif,
  estResultatsDisponibles,
  onAller,
}: {
  actif: LieuEtudiant | null;
  estResultatsDisponibles: boolean;
  onAller: (lieu: LieuEtudiant) => void;
}) {
  const courante = etapeDe(actif);
  return (
    <nav
      aria-label="Étapes"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:static md:min-w-0 md:border-0 md:bg-transparent md:pb-0 md:backdrop-blur-none print:hidden"
    >
      <ol className="grid grid-cols-3 md:flex md:items-center md:gap-1">
        {ETAPES.map(({ lieu, libelle, Icone }, i) => {
          const estEteint = lieu === "resultats" && !estResultatsDisponibles;
          return (
            <li key={lieu} className="md:flex md:items-center md:gap-1">
              {i > 0 && (
                <ChevronRight className="hidden h-4 w-4 shrink-0 text-input md:block" aria-hidden />
              )}
              <button
                type="button"
                aria-current={courante === lieu ? "step" : undefined}
                disabled={estEteint}
                title={estEteint ? "Après avoir décrit votre semaine" : undefined}
                onClick={() => onAller(lieu)}
                className="group flex min-h-[var(--hauteur-navigation)] w-full flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-semibold text-muted-foreground transition-colors duration-150 enabled:hover:text-primary enabled:active:bg-muted disabled:opacity-45 aria-[current=step]:text-primary md:min-h-0 md:w-auto md:flex-row md:gap-2 md:rounded-lg md:px-3 md:py-2 md:text-sm md:aria-[current=step]:bg-accent-soft"
              >
                <span className="grid h-7 w-14 place-items-center rounded-full transition-colors duration-150 group-aria-[current=step]:bg-accent-soft md:h-auto md:w-auto md:bg-transparent!">
                  <Icone className="h-5 w-5 md:h-4 md:w-4" aria-hidden />
                </span>
                {libelle}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
