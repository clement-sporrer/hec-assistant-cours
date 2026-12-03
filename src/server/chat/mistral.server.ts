import type { MessageModele } from "@/server/chat/contexte";
import { enTexteBrut } from "@/server/chat/texte-brut";

// Appel à l'API de Mistral, par requête HTTP directe : un seul point d'entrée, aucune bibliothèque.
// La clé vient de l'environnement (MISTRAL_API_KEY) ; sans elle, le chat est éteint et l'écran ne le propose pas.
// Rien n'est journalisé : ni la question, ni la réponse.

const URL_MISTRAL = "https://api.mistral.ai/v1/chat/completions";
// Petit modèle, hébergé en Europe : il lit un horaire et quelques descriptions, pas davantage.
const MODELE_PAR_DEFAUT = "mistral-small-latest";
const DELAI_MS = 20_000;
const JETONS_MAX = 500;
// Réponses factuelles : peu de variation d'une fois à l'autre.
const TEMPERATURE = 0.2;

export class ErreurChat extends Error {}

export const cleMistral = (): string | null => process.env["MISTRAL_API_KEY"] || null;

const modele = (): string => process.env["MISTRAL_MODELE"] || MODELE_PAR_DEFAUT;

const texteDe = (corps: unknown): string | null => {
  const contenu = (corps as { choices?: { message?: { content?: unknown } }[] })?.choices?.[0]
    ?.message?.content;
  return typeof contenu === "string" && contenu.trim() !== "" ? enTexteBrut(contenu.trim()) : null;
};

export async function demanderAMistral(
  messages: MessageModele[],
  cle: string,
  appeler: typeof fetch = fetch,
): Promise<string> {
  let reponse: Response;
  try {
    reponse = await appeler(URL_MISTRAL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${cle}` },
      body: JSON.stringify({
        model: modele(),
        messages,
        temperature: TEMPERATURE,
        max_tokens: JETONS_MAX,
      }),
      signal: AbortSignal.timeout(DELAI_MS),
    });
  } catch (cause) {
    throw new ErreurChat("Le service de réponse n'a pas répondu à temps.", { cause });
  }
  if (!reponse.ok)
    throw new ErreurChat(`Le service de réponse a refusé la demande (${reponse.status}).`);
  const texte = texteDe(await reponse.json().catch(() => null));
  if (texte === null) throw new ErreurChat("Le service de réponse a renvoyé une réponse vide.");
  return texte;
}
