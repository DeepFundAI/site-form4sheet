// Form4Sheet Local v1.0.0 — Canonical SEC EDGAR Ownership XML v5.6 (Release 26.4 / alias X0508) Spec Constants.
// Derived exclusively from the 8 official .xsd.xml schemas (ownershipDocumentCommon.xsd.xml X0304,
// ownership{3,3A,4,4A,5,5A}Document.xsd.xml, edgarSubmission.xsd.xml X0202).

export const SPEC_META = Object.freeze({
  specVersion: '5.6',
  edgarRelease: '26.4',
  effectiveDate: '2026-12-07',
  legacyAlias: 'X0508',
  stylesheets: Object.freeze({ '3': '3_X07.xsl', '4': '4_X09.xsl', '5': '5_X09.xsl', util: 'util.xsl' })
});

export const SUBMISSION_TYPES = Object.freeze(['3', '3/A', '4', '4/A', '5', '5/A']);
export const AMENDMENT_TYPES = new Set(['3/A', '4/A', '5/A']);
export const FORM3_TYPES = new Set(['3', '3/A']);
export const FORM4_TYPES = new Set(['4', '4/A']);
export const FORM5_TYPES = new Set(['5', '5/A']);
export const LIVE_TEST_FLAGS = Object.freeze(['TEST', 'LIVE']);

export const TRANS_CODES = Object.freeze({
  A: 'Grant, award or other acquisition (Rule 16b-3(d))',
  C: 'Conversion of derivative security',
  D: 'Disposition to issuer (Rule 16b-3(e))',
  E: 'Expiration of short derivative position',
  F: 'Payment of exercise price or tax withholding (Rule 16b-3)',
  G: 'Bona fide gift',
  H: 'Expiration/cancellation of long derivative with value received',
  I: 'Discretionary transaction (Rule 16b-3(f))',
  J: 'Other acquisition or disposition (describe in footnote)',
  L: 'Small acquisition under Rule 16a-6',
  M: 'Exercise or conversion of derivative (Rule 16b-3)',
  O: 'Exercise of out-of-the-money derivative security',
  P: 'Open market or private purchase',
  S: 'Open market or private sale',
  U: 'Disposition pursuant to tender in change of control',
  W: 'Acquisition or disposition by will or descent',
  X: 'Exercise of in-the-money or at-the-money derivative',
  Z: 'Deposit into or withdrawal from voting trust'
});

export const VALID_TRANS_CODES = new Set(Object.keys(TRANS_CODES));

export const FORBIDDEN_LEGACY_CODES = Object.freeze({
  K: 'Code "K" is INVALID in <transactionCode>. Keep valid base code (e.g. J/P/S) and set equitySwapInvolved = 1 so EDGAR appends K.',
  V: 'Code "V" is INVALID in <transactionCode>. On Form 4/4A, set transactionFormType = 5 (and optional transactionTimeliness = E) so EDGAR appends V.'
});

export const LIMITS = Object.freeze({
  maxReportingOwners: 10,
  maxOwnerSignatures: 10,
  maxNonDerivativeEntries: 30,
  maxDerivativeEntries: 30,
  maxTotalTableEntries: 60,
  maxFootnotes: 99,
  footnoteMaxLength: 1000,
  remarksMaxLength: 2000,
  securityTitleMaxLength: 60,
  natureOfOwnershipMaxLength: 100,
  officerTitleMaxLength: 30,
  otherTextMaxLength: 30,
  signatureNameMaxLength: 255,
  issuerTradingSymbolMaxLength: 10,
  issuerForeignTradingSymbolMaxLength: 14,
  streetMaxLength: 40,
  cityMaxLength: 30,
  nonUsStateWarnLength: 30,
  nonUsStateMaxLength: 40,
  zipMaxLength: 10,
  cccExactLength: 8,
  contactNameMaxLength: 30,
  contactPhoneMaxLength: 20,
  emailMaxLength: 80,
  maxNotificationEmails: 30,
  docNameMaxLength: 32,
  docDescMaxLength: 255
});

export const XSD_PATTERNS = Object.freeze({
  cik: /^[0-9]{1,10}$/,
  cikStrict10: /^[0-9]{10}$/,
  footnoteId: /^F([1-9]|[1-9][0-9])$/,
  zipCode: /^[0-9A-Za-z #-]*$/,
  isoDate: /^\d{4}-\d{2}-\d{2}$/,
  acqDisp: /^[AD]$/,
  ownershipType: /^[DI]$/,
  timeliness: /^(?:|E|L)$/,
  edgarDocName: /^[a-z][a-z0-9_.-]{0,31}$/
});

export const REDUCED_CONTENT_FORBIDDEN_TAGS = Object.freeze([
  'schemaVersion',
  'issuerName',
  'rptOwnerName',
  'noSecuritiesOwned',
  'form3HoldingsReported',
  'form4TransactionsReported',
  'rptOwnerStateDescription',
  'rptOwnerGoodAddress',
  'returnCopy'
]);

export function getFormFamily(docType) {
  if (FORM3_TYPES.has(docType)) return '3';
  if (FORM4_TYPES.has(docType)) return '4';
  if (FORM5_TYPES.has(docType)) return '5';
  return '';
}

export function isAmendment(docType) {
  return AMENDMENT_TYPES.has(docType);
}
