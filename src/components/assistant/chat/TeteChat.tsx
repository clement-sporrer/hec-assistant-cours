// La tête du chat : une bulle marine qui sourit, son antenne finie par le point bleu du signe de Credo.
// Les couleurs suivent le thème de l'école (primaire, accent) ; elle ne bouge pas d'elle-même.
export function TeteChat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <path
        d="M38 16l6-8"
        stroke="var(--primary)"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="46" cy="7" r="5" fill="var(--accent)" />
      <rect x="6" y="15" width="52" height="45" rx="20" fill="var(--primary)" />
      <ellipse cx="23" cy="36" rx="3.6" ry="4.8" fill="var(--primary-foreground)" />
      <ellipse cx="41" cy="36" rx="3.6" ry="4.8" fill="var(--primary-foreground)" />
      <circle cx="14.5" cy="45" r="3.2" fill="var(--accent)" opacity="0.55" />
      <circle cx="49.5" cy="45" r="3.2" fill="var(--accent)" opacity="0.55" />
      <path
        d="M26.5 46.5q5.5 4.5 11 0"
        stroke="var(--primary-foreground)"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
