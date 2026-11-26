// Economy figures for the Republic of Velmarra.
// GDP is in velmar (VLM). Growth is real (inflation-adjusted) GDP growth.
export const ECONOMY = {
  gdp: { value: 212.6, unit: 'VLM billion', year: 2024, sourceId: 'S4' },
  gdpPerCapita: { value: 50020, unit: 'VLM', year: 2024, sourceId: 'S4' },
  // Real GDP growth, 2015–2024. 10y toggle shows all ten; 5y shows 2020–2024.
  growthSeries: [
    { year: 2015, value: 1.4, unit: '%', sourceId: 'S4' },
    { year: 2016, value: 1.8, unit: '%', sourceId: 'S4' },
    { year: 2017, value: 2.6, unit: '%', sourceId: 'S4' },
    { year: 2018, value: 2.1, unit: '%', sourceId: 'S4' },
    { year: 2019, value: 1.7, unit: '%', sourceId: 'S4' },
    { year: 2020, value: -1.8, unit: '%', sourceId: 'S4' },
    { year: 2021, value: 2.2, unit: '%', sourceId: 'S4' },
    { year: 2022, value: 3.1, unit: '%', sourceId: 'S4' },
    { year: 2023, value: 1.9, unit: '%', sourceId: 'S4' },
    { year: 2024, value: 2.4, unit: '%', sourceId: 'S4' },
  ],
  gdpSectors: {
    services: { value: 71.2, unit: '% of GDP', year: 2024, sourceId: 'S4' },
    industry: { value: 21.5, unit: '% of GDP', year: 2024, sourceId: 'S4' },
    agriculture: { value: 7.3, unit: '% of GDP', year: 2024, sourceId: 'S4' },
  },
  employmentRate: { value: 74.8, unit: '%', year: 2025, sourceId: 'S3' },
  unemploymentRate: { value: 4.6, unit: '%', year: 2025, sourceId: 'S3' },
  employmentSectors: {
    services: { value: 74.1, unit: '% of employment', year: 2025, sourceId: 'S3' },
    industry: { value: 19.8, unit: '% of employment', year: 2025, sourceId: 'S3' },
    agriculture: { value: 6.1, unit: '% of employment', year: 2025, sourceId: 'S3' },
  },
  // Consumer price inflation, annual average.
  cpiSeries: [
    { year: 2020, value: 0.7, unit: '%', sourceId: 'S10' },
    { year: 2021, value: 1.9, unit: '%', sourceId: 'S10' },
    { year: 2022, value: 5.2, unit: '%', sourceId: 'S10' },
    { year: 2023, value: 4.1, unit: '%', sourceId: 'S10' },
    { year: 2024, value: 3.4, unit: '%', sourceId: 'S10' },
    { year: 2025, value: 2.8, unit: '%', sourceId: 'S10' },
  ],
  medianWage: { value: 3480, unit: 'VLM per month', year: 2024, sourceId: 'S8' },
  meanWage: { value: 4120, unit: 'VLM per month', year: 2024, sourceId: 'S8' },
  exports: { value: 58.4, unit: 'VLM billion', year: 2024, sourceId: 'S4' },
  imports: { value: 54.9, unit: 'VLM billion', year: 2024, sourceId: 'S4' },
  tradeSurplus: { value: 3.5, unit: 'VLM billion', year: 2024, sourceId: 'S4' },
  govDebt: { value: 42.1, unit: '% of GDP', year: 2024, sourceId: 'S5' },
};
