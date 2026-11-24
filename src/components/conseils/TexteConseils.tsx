import type { SegmentConseils } from "@/domain/direction/conseils";
import { decouperConseils } from "@/lib/texte/conseils-texte";

function Segments({ segments }: { segments: SegmentConseils[] }) {
  return segments.map((s, i) => {
    if (s.genre === "cours")
      return (
        <span key={i} className="chiffres font-semibold text-primary">
          {s.texte}
        </span>
      );
    if (s.genre === "lien")
      return (
        <a
          key={i}
          href={s.url}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all font-semibold text-primary underline"
        >
          {s.texte}
        </a>
      );
    return <span key={i}>{s.texte}</span>;
  });
}

// Le texte de la direction mis en forme : paragraphes, listes de cours, liens. Même rendu côté direction (aperçu) et étudiant.
export function TexteConseils({ texte }: { texte: string }) {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-foreground">
      {decouperConseils(texte).map((bloc, i) =>
        bloc.genre === "paragraphe" ? (
          <p key={i}>
            <Segments segments={bloc.segments} />
          </p>
        ) : (
          <ul key={i} className="list-disc space-y-1 pl-5 marker:text-muted-foreground">
            {bloc.elements.map((element, j) => (
              <li key={j}>
                <Segments segments={element} />
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
