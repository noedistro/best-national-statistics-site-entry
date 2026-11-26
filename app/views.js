// Page templates: each view takes its data file plus the format/chart
// helpers and returns HTML. Every rendered figure carries its source + year;
// a figure with a missing source renders "Source not stated", never a crash.
import { formatNumber, formatDecimal, formatPercent, escapeHtml } from './format.js';
import { barChart, lineChart, donutChart } from './charts.js';
import { sourceLabel } from './data-sources.js';
import { POPULATION } from './data-population.js';
import { ECONOMY } from './data-economy.js';
import { HEALTH } from './data-health.js';
import { EDUCATION } from './data-education.js';
import { REGIONS } from './data-regions.js';
import { SOURCES } from './data-sources.js';
import { OVERVIEW } from './data-overview.js';
import { seriesForRange } from './controls.js';

function valueText(fig) {
  if (!fig || typeof fig.value !== 'number' || !Number.isFinite(fig.value)) return '—';
  const unit = fig.unit || '';
  if (unit === 'VLM billion') return `VLM ${formatDecimal(fig.value, 1)} billion`;
  if (unit === 'VLM') return `VLM ${formatNumber(fig.value)}`;
  if (unit === 'VLM per month') return `VLM ${formatNumber(fig.value)}`;
  if (unit === '%') return formatPercent(fig.value, 1);
  if (unit === '% of GDP' || unit === '% of employment' || unit === '% of adults') return formatPercent(fig.value, 1);
  if (unit === 'years') return `${formatDecimal(fig.value, 1)} years`;
  if (unit === 'children per woman') return formatDecimal(fig.value, 2);
  if (unit === 'people per km²') return formatDecimal(fig.value, 1);
  if (unit === 'per 1,000 people') return `${formatDecimal(fig.value, 1)} per 1,000 people`;
  if (unit === 'per 1,000 live births') return `${formatDecimal(fig.value, 1)} per 1,000 live births`;
  if (unit === 'pupils per teacher') return formatDecimal(fig.value, 1);
  return formatNumber(fig.value);
}

function sourceText(fig) {
  if (!fig || typeof fig.year !== 'number' || typeof fig.sourceId !== 'string' || !SOURCES[fig.sourceId]) {
    return 'Source not stated';
  }
  return sourceLabel(fig.sourceId);
}

function figureRow(label, fig) {
  return `<tr><th scope="row">${escapeHtml(label)}</th><td class="num">${valueText(fig)}</td><td class="num">${fig && typeof fig.year === 'number' ? fig.year : '—'}</td><td class="source">${escapeHtml(sourceText(fig))}</td></tr>`;
}

function figureCard(label, fig, note) {
  return `<div class="figure-card"><p class="figure-label">${escapeHtml(label)}</p><p class="figure-value">${valueText(fig)}</p><p class="source">${escapeHtml(sourceText(fig))}</p>${note ? `<p class="figure-note">${escapeHtml(note)}</p>` : ''}</div>`;
}

