import {
  createRootRoute,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/react";
import appCss from "../styles.css?url";

const POLICE =
  "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;600;700&display=swap";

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
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: POLICE },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: Document,
  component: Outlet,
  notFoundComponent: PageIntrouvable,
  errorComponent: PageErreur,
});

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        {/* Pages vues anonymes de Vercel Web Analytics : sans cookie, sans donnée du dossier. */}
        <Analytics />
        <Scripts />
      </body>
    </html>
  );
}
