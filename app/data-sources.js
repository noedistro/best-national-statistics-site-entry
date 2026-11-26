// The source register: every dataset the site quotes, in one place.
// Every figure object names one of these ids; every rendered figure looks
// its source up here, so no figure can appear without source + year.
export const SOURCES = {
  S1: { id: 'S1', publisher: 'Velmarra National Statistics Office', title: 'Population Register 2025', year: 2025, coverage: 'All residents of Velmarra, 1 January 2025', note: 'Register-based count; updated quarterly.' },
  S2: { id: 'S2', publisher: 'Velmarra National Statistics Office', title: 'Population Estimates 2015–2025', year: 2025, coverage: 'National and regional population, 2015–2025', note: 'Annual mid-year estimates from the register and the 2021 census.' },
  S3: { id: 'S3', publisher: 'Velmarra National Statistics Office', title: 'Labour Force Survey 2025', year: 2025, coverage: 'People aged 15–64, quarterly survey', note: 'Survey of 48,000 households; seasonally adjusted.' },
  S4: { id: 'S4', publisher: 'Velmarra National Statistics Office', title: 'National Accounts 2024', year: 2024, coverage: 'Gross domestic product and sector shares', note: 'Compiled to the Velmarra National Accounts Manual, 2019 edition.' },
  S5: { id: 'S5', publisher: 'Velmarra Central Bank', title: 'Annual Report 2024', year: 2024, coverage: 'General government debt and public finances', note: 'Debt at nominal value, end of year.' },
  S6: { id: 'S6', publisher: 'Ministry of Health', title: 'Annual Health Statistics 2024', year: 2024, coverage: 'Hospitals, doctors, mortality and health spending', note: 'Administrative records plus the 2024 health survey.' },
  S7: { id: 'S7', publisher: 'Ministry of Education', title: 'School Census 2025', year: 2025, coverage: 'All schools, enrolment and staffing', note: 'Census of schools, October 2025.' },
  S8: { id: 'S8', publisher: 'Velmarra National Statistics Office', title: 'Household Income and Expenditure Survey 2024', year: 2024, coverage: 'Wages and household income', note: 'Survey of 12,000 households.' },
  S9: { id: 'S9', publisher: 'Velmarra National Statistics Office', title: 'Regional Accounts 2024', year: 2024, coverage: 'GDP per capita by region', note: 'Regional figures are rounded to the nearest VLM 100.' },
  S10: { id: 'S10', publisher: 'Velmarra National Statistics Office', title: 'Consumer Price Index 2025', year: 2025, coverage: 'Annual average inflation', note: 'Basket of 412 goods and services, 2020 weights.' },
  S11: { id: 'S11', publisher: 'Velmarra National Statistics Office', title: 'Vital Statistics 2024', year: 2024, coverage: 'Births, deaths, fertility and life expectancy', note: 'Civil registration, complete coverage.' },
  S12: { id: 'S12', publisher: 'Velmarra National Statistics Office', title: 'Education Attainment Survey 2024', year: 2024, coverage: 'Completion and literacy, ages 15 and over', note: 'Survey of 9,000 adults.' },
};

export function getSource(id) {
  return SOURCES[id];
}

// "VNSO Population Register 2025" — the short citation shown under a figure.
// Titles already carry their year, so it is not appended a second time.
// Unknown ids render honestly instead of throwing.
export function sourceLabel(id) {
  const s = SOURCES[id];
  if (!s) return 'Source not stated';
  const shortPublisher = s.publisher.replace('Velmarra National Statistics Office', 'VNSO');
  return `${shortPublisher} ${s.title}`;
}
