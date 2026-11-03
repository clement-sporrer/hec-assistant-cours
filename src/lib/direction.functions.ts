import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { CoursReferentiel } from "@/domain/recommandation";
import {
  coursSatisfaisant,
  PORTEE_IA,
  regleSaisieSchema,
  TYPES_REGLE,
  type Regle,
} from "@/domain/regles";
import { programmeSchema } from "@/domain/profil";
import type { ChoixProgramme, ParcoursOfficiel } from "@/domain/programmes";
import type { PrealableOfficiel } from "@/domain/horaires";
import {
  periodeSchema,
  rapportSessionSchema,
  type RapportSession,
  type StatistiquesRecherches,
} from "@/domain/statistiques";
import {
  csvHorairesSchema,
  publicationHorairesSchema,
  SESSION_ID,
  type ApercuHoraires,
  type SessionImportee,
} from "@/domain/horaires";
import {
  chargerCatalogue,
  groupesOfficiels,
  prealablesOfficiels,
} from "@/server/catalogue/charger-catalogue.server";
import { construireReferentiel } from "@/server/catalogue/referentiel";
import { chargerCatalogueDuProgramme } from "@/server/catalogue/programmes/catalogue-etudiant.server";
import {
  chargerProgrammeOfficiel,
  ErreurProgramme,
} from "@/server/catalogue/programmes/charger-programme.server";
import { listerChoixProgrammes } from "@/server/catalogue/programmes/choix-programmes";
import {
  cleRegleOfficielle,
  NOTE_DESACTIVATION,
  reglesOfficielles,
} from "@/server/regles/regles-officielles";
import {
  estSessionValide,
  fermerSession,
  ouvrirSession,
  verifierConfiguration,
  type ResultatConnexion,
} from "@/server/direction/session.server";
import {
  ErreurDepotRegles,
  EST_STOCKAGE_TEMPORAIRE,
  lireRegles,
  modifierRegles,
} from "@/server/regles/depot-regles.server";
import { chargerCatalogueActuel } from "@/server/catalogue/catalogue-actuel.server";
import {
  construireApercu,
  sessionsAvecGroupes,
  versSessionsImportees,
} from "@/server/horaires/apercu";
import {
  depotHoraires,
  ErreurDepotHoraires,
  EST_HORAIRES_EN_MEMOIRE,
  lireHorairesImportes,
} from "@/server/horaires/depot-horaires.server";
import { lireHorairesHec } from "@/server/horaires/lire-horaires-hec";
import { agregerTraces } from "@/server/statistiques/agreger";
import { listerProgrammesOfficiels } from "@/server/catalogue/programmes/charger-programme.server";
import { depotTraces, limiteConservation } from "@/server/statistiques/depot-traces.server";
import { depotScenariosGardes } from "@/server/statistiques/depot-scenarios-gardes.server";
import { depotProfilsCrees } from "@/server/statistiques/depot-profils-crees.server";
import { construireRapportSession, placesParCours } from "@/server/statistiques/rapport-session";

// Chaque fonction réservée vérifie la session elle-même : protéger la page ne protège pas ces points d'accès.

export type Resultat<T> = { estReussi: true; donnees: T } | { estReussi: false; message: string };

export interface EspaceDirection {
  // Toutes les règles de la direction, toutes portées : l'interface montre celles du programme choisi.
  regles: Regle[];
  programmes: ChoixProgramme[];
  cours: CoursReferentiel[];
  estStockageTemporaire: boolean;
  // Préalables lus sur les pages officielles de hec.ca, que la direction peut reprendre en règles.
  prealablesOfficiels: PrealableOfficiel[];
}

class ErreurRegle extends Error {}
class ErreurStatistiques extends Error {}

const MS_PAR_JOUR = 86_400_000;

const REFUS: Resultat<never> = {
  estReussi: false,
  message: "Session direction absente ou expirée : reconnectez-vous.",
};

async function executerPourDirection<T>(action: () => Promise<T>): Promise<Resultat<T>> {
  if (!(await estSessionValide())) return REFUS;
  try {
    return { estReussi: true, donnees: await action() };
  } catch (erreur) {
    if (
      erreur instanceof ErreurDepotRegles ||
      erreur instanceof ErreurRegle ||
      erreur instanceof ErreurStatistiques ||
      erreur instanceof ErreurDepotHoraires
    )
      return { estReussi: false, message: erreur.message };
    throw erreur;
  }
}

