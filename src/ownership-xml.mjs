// Form4Sheet Local v1.0.0 — Canonical SEC EDGAR Ownership XML v5.6 (Release 26.4) & X0202 edgarSubmission Serializer.
// Strictly follows 8 official .xsd.xml xs:sequence orders, omits all Reduced Content NA tags & <returnCopy>,
// emits single-line <tag>value</tag> with zero <?xml-stylesheet?> processing instructions.
import { getFormFamily, isAmendment } from './sec-ownership-spec.mjs';
import { normalizeFootnoteRefList } from './ownership-validator-helpers.mjs';

export function xmlEsc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function tag(indent, name, val) {
  return `${indent}<${name}>${xmlEsc(val)}</${name}>`;
}

function boolVal(b) { return b ? '1' : '0'; }

function fnTags(indent, fnList) {
  return normalizeFootnoteRefList(fnList).map((id) => `${indent}<footnoteId id="${xmlEsc(id)}"/>`);
}

function valWithFn(indent, name, val, fnList, allowEmptyVal = false) {
  const s = String(val ?? '').trim();
  const fns = normalizeFootnoteRefList(fnList);
  if (!s && fns.length === 0) return [];
  if (!s && !allowEmptyVal) return [];
  const inner = [];
  if (s) inner.push(tag(`${indent}  `, 'value', s));
  inner.push(...fnTags(`${indent}  `, fns));
  return [`${indent}<${name}>`, ...inner, `${indent}</${name}>`];
}

function serializePostTx(indent, e) {
  const hasS = String(e.sharesOwnedFollowingTransaction ?? '').trim() !== '';
  const child = hasS
    ? valWithFn(`${indent}  `, 'sharesOwnedFollowingTransaction', e.sharesOwnedFollowingTransaction, e.footnotes?.sharesOwnedFollowingTransaction)
    : valWithFn(`${indent}  `, 'valueOwnedFollowingTransaction', e.valueOwnedFollowingTransaction, e.footnotes?.valueOwnedFollowingTransaction);
  return [`${indent}<postTransactionAmounts>`, ...child, `${indent}</postTransactionAmounts>`];
}

function serializeOwnershipNature(indent, e) {
  const out = [`${indent}<ownershipNature>`];
  out.push(...valWithFn(`${indent}  `, 'directOrIndirectOwnership', e.directOrIndirectOwnership, e.footnotes?.directOrIndirectOwnership));
  if (e.directOrIndirectOwnership === 'I' && String(e.natureOfOwnership ?? '').trim()) {
    out.push(...valWithFn(`${indent}  `, 'natureOfOwnership', e.natureOfOwnership, e.footnotes?.natureOfOwnership));
  }
  out.push(`${indent}</ownershipNature>`);
  return out;
}

function serializeTxCoding(indent, e) {
  const out = [`${indent}<transactionCoding>`];
  out.push(tag(`${indent}  `, 'transactionFormType', e.transactionFormType));
  out.push(tag(`${indent}  `, 'transactionCode', e.transactionCode));
  out.push(tag(`${indent}  `, 'equitySwapInvolved', boolVal(e.equitySwapInvolved)));
  out.push(...fnTags(`${indent}  `, e.footnotes?.transactionCoding));
  out.push(`${indent}</transactionCoding>`);
  return out;
}

function serializeTimeliness(indent, e, family) {
  const tl = String(e.transactionTimeliness ?? '').trim();
  const fns = family === '5' ? [] : normalizeFootnoteRefList(e.footnotes?.transactionTimeliness);
  if (!tl && fns.length === 0) return [];
  const inner = [];
  if (tl) inner.push(tag(`${indent}  `, 'value', tl));
  inner.push(...fnTags(`${indent}  `, fns));
  return [`${indent}<transactionTimeliness>`, ...inner, `${indent}</transactionTimeliness>`];
}

