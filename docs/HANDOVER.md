# Passation (mise à jour le 2 nov. 2026)

Où en est le projet et ce qui reste à faire. Le fonctionnement détaillé et les décisions verrouillées sont dans le README.

## État

- **Production** : https://credo-assistant.vercel.app, déployée par Vercel depuis `main` (constaté le 10 nov. 2026). Règles, traces anonymes, échecs de connexion et horaires importés dans Supabase (région Canada).
- **Interface étudiant** (`/`) :
  - tous les programmes publiés par HEC (153), choisis par recherche, avec leur parcours ; les trois programmes IA restent servis par le classeur ;
  - dossier gardé sur l'appareil (programme, année d'admission, cours faits), exportable dans un fichier ;
  - page « Où j'en suis » : crédits du programme, blocs, obligatoires rares, cours qui débloquent la suite, obligatoires restants, et plan jusqu'à la fin des cours avec le prix d'un report ;
  - préparation d'une session en 2 étapes (session et semaine, envies), relevé PDF ou cases à cocher ;
  - bouton « Je garde ce scénario », compté de façon anonyme dans le tableau de bord et le rapport de session ;
  - jusqu'à 3 scénarios sans conflit, chaque cours avec sa raison, progression par bloc de crédits ;
  - ajustements depuis les résultats (garder, écarter, nombre de cours) ;
  - un horaire impossible nomme la contrainte qui bloque et les cours en cause.
- **Interface direction** (`/direction`) :
  - règles du programme, dont « l'un de ces cours » et les préalables publiés par HEC à valider un par un ;
  - tableau de bord anonyme (12 mois) ;
  - rapport de session à transmettre : demande par cours face aux places publiées, règles et blocages (pourquoi : `docs/recherche-client-universite-2026-11-02.md`) ;
  - import CSV des horaires d'une session.
- **Données** : extraction complète 2026-2027 de HEC en ligne et de hec.ca, reliée dans `data/clean/referentiel-hec.json` (méthode : README, « Collecte des données officielles »). Le moteur n'en lit que la part des programmes IA (`data/clean/officiel-ia.json`).
- **Vérifié** : 146 tests, lint, typecheck et build ; parcours étudiant et direction testés dans le navigateur.

## À faire par la direction (dans `/direction`)

- Ajouter les préalables officiels encore absents : 80648 exige 60600 ou 60629 ; 66202 et 66248 ont un concomitant.
- Trancher les préalables ambigus de 70630 (« 60600, 60603, 60629 » : tous ou l'un d'eux ?).
- Valider les thèmes d'intérêt attribués par l'équipe (`src/data/etiquettes.ts`).

## Prochaines étapes, dans l'ordre

Plan d'extension à toute l'université, décisions et phases : `docs/plan-universite-2026-11-02.md`. Il remplace l'ordre ci-dessous à partir de l'étape 2.

1. **Expérience et clarté de chaque page**, avant d'élargir : relire chaque écran du point de vue d'un étudiant et de la direction.
2. **Étendre à d'autres programmes** : le référentiel relie déjà 153 programmes à leurs cours et groupes. Il faut généraliser la vue par programme (aujourd'hui codée en dur pour le D.E.S.S. et le microprogramme dans `src/data/programmes.ts`) à partir de `programmes-hec.json`.
3. **Export agenda `.ics`** : les dates réelles de chaque séance sont maintenant connues.
4. **Places et liste d'attente** : collectées, pas encore utilisées (signaler un groupe complet).
5. **Sécurité** : limite de débit par IP sur la recherche (pare-feu Vercel), CSP.
6. **Chat explicatif** (P2) : le LLM reformule les résultats du moteur, ne décide rien, ne reçoit aucune donnée de relevé.

## À savoir

- La collecte est une photo du 2 nov. 2026 : places et enseignants changent. La relancer à chaque publication d'horaire (README, « Méthode »).
- Les plans de cours ne sont pas collectés (ZoneCours, droit d'auteur des professeurs).
- Les spécialisations du B.A.A. ne sont publiées qu'en PDF : 146 cours du B.A.A. restent sans programme rattaché.
- Le relevé de notes n'est validé que sur un PDF fictif ; les cours échoués ne sont pas distingués.

## Repères

- Lancer : `bun install`, `bun run dev`. Pour `/direction` en local, définir `DIRECTION_CODE` et `DIRECTION_SECRET`.
- Régénérer les données : `bun run catalogue` (classeur), `bun run hec-complet` (données officielles).
- Règles du projet : `CLAUDE.md` et `AGENTS.md`.
