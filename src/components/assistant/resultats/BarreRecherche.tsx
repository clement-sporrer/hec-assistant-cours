import type { ReactNode } from "react";
import { Pencil } from "lucide-react";
import type { Requete } from "@/domain/etudiant/recommandation";
import { LIBELLE_CHEMINEMENT } from "@/data/libelles";
import { libelleProgramme } from "@/data/programmes";
import { libelleSession } from "@/data/sessions";
import { pluriel } from "@/lib/affichage/scenario-affichage";

// Rappel en une ligne de ce qui a été demandé, le lien pour le changer, et les réglages rapides à côté.
export function BarreRecherche({
  requete,
  onModifier,
  reglages,
}: {
  requete: Requete;
  onModifier: () => void;
  // Le nombre de cours et les cours gardés ou écartés, rangés à côté du titre : une rangée, pas trois.
  reglages?: ReactNode;
}) {
  const { preferences, profil } = requete;
  const morceaux = [
    libelleSession(requete.session_cible),
    profil.cheminement
      ? LIBELLE_CHEMINEMENT[profil.cheminement]
      : (profil.parcours ?? libelleProgramme(profil.programme)),
    pluriel(preferences.nombre_cours.valeur, "cours demandé", "cours demandés"),
    pluriel(profil.cours_reussis.length, "cours déjà fait", "cours déjà faits"),
  ];
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div>
        <h1 className="text-[1.75rem] text-primary sm:text-4xl">Vos horaires</h1>
        <p className="mt-1.5 text-sm text-muted-foreground sm:mt-2">
          {morceaux.join(" · ")} ·{" "}
          <button
            type="button"
            className="-my-3 inline-flex items-center gap-1 py-3 font-semibold text-accent underline-offset-4 hover:underline print:hidden"
            onClick={onModifier}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden /> Modifier mes réponses
          </button>
        </p>
      </div>
      {reglages}
    </div>
  );
}
