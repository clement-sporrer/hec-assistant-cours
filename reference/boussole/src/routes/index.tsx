import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { COMPLETED, getCourse, DAYS, PROGRAMS, SCENARIOS, fmtH, type Course, type Scenario } from "@/lib/data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Boussole — Assistant de choix de cours HEC Montréal" },
      { name: "description", content: "Prototype d'assistant qui propose des scénarios d'inscription personnalisés aux étudiants de HEC Montréal." },
      { property: "og:title", content: "Boussole — Assistant de choix de cours" },
      { property: "og:description", content: "Comparez des scénarios d'inscription adaptés à votre parcours et à vos préférences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: App,
});

type Step = 0 | 1 | 2 | 3 | 4;
const STEPS = ["Accueil", "Acquis", "Préférences", "Analyse", "Scénarios"];

const btn = "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-all disabled:opacity-40";
const btnPrimary = `${btn} bg-primary text-primary-foreground hover:opacity-90 shadow-soft`;
const btnGhost = `${btn} border border-border bg-card text-foreground hover:bg-muted`;
const colorBg = { s1: "bg-s1", s2: "bg-s2", s3: "bg-s3" } as const;
const colorText = { s1: "text-s1", s2: "text-s2", s3: "text-s3" } as const;
const colorBorder = { s1: "border-s1", s2: "border-s2", s3: "border-s3" } as const;

function App() {
  const [step, setStep] = useState<Step>(0);
  const [prefs, setPrefs] = useState("Je veux suivre 2 ou 3 cours. Je préfère les cours du soir et je voudrais cette session me concentrer davantage sur l'IA et l'analytique.");
  return (
    <div className="min-h-screen bg-grain">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <button onClick={() => setStep(0)} className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-primary font-display text-lg text-primary-foreground">B</span>
          <span className="font-display text-xl">Boussole</span>
          <span className="ml-2 hidden text-xs text-muted-foreground sm:inline">· HEC Montréal (prototype)</span>
        </button>
        {step > 0 && (
          <ol className="hidden items-center gap-1 md:flex">
            {STEPS.slice(1).map((s, i) => (
              <li key={s} className={`rounded-full px-3 py-1 text-xs font-medium ${step === i + 1 ? "bg-primary text-primary-foreground" : step > i + 1 ? "text-foreground" : "text-muted-foreground"}`}>
                {i + 1}. {s}
              </li>
            ))}
          </ol>
        )}
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-20">
        {step === 0 && <Welcome onStart={() => setStep(1)} />}
        {step === 1 && <Acquis onBack={() => setStep(0)} onNext={() => setStep(2)} />}
        {step === 2 && <Prefs value={prefs} setValue={setPrefs} onBack={() => setStep(1)} onNext={() => setStep(3)} />}
        {step === 3 && <Analysis onDone={() => setStep(4)} />}
        {step === 4 && <Results prefs={prefs} onRestart={() => setStep(2)} />}
      </main>
    </div>
  );
}

