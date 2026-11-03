// Les étapes pour préparer une session : un nom court pour la barre d'étapes, une phrase qui dit à quoi sert l'écran.
// Le dossier n'en fait plus partie : il se remplit à la bienvenue et se modifie dans « Mon dossier ».
export const ETAPES = [
  {
    nom: "Votre session",
    but: "La session visée, combien de cours vous voulez, et quand vous êtes libre.",
  },
  {
    nom: "Vos envies",
    but: "Les cours que vous voulez, ceux que vous ne voulez pas, et ce qui passe en premier.",
  },
] as const;

export const DERNIERE_ETAPE = ETAPES.length - 1;
