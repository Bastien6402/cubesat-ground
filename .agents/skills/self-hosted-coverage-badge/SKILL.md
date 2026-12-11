---
name: self-hosted-coverage-badge
description: >-
  Ajoute la mesure de couverture de tests en CI, génère localement un badge SVG
  et un rapport HTML sans service tiers (sans Codecov/Coveralls/Shields.io),
  publie sur la branche gh-pages sans polluer main et intègre le badge dans le
  README.md via ?raw=true. À utiliser pour équiper n'importe quel dépôt GitHub
  d'un badge de couverture autonome.
---

# Badge de couverture autonome sur GitHub (sans service tiers)

Ce workflow implémente un badge de couverture entièrement hébergé dans GitHub (Actions + branche `gh-pages` + lien `?raw=true`), sans dépendre de plateformes externes ni ajouter de commits automatiques sur `main`.

## Principes directeurs

1. **Aucun service tiers** : pas de Codecov, Coveralls ou génération de badge via un serveur externe ; le SVG est produit localement dans le job CI.
2. **Historique `main` propre** : ne jamais commiter le badge généré sur `main`. Publier le badge et le rapport HTML dans la branche dédiée `gh-pages`.
3. **URL compatible dépôt public et privé** : référencer le badge dans `README.md` avec `?raw=true` (`https://github.com/<owner>/<repo>/raw/gh-pages/badges/coverage.svg?raw=true`) pour éviter les jetons temporaires expirables sur dépôt privé.
4. **Déploiement conditionné aux tests** : la génération et la publication ne s'exécutent que si les tests passent, et jamais sur `pull_request` (`if: github.event_name != 'pull_request'`).

## Procédure étape par étape

### 1. Produire un rapport de couverture exploitable en CI

- **Node.js `>= 22` (natif, zéro dépendance)** : utiliser `--experimental-test-coverage` avec double sortie `spec` (stdout) et `lcov` (`coverage/lcov.info`). Créer d'abord le dossier `coverage/` avant l'exécution.
- **Autres écosystèmes** : configurer le runner pour exporter un rapport standard (LCOV, Cobertura XML, JaCoCo CSV ou JSON summary).
- Vérifier que le dossier de sortie (`coverage/`) figure dans `.gitignore`.
- Si le projet utilise `npm ci`, éviter d'ajouter de nouvelles dépendances dans `package.json` sans mettre à jour `package-lock.json`.

Voir [references/node-lcov-setup.md](./references/node-lcov-setup.md) pour les commandes exactes, le script de parsing LCOV/SVG/HTML et le template GitHub Actions complet.

### 2. Générer localement le badge SVG et le rapport HTML

À partir du fichier de couverture (`coverage/lcov.info`) :
- Calculer le pourcentage global de couverture de lignes (`LH / LF * 100`, avec garde `LF === 0 -> 0%`).
- Produire `badges/coverage.svg` avec palette de seuils (`>= 90` `#4c1`, `>= 80` `#97ca00`, `>= 70` `#a4a61d`, `>= 60` `#dfb317`, `>= 50` `#fe7d37`, `< 50` `#e05d44`) et attributs d'accessibilité (`role="img"`, `aria-label`, `<title>`).
- Produire `index.html` listant les métriques globales (lignes, fonctions, branches) et le détail par fichier en échappant systématiquement les chemins/chaînes HTML.
- Écrire les fonctions pures de parsing/rendu de façon testable et les couvrir par des tests unitaires.

### 3. Publier sur `gh-pages` (et cohabiter avec un site Pages existant)

Dans `.github/workflows/*.yml` :
1. Dans le job de test, publier le dossier généré (`coverage/site/`) en artefact de workflow (`actions/upload-artifact`).
2. Dans le job de déploiement (`needs:` sur le job de test) :
   - Accorder `contents: write` (en plus de `pages: write` et `id-token: write` si GitHub Pages Actions est utilisé).
   - Conserver `persist-credentials: false` sur `actions/checkout` et passer `token: ${{ secrets.GITHUB_TOKEN }}` à `JamesIves/github-pages-deploy-action@v4` (`branch: gh-pages`, `clean: true`, `if: github.event_name != 'pull_request'`).
   - **Si le dépôt déploie déjà une application statique sur GitHub Pages** via `actions/deploy-pages`, assembler un dossier `_site/` regroupant l'application à la racine (`_site/`), le rapport dans `_site/coverage/` et le badge dans `_site/badges/`, puis déployer `_site/`.

### 4. Intégrer le badge dans `README.md`

Ajouter le badge cliquable en tête du `README.md` (en remplaçant `<owner>` et `<repo>`) :

```markdown
[![Couverture des tests](https://github.com/<owner>/<repo>/raw/gh-pages/badges/coverage.svg?raw=true)](https://<owner>.github.io/<repo>/coverage/)
```

Documenter également la commande locale de couverture (ex. `npm run test:coverage`) et le fonctionnement du pipeline dans le `README.md`.

## Validation

- Exécuter la suite de tests et le script de génération de couverture localement si l'outillage est présent.
- Vérifier la syntaxe JSON (`package.json`) et YAML (`.github/workflows/*.yml`).
- Vérifier avec `git status` qu'aucun fichier temporaire (`coverage/`, rapports) n'est suivi par Git.
- Rappeler à l'utilisateur de vérifier dans GitHub (*Settings → Actions → General → Workflow permissions*) que `GITHUB_TOKEN` dispose des droits d'écriture pour créer/mettre à jour la branche `gh-pages`.
