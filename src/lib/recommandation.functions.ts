import { createServerFn } from "@tanstack/react-start";
import { MESSAGE_DONNEES_INDISPONIBLES } from "@/lib/erreurs";
import { z } from "zod";
import type { ChoixProgramme } from "@/domain/programmes";
import { anneeAdmissionSchema, PROGRAMMES, profilSchema, programmeSchema } from "@/domain/profil";
import { estCatalogueParBlocs } from "@/domain/catalogue";
import type { Referentiel, Reponse, Requete } from "@/domain/recommandation";
import {
  chargerCatalogueDuProgramme,
  chargerCatalogueEtudiant,
} from "@/server/catalogue/programmes/catalogue-etudiant.server";
import { ErreurDescriptions } from "@/server/catalogue/descriptions.server";
import {
  famillesDuCatalogue,
  pertinencesDeLEtudiant,
} from "@/server/catalogue/index-interets.server";
import { construireReferentiel } from "@/server/catalogue/referentiel";
import { listerProgrammesOfficiels } from "@/server/catalogue/programmes/charger-programme.server";
import { listerChoixProgrammes } from "@/server/catalogue/programmes/choix-programmes";
import { recommanderAvecTrace } from "@/server/moteur/recommander";
import { construireBilanProgramme } from "@/server/moteur/bilan-programme";
import type { BilanProgramme } from "@/domain/bilan";
import { planDemandeSchema, type Plan } from "@/domain/plan";
import { planifierAvecReports } from "@/server/moteur/plan/planifier";
import { reglesApplicables } from "@/server/regles/regles-officielles";
import { porteeDuProgramme } from "@/domain/regles";
import { ErreurDepotHoraires } from "@/server/horaires/depot-horaires.server";
import { ErreurDepotRegles, lireRegles } from "@/server/regles/depot-regles.server";
import { depotTraces } from "@/server/statistiques/depot-traces.server";
import { depotScenariosGardes } from "@/server/statistiques/depot-scenarios-gardes.server";
import {
  profilCreeSaisieSchema,
  requeteMesureeSchema,
  scenarioGardeSaisieSchema,
} from "@/domain/statistiques";
import { depotProfilsCrees } from "@/server/statistiques/depot-profils-crees.server";
import { construireTrace } from "@/server/statistiques/trace";

export type ResultatReferentiel =
  { estDisponible: true; referentiel: Referentiel } | { estDisponible: false; raison: string };

const PROGRAMME_PAR_DEFAUT = PROGRAMMES[0];
const choixReferentiel = z
  .object({
    programme: programmeSchema.optional(),
    annee_admission: anneeAdmissionSchema.nullable().optional(),
  })
  .optional();

// Référentiel des programmes en intelligence d'affaires par défaut, ou d'un autre programme de HEC.
export const obtenirReferentiel = createServerFn({ method: "GET" })
  .validator((d: unknown) => choixReferentiel.parse(d))
  .handler(async ({ data }): Promise<ResultatReferentiel> => {
    const programme = data?.programme ?? PROGRAMME_PAR_DEFAUT;
    const annee = data?.annee_admission ?? null;
    const chargement = await chargerCatalogueDuProgramme(programme, annee);
    if (!chargement.estDisponible) return chargement;
    // Le classeur des programmes IA sert les trois (une catégorie par programme) ; une page officielle arrive seule.
    const programmes = estCatalogueParBlocs(chargement.catalogue) ? [programme] : undefined;
    return {
      estDisponible: true,
      referentiel: {
        ...construireReferentiel(chargement.catalogue, programmes),
        familles: await famillesDuCatalogue(chargement.catalogue),
      },
    };
  });

// Tous les programmes de HEC qu'on sait servir, pour le choix de l'étudiant.
export const listerProgrammes = createServerFn({ method: "GET" }).handler(
  async (): Promise<ChoixProgramme[]> => listerChoixProgrammes(listerProgrammesOfficiels()),
);

export type ResultatBilan =
  { estDisponible: true; bilan: BilanProgramme } | { estDisponible: false; raison: string };

// « Où j'en suis » : le dossier de l'étudiant face à son programme, avec les mêmes règles que la recherche.
export const obtenirBilan = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ profil: profilSchema }).parse(d))
  .handler(async ({ data }): Promise<ResultatBilan> => {
    try {
      const [chargement, regles] = await Promise.all([
        chargerCatalogueEtudiant(data.profil),
        lireRegles(),
      ]);
      if (!chargement.estDisponible) return chargement;
      const appliquees = reglesApplicables(
        regles,
        chargement.reglesOfficielles,
        porteeDuProgramme(data.profil.programme),
      );
      return {
        estDisponible: true,
        bilan: construireBilanProgramme(chargement.catalogue, appliquees, data.profil),
      };
    } catch (erreur) {
      if (!(erreur instanceof ErreurDepotRegles || erreur instanceof ErreurDepotHoraires))
        throw erreur;
      console.error(erreur.message);
      return { estDisponible: false, raison: MESSAGE_DONNEES_INDISPONIBLES };
    }
  });