function serializeOwner(o) {
  const out = ['  <reportingOwner>', '    <reportingOwnerId>'];
  out.push(tag('      ', 'rptOwnerCik', String(o.rptOwnerCik ?? '').trim().padStart(10, '0')));
  if (String(o.rptOwnerCcc ?? '').trim()) out.push(tag('      ', 'rptOwnerCcc', o.rptOwnerCcc));
  out.push('    </reportingOwnerId>');
  const hasAddr = Boolean(o.includeAddress || o.rptOwnerStreet1 || o.rptOwnerStreet2 || o.rptOwnerCity || o.rptOwnerState || o.rptOwnerCountry || o.rptOwnerNonUSStateTerritory || o.rptOwnerZipCode);
  if (hasAddr) {
    out.push('    <reportingOwnerAddress>');
    out.push(tag('      ', 'rptOwnerNonUSAddressFlag', boolVal(o.rptOwnerNonUSAddressFlag)));
    if (String(o.rptOwnerStreet1 ?? '').trim()) out.push(tag('      ', 'rptOwnerStreet1', o.rptOwnerStreet1));
    if (String(o.rptOwnerStreet2 ?? '').trim()) out.push(tag('      ', 'rptOwnerStreet2', o.rptOwnerStreet2));
    if (String(o.rptOwnerCity ?? '').trim()) out.push(tag('      ', 'rptOwnerCity', o.rptOwnerCity));
    if (o.rptOwnerNonUSAddressFlag) {
      if (String(o.rptOwnerNonUSStateTerritory ?? '').trim()) out.push(tag('      ', 'rptOwnerNonUSStateTerritory', o.rptOwnerNonUSStateTerritory));
      if (String(o.rptOwnerCountry ?? '').trim()) out.push(tag('      ', 'rptOwnerCountry', o.rptOwnerCountry));
    } else if (String(o.rptOwnerState ?? '').trim()) {
      out.push(tag('      ', 'rptOwnerState', o.rptOwnerState));
    }
    if (String(o.rptOwnerZipCode ?? '').trim()) out.push(tag('      ', 'rptOwnerZipCode', o.rptOwnerZipCode));
    out.push('    </reportingOwnerAddress>');
  }
  out.push('    <reportingOwnerRelationship>');
  out.push(tag('      ', 'isDirector', boolVal(o.isDirector)));
  out.push(tag('      ', 'isOfficer', boolVal(o.isOfficer)));
  out.push(tag('      ', 'isTenPercentOwner', boolVal(o.isTenPercentOwner)));
  out.push(tag('      ', 'isOther', boolVal(o.isOther)));
  if (o.isOfficer && String(o.officerTitle ?? '').trim()) out.push(tag('      ', 'officerTitle', o.officerTitle));
  if (o.isOther && String(o.otherText ?? '').trim()) out.push(tag('      ', 'otherText', o.otherText));
  out.push('    </reportingOwnerRelationship>', '  </reportingOwner>');
  return out;
}

