# One-pagers (9 nov. 2026)

Une page A4 par public. Le texte vit dans chaque fichier HTML, la mise en page dans `page.css`.

| Fichier                           | Pour qui                              | Ce qu'il doit obtenir                     |
| --------------------------------- | ------------------------------------- | ----------------------------------------- |
| `direction-de-programme.html`     | Direction de programme, registrariat  | Un pilote sur un programme et une session |
| `direction-des-technologies.html` | Direction des technologies de l'école | Une heure avec son équipe                 |
| `produit.html`                    | Jury, étudiants, base de l'affiche    | Un essai de l'outil                       |
| `investisseurs.html`              | Investisseurs                         | Comprendre le modèle et les risques       |

Chaque chiffre vient de `docs/pitch/impact-chiffres-2026-11-09.md`. Changer un chiffre : là d'abord, ici ensuite.

Produire les PDF (non versionnés) :

```sh
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for f in direction-de-programme direction-des-technologies produit investisseurs; do
  "$CHROME" --headless --no-pdf-header-footer --print-to-pdf="$PWD/$f.pdf" "file://$PWD/$f.html"
done
```
