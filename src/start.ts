import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";
import { construireCsp, creerNonce } from "./lib/securite/csp";
import { adresseDuClient, creerLimiteur } from "./lib/securite/limite-requetes";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

const limiteur = creerLimiteur();

// Frein aux rafales sur les fonctions serveur (recommandation, lecture du relevé, espace direction).
const limiteMiddleware = createMiddleware().server(async ({ next, request, handlerType }) => {
  if (handlerType !== "serverFn") return next();
  const verdict = limiteur.autoriser(adresseDuClient(request.headers), Date.now());
  if (verdict.estAutorise) return next();
  return new Response("Trop de requêtes. Réessayez dans un instant.", {
    status: 429,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "retry-after": String(verdict.attenteS),
    },
  });
});

// Un nonce par page : le routeur le pose sur ses scripts en ligne (src/router.tsx), l'en-tête l'annonce.
// Pas en développement : le rechargement à chaud de Vite a besoin de scripts en ligne et d'eval.
const cspMiddleware = createMiddleware().server(async ({ next, handlerType }) => {
  if (import.meta.env.DEV || handlerType !== "router") return next();
  const nonce = creerNonce();
  const resultat = await next({ context: { nonce } });
  resultat.response.headers.set("content-security-policy", construireCsp(nonce));
  return resultat;
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

export const startInstance = createStart(() => ({
  requestMiddleware: [errorMiddleware, limiteMiddleware, csrfMiddleware, cspMiddleware],
}));
