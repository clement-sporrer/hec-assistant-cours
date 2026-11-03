import { afterEach, describe, expect, it, vi } from "vitest";
import { clientSupabase } from "@/server/supabase/client.server";

const URL_TEST = "https://projet.supabase.co";
const CLE_TEST = "sb_secret_test";

describe("client Supabase : compter sans télécharger", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lit le total dans Content-Range", async () => {
    const appel = vi
      .fn()
      .mockResolvedValue(new Response("[]", { headers: { "content-range": "0-0/7" } }));
    vi.stubGlobal("fetch", appel);
    expect(await clientSupabase(URL_TEST, CLE_TEST).compter("table?select=id")).toBe(7);
    const [, options] = appel.mock.calls[0] as [string, RequestInit];
    expect(options.headers).toMatchObject({ apikey: CLE_TEST, Prefer: "count=exact" });
  });

  it("signale une réponse sans total au lieu de compter zéro", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("[]")));
    await expect(clientSupabase(URL_TEST, CLE_TEST).compter("table")).rejects.toThrow(
      "total absent",
    );
  });
});
