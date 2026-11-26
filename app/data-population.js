// Population figures for the Republic of Velmarra.
// Every figure carries its value, unit, year and source id — see data-sources.js.
export const POPULATION = {
  total: { value: 4284600, unit: 'people', year: 2025, sourceId: 'S1' },
  totalPrev: { value: 4250600, unit: 'people', year: 2024, sourceId: 'S2' },
  change: { value: 34000, unit: 'people', year: 2025, sourceId: 'S2' },
  density: { value: 62.6, unit: 'people per km²', year: 2025, sourceId: 'S1' },
  medianAge: { value: 41.2, unit: 'years', year: 2025, sourceId: 'S1' },
  fertility: { value: 1.62, unit: 'children per woman', year: 2024, sourceId: 'S11' },
  lifeExpectancy: {
    overall: { value: 81.4, unit: 'years', year: 2024, sourceId: 'S11' },
    women: { value: 83.9, unit: 'years', year: 2024, sourceId: 'S11' },
    men: { value: 78.8, unit: 'years', year: 2024, sourceId: 'S11' },
  },
  // Mid-year population, 2015–2025. The 10y toggle shows 2016–2025, the 5y
  // toggle 2021–2025; 2015 stays in the table below the chart.
  history: [
    { year: 2015, value: 4012300, unit: 'people', sourceId: 'S2' },
    { year: 2016, value: 4038900, unit: 'people', sourceId: 'S2' },
    { year: 2017, value: 4066400, unit: 'people', sourceId: 'S2' },
    { year: 2018, value: 4094800, unit: 'people', sourceId: 'S2' },
    { year: 2019, value: 4124100, unit: 'people', sourceId: 'S2' },
    { year: 2020, value: 4148700, unit: 'people', sourceId: 'S2' },
    { year: 2021, value: 4175200, unit: 'people', sourceId: 'S2' },
    { year: 2022, value: 4203900, unit: 'people', sourceId: 'S2' },
    { year: 2023, value: 4226400, unit: 'people', sourceId: 'S2' },
    { year: 2024, value: 4250600, unit: 'people', sourceId: 'S2' },
    { year: 2025, value: 4284600, unit: 'people', sourceId: 'S1' },
  ],
  // Age structure, 2025. Shares and counts both sum to their totals exactly.
  ageGroups: [
    { label: '0–14 years', share: { value: 17.8, unit: '%', year: 2025, sourceId: 'S1' }, count: { value: 762659, unit: 'people', year: 2025, sourceId: 'S1' } },
    { label: '15–64 years', share: { value: 65.4, unit: '%', year: 2025, sourceId: 'S1' }, count: { value: 2802128, unit: 'people', year: 2025, sourceId: 'S1' } },
    { label: '65+ years', share: { value: 16.8, unit: '%', year: 2025, sourceId: 'S1' }, count: { value: 719813, unit: 'people', year: 2025, sourceId: 'S1' } },
  ],
  vital: {
    births: { value: 41200, unit: 'births', year: 2024, sourceId: 'S11' },
    deaths: { value: 38900, unit: 'deaths', year: 2024, sourceId: 'S11' },
    naturalChange: { value: 2300, unit: 'people', year: 2024, sourceId: 'S11' },
    netMigration: { value: 31700, unit: 'people', year: 2024, sourceId: 'S11' },
    totalChange: { value: 34000, unit: 'people', year: 2024, sourceId: 'S11' },
  },
};
