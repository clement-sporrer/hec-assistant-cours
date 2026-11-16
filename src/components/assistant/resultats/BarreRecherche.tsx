import { Pencil } from "lucide-react";
import type { Requete } from "@/domain/recommandation";
import { LIBELLE_CHEMINEMENT } from "@/data/libelles";
import { libelleProgramme } from "@/data/programmes";
import { libelleSession } from "@/data/sessions";
import { pluriel } from "@/lib/scenario-affichage";

// Rappel en une ligne de ce qui a été demandé, avec un seul geste pour le changer.
export function BarreRecherche({
  requete,
  onModifier,
}: {
  requete: Requete;
  onModifier: () => void;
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
    <div className="flex items-start justify-between gap-x-4 sm:items-end">
      <div>
        <h1 className="text-[1.75rem] text-primary sm:text-4xl">Vos horaires</h1>
        <p className="mt-1.5 text-sm text-muted-foreground sm:mt-2">{morceaux.join(" · ")}</p>
      </div>
      <button
        type="button"
        className="btn-secondary min-h-11 shrink-0 print:hidden"
        onClick={onModifier}
        aria-label="Modifier mes réponses"
      >
        <Pencil className="h-4 w-4" aria-hidden />
        <span>
          Modifier<span className="hidden sm:inline"> mes réponses</span>
        </span>
      </button>
    </div>
  );
}
