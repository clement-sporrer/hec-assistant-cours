import { AlertCircle } from "lucide-react";

export interface Echec {
  titre: string;
  detail: string;
}

export function BanniereEchec({
  echec,
  onReessayer,
}: {
  echec: Echec;
  onReessayer?: (() => void) | undefined;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-start gap-3 rounded-xl border border-destructive/40 bg-warning-soft p-4"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden />
      <div className="flex-1">
        <p className="font-semibold">{echec.titre}</p>
        <p className="text-sm">{echec.detail}</p>
      </div>
      {onReessayer && (
        <button type="button" className="btn-secondary" onClick={onReessayer}>
          Réessayer
        </button>
      )}
    </div>
  );
}
