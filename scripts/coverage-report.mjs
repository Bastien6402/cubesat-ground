import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/**
 * Parse un fichier LCOV (généré par `node --test --test-reporter=lcov`)
 * et retourne les métriques par fichier.
 */
export function parseLcov(lcovContent) {
  if (typeof lcovContent !== "string" || lcovContent.trim() === "") {
    return [];
  }

  const records = [];
  let current = null;

  for (const rawLine of lcovContent.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith("SF:")) {
      current = {
        file: line.slice(3).replaceAll("\\", "/"),
        linesFound: 0,
        linesHit: 0,
        functionsFound: 0,
        functionsHit: 0,
        branchesFound: 0,
        branchesHit: 0,
        uncoveredLines: [],
      };
      continue;
    }

    if (!current) continue;

    if (line === "end_of_record") {
      records.push(current);
      current = null;
      continue;
    }

    if (line.startsWith("DA:")) {
      const [lineNumStr, hitsStr] = line.slice(3).split(",");
      const lineNum = Number(lineNumStr);
      const hits = Number(hitsStr);
      if (!Number.isNaN(lineNum) && hits === 0) {
        current.uncoveredLines.push(lineNum);
      }
    } else if (line.startsWith("LF:")) {
      current.linesFound = Number(line.slice(3)) || 0;
    } else if (line.startsWith("LH:")) {
      current.linesHit = Number(line.slice(3)) || 0;
    } else if (line.startsWith("FNF:")) {
      current.functionsFound = Number(line.slice(4)) || 0;
    } else if (line.startsWith("FNH:")) {
      current.functionsHit = Number(line.slice(4)) || 0;
    } else if (line.startsWith("BRF:")) {
      current.branchesFound = Number(line.slice(4)) || 0;
    } else if (line.startsWith("BRH:")) {
      current.branchesHit = Number(line.slice(4)) || 0;
    }
  }

  if (current) {
    records.push(current);
  }

  return records;
}

function calcPercent(hit, found) {
  if (found <= 0) return 100;
  return (hit / found) * 100;
}

export function formatPercent(value) {
  return `${value.toFixed(1).replace(/\.0$/, "")}%`;
}

/**
 * Agrège les statistiques globales de couverture à partir des enregistrements LCOV.
 */
export function summarizeCoverage(records) {
  const totals = records.reduce(
    (acc, rec) => {
      acc.linesFound += rec.linesFound;
      acc.linesHit += rec.linesHit;
      acc.functionsFound += rec.functionsFound;
      acc.functionsHit += rec.functionsHit;
      acc.branchesFound += rec.branchesFound;
      acc.branchesHit += rec.branchesHit;
      return acc;
    },
    {
      linesFound: 0,
      linesHit: 0,
      functionsFound: 0,
      functionsHit: 0,
      branchesFound: 0,
      branchesHit: 0,
    }
  );

  const linePct = totals.linesFound > 0 ? calcPercent(totals.linesHit, totals.linesFound) : 0;
  const functionPct =
    totals.functionsFound > 0 ? calcPercent(totals.functionsHit, totals.functionsFound) : 100;
  const branchPct =
    totals.branchesFound > 0 ? calcPercent(totals.branchesHit, totals.branchesFound) : 100;

  return {
    ...totals,
    linePct,
    functionPct,
    branchPct,
  };
}

export function getBadgeColor(percent) {
  if (percent >= 90) return "#4c1";
  if (percent >= 80) return "#97ca00";
  if (percent >= 70) return "#a4a61d";
  if (percent >= 60) return "#dfb317";
  if (percent >= 50) return "#fe7d37";
  return "#e05d44";
}

function escapeXml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Génère un badge SVG autonome (sans service tiers).
 */
