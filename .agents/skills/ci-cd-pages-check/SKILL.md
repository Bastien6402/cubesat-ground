---
name: ci-cd-pages-check
description: >-
  Vérifie avant commit ou push que les modifications respectent le pipeline
  GitHub Actions (.github/workflows/ci-cd.yml) et les contraintes de déploiement
  statique sur GitHub Pages (dossier src/). À utiliser avant de livrer une
  branche ou diagnostiquer un échec CI.
---

# Vérification CI/CD et GitHub Pages

Le workflow `.github/workflows/ci-cd.yml` exécute deux jobs sur `push` / `pull_request` vers `main` :
1. `test-and-verify` (Node `24`, `npm ci`, `npm run test:coverage` avec génération du badge SVG et du rapport HTML dans `coverage/site/`, installation headless Chromium, `npm run test:e2e`).
2. `deploy-pages` (publie le badge et le rapport de couverture sur `gh-pages` hors PR, puis déploie `src/` + `coverage/` vers GitHub Pages si `test-and-verify` réussit).

## Checklist pré-push

1. **Autonomie du dossier `src/`** :
   - Vérifier qu'aucun fichier dans `src/` n'importe de module depuis `node_modules/` ni ne suppose une étape de build.
   - Vérifier que tous les liens dans `src/index.html`, `src/app.js` et `src/styles.css` sont relatifs (`./...`) et non absolus (`/styles.css`), afin que le site fonctionne sous `https://<user>.github.io/<repo>/`.
2. **Validation des tests comme en CI** :
   ```bash
   npm run test:unit
   npm run test:e2e
   ```
   (ou `npm test` pour enchaîner les deux).
3. **Propreté du dépôt Git** :
   - Exécuter `git status` et s'assurer que `playwright-report/` ou `test-results/` ne sont pas ajoutés au suivi Git (note : `playwright-report/` n'est pas listé dans `.gitignore`).
4. **En cas de modification du workflow `.github/workflows/ci-cd.yml`** :
   - Conserver les permissions minimales (`contents: read` au niveau workflow, `pages: write` / `id-token: write` uniquement sur `deploy-pages`).
   - Maintenir le lien `needs: test-and-verify` sur `deploy-pages` pour empêcher tout déploiement si un test unit ou E2E échoue.
