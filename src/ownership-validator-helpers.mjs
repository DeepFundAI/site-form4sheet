// Form4Sheet Local v1.0.1 — Validator Field Helpers (Footnotes, Control Chars, Non-ASCII, OPT_NUMBER/DATE, Coding, Ownership).
import {
  VALID_TRANS_CODES, FORBIDDEN_LEGACY_CODES, LIMITS, XSD_PATTERNS
} from './sec-ownership-spec.mjs';
import {
  parsePositiveDecimal4, parseIsoDateStrict
} from './ownership-math-pii.mjs';

export function hasBadControlChars(raw, allowNewlines = false) {
  const s = String(raw ?? '');
  return allowNewlines ? /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(s) : /[\x00-\x1F\x7F]/.test(s);
}

export function findNonAsciiCodePoints(raw, allowNewlines = false) {
  const s = String(raw ?? '');
  const hits = [];
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    if (cp === 0x0A && allowNewlines) continue;
    if (cp < 0x20 || cp === 0x7F) continue;
    if (cp > 0x7E) {
      hits.push(`U+${cp.toString(16).toUpperCase().padStart(4, '0')}`);
      if (hits.length >= 5) break;
    }
  }
  return hits;
}

export function normalizeFootnoteRefList(val) {
  if (Array.isArray(val)) return val.map((x) => String(x ?? '').trim()).filter(Boolean);
  const s = String(val ?? '').trim();
  if (!s) return [];
  return s.split(/[;,\s]+/).map((x) => x.trim()).filter(Boolean);
}

export function checkFieldFootnotes(val, scope, field, addFinding, usedFnIds, forbiddenRule = null) {
  const refs = normalizeFootnoteRefList(val);
  if (refs.length === 0) return [];
  if (forbiddenRule) {
    addFinding('FATAL', forbiddenRule.code, scope, field, forbiddenRule.msg);
    return [];
  }
  const seen = new Set();
  for (const id of refs) {
    if (!XSD_PATTERNS.footnoteId.test(id)) {
      addFinding('FATAL', 'FOOTNOTE_ID_FORMAT', scope, field, `Invalid footnoteId "${id}". Must match F1..F99 (rejects F01/f1).`);
      continue;
    }
    if (seen.has(id)) {
      addFinding('FATAL', 'FOOTNOTE_DUP_FIELD', scope, field, `Duplicate footnoteId "${id}" on the same field causes EDGAR SUSPENSE.`);
      continue;
    }
    seen.add(id);
    usedFnIds.add(id);
  }
  return [...seen];
}

export function checkStringField(raw, scope, field, opts, addFinding) {
  const s = String(raw ?? '');
  if (hasBadControlChars(s, Boolean(opts.allowNewlines))) {
    addFinding('FATAL', 'CONTROL_CHAR', scope, field, 'Contains forbidden ASCII control characters.');
  }
  const nonAscii = findNonAsciiCodePoints(s, Boolean(opts.allowNewlines));
  if (nonAscii.length > 0) {
    addFinding('FATAL', 'NON_ASCII_CHAR', scope, field, `${opts.label || field} contains residual non-ASCII character(s) after Auto-Rescue (${nonAscii.join(', ')}). Replace with printable ASCII (0x20-0x7E).`);
  }
  if (opts.required && !s.trim()) {
    addFinding('FATAL', 'REQUIRED_FIELD', scope, field, `${opts.label || field} is required.`);
    return s;
  }
  if (opts.maxLength && s.length > opts.maxLength) {
    addFinding('FATAL', 'MAX_LENGTH', scope, field, `${opts.label || field} length ${s.length} exceeds SEC XSD maxLength ${opts.maxLength}.`);
  }
  if (opts.warnLength && s.length > opts.warnLength && (!opts.maxLength || s.length <= opts.maxLength)) {
    addFinding('WARN', 'PDF_MAX_LENGTH_WARN', scope, field, `${opts.label || field} length ${s.length} exceeds SEC PDF spec ${opts.warnLength} (XSD allows up to ${opts.maxLength}).`);
  }
  return s;
}

export function checkRequiredDecimal(raw, scope, field, label, addFinding) {
  const s = String(raw ?? '');
  if (!s.trim()) {
    addFinding('FATAL', 'REQUIRED_DECIMAL', scope, field, `${label} is required (POSITIVE_DECIMAL, 0 allowed).`);
    return null;
  }
  const p = parsePositiveDecimal4(s);
  if (!p.ok) {
    addFinding('FATAL', `DECIMAL_${p.reason}`, scope, field, `${label} "${s}" violates POSITIVE_DECIMAL (0 to 999999999999.9999, max 4 decimals, no commas/$/negatives).`);
    return null;
  }
  return p;
}

export function checkOptNumberWithFootnote(raw, fnRefs, scope, field, label, addFinding) {
  const s = String(raw ?? '');
  if (!s.trim() && fnRefs.length === 0) {
    addFinding('FATAL', 'CM8_OPT_NUMBER_EMPTY', scope, field, `${label} requires a POSITIVE_DECIMAL <value> and/or at least one <footnoteId>.`);
    return null;
  }
  if (!s.trim()) return null;
  const p = parsePositiveDecimal4(s);
  if (!p.ok) {
    addFinding('FATAL', `DECIMAL_${p.reason}`, scope, field, `${label} "${s}" violates POSITIVE_DECIMAL (0 to 999999999999.9999, max 4 decimals).`);
    return null;
  }
  return p;
}

