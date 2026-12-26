// Form4Sheet Local v1.0.1 — 5 Synthetic Non-Live Presets (Form 4, Form 4/A FPI Non-US, Form 3, Form 5, Red-Team Broken).
// All CIKs, CCCs, emails, and names are strictly synthetic placeholders (zero real PII).

export function createEmptyFiling() {
  return {
    documentType: '4',
    periodOfReport: '2026-12-20',
    dateOfOriginalSubmission: '',
    notSubjectToSection16: false,
    aff10b5One: false,
    issuer: { issuerCik: '', issuerTradingSymbol: '', issuerForeignTradingSymbol: '' },
    reportingOwners: [{
      rptOwnerCik: '', rptOwnerCcc: '', includeAddress: false, rptOwnerNonUSAddressFlag: false,
      rptOwnerStreet1: '', rptOwnerStreet2: '', rptOwnerCity: '', rptOwnerState: '',
      rptOwnerNonUSStateTerritory: '', rptOwnerCountry: '', rptOwnerZipCode: '',
      isDirector: false, isOfficer: false, isTenPercentOwner: false, isOther: false,
      officerTitle: '', otherText: ''
    }],
    nonDerivativeEntries: [],
    derivativeEntries: [],
    footnotes: [],
    remarks: '',
    signatures: [{ signatureName: '', signatureDate: '' }],
    envelope: {
      enabled: false, testOrLive: 'TEST', contactName: '', contactPhoneNumber: '',
      contactEmailAddress: '', notificationEmails: [], primaryDocName: 'ownership.xml',
      primaryDocDescription: 'SEC Section 16 Ownership Primary Document'
    }
  };
}

export const PRESET_META = Object.freeze([
  { id: 'form4_full', label: 'Form 4 — Full Table I + II + 10b5-1 + F1-F3 (READY)' },
  { id: 'form4a_fpi_nonus', label: 'Form 4/A — Amendment + FPI Foreign Symbol + Non-US Owner (READY)' },
  { id: 'form3_initial', label: 'Form 3 — Initial Holdings Only, No PostTx on Deriv (READY)' },
  { id: 'form5_annual', label: 'Form 5 — Annual G/L/W + Late Form 3 Holding (READY)' },
  { id: 'redteam_broken', label: 'Red-Team Broken — K/V, I7 Obsolete, Orphan Fn, Neg Shares (BLOCKED)' }
]);

