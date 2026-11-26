// SVG chart builders — pure functions, no DOM, no data of their own.
// Every chart prints its values as text (never colour alone) and marks each
// labelled point with data-point so tests and screenshots can find it.
import { escapeHtml, formatNumber, formatDecimal } from './format.js';

const COLOURS = ['#0f4c5c', '#1d6f5c', '#e9a23b', '#4a6fa5', '#b3402e', '#8a97a0'];
const NO_DATA = '<p class="no-data">No data available for this chart.</p>';

function safeValue(v) {
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

function labelOf(point) {
  if (point.label !== undefined) return String(point.label);
  if (point.year !== undefined) return String(point.year);
  return '';
}

function valueText(value, digits = 1) {
  // Whole-number magnitudes print with thousands separators; small
  // percentages and rates print with one decimal.
  if (Math.abs(value) >= 100) return formatNumber(value);
  return formatDecimal(value, digits);
}

// Horizontal bars, one per item, label on the left and value at the bar end.
export function barChart(series, options = {}) {
  if (!Array.isArray(series) || series.length === 0) return NO_DATA;
  const width = options.width || 760;
  const rowH = 38;
  const labelW = 110;
  const height = series.length * rowH + 12;
  const max = Math.max(0, ...series.map((s) => safeValue(s.value)));
  const span = max > 0 ? max : 1;
  const bars = series.map((item, i) => {
    const v = safeValue(item.value);
    const w = Math.max(0, ((v < 0 ? 0 : v) / span) * (width - labelW - 90));
    const y = 12 + i * rowH;
    const colour = COLOURS[i % COLOURS.length];
    return `<g class="bar" data-point="${escapeHtml(labelOf(item))}"><text x="0" y="${y + 16}" class="chart-label">${escapeHtml(labelOf(item))}</text><rect x="${labelW}" y="${y}" width="${w.toFixed(1)}" height="22" rx="3" fill="${colour}"/><text x="${labelW + w + 8}" y="${y + 16}" class="chart-value">${escapeHtml(valueText(v))}</text></g>`;
  }).join('');
  return `<svg class="chart bar-chart" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Bar chart">${bars}</svg>`;
}

// Line chart over a series of points, with a value label above each point.
export function lineChart(points, options = {}) {
  if (!Array.isArray(points) || points.length === 0) return NO_DATA;
  const width = options.width || 760;
  const height = options.height || 260;
  const padL = 46;
  const padR = 16;
  const padT = 30;
  const padB = 32;
  const values = points.map((p) => safeValue(p.value));
  let min = Math.min(...values, 0);
  let max = Math.max(...values);
  if (max === min) { max = min + 1; }
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const x = (i) => padL + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v) => padT + (1 - (v - min) / (max - min)) * innerH;
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(safeValue(p.value)).toFixed(1)}`).join(' ');
  const dots = points.map((p, i) => {
    const v = safeValue(p.value);
    return `<g class="point" data-point="${escapeHtml(labelOf(p))}"><circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4.5" fill="#0f4c5c"/><text x="${x(i).toFixed(1)}" y="${(y(v) - 10).toFixed(1)}" class="chart-value" text-anchor="middle">${escapeHtml(valueText(v))}</text><text x="${x(i).toFixed(1)}" y="${height - 10}" class="chart-label" text-anchor="middle">${escapeHtml(labelOf(p))}</text></g>`;
  }).join('');
  const zeroLine = min < 0 ? `<line x1="${padL}" y1="${y(0).toFixed(1)}" x2="${width - padR}" y2="${y(0).toFixed(1)}" class="chart-axis"/>` : '';
  return `<svg class="chart line-chart" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Line chart"><line x1="${padL}" y1="${padT}" x2="${padL}" y2="${height - padB}" class="chart-axis"/><line x1="${padL}" y1="${height - padB}" x2="${width - padR}" y2="${height - padB}" class="chart-axis"/>${zeroLine}<path d="${line}" fill="none" stroke="#0f4c5c" stroke-width="2.5"/>${dots}</svg>`;
}

// Donut chart: one ring segment per part, with a legend carrying the values.
export function donutChart(parts, options = {}) {
  if (!Array.isArray(parts) || parts.length === 0) return NO_DATA;
  const total = parts.reduce((a, p) => a + Math.max(0, safeValue(p.value)), 0);
  if (total <= 0) return NO_DATA;
  const size = options.size || 240;
  const r = 88;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  const segments = parts.map((part, i) => {
    const v = Math.max(0, safeValue(part.value));
    const frac = v / total;
    const dash = frac * circ;
    const gap = Math.max(0, circ - dash);
    const svg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${COLOURS[i % COLOURS.length]}" stroke-width="34" stroke-dasharray="${dash.toFixed(1)} ${gap.toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}" data-point="${escapeHtml(labelOf(part))}" transform="rotate(-90 ${cx} ${cy})"/>`;
    offset += dash;
    return svg;
  }).join('');
  const legend = parts.map((part, i) => {
    const pct = (Math.max(0, safeValue(part.value)) / total) * 100;
    return `<li><span class="swatch" style="background:${COLOURS[i % COLOURS.length]}"></span>${escapeHtml(labelOf(part))} — ${escapeHtml(formatDecimal(pct, 1))}%</li>`;
  }).join('');
  return `<div class="donut-wrap"><svg class="chart donut-chart" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Donut chart"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#eef0f1" stroke-width="34"/>${segments}</svg><ul class="legend">${legend}</ul></div>`;
}
