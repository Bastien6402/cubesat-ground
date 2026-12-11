# Référence : Setup Node.js natif (LCOV + SVG + GitHub Actions)

## 1. Script `package.json` (Node.js `>= 22`, sans dépendance externe)

```json
{
  "scripts": {
    "test:coverage": "node -e \"import('node:fs').then((fs)=>fs.mkdirSync('coverage',{recursive:true}))\" && node --test --experimental-test-coverage --test-coverage-include=\"src/**/*.js\" --test-reporter=spec --test-reporter-destination=stdout --test-reporter=lcov --test-reporter-destination=coverage/lcov.info tests/unit/*.test.js && node scripts/coverage-report.mjs"
  }
}
```

Notes :
- `--test-coverage-include="src/**/*.js"` limite la mesure aux modules applicatifs chargés par les tests unitaires.
- La création préalable de `coverage/` évite une erreur `ENOENT` si le dossier n'existe pas encore.

## 2. Structure attendue des sorties générées

```text
coverage/
├── lcov.info
└── site/
    ├── index.html             # Rapport HTML autonome
    └── badges/
        └── coverage.svg       # Badge SVG autonome
```

## 3. Extrait GitHub Actions (publication `gh-pages` + coexistence `actions/deploy-pages`)

```yaml
  test-and-verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: actions/setup-node@v7
        with:
          node-version: "24"
          cache: "npm"
      - run: npm ci
      - run: npm run test:coverage
      - uses: actions/upload-artifact@v7
        with:
          name: coverage-report
          path: coverage/site/
          retention-days: 7

  deploy-pages:
    needs: test-and-verify
    runs-on: ubuntu-latest
    permissions:
      contents: write
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: actions/download-artifact@v7
        with:
          name: coverage-report
          path: coverage-site
      - name: Publier badge et rapport sur gh-pages
        if: github.event_name != 'pull_request'
        uses: JamesIves/github-pages-deploy-action@v4
        with:
          token: ${{ secrets.GITHUB_TOKEN }}
          branch: gh-pages
          folder: coverage-site
          clean: true
      - name: Assembler site statique + couverture
        run: |
          mkdir -p _site/coverage
          cp -R src/. _site/
          cp -R coverage-site/. _site/coverage/
          cp -R coverage-site/badges _site/badges
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with:
          path: "_site"
      - id: deployment
        uses: actions/deploy-pages@v5
```