// --- Overview -------------------------------------------------------------
export function overviewView() {
  const cards = OVERVIEW.kpis.map((kpi) => `<li class="kpi-card" data-label="${escapeHtml(kpi.label)}"><p class="kpi-label">${escapeHtml(kpi.label)}</p><p class="kpi-value">${valueText(kpi.figure)}</p><p class="kpi-year">${kpi.figure.year}</p><p class="kpi-note">${escapeHtml(kpi.note)}</p><p class="source">${escapeHtml(sourceText(kpi.figure))}</p></li>`).join('');
  const ageBars = barChart(POPULATION.ageGroups.map((g) => ({ label: g.label, value: g.share.value })));
  const gdpLine = lineChart(seriesForRange(ECONOMY.growthSeries, '5y').map((p) => ({ label: String(p.year), value: p.value })));
  const releases = OVERVIEW.releases.map((r) => `<tr><td>${escapeHtml(r.date)}</td><td><a href="${escapeHtml(r.route)}">${escapeHtml(r.title)}</a></td></tr>`).join('');
  return `
  <h1>Velmarra in numbers</h1>
  <p class="lede">The latest official statistics for the Republic of Velmarra — every figure with its source and year.</p>
  <label class="search-label" for="indicator-search">Search indicators</label>
  <input id="indicator-search" type="search" placeholder="Try “unemployment” or “wages”" autocomplete="off">
  <p id="no-match" hidden>No indicators match your search. Clear the search box to see them all again.</p>
  <ul id="indicator-list" class="kpi-grid">${cards}</ul>
  <section aria-labelledby="age-heading">
    <h2 id="age-heading">Who lives in Velmarra</h2>
    <figure><figcaption>Share of the population by age group, 2025 — VNSO Population Register 2025</figcaption>${ageBars}</figure>
    <p class="source">Source: VNSO Population Register 2025. The three groups count 762,659, 2,802,128 and 719,813 people.</p>
  </section>
  <section aria-labelledby="growth-heading">
    <h2 id="growth-heading">How the economy grew</h2>
    <figure><figcaption>Real GDP growth, 2020–2024 — VNSO National Accounts 2024</figcaption>${gdpLine}</figure>
    <p class="source">Source: VNSO National Accounts 2024.</p>
  </section>
  <section aria-labelledby="releases-heading">
    <h2 id="releases-heading">Latest releases</h2>
    <table><caption>Most recent publications from the Velmarra National Statistics Office</caption><thead><tr><th scope="col">Published</th><th scope="col">Release</th></tr></thead><tbody>${releases}</tbody></table>
  </section>
  <section aria-labelledby="about-heading" class="about-strip">
    <h2 id="about-heading">About this site</h2>
    <p>Velmarra is a fictional country. The figures here are illustrative statistics published by the fictional Velmarra National Statistics Office, each with the source and year it comes from. No real person's data is shown anywhere on this site.</p>
  </section>`;
}

// --- Population -----------------------------------------------------------
export function populationChartHtml(range = '10y') {
  const series = seriesForRange(POPULATION.history, range);
  const chart = lineChart(series.map((p) => ({ label: String(p.year), value: p.value })));
  const table = `<table><caption>Population by year</caption><thead><tr><th scope="col">Year</th><th scope="col">Population</th></tr></thead><tbody>${POPULATION.history.map((p) => `<tr><td>${p.year}</td><td class="num">${formatNumber(p.value)}</td></tr>`).join('')}</tbody></table>`;
  const caption = `Population ${series[0].year}–${series[series.length - 1].year} — VNSO Population Estimates, ${series[0].year}–2025`;
  return { chart, table, caption };
}

export function populationView(data = {}) {
  const d = { ...POPULATION, ...(data || {}) };
  const chartHtml = populationChartHtml('10y');
  const ageBars = barChart(d.ageGroups.map((g) => ({ label: g.label, value: g.share.value })));
  const vital = d.vital || {};
  return `
  <h1>Population</h1>
  <p class="lede">How many people live in Velmarra, how the population has changed, and where people live.</p>
  <div class="callout"><p class="callout-value">${valueText(d.total)}</p><p>people lived in Velmarra in ${d.total && d.total.year ? d.total.year : ''} — ${valueText(d.change)} more than in 2024.</p><p class="source">${escapeHtml(sourceText(d.total))}</p></div>
  <section aria-labelledby="pop-trend">
    <h2 id="pop-trend">Population 2015–2025</h2>
    <div class="range-toggle" id="pop-range" data-range-group role="group" aria-label="Year range">
      <button type="button" data-range="5y" aria-pressed="false">Last 5 years</button>
      <button type="button" data-range="10y" class="active" aria-pressed="true">Last 10 years</button>
    </div>
    <figure><figcaption id="pop-chart-caption">${escapeHtml(chartHtml.caption)}</figcaption><div id="pop-chart">${chartHtml.chart}</div></figure>
    <div id="pop-table">${chartHtml.table}</div>
    <p class="source">Source: VNSO Population Estimates 2015–2025; 2025 from the VNSO Population Register 2025.</p>
  </section>
  <section aria-labelledby="pop-age">
    <h2 id="pop-age">Age structure, 2025</h2>
    <figure><figcaption>Share of the population by age group — VNSO Population Register 2025</figcaption>${ageBars}</figure>
    <table><caption>Age groups, 2025</caption><thead><tr><th scope="col">Age group</th><th scope="col">Share</th><th scope="col">People</th></tr></thead><tbody>${d.ageGroups.map((g) => `<tr><td>${escapeHtml(g.label)}</td><td class="num">${formatPercent(g.share.value, 1)}</td><td class="num">${formatNumber(g.count.value)}</td></tr>`).join('')}</tbody></table>
    <p class="source">Source: VNSO Population Register 2025. Median age ${valueText(d.medianAge)}; fertility rate ${valueText(d.fertility)}.</p>
  </section>
  <section aria-labelledby="pop-vital">
    <h2 id="pop-vital">Births, deaths and migration, 2024</h2>
    <table><caption>Vital statistics, 2024</caption><thead><tr><th scope="col">Measure</th><th scope="col">Number</th><th scope="col">Year</th><th scope="col">Source</th></tr></thead><tbody>${figureRow('Births', vital.births)}${figureRow('Deaths', vital.deaths)}${figureRow('Natural change', vital.naturalChange)}${figureRow('Net migration', vital.netMigration)}${figureRow('Total change', vital.totalChange)}</tbody></table>
    <p>Births minus deaths plus net migration equals the total change of 34,000 people. See the <a href="#/regions">regions page</a> for where people live.</p>
  </section>
  <p><button type="button" data-csv="velmarra-population">Download these figures (CSV)</button></p>
  <details class="csv-fallback"><summary>See these figures as text</summary><pre data-csv-fallback></pre></details>`;
}

