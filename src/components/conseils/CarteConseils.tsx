import { dateCourte } from "@/lib/texte/dates";
import { TexteConseils } from "@/components/conseils/TexteConseils";

// La zone que voit l'étudiant, et l'aperçu de la direction : un titre, la date, le texte.
export function CarteConseils({
  titre,
  texte,
  misAJourLe,
}: {
  titre: string;
  texte: string;
  // Absent dans l'aperçu : rien n'est encore enregistré.
  misAJourLe?: string;
}) {
  return (
    <section className="surface space-y-4 p-5" aria-label={titre}>
      <header>
        <h2 className="font-semibold text-primary">{titre}</h2>
        {misAJourLe && (
          <p className="text-xs text-muted-foreground">Mis à jour le {dateCourte(misAJourLe)}</p>
        )}
      </header>
      <TexteConseils texte={texte} />
    </section>
  );
}
