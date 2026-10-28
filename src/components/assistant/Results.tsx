/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { AlertTriangle, ChevronDown, Pencil, SlidersHorizontal, X } from "lucide-react";
import { cheminementLabel, jourLabel, liste, SESSIONS, texte, type Preferences, type SessionCible } from "@/lib/assistant";

const val = (o: any, ...keys: string[]) => {
  for (const k of keys) if (o?.[k] != null && o[k] !== "") return o[k];
  return undefined;
};

function Liste({ titre, items, ton }: { titre: string; items: unknown[]; ton: "plus" | "moins" | "neutre" }) {
  if (!items.length) return null;
  const c = ton === "plus" ? "text-accent-strong" : ton === "moins" ? "text-warning-foreground" : "text-primary";
  return (
    <div>
      <h4 className={`mb-1 text-sm font-semibold ${c}`}>{titre}</h4>
      <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((i, k) => <li key={k}>{texte(i)}</li>)}</ul>
    </div>
  );
}

function ObjetLisible({ data }: { data: unknown }) {
  if (data == null) return null;
  if (typeof data !== "object") return <p className="text-sm">{texte(data)}</p>;
  if (Array.isArray(data)) {
    if (data.every((d) => d && typeof d === "object" && !Array.isArray(d))) return <TableauGenerique lignes={data} />;
    return <ul className="list-disc space-y-1 pl-5 text-sm">{data.map((d, i) => <li key={i}>{texte(d)}</li>)}</ul>;
  }
  return (
    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
      {Object.entries(data as object).map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="font-medium text-muted-foreground">{k.replace(/_/g, " ")}</dt>
          <dd>{typeof v === "object" && v !== null ? <ObjetLisible data={v} /> : texte(v)}</dd>
        </div>
      ))}
    </dl>
  );
}

