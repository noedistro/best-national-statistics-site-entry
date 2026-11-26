// Number formatting helpers — pure functions, no DOM.
// All figures on the site go through these so numbers are consistent.
const MINUS = '−'; // U+2212, reads better than a hyphen in figures

export function formatNumber(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  const rounded = Math.round(value);
  return String(rounded).replace('-', MINUS).replace(/\B(?=(\d{3})+(?!\d))/g, ',').replace(/^,/, '');
}

export function formatDecimal(value, digits = 1) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  const fixed = value.toFixed(digits);
  return fixed.startsWith('-') ? MINUS + fixed.slice(1) : fixed;
}

export function formatPercent(value, digits = 1) {
  return `${formatDecimal(value, digits)}%`;
}

export function formatMoney(value) {
  // Values are velmar (VLM). Billions get a compact "VLM 212.6 billion" form.
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  if (Math.abs(value) >= 1e9) return `VLM ${formatDecimal(value / 1e9, 1)} billion`;
  if (Math.abs(value) >= 1e6) return `VLM ${formatDecimal(value / 1e6, 1)} million`;
  return `VLM ${formatNumber(value)}`;
}

export function formatChange(value, unit = '%') {
  // A signed change, e.g. "+0.8%" or "−1.8%".
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? MINUS : '';
  const abs = formatDecimal(Math.abs(value), 1);
  return `${sign}${abs}${unit}`;
}

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Walk a data tree and collect every figure object:
// { value, unit, year, sourceId }. The key is the dot path to the figure,
// so the same figure shared by two pages keeps one key.
export function collectFigures(node, prefix = '', out = []) {
  if (Array.isArray(node)) {
    node.forEach((item, i) => collectFigures(item, prefix ? `${prefix}.${i}` : `${i}`, out));
    return out;
  }
  if (node && typeof node === 'object') {
    if ('value' in node && 'unit' in node && 'year' in node && 'sourceId' in node) {
      out.push({ key: prefix, value: node.value, unit: node.unit, year: node.year, sourceId: node.sourceId });
      return out;
    }
    for (const [k, v] of Object.entries(node)) {
      collectFigures(v, prefix ? `${prefix}.${k}` : k, out);
    }
  }
  return out;
}

// Validate a flat figure list against the source register. Returns an array
// of human-readable error strings; empty means every figure is sound.
export function validateFigures(figures, sources) {
  const errors = [];
  for (const fig of figures) {
    const where = fig.key || '(unknown figure)';
    if (typeof fig.value !== 'number' || !Number.isFinite(fig.value)) {
      errors.push(`${where}: value is not a finite number`);
    }
    if (typeof fig.unit !== 'string' || fig.unit.length === 0) {
      errors.push(`${where}: unit missing`);
    }
    if (typeof fig.year !== 'number' || !Number.isInteger(fig.year)) {
      errors.push(`${where}: year missing or not an integer`);
    }
    if (typeof fig.sourceId !== 'string' || !sources[fig.sourceId]) {
      errors.push(`${where}: sourceId ${fig.sourceId} is not in the source register`);
    }
  }
  return errors;
}
