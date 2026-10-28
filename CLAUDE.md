# hec-assistant-cours

Assistant de recommandation de cours pour les étudiants HEC Montréal (projet de cours TECH60711). L'étudiant dépose son relevé de notes et ses préférences ; un workflow N8N renvoie des scénarios de cours.

@AGENTS.md

## Structure
- `src/` : interface (Lovable, TanStack Start, TypeScript, Tailwind/shadcn). Base de Gaël.
- `src/lib/assistant-n8n.functions.ts` : seul point d'appel vers N8N (côté serveur).
- `n8n/workflows/` : exports JSON du workflow N8N. Vérifier l'absence de credentials et d'URL de webhook avant tout commit.
- `reference/boussole/` : prototype de Lamia (maquette, données fictives). Lecture seule, source d'idées UX. Voir `docs/boussole-a-recuperer.md`.
- `docs/` : notes de séance et décisions.
- `data/` : données locales (relevés de notes, Excel HEC), ignorées par git. Ne jamais commiter de données d'étudiants.

## Commandes
`bun install` (bun requis, npm échoue) · `bun run dev` · `bun run build` · `bun run lint` · `bun run test`
Variables d'environnement : copier `.env.example` vers `.env`.

## Règles
- Aucune logique de recommandation dans le frontend : tout vient de N8N, jamais de scénarios simulés ou inventés côté interface.
- Le projet est lié à Lovable : ne pas réécrire l'historique git publié (pas de force push, rebase, amend, squash).
- Ne pas modifier `reference/` ; porter une idée = la recoder dans `src/`.
- Repo privé.

## Prochaines étapes
Voir `docs/seance-08-2026-10-26.md`. Priorités : alternative stable au tunnel Cloudflare pour le webhook N8N, grille horaire hebdomadaire (idée Boussole), tests avec de vrais relevés de notes.
