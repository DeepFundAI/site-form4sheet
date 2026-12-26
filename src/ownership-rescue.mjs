// Form4Sheet Local v1.0.1 — Auditable Unicode Auto-Rescue Engine (Zero Silent Fallback).
// Normalizes curly quotes, en/em/minus dashes, NBSP/NNBSP, ellipsis, BOM, zero-width chars,
// $/commas in numeric inputs, CIK 10-digit padding, ISO dates, and state/country casing.
import { US_STATE_CODES, ACTIVE_COUNTRY_CODES, COUNTRY_RESCUE_ALIASES } from './sec-geo-codes.mjs';
import { tryRescuePositiveDecimal4, tryRescueIsoDate, redactPiiInText } from './ownership-math-pii.mjs';

export function rescueUnicodeString(raw, allowNewlines = false) {
  const original = String(raw ?? '');
  let out = original
    .replace(/^\uFEFF/, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\u0091\u0092\u2018\u2019]/g, "'")
    .replace(/[\u0093\u0094\u201C\u201D]/g, '"')
    .replace(/[\u0096\u0097\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u00A0\u202F]/g, ' ');
  if (allowNewlines) {
    out = out.replace(/\r\n?/g, '\n');
  } else {
    out = out.replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ').trim();
  }
  return { value: out, changed: out !== original };
}

