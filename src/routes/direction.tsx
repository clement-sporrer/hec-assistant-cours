import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { porteeDirectionSchema } from "@/domain/direction/portee";
import { NOM_PRODUIT } from "@/data/marque/produit";
import { useServerFn } from "@tanstack/react-start";
import {
  deconnecterDirection,
  obtenirEspaceDirection,
  obtenirEtatDirection,
} from "@/lib/fonctions/direction.functions";
import { EnTete } from "@/components/assistant/EnTete";
import { PiedDePage } from "@/components/mise-en-page/PiedDePage";
import { BanniereEchec } from "@/components/assistant/etat/BanniereEchec";
import { Connexion } from "@/components/direction/Connexion";
import { EspaceDirection } from "@/components/direction/EspaceDirection";

export const Route = createFileRoute("/direction")({
  head: () => ({
    meta: [{ title: `${NOM_PRODUIT} : espace direction` }, { name: "robots", content: "noindex" }],
  }),
  validateSearch: porteeDirectionSchema,
  loader: async () => {
    const etat = await obtenirEtatDirection();
    const espace = etat.estConnecte ? await obtenirEspaceDirection() : null;
    return { etat, espace };
  },
  component: PageDirection,
});

function PageDirection() {
  const { etat, espace } = Route.useLoaderData();
  const portee = Route.useSearch();
  const naviguer = useNavigate({ from: Route.fullPath });
  const router = useRouter();
  const deconnecter = useServerFn(deconnecterDirection);
  const recharger = () => void router.invalidate();

  return (
    <div className="min-h-screen bg-background">
      <EnTete sousTitre="Espace direction" />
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
            portee={portee}
            onPortee={(changement) =>
              void naviguer({ search: (avant) => ({ ...avant, ...changement }), replace: true })
            }
            onDeconnecter={() => void deconnecter().then(recharger)}
          />
        )}
      </main>
      <PiedDePage />
    </div>
  );
}
