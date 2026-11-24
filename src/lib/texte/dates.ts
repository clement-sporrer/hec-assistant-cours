// Une date seule (« 2026-11-02 ») est lue à midi : à minuit UTC, elle tomberait la veille au Québec.
const DATE_SEULE = /^\d{4}-\d{2}-\d{2}$/;

// Date lisible en français canadien, ex. « 2 novembre 2026 ».
export const dateCourte = (iso: string) =>
  new Date(DATE_SEULE.test(iso) ? `${iso}T12:00:00` : iso).toLocaleDateString("fr-CA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