function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <section className="grid gap-12 pt-10 md:grid-cols-[1.2fr_1fr] md:pt-20">
      <div>
        <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-accent">Inscription — Hiver 2027</p>
        <h1 className="text-5xl leading-[1.05] md:text-6xl">Choisir vos cours,<br /><em className="text-s1">sans le casse-tête.</em></h1>
        <p className="mt-6 max-w-lg text-lg text-muted-foreground">
          Boussole croise votre relevé de notes, votre grille de cheminement, l'horaire de la prochaine session et vos envies pour vous proposer quelques scénarios clairs. Vous gardez toujours le dernier mot.
        </p>
        <div className="mt-8 flex gap-3">
          <button className={btnPrimary} onClick={onStart}>Commencer →</button>
          <span className="self-center text-sm text-muted-foreground">≈ 3 minutes</span>
        </div>
      </div>
      <div className="space-y-3">
        {[
          ["01", "Vos acquis", "Importez un relevé non officiel ou cochez vos cours."],
          ["02", "Vos préférences", "Décrivez en mots simples ce que vous voulez."],
          ["03", "L'analyse", "Grille, préalables, offre et horaires vérifiés."],
          ["04", "Vos scénarios", "2 à 3 options expliquées, faciles à comparer."],
        ].map(([n, t, d]) => (
          <div key={n} className="flex gap-4 rounded-2xl border bg-card p-5 shadow-soft">
            <span className="font-display text-2xl text-accent">{n}</span>
            <div><p className="font-semibold">{t}</p><p className="text-sm text-muted-foreground">{d}</p></div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border bg-card p-6 shadow-soft ${className}`}>{children}</div>;
}

function Acquis({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const [uploaded, setUploaded] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const imp = () => {
    setUploaded(true);
    setChecked(Object.fromEntries(COMPLETED.map((c) => [c.code, true])));
  };
  return (
    <section className="pt-6">
      <h2 className="text-4xl">Vos acquis académiques</h2>
      <p className="mt-2 text-muted-foreground">Ces informations déterminent la grille applicable et les cours auxquels vous êtes admissible.</p>
      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1.4fr]">
        <div className="space-y-6">
          <Card>
            <label className="text-sm font-semibold">Programme</label>
            <select className="mt-2 w-full rounded-lg border bg-background px-3 py-2.5 text-sm">{PROGRAMS.map((p) => <option key={p}>{p}</option>)}</select>
            <label className="mt-4 block text-sm font-semibold">Date d'admission</label>
            <select className="mt-2 w-full rounded-lg border bg-background px-3 py-2.5 text-sm" defaultValue="Automne 2024">
              {["Automne 2023", "Hiver 2024", "Automne 2024", "Hiver 2025", "Automne 2025"].map((d) => <option key={d}>{d}</option>)}
            </select>
            <p className="mt-3 text-xs text-muted-foreground">→ Grille de cheminement 2024-2025 applicable</p>
          </Card>
          <Card className={uploaded ? "border-success" : "border-dashed"}>
            {uploaded ? (
              <div>
                <p className="font-semibold text-success">✓ Relevé importé</p>
                <p className="mt-1 text-sm text-muted-foreground">releve_non_officiel.pdf · 8 cours détectés · 21 crédits réussis · Moyenne 3,52</p>
              </div>
            ) : (
              <div className="text-center">
                <p className="font-semibold">Relevé de notes non officiel</p>
                <p className="mt-1 text-sm text-muted-foreground">PDF depuis HEC en ligne (facultatif)</p>
                <button className={`${btnGhost} mt-4`} onClick={imp}>Simuler l'import</button>
              </div>
            )}
          </Card>
        </div>
        <Card>
          <div className="flex items-center justify-between">
            <p className="font-semibold">Cours suivis</p>
            <p className="text-xs text-muted-foreground">{Object.values(checked).filter(Boolean).length} sélectionnés</p>
          </div>
          <ul className="mt-4 divide-y">
            {COMPLETED.map((c) => (
              <li key={c.code} className="flex items-center gap-3 py-3">
                <input type="checkbox" className="h-4 w-4 accent-primary" checked={!!checked[c.code]} onChange={(e) => setChecked({ ...checked, [c.code]: e.target.checked })} />
                <div className="flex-1">
                  <p className="text-sm font-medium">{c.title}</p>
                  <p className="text-xs text-muted-foreground">{c.code}</p>
                </div>
                {checked[c.code] && (
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.done ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive"}`}>
                    {c.done ? `Réussi · ${c.grade}` : "Abandon"}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Nav onBack={onBack} onNext={onNext} disabled={!Object.values(checked).some(Boolean)} />
    </section>
  );
}

function Nav({ onBack, onNext, disabled, label = "Continuer →" }: { onBack: () => void; onNext: () => void; disabled?: boolean; label?: string }) {
  return (
    <div className="mt-8 flex justify-between">
      <button className={btnGhost} onClick={onBack}>← Retour</button>
      <button className={btnPrimary} onClick={onNext} disabled={disabled}>{label}</button>
    </div>
  );
}

const CHIPS = ["Cours du soir", "Pas le vendredi", "En ligne bienvenu", "IA", "Analytique", "Finance", "Max 3 cours", "Campus Côte-Sainte-Catherine"];

