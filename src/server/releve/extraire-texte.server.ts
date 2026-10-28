import { extractText, getDocumentProxy } from "unpdf";

// Lit le texte d'un relevé PDF en mémoire. Le fichier n'est ni écrit sur disque ni journalisé.
const SIGNATURE_PDF = "%PDF-";
const TEXTE_MINIMUM = 20;

export class ErreurReleve extends Error {}

const commenceParSignaturePdf = (octets: Uint8Array) =>
  new TextDecoder().decode(octets.subarray(0, SIGNATURE_PDF.length)) === SIGNATURE_PDF;

export async function extraireTexte(octets: Uint8Array): Promise<string> {
  if (!commenceParSignaturePdf(octets)) throw new ErreurReleve("Ce fichier n'est pas un PDF.");
  let document: Awaited<ReturnType<typeof getDocumentProxy>>;
  try {
    document = await getDocumentProxy(octets);
  } catch (erreur) {
    const estProtege = erreur instanceof Error && erreur.name === "PasswordException";
    throw new ErreurReleve(
      estProtege ? "Ce PDF est protégé par un mot de passe." : "Ce PDF est illisible ou endommagé.",
    );
  }
  try {
    const { text } = await extractText(document, { mergePages: true });
    if (text.trim().length < TEXTE_MINIMUM)
      throw new ErreurReleve(
        "Ce PDF ne contient pas de texte (scan ou photo). Téléchargez le relevé depuis votre dossier étudiant.",
      );
    return text;
  } finally {
    await document.loadingTask.destroy();
  }
}
