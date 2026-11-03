import { createFileRoute, useRouter } from "@tanstack/react-router";
import { NOM_PRODUIT } from "@/data/produit";
import { useServerFn } from "@tanstack/react-start";
import {
  deconnecterDirection,
  obtenirEspaceDirection,
  obtenirEtatDirection,
} from "@/lib/direction.functions";
import { EnTete } from "@/components/assistant/EnTete";
import { PiedDePage } from "@/components/mise-en-page/PiedDePage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { Connexion } from "@/components/direction/Connexion";
import { EspaceDirection } from "@/components/direction/EspaceDirection";

export const Route = createFileRoute("/direction")({
  head: () => ({
    meta: [
      { title: `${NOM_PRODUIT} : espace direction de programme` },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async () => {
    const etat = await obtenirEtatDirection();
    const espace = etat.estConnecte ? await obtenirEspaceDirection() : null;
    return { etat, espace };
  },
  component: PageDirection,
});

function PageDirection() {
  const { etat, espace } = Route.useLoaderData();
  const router = useRouter();
  const deconnecter = useServerFn(deconnecterDirection);
  const recharger = () => void router.invalidate();

  return (
    <div className="min-h-screen bg-background">
      <EnTete sousTitre="Espace direction de programme" />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {!etat.configuration.estConfigure && (
          <BanniereEchec
            echec={{ titre: "Espace direction non configuré", detail: etat.configuration.raison }}
          />
        )}
        {etat.configuration.estConfigure && !etat.estConnecte && (
          <Connexion onConnecte={recharger} />
        )}
        {espace && !espace.estReussi && (
          <BanniereEchec echec={{ titre: "Règles indisponibles", detail: espace.message }} />
        )}
        {espace?.estReussi && (
          <EspaceDirection
            espace={espace.donnees}
            onDeconnecter={() => void deconnecter().then(recharger)}
          />
        )}
      </main>
      <PiedDePage />
    </div>
  );
}
