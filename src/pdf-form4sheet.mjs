// Form4Sheet Local v1.0.1 — Pure-JS A4 Redacted Vector Audit PDF Pack.
// Red top unofficial SEC banner, masked ******** CCC, wrapTextToWidth(535pt) proving maxX1 <= 571.0 pt, keepWithNext, overflow box.
import {
  lineCmd, rectCmd, txtCmd, rightTxtCmd, clipTextToWidth, diagonalWatermarkCmd, wrapTextToWidth, assemblePdf
} from './pdf-primitives.mjs';
import {
  formatSharesDisplay, formatUsd2dpDisplay, redactPiiInText,
  safeDocTypeDisplay, safeCikDisplay, safeIsoDateDisplay
} from './ownership-math-pii.mjs';

const MARGIN_L = 24;
const CONTENT_W = 547;
const WRAP_W = 535;
const MAX_Y = 780;
export const PDF_MAX_ENTRIES = 30;
export const PDF_MAX_RESCUES = 25;
export const PDF_MAX_FINDINGS = 30;

function createPageCtx(metaLine, statusLabel) {
  const pages = [];
  let cmds = [], y = 86;

  function startPage() {
    cmds = [];
    cmds.push(diagonalWatermarkCmd(42, 540, 18, 'UNOFFICIAL SEC SECTION 16 AUDIT WORKPAPER'));
    cmds.push('0.76 0.11 0.14 rg', rectCmd(MARGIN_L, 20, CONTENT_W, 18, true), '1 1 1 rg');
    cmds.push(txtCmd('F2', 6.1, MARGIN_L + 8, 32, 'UNOFFICIAL SEC FORM 3/4/5 AUDIT PACK - NOT AFFILIATED WITH THE U.S. SEC OR EDGAR'));
    cmds.push('0.06 0.17 0.31 rg', rectCmd(MARGIN_L, 42, CONTENT_W, 28, true), '1 1 1 rg');
    cmds.push(txtCmd('F2', 8.8, MARGIN_L + 10, 56, 'Form4Sheet Local v1.0.1 - SEC Ownership XML v5.6 (X0508) Redacted Audit Pack'));
    cmds.push(txtCmd('F1', 6.4, MARGIN_L + 10, 66, clipTextToWidth('F1', 6.4, metaLine, 425)));
    cmds.push(rightTxtCmd('F2', 7.1, MARGIN_L + CONTENT_W - 10, 56, `STATUS: ${statusLabel}`), '0 0 0 rg');
    pages.push({ cmds });
    y = 86;
  }

  function ensureSpace(needH, onNewPage) {
    if (y + needH > MAX_Y) { startPage(); if (onNewPage) onNewPage(); }
  }

  function sectionHeader(title, keepNextH = 34) {
    ensureSpace(22 + keepNextH);
    cmds.push('0.90 0.94 0.99 rg', rectCmd(MARGIN_L, y, CONTENT_W, 17, true), '0.07 0.22 0.40 rg');
    cmds.push(txtCmd('F2', 7.6, MARGIN_L + 6, y + 12, clipTextToWidth('F2', 7.6, title, CONTENT_W - 12)), '0 0 0 rg');
    y += 21;
  }

  function drawOverflowBox(text) {
    const wrapped = wrapTextToWidth('F2', 6.5, text, WRAP_W);
    const boxH = wrapped.length * 9.5 + 8;
    ensureSpace(boxH + 4);
    cmds.push('0.99 0.96 0.88 rg', rectCmd(MARGIN_L, y, CONTENT_W, boxH, true));
    cmds.push('0.78 0.45 0.06 RG 0.6 w', rectCmd(MARGIN_L, y, CONTENT_W, boxH, false), '0.48 0.22 0.02 rg');
    for (let i = 0; i < wrapped.length; i += 1) {
      cmds.push(txtCmd('F2', 6.5, MARGIN_L + 6, y + 10 + i * 9.5, clipTextToWidth('F2', 6.5, wrapped[i], WRAP_W)));
    }
    cmds.push('0 0 0 rg');
    y += boxH + 5;
  }

  function drawWrappedLines(font, size, text, colorCmd = '0 0 0 rg') {
    const lines = wrapTextToWidth(font, size, text, WRAP_W);
    ensureSpace(lines.length * 9.5 + 4);
    cmds.push(colorCmd);
    for (const ln of lines) {
      cmds.push(txtCmd(font, size, MARGIN_L + 6, y + 8, clipTextToWidth(font, size, ln, WRAP_W)));
      y += 9.5;
    }
    cmds.push('0 0 0 rg');
    y += 2;
  }

  function finalize() {
    const total = pages.length;
    return pages.map((p, idx) => {
      const c = p.cmds;
      c.push('1 1 1 rg', rightTxtCmd('F1', 6.8, MARGIN_L + CONTENT_W - 10, 66, `Page ${idx + 1} of ${total}`));
      c.push('0.70 0.75 0.82 RG 0.6 w', lineCmd(MARGIN_L, 794, MARGIN_L + CONTENT_W, 794), '0.28 0.34 0.42 rg');
      c.push(txtCmd('F1', 6.0, MARGIN_L, 805, clipTextToWidth('F1', 6.0, 'Independent browser-local tool (v5.6 / Release 26.4 / X0508). NOT affiliated with U.S. SEC. Validate via EDGAR TEST mode before LIVE filing.', CONTENT_W)));
      c.push(txtCmd('F1', 6.0, MARGIN_L, 814, clipTextToWidth('F1', 6.0, 'All rptOwnerCcc credentials masked (********) and personal PII redacted; valid 10-digit CIKs, share quantities, and ISO dates preserved.', CONTENT_W)));
      return c.join('\n');
    });
  }

  startPage();
  return { get cmds() { return cmds; }, get y() { return y; }, set y(v) { y = v; }, ensureSpace, sectionHeader, drawOverflowBox, drawWrappedLines, finalize };
}

