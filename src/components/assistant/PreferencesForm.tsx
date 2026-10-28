import { useRef, useState } from "react";
import { FileText, Plus, Trash2, Upload, X } from "lucide-react";
import { JOURS, SESSIONS, THEMES, type Critere, type Preferences, type SessionCible } from "@/lib/assistant";

function ChoixImperatif({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={`Importance : ${label}`} className="inline-flex rounded-full border border-border p-0.5 text-xs">
      {[
        { v: true, t: "Obligatoire" },
        { v: false, t: "Je préfère" },
      ].map((o) => (
        <button
          key={o.t}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          className={`rounded-full px-3 py-1 font-medium transition-colors ${value === o.v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          {o.t}
        </button>
      ))}
    </div>
  );
}

function Section({ titre, aide, children }: { titre: string; aide?: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3 border-t border-border pt-6 first:border-0 first:pt-0">
      <legend className="sr-only">{titre}</legend>
      <div>
        <h3 className="text-base font-semibold text-primary">{titre}</h3>
        {aide && <p className="text-sm text-muted-foreground">{aide}</p>}
      </div>
      {children}
    </fieldset>
  );
}

function CritereOptionnel({
  label, options, value, onChange,
}: { label: string; options: string[]; value: Critere<string> | null; onChange: (v: Critere<string> | null) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="w-24 text-sm font-medium">{label}</label>
      <select
        className="field max-w-48"
        aria-label={label}
        value={value?.valeur ?? ""}
        onChange={(e) => onChange(e.target.value ? { valeur: e.target.value, imperatif: value?.imperatif ?? false } : null)}
      >
        <option value="">Indifférent</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      {value && <ChoixImperatif label={label} value={value.imperatif} onChange={(imp) => onChange({ ...value, imperatif: imp })} />}
    </div>
  );
}

interface Props {
  mode: "initial" | "modification";
  fichier: File | null;
  setFichier: (f: File | null) => void;
  session: SessionCible | null;
  setSession: (s: SessionCible) => void;
  prefs: Preferences;
  setPrefs: (p: Preferences) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  chargement: boolean;
}

export function PreferencesForm({ mode, fichier, setFichier, session, setSession, prefs, setPrefs, onSubmit, onCancel, chargement }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [survol, setSurvol] = useState(false);
  const [erreurFichier, setErreurFichier] = useState<string | null>(null);
  const [interetLibre, setInteretLibre] = useState("");
  const [tente, setTente] = useState(false);
  const set = (p: Partial<Preferences>) => setPrefs({ ...prefs, ...p });

  const choisir = (f: File | undefined) => {
    if (!f) return;
    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setErreurFichier("Veuillez déposer un fichier PDF.");
      return;
    }
    if (f.size > 12 * 1024 * 1024) {
      setErreurFichier("Le fichier dépasse 12 Mo.");
      return;
    }
    setErreurFichier(null);
    setFichier(f);
  };

  const modeHoraire = prefs.aucune_restriction_horaire ? "aucune" : prefs.disponibilites_renseignees ? "plages" : null;
  const toggleInteret = (t: string) =>
    set({ interets: prefs.interets.includes(t) ? prefs.interets.filter((i) => i !== t) : [...prefs.interets, t] });
  const ajouterLibre = () => {
    const v = interetLibre.trim();
    if (v && !prefs.interets.includes(v)) set({ interets: [...prefs.interets, v] });
    setInteretLibre("");
  };
  const majPlage = (i: number, p: Partial<Preferences["plages_interdites"][number]>) =>
    set({ plages_interdites: prefs.plages_interdites.map((x, j) => (j === i ? { ...x, ...p } : x)) });

  const manque = [mode === "initial" && !fichier && "votre relevé de notes", !session && "la session visée"].filter(Boolean) as string[];

  return (
    <form
      className="surface space-y-6 p-6 sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        setTente(true);
        if (manque.length === 0) onSubmit();
      }}
    >
      {mode === "initial" && (
        <Section titre="Votre relevé de notes" aide="Format PDF, tel que téléchargé depuis votre dossier étudiant.">
          <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="sr-only" id="releve" onChange={(e) => { choisir(e.target.files?.[0]); e.target.value = ""; }} />
          {fichier ? (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-accent bg-accent-soft p-4">
              <FileText className="h-6 w-6 text-accent-strong" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{fichier.name}</p>
                <p className="text-xs text-muted-foreground">{(fichier.size / 1024).toFixed(0)} Ko</p>
              </div>
              <button type="button" className="btn-secondary" onClick={() => inputRef.current?.click()}>Remplacer</button>
            </div>
          ) : (
            <label
              htmlFor="releve"
              onDragOver={(e) => { e.preventDefault(); setSurvol(true); }}
              onDragLeave={() => setSurvol(false)}
              onDrop={(e) => { e.preventDefault(); setSurvol(false); choisir(e.dataTransfer.files?.[0]); }}
              className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-8 text-center transition-colors ${survol ? "border-accent bg-accent-soft" : "border-input hover:border-accent"}`}
            >
              <Upload className="h-7 w-7 text-accent" aria-hidden />
              <span className="font-medium">Glissez votre relevé ici</span>
              <span className="text-sm text-muted-foreground">ou <span className="text-accent-strong underline">choisissez un fichier</span></span>
            </label>
          )}
          {erreurFichier && <p role="alert" className="text-sm text-destructive">{erreurFichier}</p>}
        </Section>
      )}

      <Section titre="Session visée">
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Session visée">
          {SESSIONS.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={session === s.id} aria-pressed={session === s.id} onClick={() => setSession(s.id)} className="chip px-4! py-2! text-sm!" disabled={mode === "modification"}>
              {s.label}
            </button>
          ))}
        </div>
      </Section>

      <Section titre="Nombre de cours souhaité">
        <div className="flex flex-wrap items-center gap-4">
          <div className="inline-flex items-center rounded-lg border border-input">
            <button type="button" aria-label="Un cours de moins" className="px-3 py-2 text-lg disabled:opacity-40" disabled={prefs.nombre_cours.valeur <= 1} onClick={() => set({ nombre_cours: { ...prefs.nombre_cours, valeur: prefs.nombre_cours.valeur - 1 } })}>−</button>
            <span className="w-10 text-center text-lg font-semibold" aria-live="polite">{prefs.nombre_cours.valeur}</span>
            <button type="button" aria-label="Un cours de plus" className="px-3 py-2 text-lg disabled:opacity-40" disabled={prefs.nombre_cours.valeur >= 6} onClick={() => set({ nombre_cours: { ...prefs.nombre_cours, valeur: prefs.nombre_cours.valeur + 1 } })}>+</button>
          </div>
          <ChoixImperatif label="nombre de cours" value={prefs.nombre_cours.imperatif} onChange={(v) => set({ nombre_cours: { ...prefs.nombre_cours, imperatif: v } })} />
        </div>
      </Section>

      <Section titre="Vos disponibilités" aide="Indiquez les moments où vous ne pouvez pas suivre de cours.">
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Contraintes horaires">
          <button type="button" role="radio" aria-checked={modeHoraire === "plages"} aria-pressed={modeHoraire === "plages"} className="chip px-4! py-2! text-sm!"
            onClick={() => set({ disponibilites_renseignees: true, aucune_restriction_horaire: false, plages_interdites: prefs.plages_interdites.length ? prefs.plages_interdites : [{ jour_iso: 5, debut: "13:00", fin: "18:00", imperatif: true }] })}>
            J'ai des indisponibilités
          </button>
          <button type="button" role="radio" aria-checked={modeHoraire === "aucune"} aria-pressed={modeHoraire === "aucune"} className="chip px-4! py-2! text-sm!"
            onClick={() => set({ disponibilites_renseignees: true, aucune_restriction_horaire: true, plages_interdites: [], disponibilites: [] })}>
            Aucune restriction horaire
          </button>
        </div>
        {modeHoraire === null && <p className="text-sm text-muted-foreground">Sans réponse, l'assistant pourra vous poser la question.</p>}
        {modeHoraire === "plages" && (
          <div className="space-y-2">
            {prefs.plages_interdites.map((p, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg bg-muted p-3">
                <select aria-label="Jour" className="field w-auto" value={p.jour_iso} onChange={(e) => majPlage(i, { jour_iso: Number(e.target.value) })}>
                  {JOURS.map((j, k) => <option key={j} value={k + 1}>{j}</option>)}
                </select>
                <span className="text-sm">de</span>
                <input aria-label="Heure de début" type="time" className="field w-auto" value={p.debut} onChange={(e) => majPlage(i, { debut: e.target.value })} />
                <span className="text-sm">à</span>
                <input aria-label="Heure de fin" type="time" className="field w-auto" value={p.fin} onChange={(e) => majPlage(i, { fin: e.target.value })} />
                <ChoixImperatif label="indisponibilité" value={p.imperatif} onChange={(v) => majPlage(i, { imperatif: v })} />
                <button type="button" aria-label="Retirer cette plage" className="ml-auto rounded p-2 text-muted-foreground hover:text-destructive" onClick={() => set({ plages_interdites: prefs.plages_interdites.filter((_, j) => j !== i) })}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <button type="button" className="btn-secondary" onClick={() => set({ plages_interdites: [...prefs.plages_interdites, { jour_iso: 1, debut: "18:00", fin: "22:00", imperatif: true }] })}>
              <Plus className="h-4 w-4" /> Ajouter une plage
            </button>
          </div>
        )}
      </Section>

      <Section titre="Vos intérêts" aide="Facultatif.">
        <div className="flex flex-wrap gap-2">
          {[...THEMES, ...prefs.interets.filter((i) => !THEMES.includes(i))].map((t) => (
            <button key={t} type="button" aria-pressed={prefs.interets.includes(t)} className="chip" onClick={() => toggleInteret(t)}>{t}</button>
          ))}
        </div>
        <div className="flex gap-2">
          <input className="field" placeholder="Autre intérêt (ex. : santé, développement durable)" aria-label="Autre intérêt" value={interetLibre} onChange={(e) => setInteretLibre(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); ajouterLibre(); } }} />
          <button type="button" className="btn-secondary" onClick={ajouterLibre} disabled={!interetLibre.trim()}>Ajouter</button>
        </div>
      </Section>

      <Section titre="Langue et modalité" aide="Facultatif.">
        <CritereOptionnel label="Langue" options={["Français", "Anglais"]} value={prefs.langue} onChange={(v) => set({ langue: v })} />
        <CritereOptionnel label="Modalité" options={["Présentiel", "En ligne", "Hybride"]} value={prefs.modalite} onChange={(v) => set({ modalite: v })} />
      </Section>

      {tente && manque.length > 0 && <p role="alert" className="text-sm text-destructive">Il manque {manque.join(" et ")}.</p>}
      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
        <button type="submit" className="btn-primary" disabled={chargement}>
          {mode === "initial" ? "Trouver mes scénarios" : "Mettre à jour mes scénarios"}
        </button>
        {onCancel && <button type="button" className="btn-secondary" onClick={onCancel}><X className="h-4 w-4" /> Annuler</button>}
      </div>
    </form>
  );
}
