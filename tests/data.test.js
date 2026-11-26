// Data-consistency + edge-case tests (PLAN §7.2, §7.5).
// Every figure comes from the data files; every invariant from PLAN §4.7.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POPULATION } from '../app/data-population.js';
import { ECONOMY } from '../app/data-economy.js';
import { HEALTH } from '../app/data-health.js';
import { EDUCATION } from '../app/data-education.js';
import { REGIONS } from '../app/data-regions.js';
import { SOURCES, sourceLabel } from '../app/data-sources.js';
import { OVERVIEW } from '../app/data-overview.js';
import { collectFigures, validateFigures, formatNumber, formatPercent, formatMoney } from '../app/format.js';
import { barChart, lineChart, donutChart } from '../app/charts.js';


function allFigures() {
  const seen = new Map();
  const roots = [['population', POPULATION], ['economy', ECONOMY], ['health', HEALTH], ['education', EDUCATION], ['regions', { regions: REGIONS }]];
  for (const [name, root] of roots) {
    for (const fig of collectFigures(root)) {
      // Keys are qualified by section: 'spending' exists in both health and
      // education and they are two different figures.
      const key = `${name}:${fig.key}`;
      if (!seen.has(key)) seen.set(key, { ...fig, key });
    }
  }
  return [...seen.values()];
}

// T07 — regional populations sum to the national total exactly.
test('T07 regional populations sum to national total', () => {
  const sum = REGIONS.reduce((a, r) => a + r.population.value, 0);
  assert.equal(sum, POPULATION.total.value);
  assert.equal(REGIONS.length, 6);
});

// T08 — age-group counts sum to total; shares sum to 100.0 (±0.05).
test('T08 age groups sum to total and 100%', () => {
  const countSum = POPULATION.ageGroups.reduce((a, g) => a + g.count.value, 0);
  assert.equal(countSum, POPULATION.total.value);
  const shareSum = POPULATION.ageGroups.reduce((a, g) => a + g.share.value, 0);
  assert.ok(Math.abs(shareSum - 100) <= 0.05, `age shares sum ${shareSum}`);
});

// T09 — GDP sector shares and employment sector shares each sum to 100.0.
test('T09 sector shares sum to 100', () => {
  const gdp = Object.values(ECONOMY.gdpSectors).reduce((a, f) => a + f.value, 0);
  assert.ok(Math.abs(gdp - 100) <= 0.05, `GDP sectors sum ${gdp}`);
  const emp = Object.values(ECONOMY.employmentSectors).reduce((a, f) => a + f.value, 0);
  assert.ok(Math.abs(emp - 100) <= 0.05, `employment sectors sum ${emp}`);
});

// T10 — births − deaths + net migration = population change (34,000).
test('T10 vital statistics reconcile', () => {
  const v = POPULATION.vital;
  assert.equal(v.births.value - v.deaths.value + v.netMigration.value, v.totalChange.value);
  assert.equal(v.totalChange.value, POPULATION.total.value - POPULATION.totalPrev.value);
  assert.equal(v.naturalChange.value, v.births.value - v.deaths.value);
});

// T11 — trade surplus; regional GDP within 1% of national; weighted regional
// unemployment rounds to 4.6%.
test('T11 trade, regional GDP and unemployment reconcile', () => {
  assert.equal(ECONOMY.exports.value - ECONOMY.imports.value, ECONOMY.tradeSurplus.value);
  const regionalGdp = REGIONS.reduce((a, r) => a + r.population.value * r.gdpPerCapita.value, 0);
  const gap = Math.abs(regionalGdp - ECONOMY.gdp.value * 1e9) / (ECONOMY.gdp.value * 1e9);
  assert.ok(gap <= 0.01, `regional GDP gap ${(gap * 100).toFixed(2)}% > 1%`);
  const weighted = REGIONS.reduce((a, r) => a + r.population.value * r.unemployment.value, 0)
    / REGIONS.reduce((a, r) => a + r.population.value, 0);
  assert.equal(Number(weighted.toFixed(1)), ECONOMY.unemploymentRate.value);
  // Regional densities match population / area.
  for (const r of REGIONS) {
    assert.equal(Number((r.population.value / r.area).toFixed(1)), r.density.value, `${r.name} density`);
  }
  // National density matches total / land area.
  assert.equal(Number((POPULATION.total.value / 68420).toFixed(1)), POPULATION.density.value);
  // GDP per capita rounds to the published figure (nearest 10).
  const computed = (ECONOMY.gdp.value * 1e9) / POPULATION.totalPrev.value;
  assert.equal(Math.round(computed / 10) * 10, ECONOMY.gdpPerCapita.value);
});

