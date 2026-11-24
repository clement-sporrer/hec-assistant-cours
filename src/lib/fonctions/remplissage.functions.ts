import { createServerFn } from "@tanstack/react-start";
import {
  remplissageDemandeSchema,
  remplissageEcoleDemandeSchema,
  type RemplissageEcole,
  type RemplissageSession,
} from "@/domain/direction/remplissage";
import {
  chargerProgrammeOfficiel,
  chargerTousLesProgrammes,
  ErreurProgramme,
} from "@/server/catalogue/programmes/charger-programme.server";
import { idOfficiel } from "@/server/catalogue/programmes/choix-programmes";
import { executerPourDirection, type Resultat } from "@/server/direction/executer-direction.server";
import { remplissageDeLEcole, remplissageDuProgramme } from "@/server/statistiques/remplissage";

// Inscriptions réelles d'une session pour un programme. Réservé à la direction : la session est vérifiée.
export const obtenirRemplissage = createServerFn({ method: "GET" })
  .validator((d: unknown) => remplissageDemandeSchema.parse(d))
  .handler(({ data }): Promise<Resultat<RemplissageSession>> =>
    executerPourDirection(async () => {
      const officiel = await chargerProgrammeOfficiel(idOfficiel(data.programme));
      return remplissageDuProgramme(officiel, data.session_id);
    }, [ErreurProgramme]),
  );

// Inscriptions réelles de toute l'école pour une session. Réservé à la direction : la session est vérifiée.
export const obtenirRemplissageEcole = createServerFn({ method: "GET" })
  .validator((d: unknown) => remplissageEcoleDemandeSchema.parse(d))
  .handler(({ data }): Promise<Resultat<RemplissageEcole>> =>
    executerPourDirection(
      async () => remplissageDeLEcole(await chargerTousLesProgrammes(), data.session_id),
      [ErreurProgramme],
    ),
  );
