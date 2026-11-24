// Mots sans portée thématique, français et anglais : ils ne servent ni à classer ni à expliquer.
export const MOTS_VIDES: ReadonlySet<string> = new Set(
  (
    "a au aux avec ce ces cet cette dans de des du elle elles en est et il ils je la le les leur leurs lui ma mais me " +
    "mes moi mon ne nos notre nous on ou par pas pour qu que qui sa se ses son sur ta te tes toi ton tu un une vos votre " +
    "vous c d j l m n s t y ete etre ont sont ainsi aussi comme plus tout tous toute toutes si sans sous entre afin " +
    "cours etudiant etudiants etudiante etudiantes a the of and or to in on for with by an is are be as at from that this " +
    "these those it its into their they them can will which who whose how what students student course courses"
  ).split(" "),
);
