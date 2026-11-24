// Racine légère d'un mot français ou anglais : retire pluriels et suffixes courants, sans dictionnaire.
// Volontairement grossière : deux mots de même racine se rapprochent, et c'est tout ce qu'on lui demande.
const LONGUEUR_RACINE_MIN = 4;

const SUFFIXES_ANGLAIS = ["ing", "ed", "ly"];
const SUFFIXES_FRANCAIS = [
  "issements",
  "issement",
  "ements",
  "ement",
  "ations",
  "ation",
  "ateurs",
  "ateur",
  "atrices",
  "atrice",
  "ables",
  "able",
  "iques",
  "ique",
  "ismes",
  "isme",
  "istes",
  "iste",
  "ites",
  "ite",
  "euses",
  "euse",
  "eurs",
  "eur",
  "ives",
  "ive",
  "ifs",
  "if",
  "ions",
  "ion",
  "ances",
  "ance",
  "ences",
  "ence",
  "ees",
  "ee",
  "es",
  "er",
  "e",
];

function retirerSuffixe(mot: string, suffixes: string[]): string {
  const suffixe = suffixes.find(
    (s) => mot.endsWith(s) && mot.length - s.length >= LONGUEUR_RACINE_MIN,
  );
  return suffixe ? mot.slice(0, -suffixe.length) : mot;
}

function retirerPluriel(mot: string): string {
  if (mot.length > 5 && mot.endsWith("aux")) return `${mot.slice(0, -3)}al`;
  if (mot.length > LONGUEUR_RACINE_MIN && /[sx]$/.test(mot) && !mot.endsWith("ss"))
    return mot.slice(0, -1);
  return mot;
}

// Le mot arrive déjà en minuscules et sans accents.
export function racine(mot: string): string {
  const sansPluriel = retirerPluriel(mot);
  const sansAnglais = retirerSuffixe(sansPluriel, SUFFIXES_ANGLAIS);
  return retirerSuffixe(sansAnglais, SUFFIXES_FRANCAIS);
}
