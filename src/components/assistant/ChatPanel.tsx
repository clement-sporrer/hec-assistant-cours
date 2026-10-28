import { useEffect, useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";

export interface MessageChat {
  role: "etudiant" | "assistant" | "erreur";
  texte: string;
}

const EXEMPLES = ["Finalement, je veux seulement deux cours.", "Évite aussi le vendredi après-midi."];

export function ChatPanel({ messages, occupe, onEnvoyer }: { messages: MessageChat[]; occupe: boolean; onEnvoyer: (m: string) => void }) {
  const [texte, setTexte] = useState("");
  const fin = useRef<HTMLDivElement>(null);
  useEffect(() => fin.current?.scrollIntoView({ block: "nearest" }), [messages, occupe]);
  const envoyer = (m: string) => {
    if (!m.trim() || occupe) return;
    onEnvoyer(m.trim());
    setTexte("");
  };
  return (
    <aside className="surface flex max-h-[80vh] flex-col lg:sticky lg:top-6" aria-label="Ajuster par conversation">
      <div className="border-b border-border p-4">
        <h2 className="font-semibold text-primary">Ajuster mes scénarios</h2>
        <p className="text-sm text-muted-foreground">Décrivez simplement ce que vous voulez changer.</p>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-2">
            {EXEMPLES.map((e) => (
              <button key={e} type="button" className="chip w-full justify-start text-left" disabled={occupe} onClick={() => envoyer(e)}>« {e} »</button>
            ))}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`max-w-[90%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${m.role === "etudiant" ? "ml-auto bg-primary text-primary-foreground" : m.role === "erreur" ? "bg-warning-soft text-warning-foreground" : "bg-muted"}`}>
            {m.texte}
          </div>
        ))}
        {occupe && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> L'assistant réfléchit…</p>}
        <div ref={fin} />
      </div>
      <form className="flex gap-2 border-t border-border p-3" onSubmit={(e) => { e.preventDefault(); envoyer(texte); }}>
        <label htmlFor="chat" className="sr-only">Votre message</label>
        <input id="chat" className="field" placeholder="Votre message…" value={texte} onChange={(e) => setTexte(e.target.value)} />
        <button className="btn-primary px-3! py-2!" aria-label="Envoyer" disabled={occupe || !texte.trim()}><Send className="h-4 w-4" /></button>
      </form>
    </aside>
  );
}