// --- Economy --------------------------------------------------------------
export function economyChartHtml(range = '10y') {
  const series = seriesForRange(ECONOMY.growthSeries, range);
  const chart = lineChart(series.map((p) => ({ label: String(p.year), value: p.value })));
  const table = `<table><caption>Real GDP growth by year</caption><thead><tr><th scope="col">Year</th><th scope="col">Growth</th></tr></thead><tbody>${ECONOMY.growthSeries.map((p) => `<tr><td>${p.year}</td><td class="num">${formatPercent(p.value, 1)}</td></tr>`).join('')}</tbody></table>`;
  const caption = `Real GDP growth ${series[0].year}–${series[series.length - 1].year} — VNSO National Accounts 2024`;
  return { chart, table, caption };
}

export function economyView() {
  const chartHtml = economyChartHtml('10y');
  const donut = donutChart([
    { label: 'Services', value: ECONOMY.gdpSectors.services.value },
    { label: 'Industry', value: ECONOMY.gdpSectors.industry.value },
    { label: 'Agriculture', value: ECONOMY.gdpSectors.agriculture.value },
  ]);
  const empBars = barChart([
    { label: 'Services', value: ECONOMY.employmentSectors.services.value },
    { label: 'Industry', value: ECONOMY.employmentSectors.industry.value },
    { label: 'Agriculture', value: ECONOMY.employmentSectors.agriculture.value },
  ]);
  const cpi = ECONOMY.cpiSeries.map((p) => `<tr><td>${p.year}</td><td class="num">${formatPercent(p.value, 1)}</td></tr>`).join('');
  return `
  <h1>Economy</h1>
  <p class="lede">What Velmarra produces, what people earn, and what prices do.</p>
  <div class="callout"><p class="callout-value">${valueText(ECONOMY.gdp)}</p><p>gross domestic product in 2024 — ${valueText(ECONOMY.gdpPerCapita)} per person.</p><p class="source">${escapeHtml(sourceText(ECONOMY.gdp))}</p></div>
  <section aria-labelledby="eco-growth">
    <h2 id="eco-growth">Growth, 2015–2024</h2>
    <div class="range-toggle" id="eco-range" data-range-group role="group" aria-label="Year range">
      <button type="button" data-range="5y" aria-pressed="false">Last 5 years</button>
      <button type="button" data-range="10y" class="active" aria-pressed="true">Last 10 years</button>
    </div>
    <figure><figcaption id="eco-chart-caption">${escapeHtml(chartHtml.caption)}</figcaption><div id="eco-chart">${chartHtml.chart}</div></figure>
    <div id="eco-table">${chartHtml.table}</div>
    <p class="source">Source: VNSO National Accounts 2024. Growth is real, inflation-adjusted growth.</p>
  </section>
  <section aria-labelledby="eco-sectors">
    <h2 id="eco-sectors">What the economy is made of</h2>
    <figure><figcaption>GDP by sector, 2024 — VNSO National Accounts 2024</figcaption>${donut}</figure>
    <figure><figcaption>Employment by sector, 2025 — VNSO Labour Force Survey 2025</figcaption>${empBars}</figure>
    <table><caption>Jobs and pay</caption><thead><tr><th scope="col">Measure</th><th scope="col">Value</th><th scope="col">Year</th><th scope="col">Source</th></tr></thead><tbody>${figureRow('Employment rate (ages 15–64)', ECONOMY.employmentRate)}${figureRow('Unemployment rate', ECONOMY.unemploymentRate)}${figureRow('Median monthly wage', ECONOMY.medianWage)}${figureRow('Mean monthly wage', ECONOMY.meanWage)}</tbody></table>
  </section>
  <section aria-labelledby="eco-prices">
    <h2 id="eco-prices">Prices and trade</h2>
    <table><caption>Consumer price inflation, annual average</caption><thead><tr><th scope="col">Year</th><th scope="col">Inflation</th></tr></thead><tbody>${cpi}</tbody></table>
    <p class="source">Source: VNSO Consumer Price Index 2025.</p>
    <table><caption>Trade and public debt, 2024</caption><thead><tr><th scope="col">Measure</th><th scope="col">Value</th><th scope="col">Year</th><th scope="col">Source</th></tr></thead><tbody>${figureRow('Exports', ECONOMY.exports)}${figureRow('Imports', ECONOMY.imports)}${figureRow('Trade surplus', ECONOMY.tradeSurplus)}${figureRow('General government debt', ECONOMY.govDebt)}</tbody></table>
  </section>
  <p><button type="button" data-csv="velmarra-economy">Download these figures (CSV)</button></p>
  <details class="csv-fallback"><summary>See these figures as text</summary><pre data-csv-fallback></pre></details>`;
}

