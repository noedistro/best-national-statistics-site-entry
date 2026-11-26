// Health figures for the Republic of Velmarra.
// Life expectancy lives in data-population.js (one source of truth) and is
// imported by the health view; it is not duplicated here.
export const HEALTH = {
  // Infant deaths per 1,000 live births.
  infantMortalitySeries: [
    { year: 2020, value: 3.8, unit: 'per 1,000 live births', sourceId: 'S6' },
    { year: 2021, value: 3.6, unit: 'per 1,000 live births', sourceId: 'S6' },
    { year: 2022, value: 3.4, unit: 'per 1,000 live births', sourceId: 'S6' },
    { year: 2023, value: 3.2, unit: 'per 1,000 live births', sourceId: 'S6' },
    { year: 2024, value: 3.1, unit: 'per 1,000 live births', sourceId: 'S6' },
  ],
  beds: { value: 4.2, unit: 'per 1,000 people', year: 2024, sourceId: 'S6' },
  doctors: { value: 3.8, unit: 'per 1,000 people', year: 2024, sourceId: 'S6' },
  spending: { value: 8.9, unit: '% of GDP', year: 2024, sourceId: 'S6' },
  smoking: { value: 14.2, unit: '% of adults', year: 2024, sourceId: 'S6' },
  obesity: { value: 21.6, unit: '% of adults', year: 2024, sourceId: 'S6' },
};