function coursDuCatalogue(): CoursReferentiel[] {
  const chargement = chargerCatalogue();
  if (!chargement.estDisponible) throw new ErreurRegle(chargement.raison);
  return construireReferentiel(chargement.catalogue).cours;
}

export const obtenirEtatDirection = createServerFn({ method: "GET" }).handler(async () => {
  const configuration = verifierConfiguration();
  return {
    configuration,
    estConnecte: configuration.estConfigure && (await estSessionValide()),
  };
});

export const connecterDirection = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ code: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }): Promise<ResultatConnexion> => ouvrirSession(data.code));

export const deconnecterDirection = createServerFn({ method: "POST" }).handler(async () => {
  fermerSession();
  return { estConnecte: false };
});

export const obtenirEspaceDirection = createServerFn({ method: "GET" }).handler(
  async (): Promise<Resultat<EspaceDirection>> =>
    executerPourDirection(async () => ({
      regles: await lireRegles(),
      programmes: listerChoixProgrammes(listerProgrammesOfficiels()),
      cours: coursDuCatalogue(),
      estStockageTemporaire: EST_STOCKAGE_TEMPORAIRE,
      prealablesOfficiels: prealablesOfficiels(),
    })),
);

// Cours d'une portée : ceux des programmes IA, ou ceux du programme officiel visé.
async function coursDeLaPortee(portee: string): Promise<CoursReferentiel[]> {
  if (portee === PORTEE_IA) return coursDuCatalogue();
  const chargement = await chargerCatalogueDuProgramme(portee);
  if (!chargement.estDisponible) throw new ErreurRegle(chargement.raison);
  return construireReferentiel(chargement.catalogue, [portee]).cours;
}

export interface PorteeDirection {
  cours: CoursReferentiel[];
  // Structure officielle du programme, pour relire la nature déduite de chaque bloc ; vide pour les programmes IA.
  parcours: ParcoursOfficiel[];
  // Préalables publiés par HEC appliqués d'office à ce programme (vide pour les programmes IA, qui les valident un par un).
  reglesOfficielles: Regle[];
}

export const obtenirPorteeDirection = createServerFn({ method: "GET" })
  .validator((d: unknown) => z.object({ programme: programmeSchema }).parse(d))
  .handler(async ({ data }): Promise<Resultat<PorteeDirection>> =>
    executerPourDirection(async () => {
      const cours = await coursDeLaPortee(data.programme);
      if (data.programme === PORTEE_IA) return { cours, parcours: [], reglesOfficielles: [] };
      try {
        const officiel = await chargerProgrammeOfficiel(data.programme);
        return {
          cours,
          parcours: officiel.parcours,
          reglesOfficielles: reglesOfficielles(officiel),
        };
      } catch (erreur) {
        if (erreur instanceof ErreurProgramme) throw new ErreurRegle(erreur.message);
        throw erreur;
      }
    }),
  );

const lienOfficiel = z.object({
  programme: programmeSchema,
  type: z.enum(TYPES_REGLE),
  cours: z.string().regex(/^\d{5}A?$/),
  requis: z.string().regex(/^\d{5}A?$/),
});

// Désactive un préalable officiel pour un programme (règle de la direction inactive sur le même lien),
// ou le rétablit en retirant cette règle.
export const basculerRegleOfficielle = createServerFn({ method: "POST" })
  .validator((d: unknown) => lienOfficiel.parse(d))
  .handler(async ({ data }): Promise<Resultat<Regle[]>> =>
    executerPourDirection(async () => {
      const officielle = reglesOfficielles(await chargerProgrammeOfficiel(data.programme)).find(
        (r) => cleRegleOfficielle(data.programme, r) === cleRegleOfficielle(data.programme, data),
      );
      if (!officielle) throw new ErreurRegle("Ce préalable n'est pas publié pour ce programme.");
      const cle = cleRegleOfficielle(data.programme, data);
      return modifierRegles((regles) => {
        const estRemplacee = (r: Regle) =>
          r.programme === data.programme && cleRegleOfficielle(data.programme, r) === cle;
        if (regles.some(estRemplacee)) return regles.filter((r) => !estRemplacee(r));
        return [
          ...regles,
          {
            ...officielle,
            id: crypto.randomUUID(),
            note: NOTE_DESACTIVATION,
            est_active: false,
            mis_a_jour_le: new Date().toISOString(),
          },
        ];
      });
    }),
  );

