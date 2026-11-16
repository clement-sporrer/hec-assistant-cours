// Politique de sécurité du contenu des pages. Les scripts en ligne du rendu serveur portent un nonce tiré à
// chaque requête ; tout autre script doit venir du site. Aucune origine tierce : la police est servie par le site.

const OCTETS_DU_NONCE = 16;

export function creerNonce(): string {
  const octets = crypto.getRandomValues(new Uint8Array(OCTETS_DU_NONCE));
  return btoa(String.fromCharCode(...octets));
}

export function construireCsp(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    // React écrit des attributs style (teinte d'un cours, largeur d'une jauge) : ils exigent 'unsafe-inline'.
    "style-src 'self' 'unsafe-inline'",
    // data: et blob: pour l'image de l'horaire, dessinée dans le navigateur avant le partage.
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
