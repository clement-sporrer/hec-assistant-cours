import type { BlocConseils, SegmentConseils } from "@/domain/direction/conseils";

// Mise en forme d'un courriel collé par la direction. Aucune interprétation : on retire l'enveloppe (salutation,
// signature) et on reconnaît trois formes, un cours (« MATH 60619 »), un lien, une ligne de liste.

const SALUTATION = /^(bonjour|bonsoir|salut|chers?|chères?)\b[^.!?]{0,60}[,:]?\s*$/i;
const MARQUEURS_SIGNATURE =
  /marque employeur|\bph\.\s?d\.|^(professeure?|département|cordialement|bien cordialement|salutations)\b|chemin de la côte|\b\d{3}[ .-]\d{3}[ .-]\d{4}\b/i;
const MOTS_NOM_MAX = 3;
const CODE_COURS = /\b[A-Z]{3,5} ?\d{5}A?\b/;
const SEGMENTS = new RegExp(`(https?://[^\\s)]+)|(${CODE_COURS.source})`, "g");
const DEBUT_ELEMENT = new RegExp(`^(?:[-•*]\\s+|${CODE_COURS.source})`);
const PONCTUATION_FINALE = /[.!?:;]$/;

const estVide = (ligne: string) => ligne.trim() === "";

function retirerSalutation(lignes: string[]): string[] {
  const premiere = lignes.findIndex((l) => !estVide(l));
  if (premiere === -1 || !SALUTATION.test(lignes[premiere]!.trim())) return lignes;
  return lignes.slice(premiere + 1);
}

// La signature commence à son premier marqueur ; la ligne qui la précède est le nom de la personne, si elle est courte.
function retirerSignature(lignes: string[]): string[] {
  const debut = lignes.findIndex((l) => MARQUEURS_SIGNATURE.test(l.trim()));
  if (debut === -1) return lignes;
  const corps = lignes.slice(0, debut);
  while (corps.length > 0 && estVide(corps[corps.length - 1]!)) corps.pop();
  const derniere = corps[corps.length - 1]?.trim() ?? "";
  const estNom =
    derniere !== "" &&
    derniere.split(/\s+/).length <= MOTS_NOM_MAX &&
    !PONCTUATION_FINALE.test(derniere);
  return estNom ? corps.slice(0, -1) : corps;
}

// Le courriel sans sa salutation ni sa signature, lignes vides de tête et de queue retirées.
export function nettoyerCourriel(brut: string): string {
  const lignes = brut.replace(/\r\n?/g, "\n").split("\n");
  return retirerSignature(retirerSalutation(lignes))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function contientEnveloppe(texte: string): boolean {
  return nettoyerCourriel(texte) !== texte.replace(/\r\n?/g, "\n").trim();
}

function segmenter(ligne: string): SegmentConseils[] {
  const segments: SegmentConseils[] = [];
  let curseur = 0;
  for (const trouve of ligne.matchAll(SEGMENTS)) {
    const debut = trouve.index ?? 0;
    if (debut > curseur) segments.push({ genre: "texte", texte: ligne.slice(curseur, debut) });
    // Le point ou la virgule qui clôt une phrase ne fait pas partie du lien.
    const lien = trouve[1]?.replace(/[.,;:]+$/, "");
    const texte = lien ?? trouve[0];
    segments.push(
      lien === undefined ? { genre: "cours", texte } : { genre: "lien", texte, url: lien },
    );
    curseur = debut + texte.length;
  }
  if (curseur < ligne.length) segments.push({ genre: "texte", texte: ligne.slice(curseur) });
  return segments;
}

// Chaque ligne non vide est un paragraphe, sauf les suites de lignes qui commencent par un cours ou une puce : une liste.
// Un retour à la ligne dans un courriel est voulu (liste, adresse) : on ne recolle pas les lignes.
export function decouperConseils(texte: string): BlocConseils[] {
  const blocs: BlocConseils[] = [];
  for (const ligne of texte.replace(/\r\n?/g, "\n").split("\n")) {
    const propre = ligne.trim();
    if (propre === "") continue;
    if (!DEBUT_ELEMENT.test(propre)) {
      blocs.push({ genre: "paragraphe", segments: segmenter(propre) });
      continue;
    }
    const element = segmenter(propre.replace(/^[-•*]\s+/, ""));
    const dernier = blocs[blocs.length - 1];
    if (dernier?.genre === "liste") dernier.elements.push(element);
    else blocs.push({ genre: "liste", elements: [element] });
  }
  return blocs;
}
