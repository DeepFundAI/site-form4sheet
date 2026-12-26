// Form4Sheet Local v1.0.1 — RFC-4180 CSV Importer (Table I, Table II, Footnotes) & Redacted Formula-Safe Audit CSV Exporter.
import { csvCell, redactPiiInText, safeCikDisplay, safeDocTypeDisplay } from './ownership-math-pii.mjs';
import { normalizeFootnoteRefList } from './ownership-validator-helpers.mjs';

export function parseCsvRows(text) {
  const clean = String(text ?? '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], cell = '', inQuotes = false;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') { cell += '"'; i += 1; }
        else inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell); cell = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i += 1;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else if (ch === '\n') {
      row.push(cell); rows.push(row); row = []; cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ''));
}

function normKey(s) {
  return String(s ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

const COL_ALIASES = {
  table: ['table', 'record_type', 'section', 'row_type'],
  kind: ['kind', 'entry_type', 'tx_or_holding'],
  securityTitle: ['security_title', 'securitytitle', 'security'],
  transactionDate: ['transaction_date', 'tx_date', 'date'],
  deemedExecutionDate: ['deemed_execution_date', 'deemed_date'],
  transactionFormType: ['transaction_form_type', 'form_type', 'tx_form_type'],
  transactionCode: ['transaction_code', 'code', 'tx_code'],
  equitySwapInvolved: ['equity_swap_involved', 'equity_swap', 'swap'],
  transactionTimeliness: ['transaction_timeliness', 'timeliness'],
  transactionShares: ['transaction_shares', 'shares', 'qty'],
  transactionTotalValue: ['transaction_total_value', 'total_value'],
  transactionPricePerShare: ['transaction_price_per_share', 'price', 'price_per_share'],
  transactionAcquiredDisposedCode: ['transaction_acquired_disposed_code', 'acq_disp', 'a_d'],
  conversionOrExercisePrice: ['conversion_or_exercise_price', 'exercise_price', 'strike'],
  exerciseDate: ['exercise_date'],
  expirationDate: ['expiration_date'],
  underlyingSecurityTitle: ['underlying_security_title', 'underlying_title'],
  underlyingSecurityShares: ['underlying_security_shares', 'underlying_shares'],
  underlyingSecurityValue: ['underlying_security_value', 'underlying_value'],
  sharesOwnedFollowingTransaction: ['shares_owned_following_transaction', 'post_shares', 'shares_following'],
  valueOwnedFollowingTransaction: ['value_owned_following_transaction', 'post_value'],
  directOrIndirectOwnership: ['direct_or_indirect_ownership', 'ownership_type', 'd_i'],
  natureOfOwnership: ['nature_of_ownership', 'indirect_nature'],
  footnoteId: ['footnote_id', 'fn_id'],
  footnoteText: ['footnote_text', 'fn_text'],
  fnSecurityTitle: ['fn_security_title', 'title_footnotes'],
  fnPrice: ['fn_price', 'price_footnotes'],
  fnExerciseDate: ['fn_exercise_date'],
  fnExpirationDate: ['fn_expiration_date'],
  fnConvPrice: ['fn_conv_price'],
  fnAcqDisp: ['fn_acq_disp']
};

function parseBool(v) {
  const s = String(v ?? '').trim().toLowerCase();
  return s === '1' || s === 'true' || s === 'yes' || s === 'y';
}

export function importOwnershipCsv(csvText) {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return { ok: false, error: 'CSV requires a header row and at least 1 data row.' };
  const headers = rows[0].map(normKey);
  const idxOf = (canonical) => {
    for (const alias of COL_ALIASES[canonical] || [canonical]) {
      const i = headers.indexOf(alias);
      if (i !== -1) return i;
    }
    return -1;
  };
  const get = (r, key) => { const i = idxOf(key); return i >= 0 ? String(r[i] ?? '').trim() : ''; };

  const nonDerivativeEntries = [];
  const derivativeEntries = [];
  const footnotes = [];

  for (let rIdx = 1; rIdx < rows.length; rIdx += 1) {
    const r = rows[rIdx];
    const tbl = get(r, 'table').toUpperCase();
    if (tbl === 'FN' || tbl === 'FOOTNOTE' || tbl === 'FOOTNOTES') {
      footnotes.push({ id: get(r, 'footnoteId'), text: get(r, 'footnoteText') });
      continue;
    }
    const fns = {};
    const addFn = (field, col) => { const list = normalizeFootnoteRefList(get(r, col)); if (list.length) fns[field] = list; };
    addFn('securityTitle', 'fnSecurityTitle');
    addFn('transactionPricePerShare', 'fnPrice');
    addFn('exerciseDate', 'fnExerciseDate');
    addFn('expirationDate', 'fnExpirationDate');
    addFn('conversionOrExercisePrice', 'fnConvPrice');
    addFn('transactionAcquiredDisposedCode', 'fnAcqDisp');

    const kindRaw = get(r, 'kind').toLowerCase();
    const kind = kindRaw === 'holding' || kindRaw === 'h' ? 'holding' : 'transaction';
    const base = {
      kind,
      securityTitle: get(r, 'securityTitle'),
      transactionDate: get(r, 'transactionDate'),
      deemedExecutionDate: get(r, 'deemedExecutionDate'),
      transactionFormType: get(r, 'transactionFormType') || '4',
      transactionCode: get(r, 'transactionCode'),
      equitySwapInvolved: parseBool(get(r, 'equitySwapInvolved')),
      transactionTimeliness: get(r, 'transactionTimeliness'),
      transactionShares: get(r, 'transactionShares'),
      transactionPricePerShare: get(r, 'transactionPricePerShare'),
      transactionAcquiredDisposedCode: get(r, 'transactionAcquiredDisposedCode'),
      sharesOwnedFollowingTransaction: get(r, 'sharesOwnedFollowingTransaction'),
      valueOwnedFollowingTransaction: get(r, 'valueOwnedFollowingTransaction'),
      directOrIndirectOwnership: get(r, 'directOrIndirectOwnership') || 'D',
      natureOfOwnership: get(r, 'natureOfOwnership'),
      footnotes: fns
    };

    if (tbl === 'T2' || tbl === 'TABLE2' || tbl === 'DERIVATIVE' || tbl === 'DERIV') {
      derivativeEntries.push({
        ...base,
        conversionOrExercisePrice: get(r, 'conversionOrExercisePrice'),
        transactionTotalValue: get(r, 'transactionTotalValue'),
        exerciseDate: get(r, 'exerciseDate'),
        expirationDate: get(r, 'expirationDate'),
        underlyingSecurityTitle: get(r, 'underlyingSecurityTitle'),
        underlyingSecurityShares: get(r, 'underlyingSecurityShares'),
        underlyingSecurityValue: get(r, 'underlyingSecurityValue')
      });
    } else {
      nonDerivativeEntries.push(base);
    }
  }
  return { ok: true, nonDerivativeEntries, derivativeEntries, footnotes, importedRows: rows.length - 1 };
}

export const STARTER_CSV_TEMPLATE = [
  'table,kind,security_title,transaction_date,transaction_form_type,transaction_code,equity_swap_involved,transaction_shares,transaction_price_per_share,transaction_acquired_disposed_code,shares_owned_following_transaction,direct_or_indirect_ownership,nature_of_ownership,conversion_or_exercise_price,exercise_date,expiration_date,underlying_security_title,underlying_security_shares,fn_price,fn_conv_price,fn_exercise_date,footnote_id,footnote_text',
  'T1,transaction,Common Stock,2026-12-20,4,P,0,2500,42.50,A,18500,D,,,,,,,,,,"",""',
  'T2,transaction,Stock Option (Right to Buy),2026-12-20,4,A,0,5000,0,A,5000,I,By Family Trust,42.50,,2036-12-20,Common Stock,5000,,,F1,"",""',
  'FN,,,,,,,,,,,,,,,,,,,,,F1,Vests in 4 equal annual installments beginning on the first anniversary of grant.'
].join('\r\n') + '\r\n';

export function buildRedactedAuditCsv(validation) {
  const v = validation || {};
  const f = v.filing || {};
  const ro = v.redactOpts || {};
  const lines = [
    ['Section', 'Index', 'DocType', 'IssuerCIK', 'OwnerCCC_Masked', 'Kind_or_Severity', 'Code', 'Title_or_Field', 'Date', 'Shares', 'Price', 'AcqDisp', 'Ownership', 'Details'].map(csvCell).join(',')
  ];
  const dt = safeDocTypeDisplay(f.documentType);
  const icik = safeCikDisplay(f.issuer?.issuerCik);

  (f.nonDerivativeEntries || []).forEach((e, i) => {
    lines.push([
      'TableI', i + 1, dt, icik, '********', e.kind, e.transactionCode || '',
      redactPiiInText(e.securityTitle, ro), e.transactionDate || '', e.transactionShares || '',
      e.transactionPricePerShare || '', e.transactionAcquiredDisposedCode || '', e.directOrIndirectOwnership || '',
      redactPiiInText(e.natureOfOwnership || '', ro)
    ].map(csvCell).join(','));
  });
  (f.derivativeEntries || []).forEach((e, i) => {
    lines.push([
      'TableII', i + 1, dt, icik, '********', e.kind, e.transactionCode || '',
      redactPiiInText(e.securityTitle, ro), e.transactionDate || '', e.transactionShares || e.transactionTotalValue || '',
      e.conversionOrExercisePrice || '', e.transactionAcquiredDisposedCode || '', e.directOrIndirectOwnership || '',
      redactPiiInText(e.underlyingSecurityTitle || '', ro)
    ].map(csvCell).join(','));
  });
  (v.findings || []).forEach((item, i) => {
    lines.push([
      'Finding', i + 1, dt, icik, '********', item.severity, item.code,
      `${item.scope}.${item.field}`, '', '', '', '', '', redactPiiInText(item.message, ro)
    ].map(csvCell).join(','));
  });
  return lines.join('\r\n') + '\r\n';
}
