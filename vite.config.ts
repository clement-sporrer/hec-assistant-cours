import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const PORT_DEV = 8080;

// En-têtes de sécurité sur toutes les réponses. Pas de CSP pour l'instant : le rendu serveur injecte des scripts en ligne.
const EN_TETES_SECURITE = {
  "x-frame-options": "DENY",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};

export default defineConfig({
  server: { port: PORT_DEV },
  // Alias @/ lu depuis tsconfig.json.
  resolve: { tsconfigPaths: true },
  plugins: [
    tailwindcss(),
    tanstackStart({
      // Tout ce qui est sous src/server/ reste côté serveur : un import depuis le client casse le build.
      importProtection: { behavior: "error", client: { files: ["**/server/**"] } },
    }),
    // Preset détecté par Nitro : `vercel` sur Vercel, serveur Node autonome ailleurs (`node .output/server/index.mjs`).
    nitro({ routeRules: { "/**": { headers: EN_TETES_SECURITE } } }),
    // Le plugin React vient après tanstackStart, sinon la génération des routes échoue.
    viteReact(),
  ],
});