export function checkOptDateWithFootnote(raw, fnRefs, scope, field, label, addFinding) {
  const s = String(raw ?? '');
  if (!s.trim() && fnRefs.length === 0) {
    addFinding('FATAL', 'CM8_OPT_DATE_EMPTY', scope, field, `${label} requires a YYYY-MM-DD <value> and/or at least one <footnoteId>.`);
    return false;
  }
  if (!s.trim()) return true;
  const p = parseIsoDateStrict(s);
  if (!p.ok) {
    addFinding('FATAL', 'INVALID_DATE', scope, field, `${label} "${s}" must be a valid calendar date YYYY-MM-DD.`);
    return false;
  }
  return true;
}

export function checkTransactionCoding(entry, family, scope, addFinding, usedFnIds) {
  const ft = String(entry.transactionFormType ?? '').trim();
  if (ft !== '4' && ft !== '5') {
    addFinding('FATAL', 'TX_FORM_TYPE', scope, 'transactionFormType', `transactionFormType "${ft || '(empty)'}" must be "4" or "5".`);
  }
  const code = String(entry.transactionCode ?? '').trim();
  if (FORBIDDEN_LEGACY_CODES[code]) {
    addFinding('FATAL', `FORBIDDEN_CODE_${code}`, scope, 'transactionCode', FORBIDDEN_LEGACY_CODES[code]);
  } else if (!VALID_TRANS_CODES.has(code)) {
    addFinding('FATAL', 'INVALID_TRANS_CODE', scope, 'transactionCode', `transactionCode "${code || '(empty)'}" must be one of the 18 official SEC codes (A,C,D,E,F,G,H,I,J,L,M,O,P,S,U,W,X,Z).`);
  }
  checkFieldFootnotes(entry.footnotes?.transactionCoding, scope, 'transactionCoding', addFinding, usedFnIds);

  const tl = String(entry.transactionTimeliness ?? '').trim();
  const tlFnForbidden = family === '5'
    ? { code: 'FORM5_TIMELY_NOFOOT', msg: 'Form 5/5A transactionTimeliness uses TRANSACTION_TIMELINESS_NOFOOT (footnoteId forbidden).' }
    : null;
  checkFieldFootnotes(entry.footnotes?.transactionTimeliness, scope, 'transactionTimeliness', addFinding, usedFnIds, tlFnForbidden);

  if (!XSD_PATTERNS.timeliness.test(tl)) {
    addFinding('FATAL', 'TIMELINESS_INVALID', scope, 'transactionTimeliness', `transactionTimeliness "${tl}" must be empty, "E", or "L" (pipe "|" is invalid).`);
    return;
  }
  if (family === '4') {
    if (ft === '4' && tl !== '') {
      addFinding('FATAL', 'TIMELINESS_MATRIX', scope, 'transactionTimeliness', 'On Form 4/4A with transactionFormType=4, transactionTimeliness must be blank.');
    } else if (ft === '5' && tl === 'L') {
      addFinding('FATAL', 'TIMELINESS_MATRIX', scope, 'transactionTimeliness', 'On Form 4/4A with transactionFormType=5 (early Form 5), transactionTimeliness may only be blank or "E" (not "L").');
    }
  } else if (family === '5' && tl === 'E') {
    addFinding('FATAL', 'TIMELINESS_MATRIX', scope, 'transactionTimeliness', 'On Form 5/5A, transactionTimeliness may only be blank or "L" (not "E").');
  }
}

export function checkOwnershipAndPostTx(entry, requirePostTx, scope, addFinding, usedFnIds) {
  let postShares = 0n;
  if (requirePostTx) {
    const hasS = String(entry.sharesOwnedFollowingTransaction ?? '').trim() !== '';
    const hasV = String(entry.valueOwnedFollowingTransaction ?? '').trim() !== '';
    if (hasS === hasV) {
      addFinding('FATAL', 'CM7_POST_TX_XOR', scope, 'postTransactionAmounts', 'Provide exactly one of sharesOwnedFollowingTransaction OR valueOwnedFollowingTransaction (strict XOR).');
    } else if (hasS) {
      const p = checkRequiredDecimal(entry.sharesOwnedFollowingTransaction, scope, 'sharesOwnedFollowingTransaction', 'Post-tx shares', addFinding);
      if (p) postShares = p.scaled4;
      checkFieldFootnotes(entry.footnotes?.sharesOwnedFollowingTransaction, scope, 'sharesOwnedFollowingTransaction', addFinding, usedFnIds);
    } else {
      checkRequiredDecimal(entry.valueOwnedFollowingTransaction, scope, 'valueOwnedFollowingTransaction', 'Post-tx value', addFinding);
      checkFieldFootnotes(entry.footnotes?.valueOwnedFollowingTransaction, scope, 'valueOwnedFollowingTransaction', addFinding, usedFnIds);
    }
  }
  const di = String(entry.directOrIndirectOwnership ?? '').trim();
  if (!XSD_PATTERNS.ownershipType.test(di)) {
    addFinding('FATAL', 'OWNERSHIP_TYPE', scope, 'directOrIndirectOwnership', 'directOrIndirectOwnership must be "D" (Direct) or "I" (Indirect).');
  }
  checkFieldFootnotes(entry.footnotes?.directOrIndirectOwnership, scope, 'directOrIndirectOwnership', addFinding, usedFnIds);
  const nat = String(entry.natureOfOwnership ?? '');
  if (di === 'D' && nat.trim()) {
    addFinding('FATAL', 'CM5_DIRECT_FORBIDS_NATURE', scope, 'natureOfOwnership', 'When directOrIndirectOwnership="D", natureOfOwnership MUST be empty.');
  } else if (di === 'I') {
    checkStringField(nat, scope, 'natureOfOwnership', { required: true, maxLength: LIMITS.natureOfOwnershipMaxLength, label: 'Nature of indirect ownership' }, addFinding);
    checkFieldFootnotes(entry.footnotes?.natureOfOwnership, scope, 'natureOfOwnership', addFinding, usedFnIds);
  }
  return postShares;
}