export type ResultatPlan =
  { estDisponible: true; plan: Plan } | { estDisponible: false; raison: string };

// Plan jusqu'à la fin des cours, avec les mêmes règles que la recherche ; rien n'est gardé.
export const obtenirPlan = createServerFn({ method: "POST" })
  .validator((d: unknown) => planDemandeSchema.parse(d))
  .handler(async ({ data }): Promise<ResultatPlan> => {
    try {
      const [chargement, regles] = await Promise.all([
        chargerCatalogueEtudiant(data.profil),
        lireRegles(),
      ]);
      if (!chargement.estDisponible) return chargement;
      const appliquees = reglesApplicables(
        regles,
        chargement.reglesOfficielles,
        porteeDuProgramme(data.profil.programme),
      );
      const pertinences = await lireInterets(data.preferences.interets);
      return {
        estDisponible: true,
        plan: planifierAvecReports(
          chargement.catalogue,
          appliquees,
          data,
          () => performance.now(),
          pertinences,
        ),
      };
    } catch (erreur) {
      if (!(erreur instanceof ErreurDepotRegles || erreur instanceof ErreurDepotHoraires))
        throw erreur;
      console.error(erreur.message);
      return { estDisponible: false, raison: MESSAGE_DONNEES_INDISPONIBLES };
    }
  });

// Fin de la bienvenue : un profil de plus, compté sans rien garder du dossier. Jamais une erreur pour l'étudiant.
export const noterProfilCree = createServerFn({ method: "POST" })
  .validator((d: unknown) => profilCreeSaisieSchema.parse(d))
  .handler(async ({ data }): Promise<{ estNote: boolean }> => {
    try {
      await depotProfilsCrees.enregistrer({ ...data, survenue_le: new Date().toISOString() });
      return { estNote: true };
    } catch (erreur) {
      console.error(`Profil créé non enregistré : ${String(erreur)}`);
      return { estNote: false };
    }
  });

// Clic « J'ai gardé ce scénario » : anonyme, et jamais une erreur pour l'étudiant s'il ne s'écrit pas.
export const noterScenarioGarde = createServerFn({ method: "POST" })
  .validator((d: unknown) => scenarioGardeSaisieSchema.parse(d))
  .handler(async ({ data }): Promise<{ estNote: boolean }> => {
    try {
      await depotScenariosGardes.enregistrer({ ...data, survenue_le: new Date().toISOString() });
      return { estNote: true };
    } catch (erreur) {
      console.error(`Scénario gardé non enregistré : ${String(erreur)}`);
      return { estNote: false };
    }
  });

// Une trace qui ne s'écrit pas ne doit jamais priver l'étudiant de sa réponse.
async function tracer(...args: Parameters<typeof construireTrace>) {
  try {
    await depotTraces.enregistrer(construireTrace(...args));
  } catch (erreur) {
    console.error(`Trace anonyme non enregistrée : ${String(erreur)}`);
  }
}

// Descriptions illisibles : la recherche continue sans les intérêts, et la réponse le dit (avertissement du moteur).
async function lireInterets(interets: Requete["preferences"]["interets"]) {
  try {
    return await pertinencesDeLEtudiant(interets);
  } catch (erreur) {
    if (!(erreur instanceof ErreurDescriptions)) throw erreur;
    console.error(erreur.message);
    return null;
  }
}

export const obtenirScenarios = createServerFn({ method: "POST" })
  .validator((d: unknown) => requeteMesureeSchema.parse(d))
  .handler(async ({ data }): Promise<Reponse> => {
    // La durée mesurée par le navigateur ne doit jamais entrer dans le moteur de décision : on la retire
    // de la requête avant de la lui passer, elle ne sert qu'à la trace anonyme.
    const { duree_premier_horaire_s, ...requete } = data;
    try {
      // Règles et horaires relus à chaque demande : une modification de la direction s'applique tout de suite.
      const [chargement, regles] = await Promise.all([
        chargerCatalogueEtudiant(requete.profil),
        lireRegles(),
      ]);
      if (!chargement.estDisponible) return { statut: "erreur", message: chargement.raison };
      const pertinences = await lireInterets(requete.preferences.interets);
      const { reponse, coursRetenusParRegles } = recommanderAvecTrace(
        chargement.catalogue,
        reglesApplicables(
          regles,
          chargement.reglesOfficielles,
          porteeDuProgramme(requete.profil.programme),
        ),
        requete,
        pertinences,
      );
      await tracer(
        requete,
        reponse,
        coursRetenusParRegles,
        new Date(),
        duree_premier_horaire_s ?? null,
      );
      return reponse;
    } catch (erreur) {
      if (!(erreur instanceof ErreurDepotRegles || erreur instanceof ErreurDepotHoraires))
        throw erreur;
      // Le détail (réponse du stockage) reste dans les journaux du serveur, jamais chez l'étudiant.
      console.error(erreur.message);
      return { statut: "erreur", message: MESSAGE_DONNEES_INDISPONIBLES };
    }
  });