export function renderCoverageBadgeSvg(percent, label = "coverage") {
  const safePct = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 0;
  const valueText = formatPercent(safePct);
  const color = getBadgeColor(safePct);

  const labelWidth = Math.max(54, label.length * 7 + 14);
  const valueWidth = Math.max(42, valueText.length * 7 + 14);
  const totalWidth = labelWidth + valueWidth;

  const labelX = Math.round((labelWidth / 2) * 10);
  const valueX = Math.round((labelWidth + valueWidth / 2) * 10);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${escapeXml(label)}: ${escapeXml(valueText)}">
  <title>${escapeXml(label)}: ${escapeXml(valueText)}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${totalWidth}" height="20" rx="3" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${labelWidth}" height="20" fill="#555"/>
    <rect x="${labelWidth}" width="${valueWidth}" height="20" fill="${color}"/>
    <rect width="${totalWidth}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110">
    <text aria-hidden="true" x="${labelX}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)">${escapeXml(label)}</text>
    <text x="${labelX}" y="140" transform="scale(.1)">${escapeXml(label)}</text>
    <text aria-hidden="true" x="${valueX}" y="150" fill="#010101" fill-opacity=".3" transform="scale(.1)">${escapeXml(valueText)}</text>
    <text x="${valueX}" y="140" transform="scale(.1)">${escapeXml(valueText)}</text>
  </g>
</svg>
`;
}

/**
 * Génère un rapport HTML autonome de couverture pour GitHub Pages.
 */
export function renderCoverageHtml(records, summary, generatedAt = new Date().toISOString()) {
  const rows =
    records.length === 0
      ? `<tr><td colspan="5">Aucun fichier mesuré dans le rapport LCOV.</td></tr>`
      : records
          .map((rec) => {
            const lPct = formatPercent(calcPercent(rec.linesHit, rec.linesFound));
            const fPct = formatPercent(calcPercent(rec.functionsHit, rec.functionsFound));
            const bPct = formatPercent(calcPercent(rec.branchesHit, rec.branchesFound));
            const uncovered =
              rec.uncoveredLines.length > 0 ? rec.uncoveredLines.join(", ") : "Aucune";
            return `<tr>
              <td><code>${escapeXml(rec.file)}</code></td>
              <td>${lPct} (${rec.linesHit}/${rec.linesFound})</td>
              <td>${fPct} (${rec.functionsHit}/${rec.functionsFound})</td>
              <td>${bPct} (${rec.branchesHit}/${rec.branchesFound})</td>
              <td>${escapeXml(uncovered)}</td>
            </tr>`;
          })
          .join("\n");

  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Couverture des tests — Station Sol CubeSat 3U</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; margin: 2rem; background: #f8fafc; color: #0f172a; }
      main { max-width: 960px; margin: 0 auto; background: #fff; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 4px rgba(0,0,0,.08); }
      .metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin: 1rem 0 1.5rem; }
      .metric { background: #f1f5f9; padding: .9rem 1rem; border-radius: 6px; }
      .metric strong { display: block; font-size: 1.4rem; margin-top: .25rem; }
      table { width: 100%; border-collapse: collapse; }
      th, td { border-bottom: 1px solid #e2e8f0; padding: .6rem; text-align: left; }
      th { background: #f8fafc; }
      .meta { color: #475569; font-size: .9rem; }
    </style>
  </head>
  <body>
    <main>
      <h1>Couverture des tests — Station Sol CubeSat 3U</h1>
      <p class="meta">Généré le ${escapeXml(generatedAt)} • <img src="./badges/coverage.svg" alt="Badge de couverture" style="vertical-align:middle;" /></p>
      <section class="metrics">
        <div class="metric">Lignes<strong>${formatPercent(summary.linePct)}</strong><span>${summary.linesHit} / ${summary.linesFound}</span></div>
        <div class="metric">Fonctions<strong>${formatPercent(summary.functionPct)}</strong><span>${summary.functionsHit} / ${summary.functionsFound}</span></div>
        <div class="metric">Branches<strong>${formatPercent(summary.branchPct)}</strong><span>${summary.branchesHit} / ${summary.branchesFound}</span></div>
      </section>
      <table>
        <thead>
          <tr>
            <th>Fichier</th>
            <th>Lignes</th>
            <th>Fonctions</th>
            <th>Branches</th>
            <th>Lignes non couvertes</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </main>
  </body>
</html>
`;
}

export function generateCoverageArtifacts({
  lcovPath = "coverage/lcov.info",
  outDir = "coverage/site",
  label = "coverage",
} = {}) {
  const content = fs.readFileSync(lcovPath, "utf8");
  const records = parseLcov(content);
  const summary = summarizeCoverage(records);

  const badgesDir = path.join(outDir, "badges");
  fs.mkdirSync(badgesDir, { recursive: true });

  const svgPath = path.join(badgesDir, "coverage.svg");
  const htmlPath = path.join(outDir, "index.html");

  fs.writeFileSync(svgPath, renderCoverageBadgeSvg(summary.linePct, label), "utf8");
  fs.writeFileSync(htmlPath, renderCoverageHtml(records, summary), "utf8");

  return { summary, records, svgPath, htmlPath };
}

const isCli =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isCli) {
  const lcovPath = process.argv[2] || "coverage/lcov.info";
  const outDir = process.argv[3] || "coverage/site";
  const { summary, svgPath, htmlPath } = generateCoverageArtifacts({ lcovPath, outDir });
  const lineText = formatPercent(summary.linePct);
  console.log(
    `Couverture générée : ${lineText} (${summary.linesHit}/${summary.linesFound} lignes) -> ${svgPath}, ${htmlPath}`
  );

  if (process.env.GITHUB_STEP_SUMMARY) {
    const md = [
      "### Couverture des tests",
      `- **Lignes** : ${lineText} (${summary.linesHit}/${summary.linesFound})`,
      `- **Fonctions** : ${formatPercent(summary.functionPct)} (${summary.functionsHit}/${summary.functionsFound})`,
      `- **Branches** : ${formatPercent(summary.branchPct)} (${summary.branchesHit}/${summary.branchesFound})`,
      "",
    ].join("\n");
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md, "utf8");
  }
}
