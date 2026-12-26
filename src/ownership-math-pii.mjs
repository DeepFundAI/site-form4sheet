// Form4Sheet Local v1.0.1 — Exact BigInt x10^4 Fixed-Point Arithmetic, ISO Dates, CSV Formula Shield & Full-Surface PII/CCC Redaction.
import { SUBMISSION_TYPES, LIVE_TEST_FLAGS, XSD_PATTERNS } from './sec-ownership-spec.mjs';

export const MAX_POS_DEC_SCALED4 = 9999999999999999n; // 999,999,999,999.9999 (totalDigits 16, fractionDigits 4)

export function parsePositiveDecimal4(raw) {
  const s = String(raw ?? '');
  if (!s) return { ok: false, reason: 'EMPTY' };
  if (/^\s|\s$/.test(s)) return { ok: false, reason: 'WHITESPACE' };
  if (s.startsWith('-') || s.startsWith('(')) return { ok: false, reason: 'NEGATIVE' };
  if (/[eE]/.test(s)) return { ok: false, reason: 'SCIENTIFIC' };
  if (/[$,€£]/.test(s)) return { ok: false, reason: 'SYMBOL_OR_COMMA' };
  const m = /^(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return { ok: false, reason: 'NON_NUMERIC' };
  const intPart = m[1];
  const fracPart = m[2] ?? '';
  if (fracPart.length > 4) return { ok: false, reason: 'TOO_MANY_DECIMALS' };
  const intClean = intPart.replace(/^0+(?=\d)/, '');
  if (intClean.length > 12) return { ok: false, reason: 'OVERFLOW' };
  const scaled4 = BigInt(intClean) * 10000n + BigInt(fracPart.padEnd(4, '0'));
  if (scaled4 < 0n || scaled4 > MAX_POS_DEC_SCALED4) return { ok: false, reason: 'OVERFLOW' };
  const canonical = formatXmlDecimal4(scaled4, fracPart.length > 0 ? fracPart.length : 0);
  return { ok: true, scaled4, canonical };
}

export function tryRescuePositiveDecimal4(raw) {
  const original = String(raw ?? '');
  let cand = original.trim();
  if (!cand) return { ok: false, reason: 'EMPTY' };
  if (cand.startsWith('-') || cand.startsWith('(')) return { ok: false, reason: 'NEGATIVE' };
  if (/[eE]/.test(cand)) return { ok: false, reason: 'SCIENTIFIC' };
  if (/[€£]/.test(cand)) return { ok: false, reason: 'FOREIGN_CURRENCY' };
  cand = cand.replace(/^(?:USD|\$)\s*/i, '').replace(/\s*USD$/i, '').trim();
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(cand)) cand = cand.replace(/,/g, '');
  const parsed = parsePositiveDecimal4(cand);
  if (!parsed.ok) return parsed;
  return { ok: true, scaled4: parsed.scaled4, canonical: parsed.canonical, changed: parsed.canonical !== original };
}

export function formatXmlDecimal4(scaled4, minFrac = 0) {
  const neg = scaled4 < 0n;
  const abs = neg ? -scaled4 : scaled4;
  const whole = (abs / 10000n).toString();
  let frac = (abs % 10000n).toString().padStart(4, '0');
  frac = frac.replace(/0+$/, '');
  if (minFrac > 0 && frac.length < minFrac) frac = frac.padEnd(minFrac, '0');
  return frac ? `${neg ? '-' : ''}${whole}.${frac}` : `${neg ? '-' : ''}${whole}`;
}

