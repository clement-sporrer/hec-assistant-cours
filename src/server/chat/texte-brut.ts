// L'écran affiche la réponse du modèle telle quelle : le markdown qu'il écrit malgré la consigne
// (gras, italique, code, titres, puces) y apparaîtrait en symboles. On garde le texte, on retire la mise en forme.
export function enTexteBrut(texte: string): string {
  return texte
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/(^|[^\w*])\*(?!\s)(.+?)(?<!\s)\*(?!\w)/gm, "$1$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^(\s*)[-*+]\s+/gm, "$1• ");
}
