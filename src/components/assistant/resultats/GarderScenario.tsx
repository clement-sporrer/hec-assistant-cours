import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, ThumbsUp } from "lucide-react";
import { noterScenarioGarde } from "@/lib/recommandation.functions";
import { ECOLE } from "@/data/ecole";

type Etat = "attente" | "envoi" | "note";

// Un clic anonyme : l'étudiant dit qu'il garde ce scénario. C'est la mesure d'adoption de l'outil.
export function GarderScenario({
  programme,
  sessionCible,
  rang,
  lettre,
}: {
  programme: string;
  sessionCible: string;
  rang: number;
  lettre: string;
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

  if (etat === "note")
    return (
      <p
        role="status"
        className="flex items-center gap-1.5 text-sm text-accent-strong print:hidden"
      >
        <Check className="h-4 w-4" aria-hidden /> Noté, merci. Confirmez vos groupes dans{" "}
        {ECOLE.portail}.
      </p>
    );
  return (
    <button
      type="button"
      className="btn-secondary print:hidden"
      disabled={etat === "envoi"}
      onClick={() => void garder()}
    >
      <ThumbsUp className="h-4 w-4" aria-hidden /> Je garde le scénario {lettre}
    </button>
  );
}
