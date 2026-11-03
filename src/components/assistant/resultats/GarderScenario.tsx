import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check } from "lucide-react";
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
      <p role="status" className="flex items-start gap-1.5 text-sm text-accent-strong print:hidden">
        <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> Noté. Copiez la liste pour vous
        inscrire dans {ECOLE.portail}.
      </p>
    );
  return (
    <div className="space-y-1 print:hidden">
      <button
        type="button"
        className="btn-primary"
        disabled={etat === "envoi"}
        onClick={() => void garder()}
      >
        C'est mon choix : l'horaire {lettre}
      </button>
      <p className="text-xs text-muted-foreground">
        Compté de façon anonyme, pour améliorer Credo. Rien n'est réservé.
      </p>
    </div>
  );
}
