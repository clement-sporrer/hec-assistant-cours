import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { demandeChatSchema, REPONSE_MAX, type ReponseChat } from "@/domain/etudiant/chat";
import { adresseDuClient, creerLimiteur } from "@/lib/securite/limite-requetes";
import { ficheDuCours } from "@/server/catalogue/descriptions.server";
import { construireMessages } from "@/server/chat/contexte";
import { cleMistral, demanderAMistral, ErreurChat } from "@/server/chat/mistral.server";

// Chaque question coûte un appel à un modèle : la limite est bien plus serrée que celle des autres fonctions.
const QUESTIONS_MAX_PAR_FENETRE = 12;
const FENETRE_QUESTIONS_MS = 60_000;
const limiteur = creerLimiteur(QUESTIONS_MAX_PAR_FENETRE, FENETRE_QUESTIONS_MS);

// L'écran ne propose le chat que si l'école l'a branché (clé présente).
export const obtenirEtatChat = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ estDisponible: boolean }> => ({ estDisponible: cleMistral() !== null }),
);

// Une question sur l'horaire affiché. La réponse vient d'un modèle de langage ; aucune décision n'en dépend.
export const poserQuestion = createServerFn({ method: "POST" })
  .validator((d: unknown) => demandeChatSchema.parse(d))
  .handler(async ({ data }): Promise<ReponseChat> => {
    const cle = cleMistral();
    if (cle === null) return { statut: "echec", message: "Le chat n'est pas activé." };
    const verdict = limiteur.autoriser(
      adresseDuClient(new Headers(getRequestHeaders())),
      Date.now(),
    );
    if (!verdict.estAutorise)
      return {
        statut: "echec",
        message: `Trop de questions à la suite. Réessayez dans ${verdict.attenteS} secondes.`,
      };
    try {
      const fiches = Object.fromEntries(
        await Promise.all(
          data.cours.map(async (c) => [c.code, await ficheDuCours(c.code)] as const),
        ),
      );
      const texte = await demanderAMistral(construireMessages(data, fiches), cle);
      return { statut: "reponse", texte: texte.slice(0, REPONSE_MAX) };
    } catch (erreur) {
      if (erreur instanceof ErreurChat) return { statut: "echec", message: erreur.message };
      throw erreur;
    }
  });
