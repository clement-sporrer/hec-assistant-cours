import type { Regle } from "@/domain/direction/regles";

// Une autre instance a enregistré entre la lecture et l'écriture : rien n'a été écrit.
export class ConflitRegles extends Error {}

// Où vivent les règles de la direction. Le dépôt valide ce qui est lu.
export interface StockageRegles {
  // Pour les messages d'erreur : fichier ou table consultée.
  emplacement: string;
  // Liste brute des règles, ou null si rien n'a encore été enregistré.
  lire(): Promise<unknown[] | null>;
  // Version courante, lue avant les règles par qui veut les modifier ; la recherche n'en a pas besoin.
  lireVersion(): Promise<number>;
  // Lève ConflitRegles si les règles ont changé depuis versionLue.
  ecrire(regles: Regle[], versionLue: number): Promise<void>;
}
