import { SqueletteResultats } from "@/components/mise-en-page/Squelette";

// Ce que l'outil fait vraiment pendant l'attente : jamais un « calcul » quand il ne fait que relire le dossier.
export function Attente({ message = "Calcul de vos horaires…" }: { message?: string }) {
  return <SqueletteResultats message={message} />;
}
