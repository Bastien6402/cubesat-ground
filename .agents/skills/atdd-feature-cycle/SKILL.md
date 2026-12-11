---
name: atdd-feature-cycle
description: >-
  Orchestre le cycle complet ATDD (Acceptance Test-Driven Development) sur la
  station sol CubeSat 3U en combinant tests d'acceptation Playwright et TDD
  unitaire node:test. À utiliser lorsqu'une nouvelle fonctionnalité, règle métier
  ou correction comportementale doit être spécifiée et développée en ATDD.
---

# Cycle complet ATDD (CubeSat Ground MVP)

Ce workflow applique la double boucle ATDD adaptée à cette base de code statique (Vanilla JS ES Modules + `node:test` + `@playwright/test`).

## Étape 1 — Spécifier les critères d'acceptation

Avant d'écrire du code, formuler avec l'utilisateur (ou à partir de la demande) les scénarios en **Étant donné / Quand / Alors** :
- Comportement nominal attendu dans l'interface opérateur (`src/index.html`).
- Cas d'erreur ou de seuil (ex. alerte batterie `< 20 %`, température `> 45 °C`, élévation `< 15°`, trame v1/v2 tronquée ou mal formée).
- Impact sur le contrat de `parseTelemetryFrame` / `evaluatePassWindow` (`src/telemetry.js`) ou sur le DOM (`src/app.js`).

## Étape 2 — Boucle externe Rouge : Test d'acceptation Playwright

1. Ajouter ou mettre à jour un scénario utilisateur dans `tests/e2e/station.spec.js` (ou un fichier dédié `tests/e2e/<feature>.spec.js`).
2. Exécuter le test d'acceptation :
   ```bash
   npm run test:e2e
   ```
3. **Validation** : confirmer que le nouveau test échoue pour la raison métier attendue (absence d'élément UI, texte de retour manquant, etc.) et non pour une erreur de syntaxe ou de démarrage serveur.

## Étape 3 — Boucle interne TDD : Tests unitaires `node:test`

1. Si le changement touche au décodage, à la validation ou aux calculs orbitaux, écrire d'abord les tests unitaires dans `tests/unit/telemetry.test.js` (avec `node:test` et `node:assert/strict`).
2. Lancer :
   ```bash
   npm run test:unit
   ```
   et vérifier l'état **Rouge**.
3. Implémenter la logique minimale pure (sans accès DOM) dans `src/telemetry.js` ou un module ES sous `src/`.
4. Relancer `npm run test:unit` pour passer au **Vert**, puis refactorer en gardant les tests verts.

## Étape 4 — Intégration UI et passage au Vert (Playwright)

1. Mettre à jour `src/index.html`, `src/styles.css` et `src/app.js` en respectant :
   - Imports ES Modules relatifs uniquement (`./...`), aucune dépendance `node_modules`.
   - Échappement/utilisation de `textContent` pour les données issues de trames.
   - Rôles ARIA et `<label>` accessibles.
2. Relancer les tests d'acceptation :
   ```bash
   npm run test:e2e
   ```
   et vérifier que tous les scénarios passent.

## Étape 5 — Vérification finale pré-commit

1. Exécuter la suite complète (identique au job CI `test-and-verify`) :
   ```bash
   npm test
   ```
2. Vérifier `git status` pour s'assurer qu'aucun artefact (`playwright-report/`, `test-results/`) n'est laissé non suivi.
