/**
 * Technical Telemetry Formatters
 * Formats numbers into strict monospace, zero-padded, sign-padded tabular strings.
 */

export function formatSignedCoord(val: number, decimals: number = 2): string {
  if (isNaN(val)) return '+0.00';
  const sign = val >= 0 ? '+' : '-';
  const abs = Math.abs(val).toFixed(decimals);
  return `${sign}${abs}`;
}

export function formatDegrees(deg: number): string {
  if (isNaN(deg)) return '000°';
  const sign = deg < 0 ? '-' : '+';
  const abs = Math.abs(Math.round(deg)).toString().padStart(3, '0');
  return `${sign}${abs}°`;
}

export function formatPercent(val: number): string {
  if (isNaN(val)) return '000%';
  const clamped = Math.max(0, Math.min(100, Math.round(val)));
  return `${clamped.toString().padStart(3, '0')}%`;
}

export function formatUtcTime(date: Date = new Date()): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const min = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  const ms = String(date.getUTCMilliseconds()).padStart(3, '0');
  return `${yyyy}.${mm}.${dd} // ${hh}:${min}:${ss}.${ms} UTC`;
}

export function formatShortTimestamp(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${min}:${ss}`;
}
