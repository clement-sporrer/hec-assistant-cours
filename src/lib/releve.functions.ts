import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { anneeAdmissionSchema, programmeSchema } from "@/domain/profil";
import { chargerCatalogueDuProgramme } from "@/server/catalogue/programmes/catalogue-etudiant.server";
import { ErreurReleve, extraireTexte } from "@/server/releve/extraire-texte.server";
import { reconnaitreCours } from "@/server/releve/reconnaitre-cours";

export const TAILLE_MAX_RELEVE_OCTETS = 5 * 1024 * 1024;
// Le base64 grossit le fichier d'un tiers.
const LONGUEUR_MAX_BASE64 = Math.ceil((TAILLE_MAX_RELEVE_OCTETS * 4) / 3) + 4;

export type ResultatReleve =
  { statut: "lu"; cours_ids: string[] } | { statut: "erreur"; message: string };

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
