/* eslint-disable @typescript-eslint/no-explicit-any */
export type SessionCible = "H2027" | "E2027" | "A2027";
export const SESSIONS: { id: SessionCible; label: string }[] = [
  { id: "H2027", label: "Hiver 2027" },
  { id: "E2027", label: "Été 2027" },
  { id: "A2027", label: "Automne 2027" },
];
export const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
export const THEMES = [
  "Analytique d'affaires",
  "Apprentissage automatique",
  "Science des données",
  "Visualisation",
  "Gouvernance des données",
  "Optimisation",
  "Marketing analytique",
  "Finance quantitative",
];

export interface Critere<T> {
  valeur: T;
  imperatif: boolean;
}
export interface Plage {
  jour_iso: number;
  debut: string;
  fin: string;
  imperatif: boolean;
}
export interface Preferences {
  nombre_cours: Critere<number>;
  disponibilites_renseignees: boolean;
  aucune_restriction_horaire: boolean;
  disponibilites: Plage[];
  plages_interdites: Plage[];
  interets: string[];
  langue: Critere<string> | null;
  modalite: Critere<string> | null;
  lieu: Critere<string> | null;
}

export const preferencesInitiales = (): Preferences => ({
  nombre_cours: { valeur: 3, imperatif: false },
  disponibilites_renseignees: false,
  aucune_restriction_horaire: false,
  disponibilites: [],
  plages_interdites: [],
  interets: [],
  langue: null,
  modalite: null,
  lieu: null,
});

export function differences(avant: Preferences, apres: Preferences): Partial<Preferences> {
  const out: Record<string, unknown> = {};
  (Object.keys(apres) as (keyof Preferences)[]).forEach((k) => {
    if (JSON.stringify(avant[k]) !== JSON.stringify(apres[k])) out[k] = apres[k];
  });
  return out as Partial<Preferences>;
}

export const nouvelId = () => crypto.randomUUID();

export const jourLabel = (j: unknown) =>
  typeof j === "number" && j >= 1 && j <= 7 ? JOURS[j - 1] : j == null ? "—" : String(j);

export const cheminementLabel = (c: unknown) =>
  c === "THESIS" ? "Mémoire" : c === "PROJECT" ? "Projet supervisé" : c == null ? "Non reconnu" : String(c);

export const liste = (x: unknown): any[] => (Array.isArray(x) ? x : x == null ? [] : [x]);

export function texte(x: unknown): string {
  if (x == null) return "";
  if (typeof x === "string") return x;
  if (typeof x === "number" || typeof x === "boolean") return String(x);
  if (typeof x === "object") {
    const o = x as any;
    return o.texte ?? o.message ?? o.libelle ?? o.description ?? o.question ?? JSON.stringify(x);
  }
  return String(x);
}

export function statutDe(body: any): string | undefined {
  return body?.statut ?? body?.status ?? body?.type;
}

export function fichierEnBase64(f: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1] ?? "");
    r.onerror = () => rej(r.error);
    r.readAsDataURL(f);
  });
}
