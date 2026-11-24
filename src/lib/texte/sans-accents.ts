const ACCENTS = /[̀-ͯ]/g;

// Minuscules, sans accents, œ et æ dépliés : « Données » et « donnees » sont le même mot.
export const sansAccents = (texte: string): string =>
  texte.toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(ACCENTS, "");
