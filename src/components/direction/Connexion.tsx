import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { connecterDirection } from "@/lib/fonctions/direction.functions";
import { ERREUR_RESEAU } from "@/lib/erreurs";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";

export function Connexion({ onConnecte }: { onConnecte: () => void }) {
  const connecter = useServerFn(connecterDirection);
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [estOccupe, setEstOccupe] = useState(false);

  async function soumettre() {
    setEstOccupe(true);
    setErreur(null);
    try {
      const resultat = await connecter({ data: { code } });
      if (resultat.estConnecte) onConnecte();
      else setErreur(resultat.message);
    } catch {
      setErreur(ERREUR_RESEAU);
    } finally {
      setEstOccupe(false);
    }
  }

  return (
    <form
      className="surface mx-auto max-w-md space-y-4 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        void soumettre();
      }}
    >
      <h1 className="flex items-center gap-2 text-xl font-semibold text-primary">
        Espace direction
      </h1>
      <p className="text-sm text-muted-foreground">
        Le code vous est transmis par l'équipe Credo de votre programme.
      </p>
      <label className="block text-sm">
        Code d'accès
        <input
          type="password"
          autoComplete="current-password"
          className="field mt-1"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
      </label>
      {erreur && <BanniereEchec echec={{ titre: "Connexion refusée", detail: erreur }} />}
      <button type="submit" className="btn-primary" disabled={estOccupe || code.length === 0}>
        Se connecter
      </button>
    </form>
  );
}
