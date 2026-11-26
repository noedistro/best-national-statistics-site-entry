// Regional figures for the Republic of Velmarra (six regions).
// Regional populations sum exactly to the national total (4,284,600).
// Densities are population ÷ region area; regional GDP per capita is rounded
// to the nearest VLM 100, so the regions sum to VLM 212.1bn against the
// national VLM 212.6bn — the methodology page states this reconciliation.
export const REGIONS = [
  { name: 'Anselm', area: 2672, population: { value: 1102300, unit: 'people', year: 2025, sourceId: 'S1' }, density: { value: 412.5, unit: 'people per km²', year: 2025, sourceId: 'S1' }, gdpPerCapita: { value: 63500, unit: 'VLM', year: 2024, sourceId: 'S9' }, unemployment: { value: 3.6, unit: '%', year: 2025, sourceId: 'S3' } },
  { name: 'Eastvale', area: 8968, population: { value: 792800, unit: 'people', year: 2025, sourceId: 'S1' }, density: { value: 88.4, unit: 'people per km²', year: 2025, sourceId: 'S1' }, gdpPerCapita: { value: 47800, unit: 'VLM', year: 2024, sourceId: 'S9' }, unemployment: { value: 4.2, unit: '%', year: 2025, sourceId: 'S3' } },
  { name: 'Northreach', area: 16611, population: { value: 684500, unit: 'people', year: 2025, sourceId: 'S1' }, density: { value: 41.2, unit: 'people per km²', year: 2025, sourceId: 'S1' }, gdpPerCapita: { value: 45100, unit: 'VLM', year: 2024, sourceId: 'S9' }, unemployment: { value: 5.0, unit: '%', year: 2025, sourceId: 'S3' } },
  { name: 'Southmere', area: 11247, population: { value: 651200, unit: 'people', year: 2025, sourceId: 'S1' }, density: { value: 57.9, unit: 'people per km²', year: 2025, sourceId: 'S1' }, gdpPerCapita: { value: 42600, unit: 'VLM', year: 2024, sourceId: 'S9' }, unemployment: { value: 5.5, unit: '%', year: 2025, sourceId: 'S3' } },
  { name: 'Westfold', area: 12139, population: { value: 598400, unit: 'people', year: 2025, sourceId: 'S1' }, density: { value: 49.3, unit: 'people per km²', year: 2025, sourceId: 'S1' }, gdpPerCapita: { value: 46200, unit: 'VLM', year: 2024, sourceId: 'S9' }, unemployment: { value: 4.7, unit: '%', year: 2025, sourceId: 'S3' } },
  { name: 'Isles of Kerran', area: 11953, population: { value: 455400, unit: 'people', year: 2025, sourceId: 'S1' }, density: { value: 38.1, unit: 'people per km²', year: 2025, sourceId: 'S1' }, gdpPerCapita: { value: 39400, unit: 'VLM', year: 2024, sourceId: 'S9' }, unemployment: { value: 5.4, unit: '%', year: 2025, sourceId: 'S3' } },
];

// Duplicate region names would silently corrupt the table and the detail
// panel, so the data file self-checks. Returns error strings, empty if clean.
export function validateRegions(rows) {
  const errors = [];
  const seen = new Set();
  for (const row of rows) {
    if (seen.has(row.name)) errors.push(`duplicate region name: ${row.name}`);
    seen.add(row.name);
  }
  return errors;
}