function Prefs({ value, setValue, onBack, onNext }: { value: string; setValue: (v: string) => void; onBack: () => void; onNext: () => void }) {
  return (
    <section className="mx-auto max-w-3xl pt-6">
      <h2 className="text-4xl">Qu'aimeriez-vous cette session?</h2>
      <p className="mt-2 text-muted-foreground">Écrivez librement : nombre de cours, horaires, lieu, intérêts…</p>
      <Card className="mt-8">
        <textarea value={value} onChange={(e) => setValue(e.target.value)} rows={5} className="w-full resize-none bg-transparent font-display text-xl leading-relaxed outline-none" />
        <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
          {CHIPS.map((c) => (
            <button key={c} onClick={() => setValue(`${value.trim()} ${c}.`)} className="rounded-full border px-3 py-1 text-xs hover:bg-muted">+ {c}</button>
          ))}
        </div>
      </Card>
      <Card className="mt-4 bg-muted">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Ce que Boussole a compris</p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {["2 à 3 cours", "Soirs (après 18h)", "Intérêt : IA", "Intérêt : Analytique"].map((t) => (
            <span key={t} className="rounded-full bg-card px-3 py-1 font-medium">{t}</span>
          ))}
        </div>
      </Card>
      <Nav onBack={onBack} onNext={onNext} disabled={!value.trim()} label="Lancer l'analyse →" />
    </section>
  );
}

const PIPE = [
  ["Lecture du relevé et des préférences", "8 cours, 21 crédits réussis"],
  ["Identification de la grille applicable", "B.A.A. — grille 2024-2025"],
  ["Analyse des exigences restantes", "1 obligatoire en retard · 9 cr. en concentration"],
  ["Identification des cours admissibles", "34 cours dont les préalables sont réussis"],
  ["Cours offerts à l'hiver 2027", "18 cours offerts"],
  ["Vérification des horaires", "11 compatibles avec vos soirs"],
  ["Correspondance avec vos intérêts", "6 cours liés à l'IA / analytique"],
  ["Construction des scénarios", "3 scénarios retenus"],
];

