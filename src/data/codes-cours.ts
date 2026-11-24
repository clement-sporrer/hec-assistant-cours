// La version anglaise d'un cours porte son code suivi de A. C'est la seule règle du dépôt pour lier les deux
// langues ; src/test/donnees/equivalences.test.ts vérifie que chaque équivalence publiée par HEC la suit.
const SUFFIXE_ANGLAIS = "A";
const FIN_ANGLAISE = /A$/;

export const codeDeBase = (code: string) => code.replace(FIN_ANGLAISE, "");
export const codeAnglais = (code: string) => `${code}${SUFFIXE_ANGLAIS}`;

// Une seule ligne par cours : la version anglaise disparaît quand la française est dans la liste.
export function uneLigneParCours<T extends { code: string }>(cours: T[]): T[] {
  const codes = new Set(cours.map((c) => c.code));
  return cours.filter((c) => codeDeBase(c.code) === c.code || !codes.has(codeDeBase(c.code)));
}

// Identifiant d'un cours dans le catalogue : le code précédé de C_.
const PREFIXE_ID = /^C_/;
export const idDuCode = (code: string) => `C_${code}`;
export const codeDeLId = (id: string) => id.replace(PREFIXE_ID, "");
