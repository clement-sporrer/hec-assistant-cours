// Les trois étapes du formulaire : un nom court pour la barre d'étapes, une phrase qui dit à quoi sert l'écran.
export const ETAPES = [
  {
    nom: "Votre dossier",
    but: "Votre programme, votre année d'admission et vos cours déjà faits, gardés sur cet appareil.",
  },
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
