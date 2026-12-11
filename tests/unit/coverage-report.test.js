import test from "node:test";
import assert from "node:assert/strict";
import {
  parseLcov,
  summarizeCoverage,
  getBadgeColor,
  renderCoverageBadgeSvg,
  renderCoverageHtml,
} from "../../scripts/coverage-report.mjs";

const SAMPLE_LCOV = `TN:
SF:src/telemetry.js
FN:6,parseTelemetryFrame
FN:53,evaluatePassWindow
FNF:2
FNH:2
DA:6,4
DA:7,4
DA:53,2
DA:55,0
LF:4
LH:3
BRF:4
BRH:3
end_of_record
SF:src/other.js
FNF:1
FNH:0
DA:1,0
LF:1
LH:0
BRF:0
BRH:0
end_of_record
`;

test("parseLcov extrait les métriques et lignes non couvertes", () => {
  const records = parseLcov(SAMPLE_LCOV);
  assert.equal(records.length, 2);
  assert.equal(records[0].file, "src/telemetry.js");
  assert.equal(records[0].linesFound, 4);
  assert.equal(records[0].linesHit, 3);
  assert.deepEqual(records[0].uncoveredLines, [55]);
  assert.equal(records[1].file, "src/other.js");
  assert.deepEqual(records[1].uncoveredLines, [1]);
});

test("summarizeCoverage agrège les totaux et calcule les pourcentages", () => {
  const records = parseLcov(SAMPLE_LCOV);
  const summary = summarizeCoverage(records);
  assert.equal(summary.linesFound, 5);
  assert.equal(summary.linesHit, 3);
  assert.equal(summary.linePct, 60);
  assert.equal(summary.functionsFound, 3);
  assert.equal(summary.functionsHit, 2);
  assert.equal(summary.branchesFound, 4);
  assert.equal(summary.branchesHit, 3);
});

test("summarizeCoverage gère un rapport vide sans NaN", () => {
  const summary = summarizeCoverage([]);
  assert.equal(summary.linePct, 0);
  assert.equal(summary.functionPct, 100);
  assert.equal(summary.branchPct, 100);
});

test("getBadgeColor applique les seuils attendus", () => {
  assert.equal(getBadgeColor(95), "#4c1");
  assert.equal(getBadgeColor(82), "#97ca00");
  assert.equal(getBadgeColor(71), "#a4a61d");
  assert.equal(getBadgeColor(60), "#dfb317");
  assert.equal(getBadgeColor(50), "#fe7d37");
  assert.equal(getBadgeColor(49.9), "#e05d44");
});

test("renderCoverageBadgeSvg produit un SVG valide avec le pourcentage", () => {
  const svg = renderCoverageBadgeSvg(85.7);
  assert.match(svg, /^<svg /);
  assert.match(svg, /aria-label="coverage: 85\.7%"/);
  assert.match(svg, />85\.7%<\/text>/);
  assert.match(svg, /fill="#97ca00"/);
});

test("renderCoverageHtml échappe les chemins et affiche les lignes non couvertes", () => {
  const records = [
    {
      file: "src/<evil>.js",
      linesFound: 2,
      linesHit: 1,
      functionsFound: 1,
      functionsHit: 1,
      branchesFound: 0,
      branchesHit: 0,
      uncoveredLines: [12],
    },
  ];
  const summary = summarizeCoverage(records);
  const html = renderCoverageHtml(records, summary, "2026-12-11T16:00:00Z");
  assert.ok(!html.includes("<evil>"));
  assert.ok(html.includes("&lt;evil&gt;"));
  assert.ok(html.includes("50%"));
  assert.ok(html.includes("12"));
});
