# Règles locales — `src/` (Application statique)

- **Zéro build, zéro dépendance runtime** : n'utiliser que du HTML, CSS et JavaScript ES Modules standards compatibles navigateur moderne (`import ... from "./..."`). Ne jamais importer de package depuis `node_modules/`.
- **Chemins relatifs obligatoires** : toujours référencer les ressources avec `./` (ex. `./styles.css`, `./app.js`, `./telemetry.js`) pour garantir le fonctionnement sur GitHub Pages sous un sous-chemin de dépôt.
- **Séparation domaine / DOM** :
  - `telemetry.js` (et tout nouveau module métier) doit rester pur et sans référence à `document` ou `window`, afin d'être exécutable directement par `node --test`.
  - `app.js` doit accepter un objet `doc = document` dans `initApp(doc)` pour faciliter l'isolation et la testabilité.
- **Testabilité et accessibilité UI** :
  - Associer chaque champ de formulaire à un `<label for="...">`.
  - Utiliser les rôles ARIA adaptés (`role="status"` pour les retours dynamiques) et conserver les attributs/identifiants stables utilisés par Playwright.
- **Sécurité DOM** : ne jamais injecter directement des champs de trames brutes non échappés via `innerHTML` dans du nouveau code ; préférer `document.createElement` + `textContent` ou une fonction d'échappement dédiée.