export const ajouterRegle = createServerFn({ method: "POST" })
  .validator((d: unknown) => regleSaisieSchema.parse(d))
  .handler(async ({ data }): Promise<Resultat<Regle[]>> =>
    executerPourDirection(async () => {
      const codes = new Set((await coursDeLaPortee(data.programme)).map((c) => c.code));
      for (const code of [data.cours, ...coursSatisfaisant(data)])
        if (!codes.has(code))
          throw new ErreurRegle(`Le cours ${code} n'existe pas dans ce programme.`);
      return modifierRegles((regles) => {
        if (
          regles.some(
            (r) =>
              r.programme === data.programme && r.cours === data.cours && r.requis === data.requis,
          )
        )
          throw new ErreurRegle(`Une règle lie déjà ${data.cours} à ${data.requis}.`);
        return [
          ...regles,
          {
            ...data,
            id: crypto.randomUUID(),
            est_active: true,
            mis_a_jour_le: new Date().toISOString(),
          },
        ];
      });
    }),
  );

const idRegle = z.object({ id: z.string().uuid() });

export const basculerRegle = createServerFn({ method: "POST" })
  .validator((d: unknown) => idRegle.parse(d))
  .handler(async ({ data }): Promise<Resultat<Regle[]>> =>
    executerPourDirection(() =>
      modifierRegles((regles) =>
        regles.map((r) =>
          r.id === data.id
            ? { ...r, est_active: !r.est_active, mis_a_jour_le: new Date().toISOString() }
            : r,
        ),
      ),
    ),
  );

export const supprimerRegle = createServerFn({ method: "POST" })
  .validator((d: unknown) => idRegle.parse(d))
  .handler(async ({ data }): Promise<Resultat<Regle[]>> =>
    executerPourDirection(() => modifierRegles((regles) => regles.filter((r) => r.id !== data.id))),
  );

// Le compte des profils ne doit pas priver la direction du reste du tableau de bord (table pas encore créée,
// stockage indisponible) : null, que l'écran affiche comme indisponible.
async function lireProfilsCrees(depuis: Date) {
  try {
    return await depotProfilsCrees.lireDepuis(depuis);
  } catch (erreur) {
    console.error(`Lecture des profils créés impossible : ${String(erreur)}`);
    return null;
  }
}

export const obtenirStatistiques = createServerFn({ method: "GET" })
  .validator((d: unknown) => periodeSchema.parse(d))
  .handler(async ({ data }): Promise<Resultat<StatistiquesRecherches>> =>
    executerPourDirection(async () => {
      const depuis = new Date(Date.now() - data.jours * MS_PAR_JOUR);
      try {
        const titres = new Map(coursDuCatalogue().map((c) => [c.code, c.titre]));
        const programmes = new Map(listerProgrammesOfficiels().map((p) => [p.id, p.titre]));
        const [traces, gardes, profils] = await Promise.all([
          depotTraces.lireDepuis(depuis),
          depotScenariosGardes.lireDepuis(depuis),
          lireProfilsCrees(depuis),
        ]);
        return agregerTraces(traces, data.jours, titres, programmes, gardes, profils);
      } catch (erreur) {
        console.error(`Lecture des traces impossible : ${String(erreur)}`);
        throw new ErreurStatistiques("Statistiques momentanément indisponibles.");
      }
    }),
  );

