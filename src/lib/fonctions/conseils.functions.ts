import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { conseilsSaisieSchema, type Conseils } from "@/domain/direction/conseils";
import { programmeSchema } from "@/domain/etudiant/profil";
import { porteeDuProgramme } from "@/domain/direction/regles";
import {
  executerPourDirection as executer,
  type Resultat,
} from "@/server/direction/executer-direction.server";
import {
  ecrireConseils,
  ErreurDepotConseils,
  EST_CONSEILS_EN_MEMOIRE,
  lireConseils,
  retirerConseils,
} from "@/server/conseils/depot-conseils.server";

const executerPourDirection = <T>(action: () => Promise<T>) =>
  executer(action, [ErreurDepotConseils]);

const choixProgramme = z.object({ programme: programmeSchema });

export interface ConseilsDirection {
  conseils: Conseils | null;
  // Sans Supabase, ce qui est enregistré disparaît au redémarrage du serveur : la direction doit le savoir.
  estEnMemoire: boolean;
}

// Lecture publique : l'étudiant voit les recommandations de son programme. Aucune donnée d'étudiant n'y entre.
export const obtenirConseilsProgramme = createServerFn({ method: "GET" })
  .validator((d: unknown) => choixProgramme.parse(d))
  .handler(
    async ({
      data,
    }): Promise<{ estDisponible: true; conseils: Conseils | null } | { estDisponible: false }> => {
      try {
        return {
          estDisponible: true,
          conseils: await lireConseils(porteeDuProgramme(data.programme)),
        };
      } catch (erreur) {
        console.error(`Recommandations de la direction illisibles : ${String(erreur)}`);
        return { estDisponible: false };
      }
    },
  );

// Les fonctions suivantes sont réservées à la direction : chacune vérifie la session.
export const obtenirConseilsDirection = createServerFn({ method: "GET" })
  .validator((d: unknown) => choixProgramme.parse(d))
  .handler(async ({ data }): Promise<Resultat<ConseilsDirection>> =>
    executerPourDirection(async () => ({
      conseils: await lireConseils(porteeDuProgramme(data.programme)),
      estEnMemoire: EST_CONSEILS_EN_MEMOIRE,
    })),
  );

export const enregistrerConseils = createServerFn({ method: "POST" })
  .validator((d: unknown) => conseilsSaisieSchema.parse(d))
  .handler(async ({ data }): Promise<Resultat<Conseils>> =>
    executerPourDirection(async () => {
      const conseils = {
        ...data,
        programme: porteeDuProgramme(data.programme),
        mis_a_jour_le: new Date().toISOString(),
      };
      await ecrireConseils(conseils);
      return conseils;
    }),
  );

export const retirerConseilsProgramme = createServerFn({ method: "POST" })
  .validator((d: unknown) => choixProgramme.parse(d))
  .handler(async ({ data }): Promise<Resultat<null>> =>
    executerPourDirection(async () => {
      await retirerConseils(porteeDuProgramme(data.programme));
      return null;
    }),
  );
