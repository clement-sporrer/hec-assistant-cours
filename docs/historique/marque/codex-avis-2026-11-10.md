# Avis de Codex sur la direction D (10 nov. 2026)

Réponse de Codex (modèle gpt-6.1-sol) à la demande de critique et de signes, reproduite telle quelle. Ce que nous en avons fait : `05-direction-d.md`.

### 1. Critique

- L’escalier évoque un graphique de croissance avant d’évoquer un horaire. La progression vers le diplôme demande une explication.
- Trois formes répétées occupent déjà le territoire d’Asana et de monday.com. Leur disposition doit apporter davantage de singularité.
- Des blocs sans cadre ni repère temporel peuvent représenter des tâches, des immeubles ou des niveaux sonores.
- À 16 px, les petits arrondis disparaissent. Des espacements trop fins fusionnent.
- Bricolage Grotesque apporte une personnalité que trois rectangles standards ne prolongent pas forcément.
- Le jaune reçoit deux fonctions différentes : rareté annuelle et action principale. Leur coexistence brouille sa signification.
- Escalier, bleu vif, typographie expressive : cette combinaison peut encore ressembler à une identité de logiciel sortie d’un générateur.

### 2. Quatre signes

**A. La progression.** Trois cours montent, chacun dans sa colonne ; limite : la lecture « graphique de croissance » domine.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="4" y="40" width="16" height="16" rx="4" fill="#1F2BD6"/>
  <rect x="24" y="24" width="16" height="16" rx="4" fill="#1F2BD6"/>
  <rect x="44" y="8" width="16" height="16" rx="4" fill="#1F2BD6"/>
</svg>
```

**B. La place disponible.** Une grille laisse un créneau ouvert ; limite : le vide peut passer pour une pièce manquante.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="4" y="8" width="16" height="20" rx="4" fill="#1F2BD6"/>
  <rect x="24" y="8" width="16" height="20" rx="4" fill="#1F2BD6"/>
  <rect x="44" y="8" width="16" height="20" rx="4" fill="#1F2BD6"/>
  <rect x="4" y="36" width="16" height="20" rx="4" fill="#1F2BD6"/>
  <rect x="44" y="36" width="16" height="20" rx="4" fill="#1F2BD6"/>
</svg>
```

**C. La semaine assemblée.** Trois colonnes se rejoignent dans un bloc unique, avec des séparations alternées ; limite : le dessin peut évoquer un labyrinthe.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <path
    fill="#1F2BD6"
    d="M8 8 H20 V32 H28 V8 H56 V56 H44 V32 H36 V56 H8 Z"
  />
</svg>
```

**D. Le C construit.** Trois blocs de cours dessinent l’initiale de Credo ; limite : le C reste un signe fréquent, sa découpe doit rester constante.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect x="8" y="8" width="48" height="12" rx="4" fill="#1F2BD6"/>
  <rect x="8" y="24" width="12" height="16" rx="4" fill="#1F2BD6"/>
  <rect x="8" y="44" width="48" height="12" rx="4" fill="#1F2BD6"/>
</svg>
```

### 3. Logo horizontal

Je retiens **D** : sa lettre se reconnaît sans expliquer la progression ou le calendrier. Les trois pièces conservent le vocabulaire des blocs de cours.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 64">
  <rect x="8" y="8" width="48" height="12" rx="4" fill="#1F2BD6"/>
  <rect x="8" y="24" width="12" height="16" rx="4" fill="#1F2BD6"/>
  <rect x="8" y="44" width="48" height="12" rx="4" fill="#1F2BD6"/>
  <text
    x="80"
    y="48"
    font-family="Bricolage Grotesque"
    font-weight="800"
    font-size="44"
    letter-spacing="0"
    fill="#0D0E1A"
  >Credo</text>
</svg>
```

Corps **44**, approche **0** : conserver les espacements dessinés dans la police protège la lecture. L’espace nominal entre le bord droit du signe et l’origine du texte est de **24 unités**, pour séparer nettement les deux formes. La police doit être chargée pour obtenir le rendu prévu.

### 4. Règles d’usage

- Taille minimale : signe dans un carré de 16 px ; logo horizontal de 120 px de large.
- Protection : laisser autour du dessin visible une marge égale au quart de la largeur du signe.
- Une couleur : tous les éléments en encre, en outremer ou en blanc, sans différence d’opacité.
- Sur outremer : signe et mot blancs ; conserver le jaune pour l’action principale.
- Ne jamais étirer, incliner, tourner ou réorganiser les blocs.
- Ne jamais remplir les intervalles, ajouter un contour ou enfermer le signe dans une carte.

### 5. Signatures

- Vos cours, sans conflit d’horaire.
- Un horaire qui vous convient.
- Votre semaine de cours prend forme.
