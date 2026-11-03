import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { ChoixProgramme } from "@/domain/programmes";
import { estProgrammeIa, PROGRAMMES, programmeSchema } from "@/domain/profil";
import { requeteSchema, type Referentiel, type Reponse } from "@/domain/recommandation";
import {
  chargerCatalogueDuProgramme,
  chargerCatalogueEtudiant,
} from "@/server/catalogue/programmes/catalogue-etudiant.server";
import { construireReferentiel } from "@/server/catalogue/referentiel";
import { listerProgrammesOfficiels } from "@/server/catalogue/programmes/charger-programme.server";
import { listerChoixProgrammes } from "@/server/catalogue/programmes/choix-programmes";
import { recommanderAvecTrace } from "@/server/moteur/recommander";
import { ErreurDepotHoraires } from "@/server/horaires/depot-horaires.server";
import { ErreurDepotRegles, lireRegles } from "@/server/regles/depot-regles.server";
import { depotTraces } from "@/server/statistiques/depot-traces.server";
import { construireTrace } from "@/server/statistiques/trace";

const MESSAGE_DONNEES_INDISPONIBLES =
  "Les règles ou les horaires du programme sont momentanément indisponibles. Réessayez dans un instant.";

export type ResultatReferentiel =
  { estDisponible: true; referentiel: Referentiel } | { estDisponible: false; raison: string };

const PROGRAMME_PAR_DEFAUT = PROGRAMMES[0];
const choixReferentiel = z.object({ programme: programmeSchema.optional() }).optional();

// Référentiel des programmes en intelligence d'affaires par défaut, ou d'un autre programme de HEC.
export const obtenirReferentiel = createServerFn({ method: "GET" })
  .validator((d: unknown) => choixReferentiel.parse(d))
  .handler(async ({ data }): Promise<ResultatReferentiel> => {
    const programme = data?.programme ?? PROGRAMME_PAR_DEFAUT;
    const chargement = await chargerCatalogueDuProgramme(programme);
    if (!chargement.estDisponible) return chargement;
    // Les programmes IA partagent un référentiel (une catégorie par programme) ; un autre arrive seul.
    const programmes = estProgrammeIa(programme) ? undefined : [programme];
    return {
      estDisponible: true,
      referentiel: construireReferentiel(chargement.catalogue, programmes),
    };
  });

// Tous les programmes de HEC qu'on sait servir, pour le choix de l'étudiant.
export const listerProgrammes = createServerFn({ method: "GET" }).handler(
  async (): Promise<ChoixProgramme[]> => listerChoixProgrammes(listerProgrammesOfficiels()),
);

// Une trace qui ne s'écrit pas ne doit jamais priver l'étudiant de sa réponse.
async function tracer(...args: Parameters<typeof construireTrace>) {
  try {
    await depotTraces.enregistrer(construireTrace(...args));
  } catch (erreur) {
    console.error(`Trace anonyme non enregistrée : ${String(erreur)}`);
  }
}

export const obtenirScenarios = createServerFn({ method: "POST" })
  .validator((d: unknown) => requeteSchema.parse(d))
  .handler(async ({ data }): Promise<Reponse> => {
    try {
      // Règles et horaires relus à chaque demande : une modification de la direction s'applique tout de suite.
      const [chargement, regles] = await Promise.all([
        chargerCatalogueEtudiant(data.profil),
        lireRegles(),
      ]);
      if (!chargement.estDisponible) return { statut: "erreur", message: chargement.raison };
      const { reponse, coursRetenusParRegles } = recommanderAvecTrace(
        chargement.catalogue,
        [...regles, ...chargement.reglesOfficielles],
        data,
      );
      await tracer(data, reponse, coursRetenusParRegles, new Date());
      return reponse;
    } catch (erreur) {
      if (!(erreur instanceof ErreurDepotRegles || erreur instanceof ErreurDepotHoraires))
        throw erreur;
      // Le détail (réponse du stockage) reste dans les journaux du serveur, jamais chez l'étudiant.
      console.error(erreur.message);
      return { statut: "erreur", message: MESSAGE_DONNEES_INDISPONIBLES };
    }
  });
