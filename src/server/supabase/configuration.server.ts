// Supabase est utilisé quand l'URL du projet et la clé secrète sont définies (production) ; sinon chaque dépôt
// garde ses données ailleurs (fichier ou mémoire) et le dit. Lu une seule fois, partagé par tous les dépôts.
export interface ConfigurationSupabase {
  url: string;
  cle: string;
}

function lireConfiguration(): ConfigurationSupabase | null {
  const url = process.env["SUPABASE_URL"];
  const cle = process.env["SUPABASE_SECRET_KEY"];
  return url && cle ? { url, cle } : null;
}

export const CONFIGURATION_SUPABASE = lireConfiguration();
