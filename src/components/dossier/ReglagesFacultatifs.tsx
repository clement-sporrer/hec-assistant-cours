import { aUnCheminement, SAISONS_ENTREE } from "@/domain/etudiant/profil";
import type { Brouillon } from "@/lib/fichiers/brouillon";
import { Champ } from "@/components/assistant/etapes/Champ";
import { Interrupteur } from "@/components/assistant/champs/Interrupteur";
import { Segmente } from "@/components/assistant/champs/Segmente";

const OPTIONS_ENTREE = SAISONS_ENTREE.map((s) => ({
  valeur: s,
  libelle: s === "automne" ? "À l'automne" : "À l'hiver",
}));

// Réglages qui n'existent qu'à la M. Sc. IA et qu'on peut laisser vides : hors de la bienvenue, dans « Mon dossier ».
export function ReglagesFacultatifs({
  brouillon,
  set,
}: {
  brouillon: Brouillon;
  set: (b: Partial<Brouillon>) => void;
}) {
  if (!aUnCheminement(brouillon.programme)) return null;
  return (
    <div className="space-y-6">
      <Champ
        titre="Saison d'entrée"
        aide="Facultatif. Affiche l'ordre de cours conseillé par le programme."
      >
        <Segmente
          label="Saison d'entrée"
          options={OPTIONS_ENTREE}
          valeur={brouillon.saison_entree}
          onChange={(saison_entree) => set({ saison_entree })}
        />
      </Champ>
      <Interrupteur
        libelle="Ma lettre d'admission exige le cours 20712"
        aide="Créer et exploiter des bases de données. Il passera alors en premier."
        valeur={brouillon.est_preparation_exigee}
        onChange={(est_preparation_exigee) => set({ est_preparation_exigee })}
      />
    </div>
  );
}
