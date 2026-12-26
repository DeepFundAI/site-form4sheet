// Form4Sheet Local v1.0.1 — Tab 3 UI: Dirty-Lock Banner, KPI Totals, Rescue Log, Findings & Locked Exports (XML / X0202 / CSV / A4 PDF).
import { formatSharesDisplay, formatUsd2dpDisplay, redactOwnershipXmlPreview } from './ownership-math-pii.mjs';
import { escHtml } from './ui-setup-tab.mjs';

export function renderAuditTab(container, state, handlers) {
  const v = state.validation;
  const dirty = state.dirty || !v;
  const canExport = !dirty && Boolean(v?.canExport);
  const s = v?.summary || { docType: state.filing.documentType, nonDerivCount: state.filing.nonDerivativeEntries.length, derivCount: state.filing.derivativeEntries.length, footnoteCount: state.filing.footnotes.length, acquiredSharesScaled4: 0n, disposedSharesScaled4: 0n, grossNotionalScaled4: 0n };

  const banner = dirty
    ? `<div class="notice notice-warn"><strong>EXPORTS LOCKED (DIRTY STATE):</strong> Inputs changed since last validation. Click <strong>Validate &amp; Auto-Rescue</strong> to run all 8 SEC v5.6 XSD + 21 server-side SUSPENSE checks.</div>`
    : (v.canExport
      ? `<div class="notice notice-ok"><strong>READY FOR EXPORT:</strong> 0 FATAL findings (${v.warnCount} warning(s), ${v.rescues.length} auditable auto-rescue(s)). All exports unlocked.</div>`
      : `<div class="notice notice-err"><strong>EXPORTS HARD-LOCKED (BLOCKED):</strong> ${v.fatalCount} FATAL finding(s) must be fixed before XML/PDF/CSV export.</div>`);

  const rescueRows = (v?.rescues || []).map((r) => `
    <tr>
      <td data-label="Code" class="mono">${escHtml(r.code)}</td>
      <td data-label="Field" class="mono">${escHtml(`${r.scope}.${r.field}`)}</td>
      <td data-label="Before" class="mono">${escHtml(r.before)}</td>
      <td data-label="After" class="mono">${escHtml(r.after)}</td>
      <td data-label="Note">${escHtml(r.note)}</td>
    </tr>`).join('');

  const findingRows = (v?.findings || []).map((f) => `
    <tr>
      <td data-label="Severity" class="${f.severity === 'FATAL' ? 'sev-err' : 'sev-warn'}">${escHtml(f.severity)}</td>
      <td data-label="Rule" class="mono">${escHtml(f.code)}</td>
      <td data-label="Location" class="mono">${escHtml(`${f.scope}.${f.field}`)}</td>
      <td data-label="Message">${escHtml(f.message)}</td>
    </tr>`).join('');

  const previewXml = canExport && state.lastXml
    ? redactOwnershipXmlPreview(state.lastXml, v.redactOpts)
    : 'Validate a READY filing to preview canonical Reduced Content ownershipDocument XML (CCC is masked ******** in preview).';

  container.innerHTML = `
    <div class="card">
      <div class="card-head">
        <h2>Validation Gate &amp; Export Controls</h2>
        <div class="toolbar">
          <button type="button" class="btn btn-primary" id="btnRunValidate">Validate &amp; Auto-Rescue</button>
          <button type="button" class="btn" id="btnDlXml"${canExport ? '' : ' disabled'}>Download Ownership XML</button>
          <button type="button" class="btn" id="btnDlEnvelope"${canExport && state.filing.envelope?.enabled ? '' : ' disabled'}>Download X0202 Envelope</button>
          <button type="button" class="btn" id="btnDlAuditCsv"${canExport ? '' : ' disabled'}>Download Redacted CSV</button>
          <button type="button" class="btn" id="btnDlPdf"${canExport ? '' : ' disabled'}>Download Redacted A4 PDF</button>
        </div>
      </div>
      ${banner}
      <div class="kpi-grid">
        <div class="kpi"><div class="kpi-label">Form / Status</div><div class="kpi-val">${escHtml(s.docType || '-')} · ${dirty ? 'DIRTY' : escHtml(v.status)}</div></div>
        <div class="kpi"><div class="kpi-label">Table I / II / Fns</div><div class="kpi-val">${s.nonDerivCount} / ${s.derivCount} / ${s.footnoteCount}</div></div>
        <div class="kpi"><div class="kpi-label">Acquired (4dp)</div><div class="kpi-val">+${escHtml(formatSharesDisplay(s.acquiredSharesScaled4))}</div></div>
        <div class="kpi"><div class="kpi-label">Disposed (4dp)</div><div class="kpi-val">-${escHtml(formatSharesDisplay(s.disposedSharesScaled4))}</div></div>
        <div class="kpi"><div class="kpi-label">Gross Notional (2dp)</div><div class="kpi-val">${escHtml(formatUsd2dpDisplay(s.grossNotionalScaled4))}</div></div>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h3>Validation Findings (${v ? `${v.fatalCount} FATAL / ${v.warnCount} WARN` : 'Not Run'})</h3></div>
      <div class="table-wrap"><table class="stack-mobile"><thead><tr><th>Severity</th><th>Rule ID</th><th>Location</th><th>Actionable Guidance</th></tr></thead><tbody>${findingRows || `<tr><td colspan="4">${dirty ? 'Run validation to inspect findings.' : '0 findings — all 8 SEC XSD &amp; 21 SUSPENSE checks passed.'}</td></tr>`}</tbody></table></div>
    </div>

    <div class="card">
      <div class="card-head"><h3>Auditable Unicode &amp; Format Auto-Rescue Log (${v?.rescues?.length || 0})</h3></div>
      <div class="table-wrap"><table class="stack-mobile"><thead><tr><th>Code</th><th>Field</th><th>Before (Redacted)</th><th>After (Redacted)</th><th>Note</th></tr></thead><tbody>${rescueRows || '<tr><td colspan="5">No automatic rescues applied on last validation.</td></tr>'}</tbody></table></div>
    </div>

    <div class="card">
      <div class="card-head"><h3>Canonical Reduced Content XML Preview (CCC Masked ********)</h3></div>
      <pre class="code-preview" id="xmlPreviewBox">${escHtml(previewXml)}</pre>
    </div>`;

  container.onclick = (ev) => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.id === 'btnRunValidate') handlers.onValidate();
    else if (btn.id === 'btnDlXml') handlers.onDownloadXml();
    else if (btn.id === 'btnDlEnvelope') handlers.onDownloadEnvelope();
    else if (btn.id === 'btnDlAuditCsv') handlers.onDownloadCsv();
    else if (btn.id === 'btnDlPdf') handlers.onDownloadPdf();
  };
}
