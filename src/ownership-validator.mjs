// Form4Sheet Local v1.0.1 — Full 8-XSD + 21 Server-Side SUSPENSE Rules Validator.
import {
  SUBMISSION_TYPES, LIMITS, XSD_PATTERNS, REDUCED_CONTENT_FORBIDDEN_TAGS, getFormFamily, isAmendment
} from './sec-ownership-spec.mjs';
import { US_STATE_CODES, ACTIVE_COUNTRY_CODES, OBSOLETE_COUNTRY_CODES } from './sec-geo-codes.mjs';
import {
  parseIsoDateStrict, multiplyScaled4ToUsdScaled4, redactPiiInText
} from './ownership-math-pii.mjs';
import {
  normalizeFootnoteRefList, checkFieldFootnotes, checkStringField, checkRequiredDecimal,
  checkOptNumberWithFootnote, checkOptDateWithFootnote,
  checkTransactionCoding, checkOwnershipAndPostTx, findNonAsciiCodePoints
} from './ownership-validator-helpers.mjs';

export function validateOwnershipFiling(input, opts = {}) {
  const f = input || {};
  const findings = [];
  const usedFnIds = new Set();
  const owners = Array.isArray(f.reportingOwners) ? f.reportingOwners : [];
  const ndEntries = Array.isArray(f.nonDerivativeEntries) ? f.nonDerivativeEntries : [];
  const dEntries = Array.isArray(f.derivativeEntries) ? f.derivativeEntries : [];
  const footnotes = Array.isArray(f.footnotes) ? f.footnotes : [];
  const signatures = Array.isArray(f.signatures) ? f.signatures : [];
  const issuer = f.issuer || {};
  const envelope = f.envelope || {};

  const secrets = owners.map((o) => o.rptOwnerCcc).filter((c) => String(c || '').trim().length >= 4);
  const preserveCiks = [issuer.issuerCik, ...owners.map((o) => o.rptOwnerCik)]
    .map((x) => String(x || '').trim()).filter((x) => /^\d{1,10}$/.test(x)).map((x) => x.padStart(10, '0'));
  const preserveDates = [f.periodOfReport, f.dateOfOriginalSubmission, ...signatures.map((s) => s.signatureDate)].filter(Boolean);
  const preserveNumbers = [];
  for (const row of [...ndEntries, ...dEntries]) {
    for (const key of [
      'transactionShares', 'transactionTotalValue', 'transactionPricePerShare',
      'conversionOrExercisePrice', 'underlyingSecurityShares', 'underlyingSecurityValue',
      'sharesOwnedFollowingTransaction', 'valueOwnedFollowingTransaction'
    ]) {
      const val = String(row?.[key] ?? '').trim();
      if (/^\d+(?:\.\d{1,4})?$/.test(val)) preserveNumbers.push(val);
    }
  }
  const redactAddresses = owners.flatMap((o) => [o.rptOwnerStreet1, o.rptOwnerStreet2]).filter(Boolean);
  const redactOpts = { secrets, preserveCiks, preserveDates, preserveNumbers, redactAddresses };

  const addFinding = (severity, code, scope, field, message) => {
    findings.push({ severity, code, scope, field, message: redactPiiInText(message, redactOpts) });
  };

  // 0. Check disallowed Reduced Content / SEC erratum keys if passed
  for (const badTag of REDUCED_CONTENT_FORBIDDEN_TAGS) {
    if (f[badTag] !== undefined && String(f[badTag]).trim() !== '') {
      const sev = badTag === 'returnCopy' ? 'FATAL' : 'WARN';
      addFinding(sev, badTag === 'returnCopy' ? 'ERRATUM_RETURN_COPY' : 'NA_SERVER_FIELDS', 'Header', badTag,
        badTag === 'returnCopy' ? 'Removed SEC tag <returnCopy> is forbidden.' : `Reduced Content submissions must omit server-generated <${badTag}>; compiler strips it.`);
    }
  }

  // 1. Header & Document Type
  const docType = String(f.documentType ?? '').trim();
  const family = getFormFamily(docType);
  const amend = isAmendment(docType);
  if (!SUBMISSION_TYPES.includes(docType)) {
    addFinding('FATAL', 'DOC_TYPE_INVALID', 'Header', 'documentType', `documentType "${docType || '(empty)'}" must be 3, 3/A, 4, 4/A, 5, or 5/A.`);
  }
  if (!parseIsoDateStrict(f.periodOfReport).ok) {
    addFinding('FATAL', 'PERIOD_OF_REPORT', 'Header', 'periodOfReport', 'periodOfReport must be a valid calendar date YYYY-MM-DD.');
  }
  const origDate = String(f.dateOfOriginalSubmission ?? '').trim();
  if (amend) {
    if (!parseIsoDateStrict(origDate).ok) {
      addFinding('FATAL', 'AMEND_DATE', 'Header', 'dateOfOriginalSubmission', `Amendment ${docType} requires valid dateOfOriginalSubmission (YYYY-MM-DD).`);
    }
  } else if (origDate) {
    addFinding('FATAL', 'AMEND_DATE_FORBIDDEN', 'Header', 'dateOfOriginalSubmission', `Non-amendment Form ${docType} MUST NOT include dateOfOriginalSubmission.`);
  }
  if ((family === '4' || family === '5') && typeof f.aff10b5One !== 'boolean') {
    addFinding('FATAL', 'AFF10B5', 'Header', 'aff10b5One', `Form ${docType} requires explicit boolean aff10b5One (true/false).`);
  }
  if (f.remarks) {
    checkStringField(f.remarks, 'Header', 'remarks', { maxLength: LIMITS.remarksMaxLength, allowNewlines: true, label: 'Remarks' }, addFinding);
  }

  // 2. Issuer
  if (!XSD_PATTERNS.cik.test(String(issuer.issuerCik ?? '').trim())) {
    addFinding('FATAL', 'ISSUER_CIK', 'Issuer', 'issuerCik', 'issuerCik must be 1..10 ASCII digits.');
  }
  checkStringField(issuer.issuerTradingSymbol, 'Issuer', 'issuerTradingSymbol', { required: true, maxLength: LIMITS.issuerTradingSymbolMaxLength, label: 'Issuer trading symbol' }, addFinding);
  if (String(issuer.issuerForeignTradingSymbol ?? '').trim()) {
    checkStringField(issuer.issuerForeignTradingSymbol, 'Issuer', 'issuerForeignTradingSymbol', { maxLength: LIMITS.issuerForeignTradingSymbolMaxLength, label: 'Foreign trading symbol' }, addFinding);
  }

  // 3. Reporting Owners (1..10, unique CIK, CCC, Address CM9/CM10, Relationship CM1-CM3)
  if (owners.length < 1 || owners.length > LIMITS.maxReportingOwners) {
    addFinding('FATAL', 'OWNER_COUNT', 'Owners', 'reportingOwners', `Reporting owners count ${owners.length} must be 1..${LIMITS.maxReportingOwners}.`);
  }
  const seenOwnerCiks = new Set();
  owners.forEach((o, idx) => {
    const sc = `Owner#${idx + 1}`;
    const rawCik = String(o.rptOwnerCik ?? '').trim();
    if (!XSD_PATTERNS.cik.test(rawCik)) {
      addFinding('FATAL', 'OWNER_CIK', sc, 'rptOwnerCik', 'rptOwnerCik must be 1..10 digits.');
    } else {
      const padCik = rawCik.padStart(10, '0');
      if (seenOwnerCiks.has(padCik)) addFinding('FATAL', 'DUP_OWNER_CIK', sc, 'rptOwnerCik', `Duplicate rptOwnerCik ${padCik} causes EDGAR SUSPENSE.`);
      seenOwnerCiks.add(padCik);
    }
    const ccc = String(o.rptOwnerCcc ?? '');
    const cccNonAscii = findNonAsciiCodePoints(ccc, false);
    if (cccNonAscii.length > 0) {
      addFinding('FATAL', 'NON_ASCII_CHAR', sc, 'rptOwnerCcc', `rptOwnerCcc contains residual non-ASCII character(s) (${cccNonAscii.join(', ')}). Must be 8 printable ASCII characters.`);
    }
    if (!/^\S{8}$/.test(ccc) || /[\x00-\x1F\x7F]/.test(ccc)) {
      addFinding('FATAL', 'OWNER_CCC_MANDATORY', sc, 'rptOwnerCcc', 'rptOwnerCcc must be exactly 8 non-whitespace printable ASCII characters for Reduced Content submission (masked ******** in all outputs).');
    }
    const hasAnyAddr = o.includeAddress === true;
    if (hasAnyAddr) {
      checkStringField(o.rptOwnerStreet1, sc, 'rptOwnerStreet1', { maxLength: LIMITS.streetMaxLength, label: 'Street 1' }, addFinding);
      checkStringField(o.rptOwnerStreet2, sc, 'rptOwnerStreet2', { maxLength: LIMITS.streetMaxLength, label: 'Street 2' }, addFinding);
      checkStringField(o.rptOwnerCity, sc, 'rptOwnerCity', { maxLength: LIMITS.cityMaxLength, label: 'City' }, addFinding);
      const zip = String(o.rptOwnerZipCode ?? '');
      const zipNonAscii = findNonAsciiCodePoints(zip, false);
      if (zipNonAscii.length > 0) {
        addFinding('FATAL', 'NON_ASCII_CHAR', sc, 'rptOwnerZipCode', `ZIP/Postal contains residual non-ASCII character(s) (${zipNonAscii.join(', ')}).`);
      }
      if (zip && (zip.length > LIMITS.zipMaxLength || !XSD_PATTERNS.zipCode.test(zip))) {
        addFinding('FATAL', 'OWNER_ZIP', sc, 'rptOwnerZipCode', 'rptOwnerZipCode must match [0-9A-Za-z #-]{0,10}.');
      }
      if (o.rptOwnerNonUSAddressFlag) {
        const co = String(o.rptOwnerCountry ?? '').trim();
        if (!co) addFinding('FATAL', 'CM9_10_COUNTRY_REQ', sc, 'rptOwnerCountry', 'Non-US address requires an active SEC rptOwnerCountry code (252 valid codes).');
        else if (OBSOLETE_COUNTRY_CODES.has(co)) addFinding('FATAL', 'CM9_10_OBSOLETE_COUNTRY', sc, 'rptOwnerCountry', `Country code "${co}" is OBSOLETE in EDGAR v5.6 and causes SUSPENSE in Reduced Content submissions.`);
        else if (!ACTIVE_COUNTRY_CODES.has(co)) addFinding('FATAL', 'CM9_10_INVALID_COUNTRY', sc, 'rptOwnerCountry', `Country code "${co}" is not a valid SEC EDGAR country code.`);
        checkStringField(o.rptOwnerNonUSStateTerritory, sc, 'rptOwnerNonUSStateTerritory', { warnLength: LIMITS.nonUsStateWarnLength, maxLength: LIMITS.nonUsStateMaxLength, label: 'Non-US State/Territory' }, addFinding);
      } else {
        const st = String(o.rptOwnerState ?? '').trim();
        if (!st || !US_STATE_CODES.has(st)) {
          addFinding('FATAL', 'CM9_10_STATE_REQ', sc, 'rptOwnerState', `US address requires a valid SEC US state/territory code (57 active codes); got "${st || '(empty)'}".`);
        }
      }
    }
    if (!o.isDirector && !o.isOfficer && !o.isTenPercentOwner && !o.isOther) {
      addFinding('FATAL', 'CM1_RELATIONSHIP', sc, 'reportingOwnerRelationship', 'At least one relationship flag (Director, Officer, 10% Owner, or Other) must be checked.');
    }
    if (o.isOfficer) checkStringField(o.officerTitle, sc, 'officerTitle', { required: true, maxLength: LIMITS.officerTitleMaxLength, label: 'Officer title' }, addFinding);
    else if (String(o.officerTitle ?? '').trim()) addFinding('WARN', 'CM2_UNUSED_TITLE', sc, 'officerTitle', 'officerTitle provided while isOfficer=false; compiler will omit it.');
    if (o.isOther) checkStringField(o.otherText, sc, 'otherText', { required: true, maxLength: LIMITS.otherTextMaxLength, label: 'Other relationship text' }, addFinding);
    else if (String(o.otherText ?? '').trim()) addFinding('WARN', 'CM3_UNUSED_OTHER', sc, 'otherText', 'otherText provided while isOther=false; compiler will omit it.');
  });

  // 4. Table Limits & Transactions/Holdings
  if (ndEntries.length > LIMITS.maxNonDerivativeEntries) addFinding('FATAL', 'MAX_NONDERIV', 'TableI', 'nonDerivativeTable', `Non-Derivative entries (${ndEntries.length}) exceed SEC max ${LIMITS.maxNonDerivativeEntries}.`);
  if (dEntries.length > LIMITS.maxDerivativeEntries) addFinding('FATAL', 'MAX_DERIV', 'TableII', 'derivativeTable', `Derivative entries (${dEntries.length}) exceed SEC max ${LIMITS.maxDerivativeEntries}.`);
  if (ndEntries.length + dEntries.length > LIMITS.maxTotalTableEntries) addFinding('FATAL', 'MAX_TOTAL_ENTRIES', 'Tables', 'tables', `Combined Table I + II entries exceed ${LIMITS.maxTotalTableEntries}.`);

  let txCount = 0;
  let acquiredSharesScaled4 = 0n, disposedSharesScaled4 = 0n, grossNotionalScaled4 = 0n;

  ndEntries.forEach((e, i) => {
    const sc = `TableI#${i + 1}`;
    const isTx = e.kind === 'transaction';
    checkStringField(e.securityTitle, sc, 'securityTitle', { required: true, maxLength: LIMITS.securityTitleMaxLength, label: 'Security title' }, addFinding);
    checkFieldFootnotes(e.footnotes?.securityTitle, sc, 'securityTitle', addFinding, usedFnIds);
    if (isTx) {
      txCount += 1;
      if (family === '3') addFinding('FATAL', 'FORM3_NO_TX', sc, 'kind', 'Form 3 / 3/A only permits Holdings (nonDerivativeHolding), never transactions.');
      if (!parseIsoDateStrict(e.transactionDate).ok) addFinding('FATAL', 'TX_DATE', sc, 'transactionDate', 'transactionDate must be valid YYYY-MM-DD.');
      checkFieldFootnotes(e.footnotes?.transactionDate, sc, 'transactionDate', addFinding, usedFnIds);
      if (String(e.deemedExecutionDate ?? '').trim() && !parseIsoDateStrict(e.deemedExecutionDate).ok) addFinding('FATAL', 'DEEMED_DATE', sc, 'deemedExecutionDate', 'deemedExecutionDate must be valid YYYY-MM-DD.');
      checkFieldFootnotes(e.footnotes?.deemedExecutionDate, sc, 'deemedExecutionDate', addFinding, usedFnIds);
      checkTransactionCoding(e, family, sc, addFinding, usedFnIds);
      const sh = checkRequiredDecimal(e.transactionShares, sc, 'transactionShares', 'Transaction shares', addFinding);
      checkFieldFootnotes(e.footnotes?.transactionShares, sc, 'transactionShares', addFinding, usedFnIds);
      const prFns = checkFieldFootnotes(e.footnotes?.transactionPricePerShare, sc, 'transactionPricePerShare', addFinding, usedFnIds);
      const pr = checkOptNumberWithFootnote(e.transactionPricePerShare, prFns, sc, 'transactionPricePerShare', 'Price per share', addFinding);
      const ad = String(e.transactionAcquiredDisposedCode ?? '').trim();
      if (!XSD_PATTERNS.acqDisp.test(ad)) addFinding('FATAL', 'ACQ_DISP', sc, 'transactionAcquiredDisposedCode', 'Must be "A" or "D".');
      checkFieldFootnotes(e.footnotes?.transactionAcquiredDisposedCode, sc, 'transactionAcquiredDisposedCode', addFinding, usedFnIds);
      if (sh && ad === 'A') acquiredSharesScaled4 += sh.scaled4;
      if (sh && ad === 'D') disposedSharesScaled4 += sh.scaled4;
      if (sh && pr) grossNotionalScaled4 += multiplyScaled4ToUsdScaled4(sh.scaled4, pr.scaled4);
    } else if (family === '5') {
      const lf3 = String(e.lateForm3Holding ?? '').trim();
      if (lf3 && lf3 !== '3') addFinding('FATAL', 'FORM5_LATE_HOLDING', sc, 'lateForm3Holding', 'Form 5 holding transactionFormType may only be blank or "3".');
      checkFieldFootnotes(e.footnotes?.transactionCoding, sc, 'transactionCoding', addFinding, usedFnIds);
    }
    checkOwnershipAndPostTx(e, true, sc, addFinding, usedFnIds);
  });

  dEntries.forEach((e, i) => {
    const sc = `TableII#${i + 1}`;
    const isTx = e.kind === 'transaction';
    checkStringField(e.securityTitle, sc, 'securityTitle', { required: true, maxLength: LIMITS.securityTitleMaxLength, label: 'Derivative title' }, addFinding);
    checkFieldFootnotes(e.footnotes?.securityTitle, sc, 'securityTitle', addFinding, usedFnIds);
    const convFns = checkFieldFootnotes(e.footnotes?.conversionOrExercisePrice, sc, 'conversionOrExercisePrice', addFinding, usedFnIds);
    checkOptNumberWithFootnote(e.conversionOrExercisePrice, convFns, sc, 'conversionOrExercisePrice', 'Conversion/exercise price', addFinding);
    if (isTx) {
      txCount += 1;
      if (family === '3') addFinding('FATAL', 'FORM3_NO_TX', sc, 'kind', 'Form 3 / 3/A only permits Holdings (derivativeHolding), never transactions.');
      if (!parseIsoDateStrict(e.transactionDate).ok) addFinding('FATAL', 'TX_DATE', sc, 'transactionDate', 'transactionDate must be valid YYYY-MM-DD.');
      checkFieldFootnotes(e.footnotes?.transactionDate, sc, 'transactionDate', addFinding, usedFnIds);
      if (String(e.deemedExecutionDate ?? '').trim() && !parseIsoDateStrict(e.deemedExecutionDate).ok) addFinding('FATAL', 'DEEMED_DATE', sc, 'deemedExecutionDate', 'deemedExecutionDate must be valid YYYY-MM-DD.');
      checkFieldFootnotes(e.footnotes?.deemedExecutionDate, sc, 'deemedExecutionDate', addFinding, usedFnIds);
      checkTransactionCoding(e, family, sc, addFinding, usedFnIds);
      const hasS = String(e.transactionShares ?? '').trim() !== '';
      const hasV = String(e.transactionTotalValue ?? '').trim() !== '';
      if (hasS === hasV) addFinding('FATAL', 'CM4_DERIV_TX_XOR', sc, 'transactionAmounts', 'Provide strictly one of transactionShares OR transactionTotalValue.');
      else if (hasS) {
        const sh = checkRequiredDecimal(e.transactionShares, sc, 'transactionShares', 'Derivative shares', addFinding);
        checkFieldFootnotes(e.footnotes?.transactionShares, sc, 'transactionShares', addFinding, usedFnIds);
        const adTmp = String(e.transactionAcquiredDisposedCode ?? '').trim();
        if (sh && adTmp === 'A') acquiredSharesScaled4 += sh.scaled4;
        if (sh && adTmp === 'D') disposedSharesScaled4 += sh.scaled4;
      } else {
        checkRequiredDecimal(e.transactionTotalValue, sc, 'transactionTotalValue', 'Derivative total value', addFinding);
        checkFieldFootnotes(e.footnotes?.transactionTotalValue, sc, 'transactionTotalValue', addFinding, usedFnIds);
      }
      const prFns = checkFieldFootnotes(e.footnotes?.transactionPricePerShare, sc, 'transactionPricePerShare', addFinding, usedFnIds);
      checkOptNumberWithFootnote(e.transactionPricePerShare, prFns, sc, 'transactionPricePerShare', 'Derivative price', addFinding);
      if (!XSD_PATTERNS.acqDisp.test(String(e.transactionAcquiredDisposedCode ?? '').trim())) addFinding('FATAL', 'ACQ_DISP', sc, 'transactionAcquiredDisposedCode', 'Must be "A" or "D".');
      checkFieldFootnotes(e.footnotes?.transactionAcquiredDisposedCode, sc, 'transactionAcquiredDisposedCode', addFinding, usedFnIds, {
        code: 'DERIV_ACQ_NOFOOT', msg: 'Derivative transactionAcquiredDisposedCode uses ACQ_DISP_NO_FOOT (footnoteId is strictly forbidden).'
      });
    } else if (family === '5') {
      const lf3 = String(e.lateForm3Holding ?? '').trim();
      if (lf3 && lf3 !== '3') addFinding('FATAL', 'FORM5_LATE_HOLDING', sc, 'lateForm3Holding', 'Form 5 holding transactionFormType may only be blank or "3".');
      checkFieldFootnotes(e.footnotes?.transactionCoding, sc, 'transactionCoding', addFinding, usedFnIds);
    }
    const exFns = checkFieldFootnotes(e.footnotes?.exerciseDate, sc, 'exerciseDate', addFinding, usedFnIds);
    checkOptDateWithFootnote(e.exerciseDate, exFns, sc, 'exerciseDate', 'Exercise date', addFinding);
    const expFns = checkFieldFootnotes(e.footnotes?.expirationDate, sc, 'expirationDate', addFinding, usedFnIds);
    checkOptDateWithFootnote(e.expirationDate, expFns, sc, 'expirationDate', 'Expiration date', addFinding);
    checkStringField(e.underlyingSecurityTitle, sc, 'underlyingSecurityTitle', { required: true, maxLength: LIMITS.securityTitleMaxLength, label: 'Underlying security title' }, addFinding);
    checkFieldFootnotes(e.footnotes?.underlyingSecurityTitle, sc, 'underlyingSecurityTitle', addFinding, usedFnIds);
    const uS = String(e.underlyingSecurityShares ?? '').trim() !== '' || normalizeFootnoteRefList(e.footnotes?.underlyingSecurityShares).length > 0;
    const uV = String(e.underlyingSecurityValue ?? '').trim() !== '' || normalizeFootnoteRefList(e.footnotes?.underlyingSecurityValue).length > 0;
    if (uS && uV) addFinding('FATAL', 'CM6_UNDERLYING_XOR', sc, 'underlyingSecurity', 'Cannot supply both underlyingSecurityShares and underlyingSecurityValue.');
    else if (uS) {
      const fns = checkFieldFootnotes(e.footnotes?.underlyingSecurityShares, sc, 'underlyingSecurityShares', addFinding, usedFnIds);
      checkOptNumberWithFootnote(e.underlyingSecurityShares, fns, sc, 'underlyingSecurityShares', 'Underlying shares', addFinding);
    } else if (uV) {
      const fns = checkFieldFootnotes(e.footnotes?.underlyingSecurityValue, sc, 'underlyingSecurityValue', addFinding, usedFnIds);
      checkOptNumberWithFootnote(e.underlyingSecurityValue, fns, sc, 'underlyingSecurityValue', 'Underlying value', addFinding);
    }
    checkOwnershipAndPostTx(e, family !== '3', sc, addFinding, usedFnIds);
  });

  if ((family === '4' || family === '5') && txCount === 0 && !f.notSubjectToSection16) {
    addFinding('FATAL', 'ZERO_TX_EXIT', 'Header', 'notSubjectToSection16', `Form ${docType} has 0 transactions; notSubjectToSection16 MUST be checked (true) or add >=1 transaction.`);
  }

  // 5. Footnotes (1..99, bidirectional closure)
  if (footnotes.length > LIMITS.maxFootnotes) addFinding('FATAL', 'MAX_FOOTNOTES', 'Footnotes', 'footnotes', `Footnotes (${footnotes.length}) exceed SEC max ${LIMITS.maxFootnotes}.`);
  const definedFnIds = new Set();
  footnotes.forEach((fn, i) => {
    const sc = `Footnote#${i + 1}`;
    const id = String(fn.id ?? '').trim();
    if (!XSD_PATTERNS.footnoteId.test(id)) addFinding('FATAL', 'FOOTNOTE_ID_FORMAT', sc, 'id', `Footnote id "${id}" must match F1..F99.`);
    else if (definedFnIds.has(id)) addFinding('FATAL', 'FOOTNOTE_DUP_ID', sc, 'id', `Duplicate footnote id "${id}".`);
    else definedFnIds.add(id);
    checkStringField(fn.text, sc, 'text', { required: true, maxLength: LIMITS.footnoteMaxLength, allowNewlines: true, label: 'Footnote text' }, addFinding);
  });
  for (const ref of usedFnIds) if (!definedFnIds.has(ref)) addFinding('FATAL', 'FOOTNOTE_DANGLING', 'Footnotes', ref, `Referenced footnoteId "${ref}" is not defined in <footnotes>.`);
  for (const def of definedFnIds) if (!usedFnIds.has(def)) addFinding('FATAL', 'FOOTNOTE_ORPHAN', 'Footnotes', def, `Defined footnote "${def}" is never referenced (orphan causes EDGAR SUSPENSE).`);

  // 6. Signatures & Optional X0202 Envelope
  if (signatures.length < 1 || signatures.length > LIMITS.maxOwnerSignatures) addFinding('FATAL', 'SIG_COUNT', 'Signatures', 'signatures', `Owner signatures (${signatures.length}) must be 1..${LIMITS.maxOwnerSignatures}.`);
  signatures.forEach((s, i) => {
    checkStringField(s.signatureName, `Signature#${i + 1}`, 'signatureName', { required: true, maxLength: LIMITS.signatureNameMaxLength, label: 'Signature name' }, addFinding);
    if (!parseIsoDateStrict(s.signatureDate).ok) addFinding('FATAL', 'SIG_DATE', `Signature#${i + 1}`, 'signatureDate', 'signatureDate must be valid YYYY-MM-DD.');
  });
  if (envelope.enabled) {
    if (envelope.testOrLive !== 'TEST' && envelope.testOrLive !== 'LIVE') addFinding('FATAL', 'ENV_LIVE_TEST', 'Envelope', 'testOrLive', 'Envelope testOrLive must be TEST or LIVE.');
    const dn = String(envelope.primaryDocName ?? '').trim();
    const badCounts = (dn.match(/_/g) || []).length > 1 || (dn.match(/-/g) || []).length > 1 || (dn.match(/\./g) || []).length > 1;
    if (!dn || !XSD_PATTERNS.edgarDocName.test(dn) || !dn.endsWith('.xml') || badCounts) addFinding('FATAL', 'ENV_DOC_NAME', 'Envelope', 'primaryDocName', 'Primary documentName must be 1..32 lowercase [a-z0-9], max 1 _, 1 -, 1 ., ending in .xml.');
    checkStringField(envelope.contactName, 'Envelope', 'contactName', { maxLength: LIMITS.contactNameMaxLength, label: 'Contact name' }, addFinding);
    checkStringField(envelope.contactPhoneNumber, 'Envelope', 'contactPhoneNumber', { maxLength: LIMITS.contactPhoneMaxLength, label: 'Contact phone' }, addFinding);
    checkStringField(envelope.contactEmailAddress, 'Envelope', 'contactEmailAddress', { maxLength: LIMITS.emailMaxLength, label: 'Contact email' }, addFinding);
    checkStringField(envelope.primaryDocDescription, 'Envelope', 'primaryDocDescription', { maxLength: LIMITS.docDescMaxLength, label: 'Primary document description' }, addFinding);
    const rawNotify = Array.isArray(envelope.notificationEmails)
      ? envelope.notificationEmails
      : String(envelope.notificationEmails ?? '').split(/[\r\n,;]+/);
    const cleanNotify = rawNotify.map((x) => String(x ?? '').trim()).filter(Boolean);
    if (cleanNotify.length > LIMITS.maxNotificationEmails) {
      addFinding('FATAL', 'ENV_NOTIFY_MAX', 'Envelope', 'notificationEmails', `Notification emails (${cleanNotify.length}) exceed X0202 maxOccurs ${LIMITS.maxNotificationEmails}.`);
    }
    cleanNotify.forEach((em, idx) => {
      checkStringField(em, 'Envelope', `notificationEmails[${idx}]`, { maxLength: LIMITS.emailMaxLength, label: `Notification email #${idx + 1}` }, addFinding);
    });
  }

  const fatalCount = findings.filter((x) => x.severity === 'FATAL').length;
  const warnCount = findings.filter((x) => x.severity === 'WARN').length;
  return {
    status: fatalCount === 0 ? 'READY' : 'BLOCKED',
    canExport: fatalCount === 0,
    fatalCount,
    warnCount,
    findings,
    rescues: opts.rescues || [],
    redactOpts,
    summary: {
      docType, family, amend,
      ownerCount: owners.length,
      nonDerivCount: ndEntries.length,
      derivCount: dEntries.length,
      txCount,
      footnoteCount: footnotes.length,
      signatureCount: signatures.length,
      acquiredSharesScaled4,
      disposedSharesScaled4,
      grossNotionalScaled4
    },
    filing: f
  };
}
