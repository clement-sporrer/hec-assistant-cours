// Page renvoyée quand le serveur échoue avant que React puisse afficher sa propre page d'erreur.
export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <title>La page n'a pas pu s'afficher</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 15px/1.5 system-ui, sans-serif; background: #f6f8fb; color: #1b2a4a; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      main { max-width: 28rem; text-align: center; }
      h1 { font-size: 1.4rem; margin: 0 0 0.5rem; }
      p { color: #5b6880; margin: 0 0 1.5rem; }
      button { padding: 0.7rem 1.4rem; border-radius: 0.75rem; border: 0; background: #1f3a68; color: #fff; font: inherit; font-weight: 600; cursor: pointer; }
    </style>
  </head>
  <body>
    <main>
      <h1>La page n'a pas pu s'afficher</h1>
      <p>Une erreur est survenue de notre côté. Réessayez dans un instant.</p>
      <button onclick="location.reload()">Réessayer</button>
    </main>
  </body>
</html>`;
}
