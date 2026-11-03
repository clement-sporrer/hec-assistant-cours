import { createServerFn } from "@tanstack/react-start";
import { MESSAGE_DONNEES_INDISPONIBLES } from "@/lib/erreurs";
import { demandeAjustementSchema } from "@/domain/recommandation";
import { porteeDuProgramme } from "@/domain/regles";
import { chargerCatalogueEtudiant } from "@/server/catalogue/programmes/catalogue-etudiant.server";
import { ErreurDepotHoraires } from "@/server/horaires/depot-horaires.server";
import { ajusterHoraire, type ResultatAjustement } from "@/server/moteur/ajuster";
import { ErreurDepotRegles, lireRegles } from "@/server/regles/depot-regles.server";
import { reglesApplicables } from "@/server/regles/regles-officielles";

// Changer le groupe d'un cours dans un horaire proposé : revalidé par le moteur avec les mêmes règles
// que la recherche. Rien n'est gardé ni tracé.
export const ajusterGroupes = createServerFn({ method: "POST" })
  .validator((d: unknown) => demandeAjustementSchema.parse(d))
  .handler(async ({ data }): Promise<ResultatAjustement> => {
    try {
      const [chargement, regles] = await Promise.all([
        chargerCatalogueEtudiant(data.requete.profil),
        lireRegles(),
      ]);
      if (!chargement.estDisponible) return { statut: "refuse", message: chargement.raison };
      const appliquees = reglesApplicables(
        regles,
        chargement.reglesOfficielles,
        porteeDuProgramme(data.requete.profil.programme),
      );
      return ajusterHoraire(chargement.catalogue, appliquees, data);
    } catch (erreur) {
      if (!(erreur instanceof ErreurDepotRegles || erreur instanceof ErreurDepotHoraires))
        throw erreur;
      console.error(erreur.message);
      return { statut: "refuse", message: MESSAGE_DONNEES_INDISPONIBLES };
    }
  });