// --- Health ---------------------------------------------------------------
export function healthView() {
  const le = POPULATION.lifeExpectancy;
  const mortality = lineChart(HEALTH.infantMortalitySeries.map((p) => ({ label: String(p.year), value: p.value })));
  const habits = barChart([
    { label: 'Smoking', value: HEALTH.smoking.value },
    { label: 'Obesity', value: HEALTH.obesity.value },
  ]);
  return `
  <h1>Health</h1>
  <p class="lede">How long people in Velmarra live, and the health of the population.</p>
  <div class="callout"><p class="callout-value">${valueText(le.overall)}</p><p>years of life expectancy at birth in 2024 — ${valueText(le.women)} for women, ${valueText(le.men)} for men.</p><p class="source">${escapeHtml(sourceText(le.overall))}</p></div>
  <section aria-labelledby="health-infants">
    <h2 id="health-infants">Infant mortality is falling</h2>
    <figure><figcaption>Infant deaths per 1,000 live births, 2020–2024 — Ministry of Health, Annual Health Statistics 2024</figcaption>${mortality}</figure>
    <table><caption>Infant mortality by year</caption><thead><tr><th scope="col">Year</th><th scope="col">Deaths per 1,000 live births</th></tr></thead><tbody>${HEALTH.infantMortalitySeries.map((p) => `<tr><td>${p.year}</td><td class="num">${formatDecimal(p.value, 1)}</td></tr>`).join('')}</tbody></table>
  </section>
  <section aria-labelledby="health-care">
    <h2 id="health-care">Care and spending</h2>
    <table><caption>Health system, 2024</caption><thead><tr><th scope="col">Measure</th><th scope="col">Value</th><th scope="col">Year</th><th scope="col">Source</th></tr></thead><tbody>${figureRow('Hospital beds', HEALTH.beds)}${figureRow('Doctors', HEALTH.doctors)}${figureRow('Health spending', HEALTH.spending)}</tbody></table>
    <p class="source">Source: Ministry of Health, Annual Health Statistics 2024.</p>
  </section>
  <section aria-labelledby="health-habits">
    <h2 id="health-habits">Health habits, 2024</h2>
    <figure><figcaption>Share of adults, 2024 — Ministry of Health, Annual Health Statistics 2024</figcaption>${habits}</figure>
    <table><caption>Adults, 2024</caption><thead><tr><th scope="col">Measure</th><th scope="col">Value</th><th scope="col">Year</th><th scope="col">Source</th></tr></thead><tbody>${figureRow('Adults who smoke', HEALTH.smoking)}${figureRow('Adults with obesity', HEALTH.obesity)}</tbody></table>
  </section>`;
}

