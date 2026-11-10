// Le signe de Credo : trois marches qui montent vers un point. Un degré est une marche et un grade.
// La couleur des marches suit le texte ; le point reste abricot, sauf en version une couleur.
export function Signe({
  className,
  estUneCouleur = false,
}: {
  className?: string;
  // Vrai pour une impression ou un fond où l'abricot ne passe pas : le point prend la couleur des marches.
  estUneCouleur?: boolean;
}) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path d="M8 56V44h16V32h16V20h16v36z" fill="currentColor" />
      <circle cx="48" cy="10" r="6" fill={estUneCouleur ? "currentColor" : "var(--abricot)"} />
    </svg>
  );
}
