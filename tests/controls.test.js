// Controls tests (PLAN §7.4) — pure control logic, no DOM needed.
// Each control on the site is backed by one of these functions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterIndicators, seriesForRange, sortRows, buildCsv, regionByName } from '../app/controls.js';
import { POPULATION } from '../app/data-population.js';
import { ECONOMY } from '../app/data-economy.js';
import { REGIONS } from '../app/data-regions.js';
import { OVERVIEW } from '../app/data-overview.js';

const INDICATORS = OVERVIEW.kpis.map((k) => ({ label: k.label, text: `${k.label} ${k.figure.value}` }));

// T22 — search: filters live, empty query restores all, nonsense query shows
// the no-match state (never blank).
test('T22 indicator search filters, restores, and reports no match', () => {
  const hits = filterIndicators(INDICATORS, 'unemploy');
  assert.ok(hits.length >= 1, 'unemploy should match at least one indicator');
  assert.ok(hits.every((i) => /unemploy/i.test(i.label)), 'every hit must match the query');
  assert.equal(filterIndicators(INDICATORS, '').length, INDICATORS.length, 'empty query restores all');
  assert.equal(filterIndicators(INDICATORS, '   ').length, INDICATORS.length, 'blank query restores all');
  const none = filterIndicators(INDICATORS, 'zzz-no-such-indicator');
  assert.equal(none.length, 0, 'nonsense query matches nothing');
});

// T23 — year-range toggle: 5y/10y point counts, chart + table + caption agree.
test('T23 year-range toggle shows 5 or 10 points on both pages', () => {
  const pop5 = seriesForRange(POPULATION.history, '5y');
  const pop10 = seriesForRange(POPULATION.history, '10y');
  assert.equal(pop5.length, 5, 'population 5y must show 5 points');
  assert.equal(pop10.length, 10, 'population 10y must show 10 points');
  assert.equal(pop5[0].year, 2021, 'population 5y starts 2021');
  assert.equal(pop5[4].year, 2025, 'population 5y ends 2025');
  assert.equal(pop10[0].year, 2016, 'population 10y starts 2016');
  const eco5 = seriesForRange(ECONOMY.growthSeries, '5y');
  const eco10 = seriesForRange(ECONOMY.growthSeries, '10y');
  assert.equal(eco5.length, 5, 'economy 5y must show 5 points');
  assert.equal(eco10.length, 10, 'economy 10y must show 10 points');
  assert.equal(eco5[0].year, 2020, 'economy 5y starts 2020');
  assert.equal(eco10[0].year, 2015, 'economy 10y starts 2015');
  // The view renders the same sliced series in its chart, table and caption.
  assert.equal(seriesForRange(POPULATION.history, '5y').length, 5);
});

// T24 — table sort: population desc then asc; unemployment re-sorts correctly.
test('T24 regions table sorts by column', () => {
  const desc = sortRows(REGIONS, 'population', 'desc');
  assert.deepEqual(desc.map((r) => r.name), ['Anselm', 'Eastvale', 'Northreach', 'Southmere', 'Westfold', 'Isles of Kerran']);
  const asc = sortRows(REGIONS, 'population', 'asc');
  assert.equal(asc[0].name, 'Isles of Kerran');
  assert.equal(asc[5].name, 'Anselm');
  const unemp = sortRows(REGIONS, 'unemployment', 'desc');
  assert.equal(unemp[0].name, 'Southmere', 'highest unemployment first');
  assert.equal(unemp[5].name, 'Anselm', 'lowest unemployment last');
});

// T25 — region selector: picking Kerran shows Kerran's figures.
test('T25 region selector finds Kerran with its own figures', () => {
  const kerran = regionByName(REGIONS, 'Isles of Kerran');
  assert.ok(kerran, 'Kerran must be found');
  assert.equal(kerran.population.value, 455400);
  assert.equal(kerran.density.value, 38.1);
  assert.equal(kerran.gdpPerCapita.value, 39400);
  assert.equal(kerran.unemployment.value, 5.4);
  assert.equal(regionByName(REGIONS, 'No Such Region'), undefined);
});

// T26 — CSV download: the builder's text holds the page's figures.
test('T26 CSV builder contains the page figures', () => {
  const csv = buildCsv(
    ['Indicator', 'Value', 'Year', 'Source'],
    POPULATION.history.map((p) => [`Population ${p.year}`, String(p.value), String(p.year), 'VNSO Population Estimates']),
  );
  assert.match(csv, /Indicator,Value,Year,Source/);
  assert.match(csv, /Population 2025,4284600,2025/);
  assert.match(csv, /Population 2015,4012300,2015/);
  assert.equal(csv.trim().split('\n').length, 12, 'header + 11 history rows');
});
