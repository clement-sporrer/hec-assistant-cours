// Un code de cours vaut aussi pour sa version anglaise (suffixe A).
const SUFFIXE_ANGLAIS = /A$/;

export const codeDeBase = (code: string) => code.replace(SUFFIXE_ANGLAIS, "");
