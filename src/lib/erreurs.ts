// Message montré quand le navigateur n'atteint pas le serveur, côté étudiant comme côté direction.
export const ERREUR_RESEAU = "Impossible de joindre le serveur.";

// Règles ou horaires illisibles côté stockage : le détail reste dans les journaux du serveur.
export const MESSAGE_DONNEES_INDISPONIBLES =
  "Les règles ou les horaires du programme sont momentanément indisponibles. Réessayez dans un instant.";

// Un échec à montrer à l'écran : ce qui a échoué, puis pourquoi.
export interface Echec {
  titre: string;
  detail: string;
}