// --- Education ------------------------------------------------------------
export function educationView() {
  const enrol = barChart([
    { label: 'Primary', value: EDUCATION.enrolment.primary.value },
    { label: 'Secondary', value: EDUCATION.enrolment.secondary.value },
    { label: 'Tertiary', value: EDUCATION.enrolment.tertiary.value },
  ]);
  return `
  <h1>Education</h1>
  <p class="lede">Schooling in Velmarra, from the first classroom to university.</p>
  <div class="callout"><p class="callout-value">${valueText(EDUCATION.literacy)}</p><p>of people aged 15 and over can read and write (2025).</p><p class="source">${escapeHtml(sourceText(EDUCATION.literacy))}</p></div>
  <section aria-labelledby="edu-enrol">
    <h2 id="edu-enrol">Enrolment, 2025</h2>
    <figure><figcaption>Net enrolment by level, 2025 — Ministry of Education, School Census 2025</figcaption>${enrol}</figure>
    <table><caption>Net enrolment by level, 2025</caption><thead><tr><th scope="col">Level</th><th scope="col">Enrolment</th><th scope="col">Year</th><th scope="col">Source</th></tr></thead><tbody>${figureRow('Primary', EDUCATION.enrolment.primary)}${figureRow('Secondary', EDUCATION.enrolment.secondary)}${figureRow('Tertiary', EDUCATION.enrolment.tertiary)}</tbody></table>
  </section>
  <section aria-labelledby="edu-quality">
    <h2 id="edu-quality">Completion, staffing and spending</h2>
    <table><caption>Education outcomes</caption><thead><tr><th scope="col">Measure</th><th scope="col">Value</th><th scope="col">Year</th><th scope="col">Source</th></tr></thead><tbody>${figureRow('Upper-secondary completion', EDUCATION.completion)}${figureRow('Pupils per teacher, primary', EDUCATION.pupilTeacher)}${figureRow('Education spending', EDUCATION.spending)}</tbody></table>
  </section>`;
}

// --- Regions --------------------------------------------------------------
export function regionsTableRows(rows) {
  return rows.map((r) => `<tr data-region="${escapeHtml(r.name)}"><th scope="row">${escapeHtml(r.name)}</th><td class="num">${formatNumber(r.population.value)}</td><td class="num">${formatDecimal(r.density.value, 1)}</td><td class="num">${formatMoneyVlm(r.gdpPerCapita.value)}</td><td class="num">${formatPercent(r.unemployment.value, 1)}</td></tr>`).join('');
}

function formatMoneyVlm(value) {
  return `VLM ${formatNumber(value)}`;
}

export function regionDetailHtml(region) {
  return `<h3>${escapeHtml(region.name)}</h3>
  <dl>
    <div><dt>Population (2025)</dt><dd>${formatNumber(region.population.value)}</dd></div>
    <div><dt>Density</dt><dd>${formatDecimal(region.density.value, 1)} people per km²</dd></div>
    <div><dt>GDP per capita (2024)</dt><dd>VLM ${formatNumber(region.gdpPerCapita.value)}</dd></div>
    <div><dt>Unemployment (2025)</dt><dd>${formatPercent(region.unemployment.value, 1)}</dd></div>
    <div><dt>Land area</dt><dd>${formatNumber(region.area)} km²</dd></div>
  </dl>
  <p class="source">Sources: VNSO Population Register 2025; VNSO Regional Accounts 2024; VNSO Labour Force Survey 2025.</p>`;
}

