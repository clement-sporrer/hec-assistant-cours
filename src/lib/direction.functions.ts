import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { CoursReferentiel } from "@/domain/recommandation";
import { regleSaisieSchema, type Regle } from "@/domain/regles";
import { chargerCatalogue } from "@/server/catalogue/charger-catalogue.server";
import { construireReferentiel } from "@/server/catalogue/referentiel";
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

// Chaque fonction réservée vérifie la session elle-même : protéger la page ne protège pas ces points d'accès.

export type Resultat<T> = { estReussi: true; donnees: T } | { estReussi: false; message: string };

export interface EspaceDirection {
  regles: Regle[];
  cours: CoursReferentiel[];
  estStockageTemporaire: boolean;
}

class ErreurRegle extends Error {}

const REFUS: Resultat<never> = {
  estReussi: false,
  message: "Session direction absente ou expirée : reconnectez-vous.",
};

async function executerPourDirection<T>(action: () => Promise<T>): Promise<Resultat<T>> {
  if (!(await estSessionValide())) return REFUS;
  try {
    return { estReussi: true, donnees: await action() };
  } catch (erreur) {
    if (erreur instanceof ErreurDepotRegles || erreur instanceof ErreurRegle)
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
  .inputValidator((d: unknown) => z.object({ code: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }): Promise<ResultatConnexion> => ouvrirSession(data.code));

export const deconnecterDirection = createServerFn({ method: "POST" }).handler(async () => {
  fermerSession();
  return { estConnecte: false };
});

export const obtenirEspaceDirection = createServerFn({ method: "GET" }).handler(
  async (): Promise<Resultat<EspaceDirection>> =>
    executerPourDirection(async () => ({
      regles: await lireRegles(),
      cours: coursDuCatalogue(),
      estStockageTemporaire: EST_STOCKAGE_TEMPORAIRE,
    })),
);

export const ajouterRegle = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => regleSaisieSchema.parse(d))
  .handler(async ({ data }): Promise<Resultat<Regle[]>> =>
    executerPourDirection(async () => {
      const codes = new Set(coursDuCatalogue().map((c) => c.code));
      for (const code of [data.cours, data.requis])
        if (!codes.has(code))
          throw new ErreurRegle(`Le cours ${code} n'existe pas dans le catalogue.`);
      return modifierRegles((regles) => {
        if (regles.some((r) => r.cours === data.cours && r.requis === data.requis))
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
  .inputValidator((d: unknown) => idRegle.parse(d))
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
  .inputValidator((d: unknown) => idRegle.parse(d))
  .handler(async ({ data }): Promise<Resultat<Regle[]>> =>
    executerPourDirection(() => modifierRegles((regles) => regles.filter((r) => r.id !== data.id))),
  );
