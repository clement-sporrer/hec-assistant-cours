import type { Regle } from "@/domain/direction/regles";

// Où vivent les règles de la direction. Le dépôt valide ce qui est lu.
export interface StockageRegles {
  // Pour les messages d'erreur : fichier ou table consultée.
  emplacement: string;
  // Liste brute des règles, ou null si rien n'a encore été enregistré.
  lire(): Promise<unknown[] | null>;
  ecrire(regles: Regle[]): Promise<void>;
}
