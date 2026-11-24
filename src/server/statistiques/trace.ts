import type { Reponse, Requete } from "@/domain/etudiant/recommandation";
import type { TraceRecherche } from "@/domain/direction/statistiques";
import { normaliserDureePremierHoraire } from "@/domain/direction/statistiques";
import { codeDeBase } from "@/data/codes-cours";

// Réduit une recherche à sa trace anonyme : aucune donnée du dossier de l'étudiant n'en sort.
// dureePremierHoraireS vient du navigateur (voir src/lib/interaction/mesure-premier-horaire.ts) ; jamais vu par le moteur.
export function construireTrace(
  requete: Requete,
  reponse: Reponse,
  coursRetenusParRegles: string[],
  maintenant: Date,
  dureePremierHoraireS: number | null = null,
): TraceRecherche {
  const base = {
    survenue_le: maintenant.toISOString(),
    programme: requete.profil.programme,
    session_cible: requete.session_cible,
    statut: reponse.statut,
    nombre_cours_demandes: requete.preferences.nombre_cours.valeur,
    // Une règle vise le cours et sa version anglaise : on compte le cours, pas la variante.
    cours_retenus_par_regles: [...new Set(coursRetenusParRegles.map(codeDeBase))],
    duree_premier_horaire_s: normaliserDureePremierHoraire(dureePremierHoraireS),
  };
  if (reponse.statut === "erreur")
    return {
      ...base,
      nombre_cours_obtenus: 0,
      cours_proposes: [],
      causes_decisives: [],
      cours_retenus_par_regles: [],
    };
  const blocages = reponse.statut === "aucune_solution" ? reponse.blocages : reponse.limites;
  const causes = blocages.filter((b) => b.est_decisif).map((b) => b.cause);
  if (reponse.statut === "aucune_solution")
    return { ...base, nombre_cours_obtenus: 0, cours_proposes: [], causes_decisives: causes };
  return {
    ...base,
    nombre_cours_obtenus: reponse.scenarios[0]?.cours.length ?? 0,
    cours_proposes: [...new Set(reponse.scenarios.flatMap((s) => s.cours.map((c) => c.code)))],
    causes_decisives: causes,
  };
}