export function buildOwnershipDocumentXml(f) {
  const family = getFormFamily(f.documentType);
  const amend = isAmendment(f.documentType);
  const out = ['<?xml version="1.0"?>', '<ownershipDocument>'];
  out.push(tag('  ', 'documentType', f.documentType));
  out.push(tag('  ', 'periodOfReport', f.periodOfReport));
  if (amend) out.push(tag('  ', 'dateOfOriginalSubmission', f.dateOfOriginalSubmission));
  if (family === '4' || family === '5') out.push(tag('  ', 'notSubjectToSection16', boolVal(f.notSubjectToSection16)));

  out.push('  <issuer>');
  out.push(tag('    ', 'issuerCik', String(f.issuer?.issuerCik ?? '').trim().padStart(10, '0')));
  out.push(tag('    ', 'issuerTradingSymbol', f.issuer?.issuerTradingSymbol));
  if (String(f.issuer?.issuerForeignTradingSymbol ?? '').trim()) out.push(tag('    ', 'issuerForeignTradingSymbol', f.issuer.issuerForeignTradingSymbol));
  out.push('  </issuer>');

  for (const o of (f.reportingOwners || [])) out.push(...serializeOwner(o));
  if (family === '4' || family === '5') out.push(tag('  ', 'aff10b5One', boolVal(f.aff10b5One)));

  if ((f.nonDerivativeEntries || []).length > 0) {
    out.push('  <nonDerivativeTable>');
    for (const e of f.nonDerivativeEntries) {
      if (e.kind === 'transaction') {
        out.push('    <nonDerivativeTransaction>');
        out.push(...valWithFn('      ', 'securityTitle', e.securityTitle, e.footnotes?.securityTitle));
        out.push(...valWithFn('      ', 'transactionDate', e.transactionDate, e.footnotes?.transactionDate));
        out.push(...valWithFn('      ', 'deemedExecutionDate', e.deemedExecutionDate, e.footnotes?.deemedExecutionDate, true));
        out.push(...serializeTxCoding('      ', e));
        out.push(...serializeTimeliness('      ', e, family));
        out.push('      <transactionAmounts>');
        out.push(...valWithFn('        ', 'transactionShares', e.transactionShares, e.footnotes?.transactionShares));
        out.push(...valWithFn('        ', 'transactionPricePerShare', e.transactionPricePerShare, e.footnotes?.transactionPricePerShare, true));
        out.push(...valWithFn('        ', 'transactionAcquiredDisposedCode', e.transactionAcquiredDisposedCode, e.footnotes?.transactionAcquiredDisposedCode));
        out.push('      </transactionAmounts>');
        out.push(...serializePostTx('      ', e), ...serializeOwnershipNature('      ', e), '    </nonDerivativeTransaction>');
      } else {
        out.push('    <nonDerivativeHolding>');
        out.push(...valWithFn('      ', 'securityTitle', e.securityTitle, e.footnotes?.securityTitle));
        if (family === '5' && (String(e.lateForm3Holding ?? '').trim() || normalizeFootnoteRefList(e.footnotes?.transactionCoding).length > 0)) {
          out.push('      <transactionCoding>');
          if (String(e.lateForm3Holding ?? '').trim()) out.push(tag('        ', 'transactionFormType', e.lateForm3Holding));
          out.push(...fnTags('        ', e.footnotes?.transactionCoding), '      </transactionCoding>');
        }
        out.push(...serializePostTx('      ', e), ...serializeOwnershipNature('      ', e), '    </nonDerivativeHolding>');
      }
    }
    out.push('  </nonDerivativeTable>');
  }

  if ((f.derivativeEntries || []).length > 0) {
    out.push('  <derivativeTable>');
    for (const e of f.derivativeEntries) {
      const isTx = e.kind === 'transaction';
      out.push(isTx ? '    <derivativeTransaction>' : '    <derivativeHolding>');
      out.push(...valWithFn('      ', 'securityTitle', e.securityTitle, e.footnotes?.securityTitle));
      out.push(...valWithFn('      ', 'conversionOrExercisePrice', e.conversionOrExercisePrice, e.footnotes?.conversionOrExercisePrice, true));
      if (isTx) {
        out.push(...valWithFn('      ', 'transactionDate', e.transactionDate, e.footnotes?.transactionDate));
        out.push(...valWithFn('      ', 'deemedExecutionDate', e.deemedExecutionDate, e.footnotes?.deemedExecutionDate, true));
        out.push(...serializeTxCoding('      ', e), ...serializeTimeliness('      ', e, family), '      <transactionAmounts>');
        if (String(e.transactionShares ?? '').trim()) out.push(...valWithFn('        ', 'transactionShares', e.transactionShares, e.footnotes?.transactionShares));
        else out.push(...valWithFn('        ', 'transactionTotalValue', e.transactionTotalValue, e.footnotes?.transactionTotalValue));
        out.push(...valWithFn('        ', 'transactionPricePerShare', e.transactionPricePerShare, e.footnotes?.transactionPricePerShare, true));
        out.push('        <transactionAcquiredDisposedCode>', tag('          ', 'value', e.transactionAcquiredDisposedCode), '        </transactionAcquiredDisposedCode>');
        out.push('      </transactionAmounts>');
      } else if (family === '5' && (String(e.lateForm3Holding ?? '').trim() || normalizeFootnoteRefList(e.footnotes?.transactionCoding).length > 0)) {
        out.push('      <transactionCoding>');
        if (String(e.lateForm3Holding ?? '').trim()) out.push(tag('        ', 'transactionFormType', e.lateForm3Holding));
        out.push(...fnTags('        ', e.footnotes?.transactionCoding), '      </transactionCoding>');
      }
      out.push(...valWithFn('      ', 'exerciseDate', e.exerciseDate, e.footnotes?.exerciseDate, true));
      out.push(...valWithFn('      ', 'expirationDate', e.expirationDate, e.footnotes?.expirationDate, true));
      out.push('      <underlyingSecurity>');
      out.push(...valWithFn('        ', 'underlyingSecurityTitle', e.underlyingSecurityTitle, e.footnotes?.underlyingSecurityTitle));
      if (String(e.underlyingSecurityShares ?? '').trim() || normalizeFootnoteRefList(e.footnotes?.underlyingSecurityShares).length > 0) {
        out.push(...valWithFn('        ', 'underlyingSecurityShares', e.underlyingSecurityShares, e.footnotes?.underlyingSecurityShares, true));
      } else if (String(e.underlyingSecurityValue ?? '').trim() || normalizeFootnoteRefList(e.footnotes?.underlyingSecurityValue).length > 0) {
        out.push(...valWithFn('        ', 'underlyingSecurityValue', e.underlyingSecurityValue, e.footnotes?.underlyingSecurityValue, true));
      }
      out.push('      </underlyingSecurity>');
      if (family !== '3') out.push(...serializePostTx('      ', e));
      out.push(...serializeOwnershipNature('      ', e), isTx ? '    </derivativeTransaction>' : '    </derivativeHolding>');
    }
    out.push('  </derivativeTable>');
  }

  if ((f.footnotes || []).length > 0) {
    out.push('  <footnotes>');
    for (const fn of f.footnotes) out.push(`    <footnote id="${xmlEsc(fn.id)}">${xmlEsc(fn.text)}</footnote>`);
    out.push('  </footnotes>');
  }
  if (String(f.remarks ?? '').trim()) out.push(tag('  ', 'remarks', f.remarks));
  for (const sig of (f.signatures || [])) {
    out.push('  <ownerSignature>', tag('    ', 'signatureName', sig.signatureName), tag('    ', 'signatureDate', sig.signatureDate), '  </ownerSignature>');
  }
  out.push('</ownershipDocument>\n');
  return out.join('\n');
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function buildEdgarSubmissionXml(f, primaryXml) {
  const env = f.envelope || {};
  const b64 = utf8ToBase64(primaryXml);
  const out = ['<?xml version="1.0"?>', '<edgarSubmission>'];
  out.push(tag('  ', 'submissionType', f.documentType));
  out.push(tag('  ', 'testOrLive', env.testOrLive || 'TEST'));
  if (env.contactName || env.contactPhoneNumber || env.contactEmailAddress) {
    out.push('  <pointOfContact>');
    if (String(env.contactName ?? '').trim()) out.push(tag('    ', 'contactName', env.contactName));
    if (String(env.contactPhoneNumber ?? '').trim()) out.push(tag('    ', 'contactPhoneNumber', env.contactPhoneNumber));
    if (String(env.contactEmailAddress ?? '').trim()) out.push(tag('    ', 'contactEmailAddress', env.contactEmailAddress));
    out.push('  </pointOfContact>');
  }
  const emails = (env.notificationEmails || []).map((x) => String(x || '').trim()).filter(Boolean);
  if (emails.length > 0) {
    out.push('  <notificationAddresses>');
    for (const em of emails) out.push(tag('    ', 'notificationEmailAddress', em));
    out.push('  </notificationAddresses>');
  }
  out.push('  <edgarDocument>');
  out.push(tag('    ', 'documentName', env.primaryDocName || 'ownership.xml'));
  out.push(tag('    ', 'documentType', f.documentType));
  if (String(env.primaryDocDescription ?? '').trim()) out.push(tag('    ', 'documentDescription', env.primaryDocDescription));
  out.push(tag('    ', 'documentMimeBlock', b64));
  out.push('  </edgarDocument>', '</edgarSubmission>\n');
  return out.join('\n');
}
