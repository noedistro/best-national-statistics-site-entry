// Working controls: pure logic (tested without a DOM) plus the DOM wiring
// main.js calls after each render. Every control on the site lives here.
import { POPULATION } from './data-population.js';
import { ECONOMY } from './data-economy.js';
import { REGIONS } from './data-regions.js';
import { populationChartHtml, economyChartHtml, regionsTableRows, regionDetailHtml } from './views.js';

// Search: case-insensitive substring match on label or text. Empty or blank
// queries restore the full list.
export function filterIndicators(items, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [...items];
  return items.filter((item) => `${item.label} ${item.text || ''}`.toLowerCase().includes(q));
}

// Year-range toggle: '5y' keeps the last 5 points, '10y' the last 10.
export function seriesForRange(series, range) {
  if (!Array.isArray(series)) return [];
  if (range === '5y') return series.slice(-5);
  if (range === '10y') return series.slice(-10);
  return [...series];
}

// Stable sort of data rows by a key whose value is a figure object
// ({ value }) or a plain number. Direction 'asc' or 'desc'.
export function sortRows(rows, key, direction = 'asc') {
  const dir = direction === 'desc' ? -1 : 1;
  const val = (row) => {
    const v = row[key];
    if (v && typeof v === 'object' && typeof v.value === 'number') return v.value;
    return typeof v === 'number' ? v : 0;
  };
  return rows
    .map((row, i) => ({ row, i }))
    .sort((a, b) => (val(a.row) - val(b.row)) * dir || a.i - b.i)
    .map(({ row }) => row);
}

export function regionByName(rows, name) {
  return rows.find((r) => r.name === name);
}

// CSV text for a download or a text fallback. Values are quoted when needed.
export function buildCsv(headers, rows) {
  const cell = (v) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers, ...rows].map((row) => row.map(cell).join(',')).join('\n');
}

// The CSV behind each data page, built from that page's data file.
export function csvForPage(route) {
  if (route === '#/population') {
    return buildCsv(
      ['Indicator', 'Value', 'Year', 'Source'],
      [
        ['Population', POPULATION.total.value, POPULATION.total.year, 'VNSO Population Register 2025'],
        ...POPULATION.history.map((p) => [`Population ${p.year}`, p.value, p.year, 'VNSO Population Estimates']),
        ...POPULATION.ageGroups.map((g) => [`Age ${g.label} (people)`, g.count.value, g.count.year, 'VNSO Population Register 2025']),
        ['Births', POPULATION.vital.births.value, 2024, 'VNSO Vital Statistics 2024'],
        ['Deaths', POPULATION.vital.deaths.value, 2024, 'VNSO Vital Statistics 2024'],
        ['Net migration', POPULATION.vital.netMigration.value, 2024, 'VNSO Vital Statistics 2024'],
      ],
    );
  }
  if (route === '#/economy') {
    return buildCsv(
      ['Indicator', 'Value', 'Year', 'Source'],
      [
        ['GDP (VLM billion)', ECONOMY.gdp.value, 2024, 'VNSO National Accounts 2024'],
        ['GDP per capita (VLM)', ECONOMY.gdpPerCapita.value, 2024, 'VNSO National Accounts 2024'],
        ...ECONOMY.growthSeries.map((p) => [`Real GDP growth ${p.year} (%)`, p.value, p.year, 'VNSO National Accounts 2024']),
        ...ECONOMY.cpiSeries.map((p) => [`CPI inflation ${p.year} (%)`, p.value, p.year, 'VNSO Consumer Price Index 2025']),
        ['Median monthly wage (VLM)', ECONOMY.medianWage.value, 2024, 'VNSO Household Income and Expenditure Survey 2024'],
        ['Exports (VLM billion)', ECONOMY.exports.value, 2024, 'VNSO National Accounts 2024'],
        ['Imports (VLM billion)', ECONOMY.imports.value, 2024, 'VNSO National Accounts 2024'],
      ],
    );
  }
  if (route === '#/regions') {
    return buildCsv(
      ['Region', 'Population 2025', 'Density per km2', 'GDP per capita 2024 (VLM)', 'Unemployment 2025 (%)'],
      REGIONS.map((r) => [r.name, r.population.value, r.density.value, r.gdpPerCapita.value, r.unemployment.value]),
    );
  }
  return buildCsv(['Indicator', 'Value', 'Year', 'Source'], []);
}

