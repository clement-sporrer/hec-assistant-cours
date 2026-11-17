// La forme de ce qui arrive, à la place d'une phrase « Calcul… » : l'œil sait déjà où lire.
// L'animation s'arrête quand le système demande moins de mouvement.
// Plus foncée que le fond de page : une barre de la couleur du fond ne se voit pas.
const BARRE = "rounded-md bg-border motion-safe:animate-pulse";

export function Squelette({ message, lignes = 4 }: { message: string; lignes?: number }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">{message}</span>
      <div className={`${BARRE} h-6 w-2/5`} />
      {Array.from({ length: lignes }, (_, i) => (
        <div key={i} className={`${BARRE} h-4`} style={{ width: `${90 - i * 12}%` }} />
      ))}
    </div>
  );
}

// Forme d'une page de résultats : trois onglets d'horaires puis une semaine. Le message dit ce que l'outil fait
// vraiment pendant l'attente : jamais un « calcul » quand il ne fait que relire le dossier.
export function SqueletteResultats({ message = "Calcul de vos horaires…" }: { message?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">{message}</span>
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${BARRE} h-16`} />
        ))}
      </div>
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className={`${BARRE} ${i % 3 === 0 ? "h-24" : "h-12"}`} />
        ))}
      </div>
      <p className="text-sm text-muted-foreground" aria-hidden>
        {message}
      </p>
    </div>
  );
}