export function loadPreset(id) {
  if (id === 'form4_full') {
    return {
      documentType: '4', periodOfReport: '2026-12-20', dateOfOriginalSubmission: '',
      notSubjectToSection16: false, aff10b5One: true,
      issuer: { issuerCik: '0001999001', issuerTradingSymbol: 'EXMP', issuerForeignTradingSymbol: '' },
      reportingOwners: [{
        rptOwnerCik: '0001999002', rptOwnerCcc: 'demo#4f8', includeAddress: true, rptOwnerNonUSAddressFlag: false,
        rptOwnerStreet1: '100 Example Plaza', rptOwnerStreet2: 'Suite 400', rptOwnerCity: 'Wilmington',
        rptOwnerState: 'DE', rptOwnerNonUSStateTerritory: '', rptOwnerCountry: '', rptOwnerZipCode: '19801',
        isDirector: true, isOfficer: true, isTenPercentOwner: false, isOther: false,
        officerTitle: 'Chief Financial Officer', otherText: ''
      }],
      nonDerivativeEntries: [{
        kind: 'transaction', securityTitle: 'Common Stock', transactionDate: '2026-12-20', deemedExecutionDate: '',
        transactionFormType: '4', transactionCode: 'S', equitySwapInvolved: false, transactionTimeliness: '',
        transactionShares: '2500.5', transactionPricePerShare: '48.25', transactionAcquiredDisposedCode: 'D',
        sharesOwnedFollowingTransaction: '124500.5', valueOwnedFollowingTransaction: '',
        directOrIndirectOwnership: 'D', natureOfOwnership: '', footnotes: { transactionPricePerShare: ['F1'] }
      }, {
        kind: 'holding', securityTitle: 'Common Stock', sharesOwnedFollowingTransaction: '15000',
        valueOwnedFollowingTransaction: '', directOrIndirectOwnership: 'I', natureOfOwnership: 'By Family Trust',
        footnotes: { natureOfOwnership: ['F2'] }
      }],
      derivativeEntries: [{
        kind: 'transaction', securityTitle: 'Stock Option (Right to Buy)', conversionOrExercisePrice: '48.25',
        transactionDate: '2026-12-20', deemedExecutionDate: '', transactionFormType: '4', transactionCode: 'A',
        equitySwapInvolved: false, transactionTimeliness: '', transactionShares: '10000', transactionTotalValue: '',
        transactionPricePerShare: '0', transactionAcquiredDisposedCode: 'A', exerciseDate: '', expirationDate: '2036-12-20',
        underlyingSecurityTitle: 'Common Stock', underlyingSecurityShares: '10000', underlyingSecurityValue: '',
        sharesOwnedFollowingTransaction: '10000', valueOwnedFollowingTransaction: '',
        directOrIndirectOwnership: 'D', natureOfOwnership: '', footnotes: { exerciseDate: ['F3'] }
      }],
      footnotes: [
        { id: 'F1', text: 'Weighted average sale price under Rule 10b5-1 trading plan adopted 2026-06-01.' },
        { id: 'F2', text: 'Held by the Morgan Family Trust; reporting person disclaims beneficial ownership except pecuniary interest.' },
        { id: 'F3', text: 'Option vests 25% on each anniversary of the grant date over four years.' }
      ],
      remarks: 'Synthetic demonstration filing generated locally by Form4Sheet Local v1.0.1.',
      signatures: [{ signatureName: '/s/ Alex Morgan, Attorney-in-Fact', signatureDate: '2026-12-22' }],
      envelope: {
        enabled: true, testOrLive: 'TEST', contactName: 'Compliance Desk', contactPhoneNumber: '555-010-2026',
        contactEmailAddress: 'compliance@example.com', notificationEmails: ['alerts@example.com'],
        primaryDocName: 'form4_demo.xml', primaryDocDescription: 'Form 4 Primary Ownership Document'
      }
    };
  }
  if (id === 'form4a_fpi_nonus') {
    const base = loadPreset('form4_full');
    base.documentType = '4/A';
    base.dateOfOriginalSubmission = '2026-12-21';
    base.issuer.issuerForeignTradingSymbol = 'EXMP.L';
    base.reportingOwners[0] = {
      ...base.reportingOwners[0],
      rptOwnerNonUSAddressFlag: true, rptOwnerStreet1: '10 Example Way', rptOwnerStreet2: '',
      rptOwnerCity: 'London', rptOwnerState: '', rptOwnerNonUSStateTerritory: 'Greater London',
      rptOwnerCountry: 'X0', rptOwnerZipCode: 'EC2N 4BQ'
    };
    base.envelope.primaryDocName = 'form4a_fpi.xml';
    return base;
  }
  if (id === 'form3_initial') {
    return {
      documentType: '3', periodOfReport: '2026-12-15', dateOfOriginalSubmission: '',
      notSubjectToSection16: false, aff10b5One: false,
      issuer: { issuerCik: '0001999001', issuerTradingSymbol: 'EXMP', issuerForeignTradingSymbol: '' },
      reportingOwners: [{
        rptOwnerCik: '0001999003', rptOwnerCcc: 'init#3a9', includeAddress: true, rptOwnerNonUSAddressFlag: false,
        rptOwnerStreet1: '200 Sample Ave', rptOwnerStreet2: '', rptOwnerCity: 'New York', rptOwnerState: 'NY',
        rptOwnerNonUSStateTerritory: '', rptOwnerCountry: '', rptOwnerZipCode: '10005',
        isDirector: true, isOfficer: false, isTenPercentOwner: false, isOther: false, officerTitle: '', otherText: ''
      }],
      nonDerivativeEntries: [{
        kind: 'holding', securityTitle: 'Common Stock', sharesOwnedFollowingTransaction: '5000',
        valueOwnedFollowingTransaction: '', directOrIndirectOwnership: 'D', natureOfOwnership: '', footnotes: {}
      }],
      derivativeEntries: [{
        kind: 'holding', securityTitle: 'Restricted Stock Units', conversionOrExercisePrice: '',
        exerciseDate: '', expirationDate: '', underlyingSecurityTitle: 'Common Stock',
        underlyingSecurityShares: '2500', underlyingSecurityValue: '',
        directOrIndirectOwnership: 'D', natureOfOwnership: '',
        footnotes: { conversionOrExercisePrice: ['F1'], exerciseDate: ['F1'], expirationDate: ['F1'] }
      }],
      footnotes: [{ id: 'F1', text: 'Each RSU represents a contingent right to receive one share of Common Stock upon vesting.' }],
      remarks: '',
      signatures: [{ signatureName: '/s/ Jordan Taylor', signatureDate: '2026-12-16' }],
      envelope: { enabled: false, testOrLive: 'TEST', contactName: '', contactPhoneNumber: '', contactEmailAddress: '', notificationEmails: [], primaryDocName: 'form3_demo.xml', primaryDocDescription: 'Form 3 Initial Statement' }
    };
  }
  if (id === 'form5_annual') {
    return {
      documentType: '5', periodOfReport: '2026-12-31', dateOfOriginalSubmission: '',
      notSubjectToSection16: false, aff10b5One: false,
      issuer: { issuerCik: '0001999001', issuerTradingSymbol: 'EXMP', issuerForeignTradingSymbol: '' },
      reportingOwners: [{
        rptOwnerCik: '0001999004', rptOwnerCcc: 'annl#5b7', includeAddress: false, rptOwnerNonUSAddressFlag: false,
        rptOwnerStreet1: '', rptOwnerStreet2: '', rptOwnerCity: '', rptOwnerState: '', rptOwnerNonUSStateTerritory: '', rptOwnerCountry: '', rptOwnerZipCode: '',
        isDirector: false, isOfficer: true, isTenPercentOwner: false, isOther: false, officerTitle: 'General Counsel', otherText: ''
      }],
      nonDerivativeEntries: [{
        kind: 'transaction', securityTitle: 'Common Stock', transactionDate: '2026-11-12', deemedExecutionDate: '',
        transactionFormType: '5', transactionCode: 'G', equitySwapInvolved: false, transactionTimeliness: '',
        transactionShares: '500', transactionPricePerShare: '0', transactionAcquiredDisposedCode: 'D',
        sharesOwnedFollowingTransaction: '42000', valueOwnedFollowingTransaction: '', directOrIndirectOwnership: 'D',
        natureOfOwnership: '', footnotes: {}
      }, {
        kind: 'holding', securityTitle: 'Common Stock', lateForm3Holding: '3',
        sharesOwnedFollowingTransaction: '1000', valueOwnedFollowingTransaction: '',
        directOrIndirectOwnership: 'I', natureOfOwnership: 'By Spouse', footnotes: {}
      }],
      derivativeEntries: [],
      footnotes: [],
      remarks: 'Annual Form 5 reporting bona fide gift (Code G) and late Form 3 holding.',
      signatures: [{ signatureName: '/s/ Sam Patel', signatureDate: '2027-01-15' }],
      envelope: { enabled: false, testOrLive: 'TEST', contactName: '', contactPhoneNumber: '', contactEmailAddress: '', notificationEmails: [], primaryDocName: 'form5_demo.xml', primaryDocDescription: 'Form 5 Annual Statement' }
    };
  }
  // Red-Team Broken preset
  return {
    documentType: '4', periodOfReport: '2026-12-20', dateOfOriginalSubmission: '2026-12-19',
    notSubjectToSection16: false, aff10b5One: true,
    issuer: { issuerCik: '0001999001', issuerTradingSymbol: 'EXMP', issuerForeignTradingSymbol: '' },
    reportingOwners: [{
      rptOwnerCik: '0001999009', rptOwnerCcc: 'secr#999', includeAddress: true, rptOwnerNonUSAddressFlag: true,
      rptOwnerStreet1: '99 Private Ln, call 415-555-0199', rptOwnerStreet2: '', rptOwnerCity: 'Testville',
      rptOwnerState: '', rptOwnerNonUSStateTerritory: 'Territory Name Exceeding Forty One Characters!!',
      rptOwnerCountry: 'I7', rptOwnerZipCode: '99999',
      isDirector: false, isOfficer: true, isTenPercentOwner: false, isOther: false, officerTitle: '', otherText: ''
    }],
    nonDerivativeEntries: [{
      kind: 'transaction', securityTitle: 'Common Stock', transactionDate: '2026-12-20', deemedExecutionDate: '',
      transactionFormType: '4', transactionCode: 'K', equitySwapInvolved: false, transactionTimeliness: 'L',
      transactionShares: '-500', transactionPricePerShare: '', transactionAcquiredDisposedCode: 'D',
      sharesOwnedFollowingTransaction: '1000', valueOwnedFollowingTransaction: '50000',
      directOrIndirectOwnership: 'D', natureOfOwnership: 'Forbidden on Direct', footnotes: { securityTitle: ['F88'] }
    }],
    derivativeEntries: [{
      kind: 'transaction', securityTitle: 'Call Option', conversionOrExercisePrice: '10.12345',
      transactionDate: '2026-12-20', deemedExecutionDate: '', transactionFormType: '4', transactionCode: 'V',
      equitySwapInvolved: false, transactionTimeliness: '', transactionShares: '100', transactionTotalValue: '',
      transactionPricePerShare: '1.5', transactionAcquiredDisposedCode: 'A', exerciseDate: '2026-12-20',
      expirationDate: '2027-12-20', underlyingSecurityTitle: 'Common Stock', underlyingSecurityShares: '100',
      underlyingSecurityValue: '', sharesOwnedFollowingTransaction: '100', valueOwnedFollowingTransaction: '',
      directOrIndirectOwnership: 'I', natureOfOwnership: '', footnotes: { transactionAcquiredDisposedCode: ['F9'] }
    }],
    footnotes: [{ id: 'F9', text: 'Orphan footnote with secret secr#999 and email leak@example.com.' }],
    remarks: '',
    signatures: [{ signatureName: '/s/ Red Team Tester', signatureDate: '2026-12-22' }],
    envelope: { enabled: false, testOrLive: 'TEST', contactName: '', contactPhoneNumber: '', contactEmailAddress: '', notificationEmails: [], primaryDocName: 'broken.xml', primaryDocDescription: '' }
  };
}
