// Form4Sheet Local v1.0.1 Free Preview configuration.
// Hard-locked to free_preview: checkoutEnabled/salesEnabled/paymentsEnabled = false, zero external network calls.
window.FORM4SHEET_CHECKOUT_CONFIG = Object.freeze({
  productSlug: 'form4sheet-local',
  productName: 'Form4Sheet Local',
  version: '1.0.1',
  specVersion: 'v5.6 (EDGAR Release 26.4 · X0508 alias)',
  launchPhase: 'free_preview',
  checkoutEnabled: false,
  salesEnabled: false,
  paymentsEnabled: false,
  checkoutUrl: '',
  domain: 'https://form4.deepfundai.com',
  supportEmail: 'support@deepfundai.com',
  relatedUtilities: Object.freeze([
    Object.freeze({
      slug: 'edgar24f2-local',
      name: 'EDGAR24F2 Local',
      url: 'https://edgar24f2.deepfundai.com/',
      summary: 'Offline SEC Form 24F-2NT & 24F-2NT/A multi-series XML v2.2 compiler & BigInt fee reconciler.'
    })
  ]),
  plans: Object.freeze([
    Object.freeze({
      id: 'single-filing',
      name: 'Single-Filing Pack',
      priceUsd: 49,
      billing: 'one-time',
      checkoutUrl: '',
      anchorNote: 'Save 35%-60% vs. typical $75-$125 per-filing EDGAR agent fees.',
      summary: 'One-time offline license for individual Section 16 insiders, IPO officers, or small issuers preparing Form 3, 4, 5, and /A XML filings in browser RAM.',
      includes: Object.freeze([
        'All 6 SEC Ownership XML v5.6 (X0508) forms: 3, 3/A, 4, 4/A, 5, 5/A + X0202 envelope',
        'Full 8-XSD + 21 server-side SUSPENSE rules (Table I/II, F1-F99, 10b5-1, non-US/FPI)',
        'BigInt 4dp exact share/price math, Unicode Auto-Rescue & CCC-masked A4 Vector PDF',
        'Zero external uploads enforced by CSP connect-src none inside browser RAM'
      ])
    }),
    Object.freeze({
      id: 'firm-annual',
      name: 'Firm Annual',
      priceUsd: 129,
      billing: 'annual',
      seats: 'unlimited-ciks',
      checkoutUrl: '',
      anchorNote: 'Flat annual offline license vs. $25,000+ enterprise SEC reporting suites.',
      summary: 'Unlimited client CIKs for Section 16 counsel, corporate secretaries, and stock plan administrators handling multi-grant vesting seasons.',
      includes: Object.freeze([
        'Unlimited issuer and reporting-owner CIKs (up to 10 joint owners & 60 rows per filing)',
        'Strict CCC masking (********) + PII redaction across UI, Audit CSV & A4 Vector PDF',
        'Auditable Unicode Auto-Rescue ledger & formula-injection-safe workpaper exports',
        '100% browser-local execution with zero cloud retention of pre-release insider trades'
      ])
    })
  ]),
  inquiryTemplate:
    'Subject: Form4Sheet Local License Inquiry\n\nPlan Interest: [Single-Filing Pack ($49 one-time) / Firm Annual ($129/yr)]\nTeam Role: [Section 16 Counsel / Corporate Secretary / Stock Plan Admin / Individual Insider]\nEstimated Annual Form 3/4/5 Volume: [e.g., 15-100 filings]\nNotes: ',
  legalDisclaimer:
    'Independent offline utility — not affiliated with, endorsed by, or operated by the U.S. Securities and Exchange Commission (SEC) or EDGAR. Simple single-transaction filers may use SEC\'s free EDGAR OnlineForms portal directly. Always run an EDGAR TEST submission before LIVE filing.'
});
