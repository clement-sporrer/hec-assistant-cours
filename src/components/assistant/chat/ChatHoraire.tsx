import { useEffect, useRef, useState } from "react";
import { ArrowUp, MessageCircle } from "lucide-react";
import { QUESTION_MAX, type CoursChat } from "@/domain/etudiant/chat";
import type { CoursPropose } from "@/domain/etudiant/recommandation";
import { FOURNISSEUR_CHAT, QUESTIONS_SUGGEREES } from "@/data/chat";
import { useChatHoraire } from "@/hooks/recherche/use-chat-horaire";
import { Feuille } from "@/components/mise-en-page/Feuille";

// Ce que le chat reçoit d'un cours : ce qui est à l'écran, rien du dossier.
const versCoursChat = (c: CoursPropose): CoursChat => ({
  code: c.code,
  titre: c.titre,
  categorie: c.categorie,
  groupe: c.groupe,
  langue: c.langue,
  lieu: c.lieu,
  seances: c.seances.map((s) => ({ jour_iso: s.jour_iso, debut: s.debut, fin: s.fin })),
  alerte_report: c.alerte_report,
});

function Echange({ session, cours }: { session: string; cours: CoursPropose[] }) {
  const chat = useChatHoraire(session, cours.map(versCoursChat));
  const [question, setQuestion] = useState("");
  const fin = useRef<HTMLDivElement>(null);
  const envoyer = (texte: string) => {
    setQuestion("");
    void chat.envoyer(texte);
  };

  // Le dernier message reste visible quand la réponse arrive.
  useEffect(() => {
    fin.current?.scrollIntoView({ block: "end" });
  }, [chat.messages.length, chat.estOccupe]);

  return (
    <div className="flex min-h-[18rem] flex-col gap-4">
      <div className="flex-1 space-y-3" aria-live="polite">
        {chat.messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Posez une question sur cet horaire ou sur le sujet de ses cours. Le choix des cours
              reste celui du moteur : le chat explique, il ne décide pas.
            </p>
            <ul className="flex flex-wrap gap-2">
              {QUESTIONS_SUGGEREES.map((suggestion) => (
                <li key={suggestion}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => envoyer(suggestion)}
                  >
                    {suggestion}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {chat.messages.map((message, i) => (
          <p
            key={i}
            className={
              message.role === "user"
                ? "entree ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-primary-foreground"
                : "entree mr-auto w-fit max-w-[92%] whitespace-pre-wrap rounded-2xl rounded-bl-md bg-muted px-3.5 py-2 text-sm leading-relaxed text-foreground"
            }
          >
            {message.contenu}
          </p>
        ))}
        {chat.estOccupe && (
          <p className="mr-auto w-fit rounded-2xl rounded-bl-md bg-muted px-3.5 py-2 text-sm text-muted-foreground motion-safe:animate-pulse">
            Réponse en cours…
          </p>
        )}
        {chat.erreur && (
          <p role="alert" className="text-sm text-destructive">
            {chat.erreur}
          </p>
        )}
        <div ref={fin} />
      </div>

      <form
        className="sticky bottom-0 space-y-2 bg-card pt-1"
        onSubmit={(e) => {
          e.preventDefault();
          envoyer(question);
        }}
      >
        <div className="flex items-end gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Votre question</span>
            <input
              className="field"
              value={question}
              maxLength={QUESTION_MAX}
              placeholder="Votre question"
              enterKeyHint="send"
              onChange={(e) => setQuestion(e.target.value)}
            />
          </label>
          <button
            type="submit"
            className="btn-primary h-11 w-11 shrink-0 rounded-full p-0!"
            disabled={question.trim() === "" || chat.estOccupe}
            aria-label="Envoyer la question"
          >
            <ArrowUp className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          Votre question et les cours de cet horaire sont envoyés à {FOURNISSEUR_CHAT}. Votre
          dossier ne l'est pas. La réponse peut se tromper : vérifiez dans le portail.
        </p>
      </form>
    </div>
  );
}

// Interroger l'horaire affiché : un bouton parmi les actions de l'horaire, l'échange dans une feuille.
// L'échange repart de zéro à chaque ouverture et à chaque changement d'horaire.
export function ChatHoraire({
  session,
  lettre,
  cours,
}: {
  session: string;
  lettre: string;
  cours: CoursPropose[];
}) {
  const [estOuvert, setEstOuvert] = useState(false);
  return (
    <>
      <button
        type="button"
        className="btn-secondary print:hidden"
        onClick={() => setEstOuvert(true)}
      >
        <MessageCircle className="h-4 w-4" aria-hidden /> Poser une question
      </button>
      <Feuille
        estOuverte={estOuvert}
        onFermer={() => setEstOuvert(false)}
        idTitre="chat-horaire-titre"
        libelleFermer="Fermer le chat"
        titre={`Une question sur l'horaire ${lettre}`}
      >
        {estOuvert && <Echange session={session} cours={cours} />}
      </Feuille>
    </>
  );
}
