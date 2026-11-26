// Overview figures: the six headline indicators and the latest releases.
// KPI figures are references to the section data files — one source of truth,
// so a value shown on two pages is still one figure.
import { POPULATION } from './data-population.js';
import { ECONOMY } from './data-economy.js';

export const OVERVIEW = {
  kpis: [
    { id: 'population', label: 'Population', figure: POPULATION.total, note: '+34,000 people on 2024' },
    { id: 'gdp-per-capita', label: 'GDP per capita', figure: ECONOMY.gdpPerCapita, note: 'Total GDP VLM 212.6 billion in 2024' },
    { id: 'unemployment', label: 'Unemployment rate', figure: ECONOMY.unemploymentRate, note: 'Employment rate 74.8% in 2025' },
    { id: 'life-expectancy', label: 'Life expectancy', figure: POPULATION.lifeExpectancy.overall, note: 'Women 83.9 years, men 78.8 years' },
    { id: 'inflation', label: 'Inflation (CPI)', figure: ECONOMY.cpiSeries[5], note: '2024: 3.4% a year' },
    { id: 'median-wage', label: 'Median monthly wage', figure: ECONOMY.medianWage, note: 'Mean wage VLM 4,120 per month' },
  ],
  releases: [
    { title: 'Population estimates 2025', date: '12 Nov 2026', route: '#/population' },
    { title: 'National accounts 2024', date: '28 Oct 2026', route: '#/economy' },
    { title: 'Labour Force Survey, September 2025', date: '15 Oct 2026', route: '#/economy' },
    { title: 'Health statistics 2024', date: '30 Sep 2026', route: '#/health' },
    { title: 'School census 2025', date: '12 Sep 2026', route: '#/education' },
  ],
};
