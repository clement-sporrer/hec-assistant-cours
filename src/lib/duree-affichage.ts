// Met en forme une durée en secondes entières pour l'affichage : « 4 min 20 s », ou « 45 s » sous la minute.
export function formaterDuree(secondes: number): string {
  const total = Math.max(0, Math.round(secondes));
  const minutes = Math.floor(total / 60);
  const reste = total % 60;
  if (minutes === 0) return `${reste} s`;
  return `${minutes} min ${String(reste).padStart(2, "0")} s`;
}