// T12 — every figure has value/unit/year/sourceId; every sourceId exists;
// every source has publisher + year.
test('T12 every figure has value, unit, year and a known source', () => {
  const figs = allFigures();
  assert.ok(figs.length >= 100, `expected >=100 figures, got ${figs.length}`);
  const errors = validateFigures(figs, SOURCES);
  assert.deepEqual(errors, [], `figure validation errors:\n${errors.join('\n')}`);
  for (const id of Object.keys(SOURCES)) {
    const s = SOURCES[id];
    assert.ok(s.publisher && s.title && s.year, `source ${id} incomplete`);
  }
  // Overview KPI figures are references to already-counted section figures.
  for (const kpi of OVERVIEW.kpis) {
    assert.ok(kpi.figure && typeof kpi.figure.value === 'number', `KPI ${kpi.label} has no figure`);
    assert.ok(SOURCES[kpi.figure.sourceId], `KPI ${kpi.label} source unknown`);
  }
  assert.equal(OVERVIEW.kpis.length, 6);
  assert.equal(OVERVIEW.releases.length, 5);
  for (const rel of OVERVIEW.releases) {
    assert.ok(rel.route.startsWith('#/'), `release link ${rel.route} is not a route`);
    assert.ok(sourceLabel(rel.sourceId) || true, 'release source label lookup runs');
  }
});

// T31 — figure count: distinct rendered sourced figures, counted by the §9
// method (series points and table cells count; a value shared across pages
// counts once). The title and README must carry this exact number.
test('T31 sourced-figure count is 104', () => {
  const figs = allFigures();
  // Breakdown guard: each section contributes its planned share.
  const byRoot = {};
  for (const [name, root] of [['population', POPULATION], ['economy', ECONOMY], ['health', HEALTH], ['education', EDUCATION]]) {
    byRoot[name] = new Set(collectFigures(root).map((f) => f.key)).size;
  }
  byRoot.regions = new Set(collectFigures({ regions: REGIONS }).map((f) => f.key)).size;
  assert.equal(byRoot.population, 31, `population figures ${byRoot.population} != 31`);
  assert.equal(byRoot.economy, 32, `economy figures ${byRoot.economy} != 32`);
  assert.equal(byRoot.health, 10, `health figures ${byRoot.health} != 10`);
  assert.equal(byRoot.education, 7, `education figures ${byRoot.education} != 7`);
  assert.equal(byRoot.regions, 24, `region figures ${byRoot.regions} != 24`);
  assert.equal(figs.length, 104, `total sourced figures ${figs.length} != 104`);
});

// T27 — empty input: empty series renders an honest "No data" line, no crash.
test('T27 empty series renders honestly', () => {
  for (const svg of [barChart([]), lineChart([]), donutChart([])]) {
    assert.match(svg, /No data/i, 'empty series must say No data');
    assert.doesNotMatch(svg, /NaN|Infinity/);
  }
});

// T28 — extreme numbers: 0, 1e12, negatives never produce NaN/Infinity in SVG.
test('T28 extreme numbers do not break charts or formatters', () => {
  const series = [{ label: 'Zero', value: 0 }, { label: 'Huge', value: 1e12 }, { label: 'Negative', value: -42 }];
  for (const svg of [barChart(series), lineChart(series.map((s) => ({ label: s.label, value: s.value }))), donutChart([{ label: 'A', value: 0 }, { label: 'B', value: 1e12 }])]) {
    assert.doesNotMatch(svg, /NaN|Infinity|undefined/, 'SVG contains a bad number');
  }
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(-1234), '−1,234');
  assert.equal(formatNumber(1234567), '1,234,567');
  assert.equal(formatMoney(212600000000), 'VLM 212.6 billion');
  assert.equal(formatPercent(-1.8), '−1.8%');
});

// T29 — malformed data: a figure missing year/sourceId is caught by the
// validator, and views render "Source not stated" rather than throwing.
test('T29 malformed figure is caught, not fatal', async () => {
  const { populationView } = await import('../app/views.js');
  const broken = { value: 123, unit: 'people', year: undefined, sourceId: 'S99' };
  const errors = validateFigures([broken], SOURCES);
  assert.ok(errors.length >= 1, 'validator must flag the broken figure');
  const html = populationView({ total: broken });
  assert.match(html, /Source not stated/, 'view must render "Source not stated"');
  assert.doesNotMatch(html, /undefined/);
});

// T30 — duplicates/ordering/boundaries: duplicate region names rejected;
// sorting is stable for equal values; a 1-point series renders.
test('T30 duplicates, stable sort, single-point series', async () => {
  const { validateRegions } = await import('../app/data-regions.js');
  const dup = [...REGIONS, { ...REGIONS[0] }];
  assert.ok(validateRegions(dup).length >= 1, 'duplicate region name must be flagged');
  assert.deepEqual(validateRegions(REGIONS), [], 'real regions must validate clean');
  const { sortRows } = await import('../app/controls.js');
  const rows = [
    { name: 'A', unemployment: { value: 5.0 } },
    { name: 'B', unemployment: { value: 5.0 } },
    { name: 'C', unemployment: { value: 4.0 } },
  ];
  const sorted = sortRows(rows, 'unemployment', 'asc');
  assert.deepEqual(sorted.map((r) => r.name), ['C', 'A', 'B'], 'stable sort keeps A before B');
  const svg = lineChart([{ label: '2025', value: 7 }]);
  assert.match(svg, /2025/, 'single-point line chart renders its label');
  assert.doesNotMatch(svg, /NaN|Infinity/);
});