function Analysis({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (i >= PIPE.length) { const t = setTimeout(onDone, 700); return () => clearTimeout(t); }
    const t = setTimeout(() => setI(i + 1), 650);
    return () => clearTimeout(t);
  }, [i, onDone]);
  return (
    <section className="mx-auto max-w-2xl pt-10">
      <h2 className="text-4xl">Analyse de votre parcours…</h2>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-accent transition-all duration-500" style={{ width: `${(i / PIPE.length) * 100}%` }} />
      </div>
      <ol className="mt-8 space-y-2">
        {PIPE.map(([t, d], k) => (
          <li key={t} className={`flex items-center gap-4 rounded-xl border bg-card px-5 py-3.5 transition-all duration-500 ${k < i ? "opacity-100" : k === i ? "opacity-100 border-accent" : "opacity-35"}`}>
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${k < i ? "bg-success text-primary-foreground" : k === i ? "animate-pulse bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>{k < i ? "✓" : k + 1}</span>
            <div className="flex-1"><p className="text-sm font-semibold">{t}</p>{k < i && <p className="text-xs text-muted-foreground">{d}</p>}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Results({ onRestart }: { prefs: string; onRestart: () => void }) {
  const [view, setView] = useState<"cards" | "compare">("cards");
  const [active, setActive] = useState<Scenario>(SCENARIOS[0]!);
  const [detail, setDetail] = useState<Course | null>(null);
  return (
    <section className="pt-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl">Vos 3 scénarios</h2>
          <p className="mt-2 text-muted-foreground">Des pistes, pas des décisions. Explorez, comparez, puis inscrivez-vous sur HEC en ligne.</p>
        </div>
        <div className="flex rounded-full border bg-card p-1">
          {(["cards", "compare"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={`rounded-full px-4 py-1.5 text-sm font-medium ${view === v ? "bg-primary text-primary-foreground" : ""}`}>
              {v === "cards" ? "Scénarios" : "Comparer"}
            </button>
          ))}
        </div>
      </div>

      {view === "cards" ? (
        <>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {SCENARIOS.map((s) => {
              const credits = s.courses.reduce((a, c) => a + getCourse(c).credits, 0);
              const on = active.id === s.id;
              return (
                <button key={s.id} onClick={() => setActive(s)} className={`rounded-2xl border-2 bg-card p-5 text-left transition-all ${on ? `${colorBorder[s.color]} shadow-soft` : "border-transparent hover:border-border"}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold uppercase tracking-widest ${colorText[s.color]}`}>Scénario {s.id}</span>
                    <span className="text-xs text-muted-foreground">{s.courses.length} cours · {credits} cr.</span>
                  </div>
                  <p className="mt-2 font-display text-2xl">{s.name}</p>
                  <p className="text-sm text-muted-foreground">{s.tagline}</p>
                  <div className="mt-4 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className={`h-full ${colorBg[s.color]}`} style={{ width: `${s.scores.preferences}%` }} /></div>
                    <span className="text-sm font-semibold">{s.scores.preferences}%</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">correspondance avec vos préférences</p>
                </button>
              );
            })}
          </div>
          <ScenarioDetail s={active} onCourse={setDetail} />
        </>
      ) : (
        <Compare onCourse={setDetail} />
      )}

      <div className="mt-10 flex justify-between">
        <button className={btnGhost} onClick={onRestart}>← Modifier mes préférences</button>
      </div>
      {detail && <CourseModal c={detail} onClose={() => setDetail(null)} />}
    </section>
  );
}

function ScenarioDetail({ s, onCourse }: { s: Scenario; onCourse: (c: Course) => void }) {
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <Card>
        <p className="font-semibold">Cours proposés</p>
        <ul className="mt-4 space-y-3">
          {s.courses.map((code) => {
            const c = getCourse(code);
            return (
              <li key={code}>
                <button onClick={() => onCourse(c)} className="w-full rounded-xl border p-4 text-left transition hover:bg-muted">
                  <div className="flex justify-between gap-2">
                    <p className="font-semibold">{c.title}</p>
                    <span className="text-xs text-muted-foreground">{c.credits} cr.</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{c.code} · {DAYS[c.day]} {fmtH(c.start)}–{fmtH(c.end)} · {c.campus}</p>
                  <p className="mt-2 text-sm">{c.why}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{c.bloc}</span>
                    <span className="text-xs font-semibold text-accent">Pourquoi ce cours? →</span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-5 grid grid-cols-2 gap-4 border-t pt-4 text-sm">
          <div><p className="mb-1 font-semibold text-success">Points forts</p>{s.pros.map((p) => <p key={p} className="text-muted-foreground">+ {p}</p>)}</div>
          <div><p className="mb-1 font-semibold text-destructive">À considérer</p>{s.cons.map((p) => <p key={p} className="text-muted-foreground">– {p}</p>)}</div>
        </div>
      </Card>
      <Card>
        <p className="font-semibold">Horaire proposé</p>
        <Schedule s={s} onCourse={onCourse} />
        <p className="mt-3 text-xs text-success">✓ Aucun conflit d'horaire</p>
      </Card>
    </div>
  );
}

function Schedule({ s, onCourse }: { s: Scenario; onCourse: (c: Course) => void }) {
  const H0 = 8, H1 = 22, px = 26;
  return (
    <div className="mt-4 grid grid-cols-[36px_repeat(5,1fr)] gap-1 text-xs">
      <div />
      {DAYS.map((d) => <div key={d} className="text-center font-semibold text-muted-foreground">{d}</div>)}
      <div className="relative" style={{ height: (H1 - H0) * px }}>
        {Array.from({ length: (H1 - H0) / 2 + 1 }, (_, k) => (
          <span key={k} className="absolute -translate-y-1/2 text-[10px] text-muted-foreground" style={{ top: k * 2 * px }}>{H0 + k * 2}h</span>
        ))}
      </div>
      {DAYS.map((_, d) => (
        <div key={d} className="relative rounded-md bg-muted" style={{ height: (H1 - H0) * px }}>
          <div className="absolute inset-x-0 rounded-b-md bg-primary/5" style={{ top: (18 - H0) * px, bottom: 0 }} />
          {s.courses.map((code) => getCourse(code)).filter((c) => c.day === d).map((c) => (
            <button key={c.code} onClick={() => onCourse(c)} className={`absolute inset-x-0.5 overflow-hidden rounded-md p-1.5 text-left text-[11px] leading-tight text-primary-foreground ${colorBg[s.color]}`} style={{ top: (c.start - H0) * px, height: (c.end - c.start) * px }}>
              <p className="font-semibold">{c.title}</p>
              <p className="opacity-80">{fmtH(c.start)}</p>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

const REQS = [
  { label: "Tronc commun obligatoire", match: (c: Course) => c.bloc.startsWith("Tronc") },
  { label: "Concentration Analytique (cr.)", match: (c: Course) => c.bloc.startsWith("Concentration") },
  { label: "Cours au choix (cr.)", match: (c: Course) => c.bloc === "Cours au choix" },
];

function Compare({ onCourse }: { onCourse: (c: Course) => void }) {
  const rows: [string, (s: Scenario) => React.ReactNode][] = [
    ["Cours", (s) => <div className="space-y-1">{s.courses.map((c) => <button key={c} onClick={() => onCourse(getCourse(c))} className="block text-left text-sm underline-offset-2 hover:underline">{getCourse(c).title}</button>)}</div>],
    ["Crédits", (s) => `${s.courses.reduce((a, c) => a + getCourse(c).credits, 0)} cr.`],
    ...REQS.map((r) => [r.label, (s: Scenario) => { const n = s.courses.map((c) => getCourse(c)).filter(r.match).reduce((a, c) => a + c.credits, 0); return n ? <span className="font-semibold text-success">+{n}</span> : <span className="text-muted-foreground">—</span>; }] as [string, (s: Scenario) => React.ReactNode]),
    ["Jours de présence", (s) => [...new Set(s.courses.map((c) => DAYS[getCourse(c).day]))].join(", ")],
    ["Préférences", (s) => <Bar v={s.scores.preferences} c={s.color} />],
    ["Intérêts (IA / analytique)", (s) => <Bar v={s.scores.interets} c={s.color} />],
    ["Progression vers le diplôme", (s) => <Bar v={s.scores.progression} c={s.color} />],
    ["Charge de travail légère", (s) => <Bar v={s.scores.charge} c={s.color} />],
    ["À considérer", (s) => <span className="text-sm text-muted-foreground">{s.cons.join(" · ")}</span>],
  ];
  return (
    <Card className="mt-8 overflow-x-auto p-0">
      <table className="w-full min-w-[720px] text-left">
        <thead>
          <tr className="border-b">
            <th className="w-56 p-4" />
            {SCENARIOS.map((s) => (
              <th key={s.id} className="p-4 align-bottom">
                <span className={`text-xs font-bold uppercase tracking-widest ${colorText[s.color]}`}>Scénario {s.id}</span>
                <p className="font-display text-xl font-normal">{s.name}</p>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([l, f]) => (
            <tr key={l} className="border-b last:border-0">
              <td className="p-4 text-sm font-medium text-muted-foreground">{l}</td>
              {SCENARIOS.map((s) => <td key={s.id} className="p-4 text-sm align-top">{f(s)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function Bar({ v, c }: { v: number; c: Scenario["color"] }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted"><div className={`h-full ${colorBg[c]}`} style={{ width: `${v}%` }} /></div>
      <span className="text-xs font-semibold">{v}%</span>
    </div>
  );
}

function CourseModal({ c, onClose }: { c: Course; onClose: () => void }) {
  const done = new Set(COMPLETED.filter((x) => x.done).map((x) => x.code));
  const evening = c.start >= 18;
  const ai = c.tags.some((t) => t === "IA" || t === "Analytique");
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-4 sm:items-center" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-card p-7 shadow-soft" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground">{c.code} · {c.credits} crédits</p>
            <h3 className="mt-1 text-2xl">{c.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{c.prof} · {DAYS[c.day]} {fmtH(c.start)}–{fmtH(c.end)} · {c.campus}</p>
          </div>
          <button onClick={onClose} aria-label="Fermer" className="h-8 w-8 shrink-0 rounded-full hover:bg-muted">✕</button>
        </div>
        <div className="mt-5 rounded-xl bg-accent/10 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-accent">Pourquoi ce cours</p>
          <p className="mt-1 text-sm">{c.why}</p>
        </div>
        <ul className="mt-5 space-y-3 text-sm">
          <Check ok label="Exigence du programme" detail={`Compte dans « ${c.bloc} »`} />
          <Check ok={c.prereq.every((p) => done.has(p))} label="Préalables" detail={c.prereq.length ? c.prereq.map((p) => `${COMPLETED.find((x) => x.code === p)?.title} ✓`).join(", ") : "Aucun préalable requis"} />
          <Check ok label="Offert à l'hiver 2027" detail="Groupe A — places disponibles" />
          <Check ok={evening} label="Préférence d'horaire" detail={evening ? "Cours du soir, comme souhaité" : "Hors de vos plages préférées"} />
          <Check ok={ai} label="Intérêts" detail={ai ? "Lié à l'IA / l'analytique" : "Lien partiel avec vos intérêts"} />
        </ul>
        <p className="mt-6 text-xs text-muted-foreground">Données simulées à des fins de démonstration. Vérifiez le plan de cours officiel avant de vous inscrire.</p>
      </div>
    </div>
  );
}

function Check({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <li className="flex gap-3">
      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${ok ? "bg-success/15 text-success" : "bg-warning/25 text-foreground"}`}>{ok ? "✓" : "!"}</span>
      <div><p className="font-semibold">{label}</p><p className="text-muted-foreground">{detail}</p></div>
    </li>
  );
}