function TableauGenerique({ lignes }: { lignes: any[] }) {
  const cols = Array.from(new Set(lignes.flatMap((l) => Object.keys(l))));
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b border-border">{cols.map((c) => <th key={c} scope="col" className="px-3 py-2 font-semibold text-primary">{c.replace(/_/g, " ")}</th>)}</tr></thead>
        <tbody>{lignes.map((l, i) => <tr key={i} className="border-b border-border last:border-0">{cols.map((c) => <td key={c} className="px-3 py-2">{texte(l[c])}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function horaire(c: any) {
  const d = val(c, "heure_debut", "debut"), f = val(c, "heure_fin", "fin");
  if (d && f) return `${d} – ${f}`;
  return texte(val(c, "heures", "horaire", "plage_horaire")) || "—";
}

function Scenario({ s, index, simuleGlobal }: { s: any; index: number; simuleGlobal: boolean }) {
  const cours = liste(val(s, "cours", "cours_proposes"));
  const credits = val(s, "credits_proposes", "credits", "total_credits") ?? cours.reduce((a, c) => a + (Number(c?.credits) || 0), 0);
  const simule = simuleGlobal || !!val(s, "horaire_simule", "horaires_simules") || cours.some((c) => c?.horaire_simule);
  return (
    <article className="surface overflow-hidden" aria-labelledby={`sc-${index}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border bg-muted px-5 py-4">
        <h3 id={`sc-${index}`} className="text-lg font-semibold text-primary">{texte(val(s, "titre", "nom")) || `Scénario ${index + 1}`}</h3>
        <p className="text-sm text-muted-foreground">{val(s, "nombre_cours") ?? cours.length} cours · <strong className="text-foreground">{credits} crédits proposés</strong></p>
      </header>
      {simule && (
        <p className="flex items-center gap-2 bg-warning-soft px-5 py-2 text-sm text-warning-foreground">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden /> Horaires simulés : l'horaire officiel de cette session n'est pas encore publié.
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">Cours du scénario {index + 1}</caption>
          <thead>
            <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
              {["Code", "Titre", "Crédits", "Groupe", "Jour et heures", "Bloc du programme"].map((h) => <th key={h} scope="col" className="px-5 py-3 font-semibold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {cours.map((c, i) => (
              <tr key={i} className="border-b border-border last:border-0">
                <td className="px-5 py-3 font-mono font-medium text-primary">{texte(val(c, "code", "sigle"))}</td>
                <td className="px-5 py-3">{texte(val(c, "titre", "nom"))}</td>
                <td className="px-5 py-3">{texte(c?.credits)}</td>
                <td className="px-5 py-3">{texte(val(c, "groupe", "section")) || "—"}</td>
                <td className="whitespace-nowrap px-5 py-3">{jourLabel(val(c, "jour_iso", "jour"))} · {horaire(c)}{c?.horaire_simule && <span className="ml-1 text-warning-foreground">(simulé)</span>}</td>
                <td className="px-5 py-3">{texte(val(c, "bloc", "bloc_programme")) || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 px-5 py-4 sm:grid-cols-2">
        <Liste titre="Avantages" items={liste(s?.avantages)} ton="plus" />
        <Liste titre="Compromis" items={liste(s?.compromis)} ton="moins" />
      </div>
      {val(s, "explication", "explications") && <div className="border-t border-border px-5 py-4 text-sm"><ObjetLisible data={val(s, "explication", "explications")} /></div>}
    </article>
  );
}

function Etiquette({ children, onRetirer }: { children: React.ReactNode; onRetirer?: (() => void) | undefined }) {
  return (
    <span className="chip bg-accent-soft! border-accent! text-accent-strong!">
      {children}
      {onRetirer && <button type="button" aria-label={`Retirer ${String(children)}`} onClick={onRetirer} className="rounded-full hover:bg-background"><X className="h-3.5 w-3.5" /></button>}
    </span>
  );
}

interface ResumeProps {
  profil: any;
  session: SessionCible | null;
  prefs: Preferences;
  occupe: boolean;
  onModifierCriteres: () => void;
  onRetirerInteret: (i: string) => void;
  onCorriger: (c: Record<string, unknown>) => void;
}

export function ResumeProfil({ profil, session, prefs, occupe, onModifierCriteres, onRetirerInteret, onCorriger }: ResumeProps) {
  const [edition, setEdition] = useState(false);
  const chem = val(profil, "cheminement_id", "cheminement");
  const [cheminement, setCheminement] = useState<string>(chem === "THESIS" || chem === "PROJECT" ? chem : "");
  const [acquis, setAcquis] = useState(String(val(profil, "credits_acquis") ?? ""));
  const [enCours, setEnCours] = useState(String(val(profil, "credits_en_cours") ?? ""));
  const contraintes = prefs.aucune_restriction_horaire
    ? "Aucune restriction horaire"
    : prefs.plages_interdites.length
      ? prefs.plages_interdites.map((p) => `${jourLabel(p.jour_iso)} ${p.debut}–${p.fin}${p.imperatif ? "" : " (préférence)"}`).join(", ")
      : "Non précisées";

  return (
    <section className="surface p-5 sm:p-6" aria-labelledby="compris">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="compris" className="text-lg font-semibold text-primary">Voici ce que j'ai compris</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={() => setEdition((e) => !e)} aria-expanded={edition}><Pencil className="h-4 w-4" /> Corriger mon profil</button>
          <button type="button" className="btn-secondary" onClick={onModifierCriteres}><SlidersHorizontal className="h-4 w-4" /> Modifier mes critères</button>
        </div>
      </div>
      <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div><dt className="text-muted-foreground">Programme</dt><dd className="font-medium">{texte(val(profil, "programme")) || "M. Sc. en intelligence d'affaires"}</dd></div>
        <div><dt className="text-muted-foreground">Cheminement</dt><dd className="font-medium">{cheminementLabel(chem)}</dd></div>
        <div><dt className="text-muted-foreground">Crédits acquis</dt><dd className="font-medium">{texte(val(profil, "credits_acquis")) || "—"}{val(profil, "credits_requis") ? ` / ${val(profil, "credits_requis")}` : ""}</dd></div>
        <div><dt className="text-muted-foreground">Crédits en cours (non acquis)</dt><dd className="font-medium">{texte(val(profil, "credits_en_cours")) || "0"}</dd></div>
        <div><dt className="text-muted-foreground">Session et nombre de cours</dt><dd className="font-medium">{SESSIONS.find((s) => s.id === session)?.label ?? "—"} · {prefs.nombre_cours.valeur} cours{prefs.nombre_cours.imperatif ? "" : " (souhaité)"}</dd></div>
        <div><dt className="text-muted-foreground">Contraintes horaires</dt><dd className="font-medium">{contraintes}</dd></div>
      </dl>
      {(prefs.interets.length > 0 || prefs.langue || prefs.modalite) && (
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Préférences">
          {prefs.interets.map((i) => <Etiquette key={i} onRetirer={occupe ? undefined : () => onRetirerInteret(i)}>{i}</Etiquette>)}
          {prefs.langue && <Etiquette>{`Langue : ${prefs.langue.valeur}${prefs.langue.imperatif ? " (obligatoire)" : ""}`}</Etiquette>}
          {prefs.modalite && <Etiquette>{`Modalité : ${prefs.modalite.valeur}${prefs.modalite.imperatif ? " (obligatoire)" : ""}`}</Etiquette>}
        </div>
      )}
      {edition && (
        <form
          className="mt-5 grid gap-4 rounded-lg bg-muted p-4 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            const c: Record<string, unknown> = {};
            if (cheminement && cheminement !== chem) c["cheminement"] = cheminement;
            if (acquis !== String(val(profil, "credits_acquis") ?? "") && acquis !== "") c["credits_acquis"] = Number(acquis);
            if (enCours !== String(val(profil, "credits_en_cours") ?? "") && enCours !== "") c["credits_en_cours"] = Number(enCours);
            if (Object.keys(c).length) { onCorriger(c); setEdition(false); }
          }}
        >
          <label className="text-sm">Cheminement
            <select className="field mt-1" value={cheminement} onChange={(e) => setCheminement(e.target.value)}>
              <option value="">—</option><option value="THESIS">Mémoire</option><option value="PROJECT">Projet supervisé</option>
            </select>
          </label>
          <label className="text-sm">Crédits acquis<input type="number" min={0} className="field mt-1" value={acquis} onChange={(e) => setAcquis(e.target.value)} /></label>
          <label className="text-sm">Crédits en cours<input type="number" min={0} className="field mt-1" value={enCours} onChange={(e) => setEnCours(e.target.value)} /></label>
          <div className="flex gap-2 sm:col-span-3">
            <button type="submit" className="btn-primary py-2!" disabled={occupe}>Envoyer la correction</button>
            <button type="button" className="btn-secondary" onClick={() => setEdition(false)}>Annuler</button>
          </div>
        </form>
      )}
    </section>
  );
}

export function Scenarios({ corps }: { corps: any }) {
  const scenarios = liste(corps?.scenarios).slice(0, 3);
  const simule = !!val(corps, "horaires_simules", "horaire_simule");
  return (
    <div className="space-y-6">
      {scenarios.length === 0 && <p className="surface p-5 text-sm">Aucun scénario n'a été transmis.</p>}
      {scenarios.map((s, i) => <Scenario key={i} s={s} index={i} simuleGlobal={simule} />)}
      {corps?.tableau_comparatif && (
        <section className="surface p-5"><h3 className="mb-3 font-semibold text-primary">Comparaison des scénarios</h3><ObjetLisible data={corps.tableau_comparatif} /></section>
      )}
      {corps?.explications && (
        <section className="surface p-5"><h3 className="mb-3 font-semibold text-primary">Explications</h3><ObjetLisible data={corps.explications} /></section>
      )}
      {corps?.bilan && (
        <details className="surface group p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-primary">
            Bilan de votre cheminement <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="mt-4"><ObjetLisible data={corps.bilan} /></div>
        </details>
      )}
    </div>
  );
}

export function QuestionsManquantes({ corps, occupe, onRepondre }: { corps: any; occupe: boolean; onRepondre: (id: string, valeur: string, question: string) => void }) {
  const qs = liste(corps?.questions).length ? liste(corps.questions) : liste(corps?.informations_manquantes);
  const [libre, setLibre] = useState<Record<number, string>>({});
  return (
    <section className="surface space-y-5 border-accent! p-6" aria-labelledby="q-titre">
      <h2 id="q-titre" className="text-lg font-semibold text-primary">Une précision avant de continuer</h2>
      {corps?.message && <p className="text-sm">{texte(corps.message)}</p>}
      {qs.map((q, i) => {
        const id = String(val(q, "id", "champ", "code") ?? `question_${i + 1}`);
        const question = texte(typeof q === "string" ? q : val(q, "question", "texte", "libelle", "message"));
        const options = liste(q?.options);
        return (
          <div key={i} className="space-y-2">
            <p className="font-medium">{question}</p>
            {options.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {options.map((o, k) => {
                  const v = typeof o === "object" ? String(val(o, "valeur", "value", "id") ?? texte(o)) : String(o);
                  return <button key={k} type="button" className="chip px-4! py-2!" disabled={occupe} onClick={() => onRepondre(id, v, question)}>{typeof o === "object" ? texte(val(o, "libelle", "label") ?? v) : String(o)}</button>;
                })}
              </div>
            )}
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (libre[i]?.trim()) onRepondre(id, libre[i].trim(), question); }}>
              <input className="field" aria-label={`Réponse : ${question}`} placeholder={options.length ? "Ou écrivez votre réponse" : "Votre réponse"} value={libre[i] ?? ""} onChange={(e) => setLibre({ ...libre, [i]: e.target.value })} />
              <button className="btn-secondary" disabled={occupe || !libre[i]?.trim()}>Répondre</button>
            </form>
          </div>
        );
      })}
    </section>
  );
}

export function AucuneSolution({ corps, occupe, onAjuster, onMessage }: { corps: any; occupe: boolean; onAjuster: (p: Partial<Preferences>) => void; onMessage: (m: string) => void }) {
  const blocages = liste(val(corps, "blocages", "raisons"));
  const ajustements = liste(val(corps, "ajustements_proposes", "ajustements", "suggestions"));
  return (
    <section className="surface space-y-4 p-6">
      <h2 className="text-lg font-semibold text-primary">Aucun scénario ne respecte tous vos critères</h2>
      {corps?.message && <p className="text-sm">{texte(corps.message)}</p>}
      <Liste titre="Ce qui bloque" items={blocages} ton="moins" />
      {ajustements.length > 0 && (
        <div>
          <h4 className="mb-2 text-sm font-semibold text-primary">Ajustements proposés</h4>
          <div className="flex flex-wrap gap-2">
            {ajustements.map((a, i) => (
              <button key={i} type="button" className="btn-secondary" disabled={occupe}
                onClick={() => (a?.preferences_modifiees ? onAjuster(a.preferences_modifiees) : onMessage(texte(a)))}>
                {texte(typeof a === "object" ? val(a, "libelle", "texte", "description") : a)}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
