import { seancesCompletes } from "@/server/moteur/horaires";
import type { Catalogue, Saison } from "@/domain/catalogue";
import type { Profil } from "@/domain/etudiant/profil";
import type { EtapeParcours } from "@/domain/etudiant/recommandation";
import type { Admissibilite } from "@/server/moteur/admissibilite";

export interface Progression {
  // Vrai si le cours (ou sa variante) n'a été observé qu'à la saison visée : le reporter coûte un an.
  estOffertSeulementCetteSaison: (coursId: string) => boolean;
  // Parcours type du programme pour ce profil, affiché sans effet sur le choix ; null sans saison d'entrée.
  parcoursConseille: EtapeParcours[] | null;
}

// Saisons où chaque cours (clé d'équivalence) a au moins un groupe à horaire complet.
// Un groupe archivé sans heure de fin ne prouve pas que le cours est vraiment donné cette saison-là.
export function saisonsOffertes(catalogue: Catalogue, admissibilite: Admissibilite) {
  const saisonDe = new Map(catalogue.sessions.map((s) => [s.id, s.saison]));
  const saisons = new Map<string, Set<Saison>>();
  for (const groupe of catalogue.groupes) {
    const saison = saisonDe.get(groupe.session_id);
    if (!saison || seancesCompletes(groupe) === null) continue;
    const cle = admissibilite.cleEquivalence(groupe.cours_id);
    saisons.set(cle, (saisons.get(cle) ?? new Set()).add(saison));
  }
  return saisons;
}

function construireParcours(
  catalogue: Catalogue,
  profil: Profil,
  admissibilite: Admissibilite,
): EtapeParcours[] | null {
  const parcours = catalogue.parcours_types.find(
    (p) => p.cheminement === profil.cheminement && p.saison_entree === profil.saison_entree,
  );
  if (!parcours) return null;
  const coursParId = new Map(catalogue.cours.map((c) => [c.id, c]));
  const etapes = new Map<number, EtapeParcours>();
  for (const etape of parcours.etapes) {
    const courante = etapes.get(etape.ordre) ?? {
      ordre: etape.ordre,
      trimestre: etape.libelle,
      cours: [],
    };
    for (const id of etape.cours_ids) {
      const cours = coursParId.get(id);
      if (!cours || courante.cours.some((c) => c.code === cours.code)) continue;
      courante.cours.push({
        code: cours.code,
        titre: cours.titre,
        est_fait: admissibilite.clesReussies.has(admissibilite.cleEquivalence(id)),
      });
    }
    etapes.set(etape.ordre, courante);
  }
  return [...etapes.values()].sort((a, b) => a.ordre - b.ordre);
}

export function construireProgression(
  catalogue: Catalogue,
  profil: Profil,
  admissibilite: Admissibilite,
  saisonCible: Saison,
): Progression {
  const saisons = saisonsOffertes(catalogue, admissibilite);
  return {
    estOffertSeulementCetteSaison: (coursId) => {
      const offertes = saisons.get(admissibilite.cleEquivalence(coursId));
      return offertes?.size === 1 && offertes.has(saisonCible);
    },
    parcoursConseille: construireParcours(catalogue, profil, admissibilite),
  };
}