export const obtenirRapportSession = createServerFn({ method: "GET" })
  .validator((d: unknown) => rapportSessionSchema.parse(d))
  .handler(async ({ data }): Promise<Resultat<RapportSession>> =>
    executerPourDirection(async () => {
      const maintenant = new Date();
      const chargement = chargerCatalogue();
      if (!chargement.estDisponible) throw new ErreurRegle(chargement.raison);
      const cours = chargement.catalogue.cours;
      const titres = new Map(cours.map((c) => [c.code, c.titre]));
      const officiels = groupesOfficiels();
      const places = placesParCours(
        officiels?.groupes ?? [],
        data.session_id,
        new Map(cours.map((c) => [c.id, c.code])),
      );
      try {
        const depuis = limiteConservation(maintenant);
        const [traces, gardes] = await Promise.all([
          depotTraces.lireDepuis(depuis),
          depotScenariosGardes.lireDepuis(depuis),
        ]);
        return construireRapportSession(
          traces,
          data.session_id,
          places,
          titres,
          officiels?.extrait_le ?? null,
          maintenant,
          gardes,
        );
      } catch (erreur) {
        console.error(`Lecture des traces impossible : ${String(erreur)}`);
        throw new ErreurStatistiques("Rapport momentanément indisponible.");
      }
    }),
  );

// Une session importée résumée pour l'espace direction (sans la liste des groupes).
export interface SessionPubliee {
  session_id: string;
  nombre_groupes: number;
  importe_le: string;
}

export interface EtatHoraires {
  publiees: SessionPubliee[];
  estEnMemoire: boolean;
}

const resumerPubliees = (sessions: SessionImportee[]): EtatHoraires => ({
  publiees: sessions.map((s) => ({
    session_id: s.session_id,
    nombre_groupes: s.groupes.length,
    importe_le: s.importe_le,
  })),
  estEnMemoire: EST_HORAIRES_EN_MEMOIRE,
});

function lireExport(csv: string) {
  const chargement = chargerCatalogue();
  if (!chargement.estDisponible) throw new ErreurRegle(chargement.raison);
  return lireHorairesHec(csv, new Set(chargement.catalogue.cours.map((c) => c.code)));
}

async function ecrireHoraires(action: () => Promise<void>) {
  try {
    await action();
  } catch (erreur) {
    console.error(`Écriture des horaires impossible : ${String(erreur)}`);
    throw new ErreurDepotHoraires("Enregistrement des horaires impossible. Réessayez.");
  }
}

export const obtenirEtatHoraires = createServerFn({ method: "GET" }).handler(
  async (): Promise<Resultat<EtatHoraires>> =>
    executerPourDirection(async () => resumerPubliees(await lireHorairesImportes())),
);

export const previsualiserHoraires = createServerFn({ method: "POST" })
  .validator((d: unknown) => csvHorairesSchema.parse(d))
  .handler(async ({ data }): Promise<Resultat<ApercuHoraires>> =>
    executerPourDirection(async () => {
      const chargement = await chargerCatalogueActuel();
      if (!chargement.estDisponible) throw new ErreurRegle(chargement.raison);
      return construireApercu(lireExport(data.csv), chargement.catalogue);
    }),
  );

export const publierHoraires = createServerFn({ method: "POST" })
  .validator((d: unknown) => publicationHorairesSchema.parse(d))
  .handler(async ({ data }): Promise<Resultat<EtatHoraires>> =>
    executerPourDirection(async () => {
      // Le fichier est relu côté serveur : rien de ce que le navigateur a calculé n'est publié tel quel.
      const lus = lireExport(data.csv);
      const lisibles = new Set(sessionsAvecGroupes(lus));
      const absente = data.sessions.find((id) => !lisibles.has(id));
      if (absente)
        throw new ErreurRegle(`La session ${absente} n'a aucun horaire lisible dans ce fichier.`);
      await ecrireHoraires(() =>
        depotHoraires.publier(versSessionsImportees(lus, data.sessions, new Date())),
      );
      return resumerPubliees(await lireHorairesImportes());
    }),
  );

export const retirerHoraires = createServerFn({ method: "POST" })
  .validator((d: unknown) => z.object({ session_id: SESSION_ID }).parse(d))
  .handler(async ({ data }): Promise<Resultat<EtatHoraires>> =>
    executerPourDirection(async () => {
      await ecrireHoraires(() => depotHoraires.retirer(data.session_id));
      return resumerPubliees(await lireHorairesImportes());
    }),
  );
