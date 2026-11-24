import { useServerFn } from "@tanstack/react-start";
import type { Programme } from "@/domain/etudiant/profil";
import { noterProfilCree } from "@/lib/fonctions/recommandation.functions";

// Un profil n'est compté qu'une fois par appareil : la marque reste même si le dossier est effacé,
// pour ne pas compter deux fois la même personne qui recommence.
const CLE_COMPTE = "credo:profil-compte:v1";

const estDejaCompte = () => {
  try {
    return localStorage.getItem(CLE_COMPTE) !== null;
  } catch {
    // Stockage refusé (navigation privée) : on compte, au risque d'un doublon, plutôt que jamais.
    return false;
  }
};

const marquerCompte = () => {
  try {
    localStorage.setItem(CLE_COMPTE, new Date().toISOString().slice(0, 10));
  } catch {
    // Sans stockage, la marque ne tient pas : rien d'autre à faire.
  }
};

export function useCompteProfil() {
  const noter = useServerFn(noterProfilCree);
  return (programme: Programme) => {
    if (estDejaCompte()) return;
    void noter({ data: { programme } })
      .then(({ estNote }) => estNote && marquerCompte())
      // Un compte manqué ne doit jamais gêner l'étudiant : il sera retenté au prochain profil créé.
      .catch(() => undefined);
  };
}