export function regionsView() {
  const popBars = barChart(REGIONS.map((r) => ({ label: r.name, value: r.population.value })));
  const options = REGIONS.map((r) => `<option value="${escapeHtml(r.name)}"${r.name === 'Anselm' ? ' selected' : ''}>${escapeHtml(r.name)}</option>`).join('');
  return `
  <h1>Regions</h1>
  <p class="lede">Velmarra has six regions. Select a column heading to sort the table, or a region to see its figures in detail.</p>
  <table id="regions-table"><caption>Regions of Velmarra — click a column heading to sort</caption><thead><tr><th scope="col">Region</th><th scope="col" data-sort="population" aria-sort="descending">Population, 2025 <span class="sort-mark"> ▼</span></th><th scope="col" data-sort="density">Density per km²</th><th scope="col" data-sort="gdpPerCapita">GDP per capita, 2024 (VLM)</th><th scope="col" data-sort="unemployment">Unemployment, 2025</th></tr></thead><tbody>${regionsTableRows([...REGIONS].sort((a, b) => b.population.value - a.population.value))}</tbody></table>
  <p class="source">Sources: VNSO Population Register 2025; VNSO Regional Accounts 2024; VNSO Labour Force Survey 2025.</p>
  <section aria-labelledby="regions-chart">
    <h2 id="regions-chart">Population by region, 2025</h2>
    <figure><figcaption>People per region — VNSO Population Register 2025</figcaption>${popBars}</figure>
  </section>
  <section aria-labelledby="regions-detail">
    <h2 id="regions-detail">Region in detail</h2>
    <label for="region-select">Choose a region</label>
    <select id="region-select">${options}</select>
    <div id="region-detail">${regionDetailHtml(REGIONS[0])}</div>
    <p>Regional GDP per capita is rounded to the nearest VLM 100, so the six regions sum to about VLM 212.1 billion against the national VLM 212.6 billion. The methodology page explains the reconciliation.</p>
  </section>
  <p><button type="button" data-csv="velmarra-regions">Download these figures (CSV)</button></p>
  <details class="csv-fallback"><summary>See these figures as text</summary><pre data-csv-fallback></pre></details>`;
}

// --- Methodology & sources -------------------------------------------------
export function methodologyView() {
  const rows = Object.values(SOURCES).map((s) => `<tr><th scope="row">${escapeHtml(s.id)}</th><td>${escapeHtml(s.publisher)}</td><td>${escapeHtml(s.title)}</td><td class="num">${s.year}</td><td>${escapeHtml(s.coverage)}</td></tr>`).join('');
  return `
  <h1>Methodology &amp; sources</h1>
  <p class="lede">How every figure on this site is produced, and where it comes from.</p>
  <section aria-labelledby="sources-table">
    <h2 id="sources-table">Source register</h2>
    <table><caption>Every dataset quoted on this site</caption><thead><tr><th scope="col">ID</th><th scope="col">Publisher</th><th scope="col">Dataset</th><th scope="col">Year</th><th scope="col">Coverage</th></tr></thead><tbody>${rows}</tbody></table>
  </section>
  <section aria-labelledby="reconciliation">
    <h2 id="reconciliation">Reconciliation notes</h2>
    <ul>
      <li>GDP per capita is published rounded to the nearest VLM 10: VLM 212.6 billion divided by the 2024 population of 4,250,600 is VLM 50,016, published as VLM 50,020.</li>
      <li>Regional GDP per capita is rounded to the nearest VLM 100, so the six regions sum to about VLM 212.1 billion against the national VLM 212.6 billion — a gap of 0.24%.</li>
      <li>National density (62.6 people per km²) uses the total land area of 68,420 km². Regional densities use each region's own area; the six regions cover 63,590 km² of inhabited land, and the remaining 4,830 km² is uninhabited highland reserve.</li>
      <li>Regional unemployment, weighted by population, is 4.57%, published as 4.6%.</li>
    </ul>
  </section>
  <section aria-labelledby="revisions">
    <h2 id="revisions">Revision policy</h2>
    <p>Figures are revised when their source is revised. A revision changes the figure and the year on this page together, and the previous value is kept in the release archive. Nothing on this site is estimated without saying so.</p>
  </section>
  <section aria-labelledby="about-site">
    <h2 id="about-site">About this site</h2>
    <p>Velmarra is a fictional country, and the Velmarra National Statistics Office is a fictional institution. The figures are illustrative statistics written for this site; they describe no real country and no real person. Every figure carries the source and year it comes from, so a reader can check exactly what stands behind each number.</p>
    <p>How to cite a figure: “Population 4,284,600 (2025), Velmarra National Statistics Office, Population Register 2025.”</p>
  </section>`;
}

// --- Not found --------------------------------------------------------------
export function notFoundView(path) {
  return `
  <h1>No such page</h1>
  <p>There is no page at <code>${escapeHtml(path)}</code> on this site. The address may have been typed wrong, or the page may have moved.</p>
  <p><a href="#/">Back to the overview</a></p>`;
}

// Re-exported for the controls module's chart re-render.
export { seriesForRange };
