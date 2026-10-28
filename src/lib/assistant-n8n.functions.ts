import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type AppelResultat =
  | { etat: "reponse"; http_status: number; corps: string }
  | { etat: "non_configure" | "injoignable" | "delai" | "invalide"; message: string };

const MAX_CHARS = 20_000_000; // ~15 Mo de PDF encodé

export const appelerAssistant = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        payload: z
          .record(z.string(), z.unknown())
          .refine((p) => typeof p["conversation_id"] === "string" && (p["conversation_id"] as string).length <= 100, "conversation_id requis"),
      })
      .refine((d) => JSON.stringify(d).length < MAX_CHARS, "Fichier trop volumineux")
      .parse(d),
  )
  .handler(async ({ data }): Promise<AppelResultat> => {
    const url = process.env["N8N_WEBHOOK_URL"];
    if (!url) {
      return { etat: "non_configure", message: "Le service de recommandation n'est pas encore configuré." };
    }
    const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
    const nom = process.env["N8N_AUTH_HEADER_NAME"];
    const valeur = process.env["N8N_AUTH_HEADER_VALUE"];
    if (nom && valeur) headers[nom] = valeur;

    const ctrl = new AbortController();
    const minuterie = setTimeout(() => ctrl.abort(), 180_000);
    try {
      const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(data.payload), signal: ctrl.signal });
      const corps = await res.text();
      if (!res.ok) console.error(`n8n [${res.status}]: ${corps.slice(0, 500)}`);
      return { etat: "reponse", http_status: res.status, corps };
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") {
        return { etat: "delai", message: "Le service a mis trop de temps à répondre." };
      }
      console.error("n8n injoignable", e);
      return { etat: "injoignable", message: "Le service de recommandation est injoignable pour le moment." };
    } finally {
      clearTimeout(minuterie);
    }
  });
