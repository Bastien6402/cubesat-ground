# Règles du projet — Station Sol CubeSat 3U (MVP)

Ce dépôt héberge une application web statique (HTML/CSS/Vanilla JS en ES Modules, sans bundler) simulant la station sol d'un CubeSat 3U, testée en **node:test** (unitaire) et **Playwright** (E2E/acceptation), et déployée sur **GitHub Pages** via **GitHub Actions**.

## Stack et contraintes techniques

- **Runtime** : Node.js `>= 22` (CI sur Node `24`), `npm` avec `"type": "module"`.
- **Frontend (`src/`)** : HTML5, CSS et JavaScript ES Modules natifs, **sans étape de build** ni dépendance runtime npm (GitHub Pages ne publie que le contenu brut de `src/`).
- **Serveur local** : `http-server src -p 4173 -c-1` (`http://127.0.0.1:4173`).
- **Tests unitaires** : runner natif Node (`node --test tests/unit/*.test.js` avec `node:test` et `node:assert/strict`).
- **Tests d'acceptation / E2E** : Playwright (`@playwright/test`) sur Chromium headless (`tests/e2e/*.spec.js`, configuré dans `playwright.config.js`).
- **CI/CD** : `.github/workflows/ci-cd.yml` exécute `test:unit` puis `test:e2e` sur `push` / `pull_request` vers `main` avant de déployer `src/` sur GitHub Pages.

## Commandes de référence

- `npm start` : démarre l'application localement sur `http://127.0.0.1:4173`.
- `npm run test:unit` : exécute les tests unitaires (`node --test tests/unit/*.test.js`).
- `npm run test:e2e` : exécute les tests fonctionnels Playwright (`playwright test`).
- `npm test` : exécute `test:unit` puis `test:e2e` (à valider avant tout commit/push).

## Architecture et séparation des responsabilités

- `src/telemetry.js` : logique métier pure (décodage de trames `v1`/`v2`, évaluation des fenêtres de passage). **Aucun accès au DOM** (`document`, `window`) pour rester directement testable sous Node.
- `src/app.js` : câblage DOM et état d'interface via `initApp(doc = document)`.
- `src/index.html` & `src/styles.css` : interface opérateur en français (`lang="fr"`), liens d'actifs **strictement relatifs** (`./styles.css`, `./app.js`).
- `tests/unit/` : tests unitaires de la logique métier (`*.test.js`).
- `tests/e2e/` : tests d'acceptation utilisateur Playwright (`*.spec.js`).

## Méthodologie de développement : ATDD obligatoire

Toute nouvelle fonctionnalité ou correction comportementale doit suivre la **double boucle ATDD (Acceptance Test-Driven Development)** :

1. **Spécification des critères d'acceptation** : formaliser le comportement attendu côté opérateur en *Étant donné / Quand / Alors* (Given / When / Then), incluant cas nominaux et cas d'erreur/limites.
2. **Boucle externe — Rouge (Test d'acceptation Playwright)** :
   - Écrire ou compléter d'abord un scénario dans `tests/e2e/*.spec.js` décrivant le comportement observable dans le navigateur.
   - Lancer `npm run test:e2e` et vérifier que le nouveau test échoue pour la raison attendue.
3. **Boucle interne — TDD (Tests unitaires Node)** :
   - Pour toute règle métier (parsing, validation, seuils d'alerte, calcul orbital), écrire d'abord les tests dans `tests/unit/*.test.js` avec `node:test` + `node:assert/strict`.
   - Lancer `npm run test:unit` (Rouge), implémenter le minimum nécessaire dans `src/telemetry.js` (ou un module ES dédié) pour passer au Vert, puis refactorer.
4. **Intégration UI — Vert (Playwright)** :
   - Connecter la logique dans `src/app.js` et `src/index.html` / `src/styles.css` jusqu'à ce que `npm run test:e2e` passe.
5. **Vérification complète** :
   - Exécuter `npm test` et vérifier qu'aucune régression n'a été introduite ni aucun fichier généré (`playwright-report/`, `test-results/`) laissé non suivi sans raison.

## Règles de qualité et sécurité

- Maintenir la rétrocompatibilité des formats de trames documentés (`v1` : `SAT1|BAT:85|TEMP:21|MODE:NOMINAL` et `v2` : `V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD`).
- Toujours utiliser des chemins relatifs (`./...`) dans `src/` pour que le site fonctionne sous un sous-chemin GitHub Pages (`/<nom-du-repo>/`).
- Ne jamais importer de package `node_modules` dans `src/`.
- Ne jamais relâcher ou ignorer une assertion de test existante pour faire passer la CI ; corriger le code applicatif ou discuter la spécification.
- Protéger les rendus DOM contre l'injection HTML (privilégier `textContent` / création de nœuds DOM ou échappement systématique des données issues de trames).

## Skills disponibles (`.agents/skills/`)

- `atdd-feature-cycle` : workflow complet ATDD (spécification -> Playwright Rouge -> TDD `node:test` -> implémentation -> `npm test`).
- `playwright-acceptance-tests` : rédaction, sélecteurs accessibles et débogage des tests E2E Playwright.
- `telemetry-unit-tdd` : TDD unitaire sur le module de télémétrie et les règles métier avec `node:test`.
- `ci-cd-pages-check` : contrôle de conformité CI/CD GitHub Actions et compatibilité GitHub Pages.
- `self-hosted-coverage-badge` : mesure de couverture CI, génération locale du badge SVG et publication sur `gh-pages` + `README.md` sans service tiers.
