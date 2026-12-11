---
name: playwright-acceptance-tests
description: >-
  Guide l'écriture, l'exécution et le débogage des tests d'acceptation / E2E
  avec Playwright sur l'interface Station Sol CubeSat 3U. À utiliser pour créer
  de nouveaux scénarios ATDD dans tests/e2e/, corriger des sélecteurs ou
  diagnostiquer un échec Playwright.
---

# Tests d'acceptation Playwright (`tests/e2e/`)

Les tests E2E valident les parcours opérateur de bout en bout sur `src/` servi par `http-server` sur `http://127.0.0.1:4173` (voir `playwright.config.js`).

## Conventions de rédaction ATDD

- Placer les specs dans `tests/e2e/*.spec.js` en important `{ test, expect } from "@playwright/test"`.
- Naviguer avec `await page.goto("/");` (utilise `baseURL` de `playwright.config.js`).
- Structurer visuellement chaque test selon le scénario d'acceptation (précondition / action opérateur / résultat observable).
- **Sélecteurs recommandés** :
  - Préférer `page.getByRole(...)`, `page.getByLabel(...)` ou les identifiants stables déjà présents (`#elevation-input`, `#pass-status`, `#telemetry-form`, `#telemetry-input`, `#feedback`, `#telemetry-rows`).
  - Éviter les sélecteurs CSS fragiles liés à la mise en forme (classes purement visuelles, ordre imbriqué profond).
- **Synchronisation** : ne jamais utiliser `page.waitForTimeout(...)`. Utiliser les assertions auto-attente (`toBeVisible`, `toContainText`, `toHaveCount`, `toHaveAttribute`).

## Exécution et débogage

1. Lancer tous les tests E2E :
   ```bash
   npm run test:e2e
   ```
2. Cibler un seul fichier ou titre de test lors d'une boucle ATDD :
   ```bash
   npx playwright test tests/e2e/station.spec.js -g "nom du test"
   ```
3. Vérifier si un serveur tourne déjà sur `127.0.0.1:4173` : en local (`!process.env.CI`), `playwright.config.js` active `reuseExistingServer: true`. Si des modifications dans `src/` ne semblent pas prises en compte, vérifier qu'un ancien serveur n'est pas resté actif ou utiliser `http-server src -p 4173 -c-1` (`-c-1` désactive le cache).
4. En cas d'échec, inspecter le rapport généré dans `playwright-report/` (`npx playwright show-report`) puis supprimer les dossiers temporaires si non ignorés par Git.

## Validation

- Avant de valider un nouveau critère d'acceptation, observer d'abord l'échec du scénario Playwright (phase **Rouge**), puis confirmer son succès (phase **Vert**) après implémentation sans modifier les assertions pour contourner un bug.
