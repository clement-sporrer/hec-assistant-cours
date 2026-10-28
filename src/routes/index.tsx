/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { AlertCircle, Loader2, RotateCcw } from "lucide-react";
import { appelerAssistant } from "@/lib/assistant-n8n.functions";
import { differences, fichierEnBase64, nouvelId, preferencesInitiales, statutDe, texte, type Preferences, type SessionCible } from "@/lib/assistant";
import { PreferencesForm } from "@/components/assistant/PreferencesForm";
import { AucuneSolution, QuestionsManquantes, ResumeProfil, Scenarios } from "@/components/assistant/Results";
import { ChatPanel, type MessageChat } from "@/components/assistant/ChatPanel";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Assistant de choix de cours — M. Sc. en intelligence d'affaires" },
      { name: "description", content: "Déposez votre relevé, indiquez vos préférences et recevez jusqu'à trois scénarios de cours personnalisés." },
      { property: "og:title", content: "Assistant de choix de cours — M. Sc. en intelligence d'affaires" },
      { property: "og:description", content: "Jusqu'à trois scénarios de cours personnalisés à partir de votre relevé et de vos préférences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

type Echec = { titre: string; detail: string };

function Index() {
  const appeler = useServerFn(appelerAssistant);
  const [conversationId, setConversationId] = useState(nouvelId);
  const [fichier, setFichier] = useState<File | null>(null);
  const [session, setSession] = useState<SessionCible | null>(null);
  const [prefs, setPrefs] = useState<Preferences>(preferencesInitiales);
  const [prefsEnvoyees, setPrefsEnvoyees] = useState<Preferences | null>(null);
  const [brouillon, setBrouillon] = useState<Preferences | null>(null);
  const [corps, setCorps] = useState<any>(null); // dernière réponse utile
  const [profil, setProfil] = useState<any>(null);
  const [echec, setEchec] = useState<Echec | null>(null);
  const [chargement, setChargement] = useState(false);
  const [chatOccupe, setChatOccupe] = useState(false);
  const [messages, setMessages] = useState<MessageChat[]>([]);
  const [dernier, setDernier] = useState<{ payload: Record<string, unknown>; viaChat: boolean } | null>(null);

  async function envoyer(payload: Record<string, unknown>, opts: { viaChat?: boolean; prefsApres?: Preferences | undefined } = {}) {
    const viaChat = !!opts.viaChat;
    setDernier({ payload, viaChat });
    viaChat ? setChatOccupe(true) : setChargement(true);
    setEchec(null);
    try {
      const r = await appeler({ data: { payload: { conversation_id: conversationId, ...payload } } });
      if (r.etat !== "reponse") {
        const titres = { non_configure: "Service non configuré", injoignable: "Service injoignable", delai: "Délai dépassé", invalide: "Réponse invalide" };
        return signalerEchec({ titre: titres[r.etat], detail: r.message }, viaChat);
      }
      let b: any = null;
      try { b = r.corps ? JSON.parse(r.corps) : null; } catch { /* corps non JSON */ }
      if (Array.isArray(b)) b = b[0];
      const statut = statutDe(b);
      if (!b || !statut) {
        return signalerEchec({ titre: "Réponse inattendue", detail: r.http_status >= 400 ? `Le service a répondu avec une erreur (${r.http_status}).` : "La réponse du service n'a pas pu être lue." }, viaChat);
      }
      if (statut === "erreur") {
        return signalerEchec({ titre: "Une erreur est survenue", detail: texte(b.message ?? b.erreur) || "Le service n'a pas pu traiter la demande." }, viaChat);
      }
      if (b.profil_compris) setProfil(b.profil_compris);
      if (opts.prefsApres) { setPrefs(opts.prefsApres); setPrefsEnvoyees(opts.prefsApres); }
      if (b.preferences && typeof b.preferences === "object") {
        const fusion = { ...(opts.prefsApres ?? prefs), ...b.preferences } as Preferences;
        setPrefs(fusion); setPrefsEnvoyees(fusion);
      }
      setCorps(b);
      setBrouillon(null);
      const reponse = texte(b.reponse ?? b.message_assistant ?? b.message);
      if (viaChat) setMessages((m) => [...m, { role: "assistant", texte: reponse || (statut === "scenarios_disponibles" ? "Vos scénarios ont été mis à jour." : "Réponse reçue.") }]);
      else if (reponse) setMessages((m) => [...m, { role: "assistant", texte: reponse }]);
    } catch {
      signalerEchec({ titre: "Problème de connexion", detail: "Impossible de joindre le service. Vérifiez votre connexion internet." }, viaChat);
    } finally {
      setChargement(false); setChatOccupe(false);
    }
  }

  function signalerEchec(e: Echec, viaChat: boolean) {
    if (viaChat) setMessages((m) => [...m, { role: "erreur", texte: `${e.titre} : ${e.detail}` }]);
    else setEchec(e);
  }

  async function lancer() {
    if (!fichier || !session) return;
    setChargement(true);
    let b64: string;
    try { b64 = await fichierEnBase64(fichier); } catch { setChargement(false); return setEchec({ titre: "Fichier illisible", detail: "Le relevé n'a pas pu être lu. Essayez un autre fichier." }); }
    await envoyer({ session_cible: session, releve_base64: b64, releve_nom_fichier: fichier.name, preferences: prefs }, { prefsApres: prefs });
  }

  function modifier(nouvelles: Preferences) {
    const diff = differences(prefsEnvoyees ?? prefs, nouvelles);
    if (Object.keys(diff).length === 0) return setBrouillon(null);
    envoyer({ preferences_modifiees: diff }, { prefsApres: nouvelles });
  }

  function nouvelleRecherche() {
    setConversationId(nouvelId()); setFichier(null); setSession(null); setPrefs(preferencesInitiales()); setPrefsEnvoyees(null);
    setBrouillon(null); setCorps(null); setProfil(null); setEchec(null); setMessages([]); setDernier(null);
  }

  const chat = (m: string) => { setMessages((x) => [...x, { role: "etudiant", texte: m }]); envoyer({ message: m }, { viaChat: true }); };
  const statut = statutDe(corps);
  const occupe = chargement || chatOccupe;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/hec-logo.svg" alt="HEC Montréal" className="h-10 w-auto" />
            <div>
              <p className="font-semibold text-primary">Assistant de choix de cours</p>
              <p className="text-xs text-muted-foreground">M. Sc. en intelligence d'affaires · Prototype</p>
            </div>
          </div>
          {(corps || echec) && <button type="button" className="btn-secondary" onClick={nouvelleRecherche}><RotateCcw className="h-4 w-4" /> Nouvelle recherche</button>}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {!corps && (
          <div className="mx-auto max-w-3xl space-y-8">
            <div className="space-y-3">
              <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">Trouvez vos cours pour la prochaine session</h1>
              <p className="text-lg text-muted-foreground">Déposez votre relevé de notes et indiquez vos préférences : vous recevrez jusqu'à trois scénarios adaptés à votre cheminement, mémoire ou projet supervisé.</p>
            </div>
            {chargement ? <Attente /> : (
              <>
                {echec && <BanniereEchec echec={echec} onReessayer={dernier ? () => envoyer(dernier.payload) : undefined} />}
                <PreferencesForm mode="initial" fichier={fichier} setFichier={setFichier} session={session} setSession={setSession} prefs={prefs} setPrefs={setPrefs} onSubmit={lancer} chargement={chargement} />
              </>
            )}
          </div>
        )}

        {corps && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0 space-y-6">
              <h1 className="text-2xl font-bold tracking-tight text-primary">Vos scénarios</h1>
              {echec && <BanniereEchec echec={echec} onReessayer={dernier && !dernier.viaChat ? () => envoyer(dernier.payload, { prefsApres: brouillon ?? undefined }) : undefined} />}
              <ResumeProfil key={JSON.stringify(profil)} profil={profil} session={session} prefs={prefs} occupe={occupe}
                onModifierCriteres={() => setBrouillon(structuredClone(prefs))}
                onRetirerInteret={(i) => modifier({ ...prefs, interets: prefs.interets.filter((x) => x !== i) })}
                onCorriger={(c) => envoyer({ profil_corrections: c })} />
              {brouillon && !chargement && (
                <PreferencesForm mode="modification" fichier={null} setFichier={() => {}} session={session} setSession={() => {}} prefs={brouillon} setPrefs={setBrouillon} onSubmit={() => modifier(brouillon)} onCancel={() => setBrouillon(null)} chargement={chargement} />
              )}
              {chargement ? <Attente /> : (
                <>
                  {statut === "scenarios_disponibles" && <Scenarios corps={corps} />}
                  {statut === "informations_manquantes" && <QuestionsManquantes corps={corps} occupe={occupe} onRepondre={(id, valeur, q) => envoyer({ reponses: { [id]: valeur }, message: `${q} → ${valeur}` })} />}
                  {statut === "aucune_solution" && <AucuneSolution corps={corps} occupe={occupe} onAjuster={(p) => envoyer({ preferences_modifiees: p }, { prefsApres: { ...prefs, ...p } })} onMessage={chat} />}
                </>
              )}
            </div>
            <ChatPanel messages={messages} occupe={occupe} onEnvoyer={chat} />
          </div>
        )}
      </main>
    </div>
  );
}

function Attente() {
  return (
    <div role="status" className="surface flex flex-col items-center gap-4 px-6 py-16 text-center">
      <Loader2 className="h-10 w-10 animate-spin text-accent" aria-hidden />
      <p className="text-lg font-semibold text-primary">Analyse de votre dossier en cours…</p>
      <p className="max-w-md text-sm text-muted-foreground">Cela peut prendre jusqu'à une minute. Vos réponses sont conservées.</p>
    </div>
  );
}

function BanniereEchec({ echec, onReessayer }: { echec: Echec; onReessayer?: (() => void) | undefined }) {
  return (
    <div role="alert" className="flex flex-wrap items-start gap-3 rounded-xl border border-destructive/40 bg-warning-soft p-4">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
      <div className="flex-1">
        <p className="font-semibold">{echec.titre}</p>
        <p className="text-sm">{echec.detail} Aucun scénario n'a été calculé.</p>
      </div>
      {onReessayer && <button type="button" className="btn-secondary" onClick={onReessayer}>Réessayer</button>}
    </div>
  );
}
