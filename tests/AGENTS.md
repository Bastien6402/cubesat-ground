# Règles locales — `tests/` (Tests unitaires & ATDD Playwright)

## Tests unitaires (`tests/unit/*.test.js`)

- Utiliser exclusivement `node:test` et `node:assert/strict` (aucune dépendance externe).
- Importer directement les modules ES purs depuis `../../src/...`.
- Couvrir systématiquement : cas nominal (`v1` et `v2`), valeurs limites (ex. `BAT` à `19`/`20`, `TEMP` à `45`/`46`, élévation à `14`/`15`), et trames vides, mal formées ou tronquées.

## Tests d'acceptation (`tests/e2e/*.spec.js`)

- Utiliser `@playwright/test` (`test`, `expect`) en ciblant `baseURL` (`/` -> `http://127.0.0.1:4173`).
- Rédiger les scénarios du point de vue de l'opérateur station sol (en français, cohérent avec l'UI).
- Privilégier les sélecteurs résilients orientés utilisateur (`page.getByRole`, `page.getByLabel`) ou les IDs stables du DOM (`#telemetry-input`, `#feedback`, `#telemetry-rows`, `#pass-status`).
- Proscrire `page.waitForTimeout(...)` ; utiliser les assertions auto-attente de Playwright (`await expect(locator).toContainText(...)`, `toHaveCount(...)`, `toBeVisible()`).

## Discipline ATDD

- Écrire le test d'acceptation avant l'implémentation UI et constater son échec initial.
- Ne jamais contourner, désactiver (`test.skip`) ou affaiblir un test qui échoue pour « verdir » la suite : corriger la cause racine.
