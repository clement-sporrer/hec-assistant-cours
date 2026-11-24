import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { Regle, RegleSaisie } from "@/domain/direction/regles";
import {
  ajouterRegle,
  basculerRegle,
  basculerRegleOfficielle,
  supprimerRegle,
} from "@/lib/fonctions/direction.functions";
import { useActionDirection } from "@/hooks/direction/use-action-direction";

// Gère la liste des règles affichée : chaque action renvoie la liste à jour, enregistrée côté serveur.
export function useEspaceDirection(reglesInitiales: Regle[]) {
  const ajouter = useServerFn(ajouterRegle);
  const basculer = useServerFn(basculerRegle);
  const supprimer = useServerFn(supprimerRegle);
  const basculerOfficielle = useServerFn(basculerRegleOfficielle);
  const [regles, setRegles] = useState(reglesInitiales);
  const { erreur, estOccupe, executer } = useActionDirection();

  return {
    regles,
    erreur,
    estOccupe,
    ajouter: (saisie: RegleSaisie) => executer(() => ajouter({ data: saisie }), setRegles),
    basculer: (id: string) => executer(() => basculer({ data: { id } }), setRegles),
    supprimer: (id: string) => executer(() => supprimer({ data: { id } }), setRegles),
    basculerOfficielle: (regle: Pick<Regle, "programme" | "type" | "cours" | "requis">) =>
      executer(() => basculerOfficielle({ data: regle }), setRegles),
  };
}