export function formatSharesDisplay(scaled4) {
  const neg = scaled4 < 0n;
  const abs = neg ? -scaled4 : scaled4;
  const whole = (abs / 10000n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const frac = (abs % 10000n).toString().padStart(4, '0').replace(/0+$/, '');
  return `${neg ? '-' : ''}${whole}${frac ? `.${frac}` : ''}`;
}

export function formatUsd2dpDisplay(scaled4) {
  const neg = scaled4 < 0n;
  const abs = neg ? -scaled4 : scaled4;
  const cents = (abs + 50n) / 100n;
  const whole = (cents / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const frac = (cents % 100n).toString().padStart(2, '0');
  return `${neg ? '-' : ''}$${whole}.${frac}`;
}

export function multiplyScaled4ToUsdScaled4(sharesScaled4, priceScaled4) {
  // Both scaled by 10^4 -> product scaled by 10^8 -> round half-up back to 10^4.
  return (sharesScaled4 * priceScaled4 + 5000n) / 10000n;
}

export function isRealCalendarDate(y, m, d) {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  if (y < 1934 || y > 2199 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function parseIsoDateStrict(raw) {
  const s = String(raw ?? '');
  if (!XSD_PATTERNS.isoDate.test(s)) return { ok: false, reason: 'FORMAT' };
  const [y, m, d] = s.split('-').map(Number);
  if (!isRealCalendarDate(y, m, d)) return { ok: false, reason: 'CALENDAR' };
  return { ok: true, canonical: s, year: y, month: m, day: d };
}

export function tryRescueIsoDate(raw) {
  const original = String(raw ?? '');
  const s = original.trim();
  if (!s) return { ok: false, reason: 'EMPTY' };
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (iso) {
    const y = Number(iso[1]), m = Number(iso[2]), d = Number(iso[3]);
    if (!isRealCalendarDate(y, m, d)) return { ok: false, reason: 'CALENDAR' };
    const canonical = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { ok: true, canonical, changed: canonical !== original };
  }
  const us = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
  if (us) {
    const m = Number(us[1]), d = Number(us[2]), y = Number(us[3]);
    if (!isRealCalendarDate(y, m, d)) return { ok: false, reason: 'CALENDAR' };
    const canonical = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { ok: true, canonical, changed: canonical !== original };
  }
  return { ok: false, reason: 'FORMAT' };
}

export function maskCcc(raw) {
  return String(raw ?? '').trim() ? '********' : '';
}

export function redactPiiInText(input, opts = {}) {
  let s = String(input ?? '');
  if (!s) return s;
  s = s.replace(/(<(?:rptOwnerCcc|ccc)>)([\s\S]*?)(<\/(?:rptOwnerCcc|ccc)>)/gi, '$1********$3');
  s = s.replace(/(&lt;(?:rptOwnerCcc|ccc)&gt;)([\s\S]*?)(&lt;\/(?:rptOwnerCcc|ccc)&gt;)/gi, '$1********$3');

  const stashed = [];
  const stashToken = (full) => {
    const tok = `\u0001F4KEEP_${stashed.length}_\u0002`;
    stashed.push(full);
    return tok;
  };
  s = s.replace(/(<(?:issuerCik|rptOwnerCik)>\s*\d{1,10}\s*<\/(?:issuerCik|rptOwnerCik)>)/gi, stashToken);
  s = s.replace(/(<value>\s*\d+(?:\.\d{1,4})?\s*<\/value>)/gi, stashToken);

  const secrets = (opts.secrets || []).map((x) => String(x || '').trim()).filter((x) => x.length >= 4);
  for (const sec of secrets) {
    s = s.replace(new RegExp(sec.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '********');
  }
  const streets = (opts.redactAddresses || []).map((x) => String(x || '').trim()).filter((x) => x.length >= 4);
  for (const addr of streets) {
    s = s.replace(new RegExp(addr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[ADDR-REDACTED]');
  }
  const preserveCiks = new Set((opts.preserveCiks || []).map((x) => String(x || '').trim()).filter(Boolean));
  const preserveDates = new Set((opts.preserveDates || []).map((x) => String(x || '').trim()).filter(Boolean));
  const preserveNumbers = new Set((opts.preserveNumbers || []).map((x) => String(x || '').trim()).filter(Boolean));

  s = s.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[EMAIL-REDACTED]');
  s = s.replace(/(?<!\d)\d{3}[-\s]\d{2}[-\s]\d{4}(?!\d)/g, '***-**-****');
  s = s.replace(/(?<![A-Za-z\d.])(?:\+?1[\s.-]?)?\(?[2-9]\d{2}\)?[\s.-]?[2-9]\d{2}[\s.-]?\d{4}(?![A-Za-z\d.])/g, (m) => {
    const digits = m.replace(/\D/g, '');
    if (preserveCiks.has(digits)) return m;
    if (/^\d+$/.test(m) && preserveNumbers.has(m)) return m;
    return '[PHONE-REDACTED]';
  });
  s = s.replace(/(?<![A-Za-z\d.])\d{9}(?![A-Za-z\d.])/g, (m) => ((preserveCiks.has(m) || preserveNumbers.has(m)) ? m : '***-**-****'));
  if (opts.maskUnpreservedDates) {
    s = s.replace(/(?<!\d)(\d{4}-\d{2}-\d{2})(?!\d)/g, (m) => (preserveDates.has(m) ? m : `${m.slice(0, 4)}-**-**`));
  }
  for (let i = 0; i < stashed.length; i += 1) {
    s = s.replace(`\u0001F4KEEP_${i}_\u0002`, () => stashed[i]);
  }
  return s;
}

export function redactOwnershipXmlPreview(xml, opts = {}) {
  return redactPiiInText(xml, { ...opts, preserveNumbers: [] });
}

export function csvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function safeDocTypeDisplay(v) {
  return SUBMISSION_TYPES.includes(v) ? v : (String(v ?? '').trim() ? 'INVALID' : 'MISSING');
}
export function safeLiveTestDisplay(v) {
  return LIVE_TEST_FLAGS.includes(v) ? v : (String(v ?? '').trim() ? 'INVALID' : 'MISSING');
}
export function safeCikDisplay(v) {
  const s = String(v ?? '').trim();
  if (!s) return 'MISSING';
  return XSD_PATTERNS.cik.test(s) ? s.padStart(10, '0') : 'INVALID';
}
export function safeIsoDateDisplay(v) {
  const s = String(v ?? '').trim();
  if (!s) return 'MISSING';
  return parseIsoDateStrict(s).ok ? s : 'INVALID';
}
export function safeFilenameTag(v, fallback = 'draft') {
  const s = String(v ?? '').trim().replace(/\//g, '_').replace(/[^A-Za-z0-9_-]/g, '');
  return s || fallback;
}
