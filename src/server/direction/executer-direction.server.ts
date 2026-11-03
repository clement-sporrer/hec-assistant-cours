import { estSessionValide } from "@/server/direction/session.server";

export type Resultat<T> = { estReussi: true; donnees: T } | { estReussi: false; message: string };

const REFUS: Resultat<never> = {
  estReussi: false,
  message: "Session direction absente ou expirée : reconnectez-vous.",
};

type ClasseErreur = abstract new (...args: never[]) => Error;

// Garde commune des fonctions réservées à la direction : session vérifiée, puis les erreurs attendues deviennent un message.
export async function executerPourDirection<T>(
  action: () => Promise<T>,
  erreursAttendues: readonly ClasseErreur[],
): Promise<Resultat<T>> {
  if (!(await estSessionValide())) return REFUS;
  try {
    return { estReussi: true, donnees: await action() };
  } catch (erreur) {
    if (erreursAttendues.some((classe) => erreur instanceof classe))
      return { estReussi: false, message: (erreur as Error).message };
    throw erreur;
  }
}