function downloadCsv(filename, text) {
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Wire every control on the freshly rendered page. Called by main.js after
// each route render; `route` is the current hash route.
export function wireControls(route) {
  const toggle = document.querySelector('#nav-toggle');
  const nav = document.querySelector('#site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  const search = document.querySelector('#indicator-search');
  if (search) {
    search.addEventListener('input', () => {
      const q = search.value.trim().toLowerCase();
      let visible = 0;
      document.querySelectorAll('#indicator-list li').forEach((li) => {
        const match = !q || li.textContent.toLowerCase().includes(q);
        li.hidden = !match;
        if (match) visible += 1;
      });
      const noMatch = document.querySelector('#no-match');
      if (noMatch) noMatch.hidden = visible !== 0;
    });
  }

  document.querySelectorAll('[data-range-group]').forEach((group) => {
    group.addEventListener('click', (event) => {
      const button = event.target.closest('[data-range]');
      if (!button) return;
      const range = button.getAttribute('data-range');
      group.querySelectorAll('[data-range]').forEach((b) => {
        b.classList.toggle('active', b === button);
        b.setAttribute('aria-pressed', String(b === button));
      });
      if (group.id === 'pop-range') {
        const html = populationChartHtml(range);
        document.querySelector('#pop-chart').innerHTML = html.chart;
        document.querySelector('#pop-table').innerHTML = html.table;
        document.querySelector('#pop-chart-caption').textContent = html.caption;
      }
      if (group.id === 'eco-range') {
        const html = economyChartHtml(range);
        document.querySelector('#eco-chart').innerHTML = html.chart;
        document.querySelector('#eco-table').innerHTML = html.table;
        document.querySelector('#eco-chart-caption').textContent = html.caption;
      }
    });
  });

  const table = document.querySelector('#regions-table');
  if (table) {
    let rows = [...REGIONS];
    let lastKey = 'population';
    let lastDir = 'desc';
    table.querySelectorAll('th[data-sort]').forEach((th) => {
      th.addEventListener('click', () => {
        const key = th.getAttribute('data-sort');
        const dir = key === lastKey && lastDir === 'desc' ? 'asc' : 'desc';
        lastKey = key;
        lastDir = dir;
        rows = sortRows(rows, key, dir);
        table.querySelector('tbody').innerHTML = regionsTableRows(rows);
        table.querySelectorAll('th[data-sort]').forEach((other) => {
          other.removeAttribute('aria-sort');
          other.querySelector('.sort-mark')?.remove();
        });
        th.setAttribute('aria-sort', dir === 'desc' ? 'descending' : 'ascending');
        const mark = document.createElement('span');
        mark.className = 'sort-mark';
        mark.textContent = dir === 'desc' ? ' ▼' : ' ▲';
        th.appendChild(mark);
      });
    });
    const select = document.querySelector('#region-select');
    if (select) {
      select.addEventListener('change', () => {
        const region = regionByName(REGIONS, select.value);
        if (region) document.querySelector('#region-detail').innerHTML = regionDetailHtml(region);
      });
    }
    table.querySelector('tbody').addEventListener('click', (event) => {
      const row = event.target.closest('tr[data-region]');
      if (!row) return;
      const region = regionByName(REGIONS, row.getAttribute('data-region'));
      if (!region) return;
      document.querySelector('#region-detail').innerHTML = regionDetailHtml(region);
      const sel = document.querySelector('#region-select');
      if (sel) sel.value = region.name;
    });
  }

  document.querySelectorAll('[data-csv]').forEach((button) => {
    button.addEventListener('click', () => {
      const name = button.getAttribute('data-csv');
      downloadCsv(`${name}.csv`, csvForPage(route));
    });
  });

  // Text fallback for the CSV: shown in a <details> block on every data page.
  document.querySelectorAll('[data-csv-fallback]').forEach((pre) => {
    pre.textContent = csvForPage(route);
  });
}