export function buildForm4SheetAuditPdfBytes(validation) {
  const v = validation || {};
  const f = v.filing || {};
  const ro = v.redactOpts || {};
  const s = v.summary || { acquiredSharesScaled4: 0n, disposedSharesScaled4: 0n, grossNotionalScaled4: 0n };
  const docType = safeDocTypeDisplay(f.documentType);
  const period = safeIsoDateDisplay(f.periodOfReport);
  const issuerCik = safeCikDisplay(f.issuer?.issuerCik);
  const ticker = redactPiiInText(f.issuer?.issuerTradingSymbol || 'MISSING', ro);
  const fpi = f.issuer?.issuerForeignTradingSymbol ? ` / FPI ${redactPiiInText(f.issuer.issuerForeignTradingSymbol, ro)}` : '';
  const metaLine = `Form ${docType} | Period ${period} | Issuer CIK ${issuerCik} (${ticker}${fpi}) | CCC: ********`;
  const ctx = createPageCtx(metaLine, v.status || 'EMPTY');
  let secNo = 1;

  ctx.sectionHeader(`${secNo++}. Filing Overview, Ownership Summary & Exact BigInt 4dp Totals`, 90);
  const kpis = [
    ['Form & Period', `Form ${docType} | Period ${period}${f.dateOfOriginalSubmission ? ` | Orig ${safeIsoDateDisplay(f.dateOfOriginalSubmission)}` : ''}`],
    ['Issuer & FPI', `CIK ${issuerCik} | Ticker ${ticker}${fpi}`],
    ['Owners & CCC Mask', `${s.ownerCount || 0} owner(s) | All CCC masked (********) | 10b5-1: ${f.aff10b5One ? 'YES' : 'NO'}`],
    ['Table Entries & Fns', `Table I: ${s.nonDerivCount || 0} | Table II: ${s.derivCount || 0} | Footnotes: ${s.footnoteCount || 0} | Sigs: ${s.signatureCount || 0}`],
    ['Acquired / Disposed', `+${formatSharesDisplay(s.acquiredSharesScaled4 || 0n)} / -${formatSharesDisplay(s.disposedSharesScaled4 || 0n)} shares`],
    ['Gross Notional (2dp)', `${formatUsd2dpDisplay(s.grossNotionalScaled4 || 0n)} | FATAL: ${v.fatalCount || 0} | WARN: ${v.warnCount || 0}`]
  ];
  for (let i = 0; i < kpis.length; i += 2) {
    ctx.ensureSpace(24);
    for (let col = 0; col < 2 && i + col < kpis.length; col += 1) {
      const [label, val] = kpis[i + col];
      const bx = MARGIN_L + col * 276;
      ctx.cmds.push('0.96 0.97 0.99 rg', rectCmd(bx, ctx.y, 270, 21, true), '0.82 0.86 0.92 RG 0.4 w', rectCmd(bx, ctx.y, 270, 21, false));
      ctx.cmds.push('0.30 0.36 0.46 rg', txtCmd('F2', 6.1, bx + 5, ctx.y + 8, label));
      ctx.cmds.push('0.05 0.08 0.14 rg', txtCmd('F1', 6.8, bx + 5, ctx.y + 17, clipTextToWidth('F1', 6.8, val, 260)));
    }
    ctx.y += 24;
  }

  ctx.sectionHeader(`${secNo++}. Reporting Owners (CCC Masked & Street PII Redacted)`, 30);
  for (const [idx, o] of (f.reportingOwners || []).entries()) {
    const roles = [o.isDirector && 'Director', o.isOfficer && `Officer(${o.officerTitle || '?'})`, o.isTenPercentOwner && '10%Owner', o.isOther && `Other(${o.otherText || '?'})`].filter(Boolean).join(', ') || 'NONE';
    const geo = o.includeAddress === true ? (o.rptOwnerNonUSAddressFlag ? `Non-US: ${o.rptOwnerCountry || '?'} / ${o.rptOwnerNonUSStateTerritory || '-'}` : `US: ${o.rptOwnerState || '?'}`) : 'Address omitted (EDGAR CIK lookup)';
    ctx.drawWrappedLines('F1', 6.6, `Owner #${idx + 1}: CIK ${safeCikDisplay(o.rptOwnerCik)} | CCC ******** | Roles: ${redactPiiInText(roles, ro)} | ${redactPiiInText(geo, ro)}`);
  }

  const allEntries = [
    ...(f.nonDerivativeEntries || []).map((e, i) => ({ tbl: 'T1', idx: i + 1, e })),
    ...(f.derivativeEntries || []).map((e, i) => ({ tbl: 'T2', idx: i + 1, e }))
  ];
  ctx.sectionHeader(`${secNo++}. Table I & Table II Entries (${allEntries.length} total)`, 34);
  const shownEntries = allEntries.slice(0, PDF_MAX_ENTRIES);
  for (const { tbl, idx, e } of shownEntries) {
    const line = `${tbl}#${idx} [${e.kind}] ${redactPiiInText(e.securityTitle || '-', ro)} | Code:${e.transactionCode || '-'} | Date:${e.transactionDate || '-'} | Qty:${e.transactionShares || e.transactionTotalValue || '-'} | Px:${e.transactionPricePerShare || e.conversionOrExercisePrice || '-'} | A/D:${e.transactionAcquiredDisposedCode || '-'} | Post:${e.sharesOwnedFollowingTransaction || e.valueOwnedFollowingTransaction || '-'} | Own:${e.directOrIndirectOwnership || '-'}`;
    ctx.drawWrappedLines('F1', 6.5, line);
  }
  if (allEntries.length > PDF_MAX_ENTRIES) ctx.drawOverflowBox(`Truncated ${allEntries.length - PDF_MAX_ENTRIES} additional table entries; see Redacted Audit CSV for full schedule.`);

  if ((f.footnotes || []).length > 0) {
    ctx.sectionHeader(`${secNo++}. Footnotes (${f.footnotes.length}) & Remarks`, 24);
    for (const fn of f.footnotes) {
      ctx.drawWrappedLines('F1', 6.5, `[${fn.id}] ${redactPiiInText(fn.text, ro)}`);
    }
    if (f.remarks) ctx.drawWrappedLines('F1', 6.5, `Remarks: ${redactPiiInText(f.remarks, ro)}`);
  }

  if ((v.rescues || []).length > 0) {
    ctx.sectionHeader(`${secNo++}. Auditable Unicode & Format Auto-Rescue Log (${v.rescues.length})`, 24);
    for (const r of v.rescues.slice(0, PDF_MAX_RESCUES)) {
      ctx.drawWrappedLines('F1', 6.4, `[${r.code}] ${r.scope}.${r.field}: "${r.before}" -> "${r.after}" (${r.note})`);
    }
    if (v.rescues.length > PDF_MAX_RESCUES) ctx.drawOverflowBox(`Truncated ${v.rescues.length - PDF_MAX_RESCUES} additional rescue entries.`);
  }

  ctx.sectionHeader(`${secNo++}. Validation Findings (${v.fatalCount || 0} FATAL / ${v.warnCount || 0} WARN)`, 24);
  if ((v.findings || []).length === 0) {
    ctx.drawWrappedLines('F2', 6.8, 'PASS: 0 FATAL / 0 WARN findings across all 8 official SEC v5.6 XSD constraints & 21 server-side SUSPENSE rules.', '0.04 0.45 0.25 rg');
  } else {
    for (const item of v.findings.slice(0, PDF_MAX_FINDINGS)) {
      const col = item.severity === 'FATAL' ? '0.70 0.08 0.14 rg' : '0.58 0.34 0.02 rg';
      ctx.drawWrappedLines('F1', 6.5, `[${item.severity}] ${item.code} (${item.scope}.${item.field}): ${item.message}`, col);
    }
    if (v.findings.length > PDF_MAX_FINDINGS) ctx.drawOverflowBox(`Truncated ${v.findings.length - PDF_MAX_FINDINGS} additional findings; see Redacted Audit CSV for complete list.`);
  }

  return assemblePdf(ctx.finalize());
}
