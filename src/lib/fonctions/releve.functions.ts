import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { anneeAdmissionSchema, programmeSchema } from "@/domain/etudiant/profil";
import { chargerCatalogueDuProgramme } from "@/server/catalogue/programmes/catalogue-etudiant.server";
import { ErreurReleve, extraireTexte } from "@/server/releve/extraire-texte.server";
import { reconnaitreCours } from "@/server/releve/reconnaitre-cours";
import { reconnaitreDossier } from "@/server/releve/reconnaitre-dossier";
import {
  ErreurProgramme,
  listerCoursParProgramme,
} from "@/server/catalogue/programmes/charger-programme.server";
import { IA_PAR_ID_OFFICIEL } from "@/server/catalogue/programmes/choix-programmes";
import { ANNEES_ADMISSION_PROPOSEES } from "@/data/programmes";
import type { SaisonEntree } from "@/domain/etudiant/profil";

export const TAILLE_MAX_RELEVE_OCTETS = 5 * 1024 * 1024;
// Le base64 grossit le fichier d'un tiers.
const LONGUEUR_MAX_BASE64 = Math.ceil((TAILLE_MAX_RELEVE_OCTETS * 4) / 3) + 4;

type ResultatReleve = { statut: "lu"; cours_ids: string[] } | { statut: "erreur"; message: string };

const entreeReleve = z.object({
  contenu_base64: z.string().min(1).max(LONGUEUR_MAX_BASE64, "Le relevé dépasse 5 Mo."),
  // Les codes sont reconnus contre le programme de l'étudiant seulement.
  programme: programmeSchema,
  annee_admission: anneeAdmissionSchema.nullable(),
});

// Pré-remplit les cours faits : l'étudiant vérifie ensuite la liste. Rien n'est conservé.
export const lireReleve = createServerFn({ method: "POST" })
  .validator((d: unknown) => entreeReleve.parse(d))
  .handler(async ({ data }): Promise<ResultatReleve> => {
    const chargement = await chargerCatalogueDuProgramme(data.programme, data.annee_admission);
    if (!chargement.estDisponible) return { statut: "erreur", message: chargement.raison };
    try {
      const texte = await extraireTexte(new Uint8Array(Buffer.from(data.contenu_base64, "base64")));
      return { statut: "lu", cours_ids: reconnaitreCours(texte, chargement.catalogue) };
    } catch (erreur) {
      if (erreur instanceof ErreurReleve) return { statut: "erreur", message: erreur.message };
      throw erreur;
    }
  });

export type ResultatDossierReleve =
  | {
      statut: "lu";
      // null : le relevé ne désigne pas un seul programme ; l'étudiant choisit.
      programme: string | null;
      candidats: string[];
      annee_admission: number | null;
      saison_entree: SaisonEntree | null;
      // Vide tant que le programme n'est pas connu.
      cours_ids: string[];
    }
  | { statut: "erreur"; message: string };

const ANNEE_PROPOSEE_MIN = Math.min(...ANNEES_ADMISSION_PROPOSEES);
const ANNEE_PROPOSEE_MAX = Math.max(...ANNEES_ADMISSION_PROPOSEES);
// Identifiant sous lequel l'étudiant choisit le programme : court pour les programmes IA.
const idDeChoix = (idOfficiel: string) => IA_PAR_ID_OFFICIEL[idOfficiel] ?? idOfficiel;
// Une admission plus ancienne que la liste proposée prend la plus ancienne ; une année future est ignorée.
const anneeProposee = (annee: number | null) =>
  annee === null || annee > ANNEE_PROPOSEE_MAX ? null : Math.max(annee, ANNEE_PROPOSEE_MIN);

// Première question de l'accueil : le relevé donne le programme, l'année d'admission et les cours faits.
// L'étudiant vérifie ensuite chaque réponse. Rien n'est conservé.
export const lireDossierDuReleve = createServerFn({ method: "POST" })
  .validator((d: unknown) => entreeReleve.pick({ contenu_base64: true }).parse(d))
  .handler(async ({ data }): Promise<ResultatDossierReleve> => {
    try {
      const [texte, coursParProgramme] = await Promise.all([
        extraireTexte(new Uint8Array(Buffer.from(data.contenu_base64, "base64"))),
        listerCoursParProgramme(),
      ]);
      const reconnu = reconnaitreDossier(texte, coursParProgramme);
      const dossier = {
        statut: "lu" as const,
        programme: reconnu.programme === null ? null : idDeChoix(reconnu.programme),
        candidats: reconnu.candidats.map(idDeChoix),
        annee_admission: anneeProposee(reconnu.annee_admission),
        saison_entree: reconnu.saison_entree,
      };
      if (dossier.programme === null) return { ...dossier, cours_ids: [] };
      const chargement = await chargerCatalogueDuProgramme(
        dossier.programme,
        dossier.annee_admission,
      );
      if (!chargement.estDisponible) return { statut: "erreur", message: chargement.raison };
      return { ...dossier, cours_ids: reconnaitreCours(texte, chargement.catalogue) };
    } catch (erreur) {
      if (erreur instanceof ErreurReleve || erreur instanceof ErreurProgramme)
        return { statut: "erreur", message: erreur.message };
      throw erreur;
    }
  });
