import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check } from "lucide-react";
import { noterScenarioGarde } from "@/lib/recommandation.functions";
import { ECOLE } from "@/data/ecole";

type Etat = "attente" | "envoi" | "note";

// Un clic anonyme : l'étudiant dit qu'il garde ce scénario. C'est la mesure d'adoption de l'outil.
// L'action de l'écran : elle reste fixée en bas pendant qu'on parcourt la semaine et les cours.
export function GarderScenario({
  programme,
  sessionCible,
  rang,
  lettre,
  resume,
}: {
  programme: string;
  sessionCible: string;
  rang: number;
  lettre: string;
  // « 3 cours · 9 crédits » : ce qu'on retient, redit à côté du bouton.
  resume: string;
}) {
  const noter = useServerFn(noterScenarioGarde);
  const [etat, setEtat] = useState<Etat>("attente");

  const garder = async () => {
    setEtat("envoi");
    try {
      await noter({ data: { programme, session_cible: sessionCible, rang } });
    } finally {
      // Que l'enregistrement réussisse ou non, l'étudiant n'a rien à refaire.
      setEtat("note");
    }
  };

  return (
    <div className="barre-action -mx-4 flex items-center justify-between gap-x-4 px-4 py-2.5 sm:mx-0 sm:rounded-xl sm:border sm:border-border sm:px-5 sm:py-3.5 md:bottom-4 print:hidden">
      {etat === "note" ? (
        <p
          role="status"
          className="entree flex items-start gap-2 text-sm font-semibold text-primary"
        >
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent-strong" aria-hidden />
          Horaire {lettre} retenu. Copiez la liste pour vous inscrire dans {ECOLE.portail}.
        </p>
      ) : (
        <>
          <p className="min-w-0 text-xs text-muted-foreground sm:text-sm">
            <span className="chiffres block text-sm font-semibold text-foreground">
              Horaire {lettre} · {resume}
            </span>
            Anonyme. Rien n'est réservé.
          </p>
          <button
            type="button"
            className="btn-primary shrink-0 px-5! sm:px-6!"
            disabled={etat === "envoi"}
            onClick={() => void garder()}
          >
            C'est mon choix
          </button>
        </>
      )}
    </div>
  );
}
