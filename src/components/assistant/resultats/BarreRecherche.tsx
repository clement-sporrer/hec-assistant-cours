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
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-primary">Vos horaires</h1>
        <p className="mt-1 text-sm text-muted-foreground">{morceaux.join(" · ")}</p>
      </div>
      <button type="button" className="btn-secondary print:hidden" onClick={onModifier}>
        <Pencil className="h-4 w-4" /> Modifier mes réponses
      </button>
    </div>
  );
}
