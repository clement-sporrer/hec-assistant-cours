import { useConseilsProgramme } from "@/hooks/recherche/use-conseils-programme";
import { CarteConseils } from "@/components/conseils/CarteConseils";

// Recommandations de la direction du programme de l'étudiant ; rien n'est affiché tant qu'elle n'en a pas écrit.
export function ConseilsDirection({ programme }: { programme: string }) {
  const conseils = useConseilsProgramme(programme);
  if (!conseils) return null;
  return (
    <CarteConseils
      titre={conseils.titre}
      texte={conseils.texte}
      misAJourLe={conseils.mis_a_jour_le}
    />
  );
}