function rescueCik10(raw) {
  const original = String(raw ?? '');
  const digits = original.trim().replace(/^CIK\s*[:#-]?\s*/i, '');
  if (!/^\d{1,10}$/.test(digits)) return { ok: false };
  const padded = digits.padStart(10, '0');
  return { ok: true, value: padded, changed: padded !== original };
}

function deepCloneFiling(f) {
  return {
    ...f,
    issuer: { ...(f.issuer || {}) },
    envelope: {
      ...(f.envelope || {}),
      notificationEmails: Array.isArray(f.envelope?.notificationEmails) ? [...f.envelope.notificationEmails] : (f.envelope?.notificationEmails ?? [])
    },
    reportingOwners: (f.reportingOwners || []).map((o) => ({ ...o })),
    nonDerivativeEntries: (f.nonDerivativeEntries || []).map((e) => ({ ...e })),
    derivativeEntries: (f.derivativeEntries || []).map((e) => ({ ...e })),
    footnotes: (f.footnotes || []).map((fn) => ({ ...fn })),
    signatures: (f.signatures || []).map((sig) => ({ ...sig }))
  };
}

export function rescueOwnershipFiling(input) {
  const next = deepCloneFiling(input || {});
  const rescues = [];
  const secrets = (next.reportingOwners || []).map((o) => o.rptOwnerCcc).filter((c) => String(c || '').trim().length >= 4);
  const preserveCiks = [next.issuer?.issuerCik, ...(next.reportingOwners || []).map((o) => o.rptOwnerCik)]
    .map((x) => String(x || '').trim().replace(/^0*/, '').padStart(10, '0'))
    .filter((x) => /^\d{10}$/.test(x));
  const redactAddresses = (next.reportingOwners || []).flatMap((o) => [o.rptOwnerStreet1, o.rptOwnerStreet2]).filter(Boolean);
  const ro = { secrets, preserveCiks, redactAddresses };

  const log = (scope, field, code, before, after, note, extraKeep = []) => {
    const logRo = extraKeep.length ? { ...ro, preserveNumbers: extraKeep } : ro;
    rescues.push({
      scope,
      field,
      code,
      before: redactPiiInText(before, logRo),
      after: redactPiiInText(after, logRo),
      note: redactPiiInText(note, logRo)
    });
  };

  const applyUnicode = (obj, field, scope, allowNewlines = false) => {
    const raw = String(obj[field] ?? '');
    if (!raw) return;
    const r = rescueUnicodeString(raw, allowNewlines);
    if (r.changed) {
      log(scope, field, 'RESCUE_UNICODE_ASCII', raw, r.value, 'Normalized Unicode punctuation/NBSP/zero-width chars to ASCII.');
      obj[field] = r.value;
    }
  };

  const applyDate = (obj, field, scope) => {
    const raw = String(obj[field] ?? '');
    if (!raw.trim()) return;
    const r = tryRescueIsoDate(raw);
    if (r.ok && r.changed) {
      log(scope, field, 'RESCUE_ISO_DATE', raw, r.canonical, 'Normalized calendar date to SEC YYYY-MM-DD format.');
      obj[field] = r.canonical;
    }
  };

  const applyDecimal = (obj, field, scope) => {
    const raw = String(obj[field] ?? '');
    if (!raw.trim()) return;
    const r = tryRescuePositiveDecimal4(raw);
    if (r.ok && r.changed) {
      log(scope, field, 'RESCUE_DECIMAL_4DP', raw, r.canonical, 'Normalized currency symbol/commas to bare POSITIVE_DECIMAL.', [r.canonical]);
      obj[field] = r.canonical;
    }
  };

  applyDate(next, 'periodOfReport', 'Header');
  applyDate(next, 'dateOfOriginalSubmission', 'Header');
  applyUnicode(next, 'remarks', 'Header', true);

  const rIssuerCik = rescueCik10(next.issuer.issuerCik);
  if (rIssuerCik.ok && rIssuerCik.changed) {
    log('Issuer', 'issuerCik', 'RESCUE_CIK_PAD10', next.issuer.issuerCik, rIssuerCik.value, 'Zero-padded Issuer CIK to 10 digits.');
    next.issuer.issuerCik = rIssuerCik.value;
  }
  for (const f of ['issuerTradingSymbol', 'issuerForeignTradingSymbol']) {
    applyUnicode(next.issuer, f, 'Issuer');
    const cur = String(next.issuer[f] ?? '');
    const up = cur.toUpperCase();
    if (up !== cur) {
      log('Issuer', f, 'RESCUE_SYMBOL_UPPER', cur, up, 'Uppercased trading symbol.');
      next.issuer[f] = up;
    }
  }

  next.reportingOwners.forEach((o, i) => {
    const sc = `Owner#${i + 1}`;
    const rc = rescueCik10(o.rptOwnerCik);
    if (rc.ok && rc.changed) {
      log(sc, 'rptOwnerCik', 'RESCUE_CIK_PAD10', o.rptOwnerCik, rc.value, 'Zero-padded Reporting Owner CIK to 10 digits.');
      o.rptOwnerCik = rc.value;
    }
    if (o.includeAddress === true) {
      for (const f of ['rptOwnerStreet1', 'rptOwnerStreet2', 'rptOwnerCity', 'rptOwnerNonUSStateTerritory', 'rptOwnerZipCode']) {
        applyUnicode(o, f, sc);
      }
      const st = String(o.rptOwnerState ?? '').trim().toUpperCase();
      if (st && st !== o.rptOwnerState && US_STATE_CODES.has(st)) {
        log(sc, 'rptOwnerState', 'RESCUE_STATE_UPPER', o.rptOwnerState, st, 'Uppercased valid SEC US state code.');
        o.rptOwnerState = st;
      }
      const coRaw = String(o.rptOwnerCountry ?? '');
      const coNorm = coRaw.trim().toUpperCase();
      if (coNorm && COUNTRY_RESCUE_ALIASES[coNorm]) {
        const mapped = COUNTRY_RESCUE_ALIASES[coNorm];
        if (mapped !== coRaw) {
          log(sc, 'rptOwnerCountry', 'RESCUE_COUNTRY_ALIAS', coRaw, mapped, `Mapped ISO country alias "${coNorm}" to SEC EDGAR code "${mapped}".`);
          o.rptOwnerCountry = mapped;
        }
      } else if (coNorm && coNorm !== coRaw && ACTIVE_COUNTRY_CODES.has(coNorm)) {
        log(sc, 'rptOwnerCountry', 'RESCUE_COUNTRY_UPPER', coRaw, coNorm, 'Uppercased valid SEC EDGAR country code.');
        o.rptOwnerCountry = coNorm;
      }
    }
    for (const f of ['officerTitle', 'otherText']) {
      applyUnicode(o, f, sc);
    }
  });

  next.nonDerivativeEntries.forEach((e, i) => {
    const sc = `TableI#${i + 1}`;
    for (const f of ['securityTitle', 'natureOfOwnership']) applyUnicode(e, f, sc);
    for (const f of ['transactionDate', 'deemedExecutionDate']) applyDate(e, f, sc);
    for (const f of ['transactionShares', 'transactionPricePerShare', 'sharesOwnedFollowingTransaction', 'valueOwnedFollowingTransaction']) applyDecimal(e, f, sc);
    for (const f of ['transactionCode', 'transactionAcquiredDisposedCode', 'directOrIndirectOwnership', 'transactionTimeliness']) {
      const cur = String(e[f] ?? '');
      const up = cur.trim().toUpperCase();
      if (up !== cur) { log(sc, f, 'RESCUE_CODE_UPPER', cur, up, 'Normalized SEC enum code casing.'); e[f] = up; }
    }
  });

  next.derivativeEntries.forEach((e, i) => {
    const sc = `TableII#${i + 1}`;
    for (const f of ['securityTitle', 'underlyingSecurityTitle', 'natureOfOwnership']) applyUnicode(e, f, sc);
    for (const f of ['transactionDate', 'deemedExecutionDate', 'exerciseDate', 'expirationDate']) applyDate(e, f, sc);
    for (const f of ['conversionOrExercisePrice', 'transactionShares', 'transactionTotalValue', 'transactionPricePerShare', 'underlyingSecurityShares', 'underlyingSecurityValue', 'sharesOwnedFollowingTransaction', 'valueOwnedFollowingTransaction']) {
      applyDecimal(e, f, sc);
    }
    for (const f of ['transactionCode', 'transactionAcquiredDisposedCode', 'directOrIndirectOwnership', 'transactionTimeliness']) {
      const cur = String(e[f] ?? '');
      const up = cur.trim().toUpperCase();
      if (up !== cur) { log(sc, f, 'RESCUE_CODE_UPPER', cur, up, 'Normalized SEC enum code casing.'); e[f] = up; }
    }
  });

  next.footnotes.forEach((fn, i) => {
    const sc = `Footnote#${i + 1}`;
    applyUnicode(fn, 'text', sc, true);
    const idRaw = String(fn.id ?? '');
    const idClean = idRaw.trim();
    if (idClean !== idRaw) { log(sc, 'id', 'RESCUE_FN_TRIM', idRaw, idClean, 'Trimmed whitespace around footnote ID.'); fn.id = idClean; }
  });

  next.signatures.forEach((sig, i) => {
    const sc = `Signature#${i + 1}`;
    applyUnicode(sig, 'signatureName', sc);
    applyDate(sig, 'signatureDate', sc);
  });

  if (next.envelope) {
    for (const f of ['contactName', 'contactPhoneNumber', 'contactEmailAddress', 'primaryDocName', 'primaryDocDescription']) {
      applyUnicode(next.envelope, f, 'Envelope');
    }
    if (Array.isArray(next.envelope.notificationEmails)) {
      next.envelope.notificationEmails = next.envelope.notificationEmails.map((em, idx) => {
        const raw = String(em ?? '');
        if (!raw) return raw;
        const r = rescueUnicodeString(raw, false);
        if (r.changed) {
          log('Envelope', `notificationEmails[${idx}]`, 'RESCUE_UNICODE_ASCII', raw, r.value, 'Normalized Unicode punctuation/NBSP/zero-width chars to ASCII.');
          return r.value;
        }
        return raw;
      });
    }
  }

  return { statePatch: next, rescues };
}
