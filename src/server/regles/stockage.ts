// Où vivent les règles de la direction : texte JSON brut, validé par le dépôt.
export interface StockageRegles {
  // Pour les messages d'erreur : fichier ou clé consultée.
  emplacement: string;
  // null si rien n'a encore été enregistré.
  lire(): Promise<string | null>;
  ecrire(contenu: string): Promise<void>;
}
