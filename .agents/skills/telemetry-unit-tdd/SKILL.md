---
name: telemetry-unit-tdd
description: >-
  Guide le développement TDD des tests unitaires et de la logique métier pure
  (décodage des trames v1/v2, seuils d'alerte, fenêtre de passage) avec le
  runner natif Node.js (node:test). À utiliser pour modifier src/telemetry.js ou
  ajouter des tests dans tests/unit/.
---

# TDD unitaire télémétrie (`node:test`)

La logique métier réside dans `src/telemetry.js` (ES Module pur, sans dépendance DOM) et est testée directement par Node.js `>= 22` via `node:test` et `node:assert/strict`.

## Contrat actuel du domaine

- **`parseTelemetryFrame(rawLine)`** :
  - Format `v1` : `SAT1|BAT:85|TEMP:21|MODE:NOMINAL` (`solarActive: null`).
  - Format `v2` : `V2|SAT1|BAT:64|TEMP:28|SOLAR:1|MODE:PAYLOAD` (`solarActive: fields.SOLAR === "1"`).
  - Retourne `{ valid: false, error }` sur entrée vide, sans identifiant satellite, sans champs ou avec un champ sans `:`.
  - Alerte (`alert: true`) si `BAT < 20`, `TEMP > 45`, ou valeur numérique manquante/NaN (attention : vérifier les spécifications attendues pour les trames tronquées).
- **`evaluatePassWindow(elevationDeg, minElevationDeg = 15)`** :
  - Lève `Error("Élévation invalide")` si `elevationDeg` n'est pas un nombre valide (`typeof !== "number"` ou `NaN`).
  - Retourne `{ visible: elevationDeg >= minElevationDeg, elevationDeg, minElevationDeg }`.

## Boucle TDD unitaire

1. Écrire le test dans `tests/unit/telemetry.test.js` (ou un nouveau fichier `tests/unit/*.test.js`) en important `test` depuis `"node:test"` et `assert` depuis `"node:assert/strict"`.
2. Lancer les tests unitaires pour vérifier l'état **Rouge** :
   ```bash
   npm run test:unit
   ```
3. Implémenter ou corriger la fonction pure dans `src/telemetry.js` sans introduire d'accès à `document` ou `window`.
4. Relancer `npm run test:unit` (ou `node --test tests/unit/telemetry.test.js`) jusqu'à obtenir **Vert**.

## Cas à couvrir systématiquement

- Rétrocompatibilité `v1` et `v2`.
- Valeurs limites exactes : `BAT` à `19` vs `20`, `TEMP` à `45` vs `46`, élévation à `14` vs `15`.
- Entrées invalides : chaîne vide/espaces, `null`/`undefined`, séparateurs manquants, champs tronqués (`BAT` ou `TEMP` manquant), valeurs non numériques.
