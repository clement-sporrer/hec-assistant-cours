import { defineConfig } from "vitest/config";

// Les tests portent sur le moteur, la lecture du relevé et le routage : pas de DOM simulé.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
