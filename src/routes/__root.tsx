import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useRouter,
  useRouterState,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/react";
import appCss from "../styles.css?url";
import { themeDeLaRecherche, variablesDuTheme } from "@/lib/affichage/theme";

// La police est servie par le site (public/fonts, déclarée dans styles.css) ; le fichier latin est préchargé.
const POLICE_LATINE = "/fonts/hanken-grotesk-latin.woff2";

function PageIntrouvable() {
  return (
    <main className="grid min-h-screen place-items-center bg-muted px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold text-primary">Page introuvable</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Cette adresse ne correspond à aucune page.
        </p>
        <Link to="/" className="btn-primary mt-6">
          Revenir à l'accueil
        </Link>
      </div>
    </main>
  );
}

function PageErreur({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="grid min-h-screen place-items-center bg-muted px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold text-primary">La page n'a pas pu s'afficher</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Une erreur est survenue de notre côté. Réessayez ; vos réponses ne sont pas perdues.
        </p>
        <button
          type="button"
          className="btn-primary mt-6"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Réessayer
        </button>
      </div>
    </main>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      {
        rel: "preload",
        href: POLICE_LATINE,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: Document,
  component: Outlet,
  notFoundComponent: PageIntrouvable,
  errorComponent: PageErreur,
});

function Document({ children }: { children: ReactNode }) {
  // Marque blanche : ?theme=bordeaux habille le site aux couleurs d'une autre école (src/data/marque/themes.ts).
  const theme = useRouterState({ select: (etat) => themeDeLaRecherche(etat.location.search) });
  return (
    <html lang="fr" style={variablesDuTheme(theme)}>
      <head>
        <HeadContent />
      </head>
      <body>
        {/* Contrat de direction (docs/marque/07-direction-f.md).
            THESIS : l'outil sert à choisir ses cours ; ne reste à l'écran que ce qui aide à le faire.
            OWN-WORLD : page blanche, marine pour agir et titrer, bleu pour les liens et les jauges, ambre pour le seul cours offert une fois l'an ; une police, Hanken Grotesk ; rayons de 8 px ; aucun aplat, aucun dégradé.
            STORY : l'étudiant voit où il en est, compose sa session, repère le cours à ne pas reporter.
            FIRST VIEWPORT : le relevé en première question ; puis une phrase d'état et une action.
            SIGNATURE : les quatre lieux sous le pouce. */}
        {children}
        {/* Pages vues anonymes de Vercel Web Analytics : sans cookie, sans donnée du dossier. */}
        <Analytics />
        <Scripts />
      </body>
    </html>
  );
}
