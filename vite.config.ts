import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const PORT_DEV = 8080;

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
    // Serveur Node autonome : `node .output/server/index.mjs`. Le dépôt des règles a besoin d'un disque persistant.
    nitro({ preset: "node-server" }),
    // Le plugin React vient après tanstackStart, sinon la génération des routes échoue.
    viteReact(),
  ],
});
