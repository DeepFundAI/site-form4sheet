// Form4Sheet Local v1.0.1 — Tab 2 UI: CSV Import/Template, Table I (Non-Derivative), Table II (Derivative) & Footnotes/Remarks.
import { getFormFamily } from './sec-ownership-spec.mjs';
import { importOwnershipCsv, STARTER_CSV_TEMPLATE } from './csv-codec.mjs';
import { escHtml } from './ui-setup-tab.mjs';

function fnStr(entry, key) {
  const arr = entry?.footnotes?.[key];
  return Array.isArray(arr) ? arr.join(';') : String(arr ?? '');
}

export function renderTablesTab(container, filing, onMutate, onNotify) {
  const fam = getFormFamily(filing.documentType);

  const ndRows = (filing.nonDerivativeEntries || []).map((e, i) => `
    <tr>
      <td data-label="Kind"><select data-tbl="nd" data-idx="${i}" data-field="kind"><option value="transaction"${e.kind === 'transaction' ? ' selected' : ''}>Tx</option><option value="holding"${e.kind === 'holding' ? ' selected' : ''}>Holding</option></select></td>
      <td data-label="Security"><input data-tbl="nd" data-idx="${i}" data-field="securityTitle" value="${escHtml(e.securityTitle)}"></td>
      <td data-label="Date"><input data-tbl="nd" data-idx="${i}" data-field="transactionDate" value="${escHtml(e.transactionDate)}" placeholder="YYYY-MM-DD"${e.kind === 'holding' ? ' disabled' : ''}></td>
      <td data-label="Code"><input data-tbl="nd" data-idx="${i}" data-field="transactionCode" value="${escHtml(e.transactionCode)}" placeholder="P/S/A/M"${e.kind === 'holding' ? ' disabled' : ''}></td>
      <td data-label="Shares"><input data-tbl="nd" data-idx="${i}" data-field="transactionShares" value="${escHtml(e.transactionShares)}"${e.kind === 'holding' ? ' disabled' : ''}></td>
      <td data-label="Price / Fn"><div class="cell-stack"><input data-tbl="nd" data-idx="${i}" data-field="transactionPricePerShare" value="${escHtml(e.transactionPricePerShare)}" placeholder="0 or Fn"${e.kind === 'holding' ? ' disabled' : ''}><input data-tbl="nd" data-idx="${i}" data-fn="transactionPricePerShare" value="${escHtml(fnStr(e, 'transactionPricePerShare'))}" placeholder="Fn e.g. F1"${e.kind === 'holding' ? ' disabled' : ''}></div></td>
      <td data-label="A/D"><select data-tbl="nd" data-idx="${i}" data-field="transactionAcquiredDisposedCode"${e.kind === 'holding' ? ' disabled' : ''}><option value="">-</option><option value="A"${e.transactionAcquiredDisposedCode === 'A' ? ' selected' : ''}>A</option><option value="D"${e.transactionAcquiredDisposedCode === 'D' ? ' selected' : ''}>D</option></select></td>
      <td data-label="Post Shares"><input data-tbl="nd" data-idx="${i}" data-field="sharesOwnedFollowingTransaction" value="${escHtml(e.sharesOwnedFollowingTransaction)}"></td>
      <td data-label="D/I &amp; Nature"><div class="cell-stack"><select data-tbl="nd" data-idx="${i}" data-field="directOrIndirectOwnership"><option value="D"${e.directOrIndirectOwnership === 'D' ? ' selected' : ''}>D</option><option value="I"${e.directOrIndirectOwnership === 'I' ? ' selected' : ''}>I</option></select><input data-tbl="nd" data-idx="${i}" data-field="natureOfOwnership" value="${escHtml(e.natureOfOwnership)}" placeholder="If Indirect"${e.directOrIndirectOwnership === 'D' && !e.natureOfOwnership ? ' disabled' : ''}></div></td>
      <td data-label="Act"><button type="button" class="btn btn-sm btn-danger" data-act="del-nd" data-idx="${i}">Del</button></td>
    </tr>`).join('');

  const dRows = (filing.derivativeEntries || []).map((e, i) => `
    <tr>
      <td data-label="Kind"><select data-tbl="d" data-idx="${i}" data-field="kind"><option value="transaction"${e.kind === 'transaction' ? ' selected' : ''}>Tx</option><option value="holding"${e.kind === 'holding' ? ' selected' : ''}>Holding</option></select></td>
      <td data-label="Derivative"><input data-tbl="d" data-idx="${i}" data-field="securityTitle" value="${escHtml(e.securityTitle)}"></td>
      <td data-label="Conv Px / Fn"><div class="cell-stack"><input data-tbl="d" data-idx="${i}" data-field="conversionOrExercisePrice" value="${escHtml(e.conversionOrExercisePrice)}" placeholder="Strike"><input data-tbl="d" data-idx="${i}" data-fn="conversionOrExercisePrice" value="${escHtml(fnStr(e, 'conversionOrExercisePrice'))}" placeholder="Fn e.g. F1"></div></td>
      <td data-label="Tx Date / Code"><div class="cell-stack"><input data-tbl="d" data-idx="${i}" data-field="transactionDate" value="${escHtml(e.transactionDate)}" placeholder="YYYY-MM-DD"${e.kind === 'holding' ? ' disabled' : ''}><input data-tbl="d" data-idx="${i}" data-field="transactionCode" value="${escHtml(e.transactionCode)}" placeholder="A/M/C"${e.kind === 'holding' ? ' disabled' : ''}></div></td>
      <td data-label="Shares / A/D"><div class="cell-stack"><input data-tbl="d" data-idx="${i}" data-field="transactionShares" value="${escHtml(e.transactionShares)}"${e.kind === 'holding' ? ' disabled' : ''}><select data-tbl="d" data-idx="${i}" data-field="transactionAcquiredDisposedCode"${e.kind === 'holding' ? ' disabled' : ''}><option value="">-</option><option value="A"${e.transactionAcquiredDisposedCode === 'A' ? ' selected' : ''}>A</option><option value="D"${e.transactionAcquiredDisposedCode === 'D' ? ' selected' : ''}>D</option></select></div></td>
      <td data-label="Tx Px / Fn"><div class="cell-stack"><input data-tbl="d" data-idx="${i}" data-field="transactionPricePerShare" value="${escHtml(e.transactionPricePerShare)}" placeholder="Tx Px / 0"${e.kind === 'holding' ? ' disabled' : ''}><input data-tbl="d" data-idx="${i}" data-fn="transactionPricePerShare" value="${escHtml(fnStr(e, 'transactionPricePerShare'))}" placeholder="Tx Px Fn"${e.kind === 'holding' ? ' disabled' : ''}></div></td>
      <td data-label="Exer / Exp"><div class="cell-stack"><input data-tbl="d" data-idx="${i}" data-field="exerciseDate" value="${escHtml(e.exerciseDate)}" placeholder="Exer YYYY-MM-DD"><input data-tbl="d" data-idx="${i}" data-fn="exerciseDate" value="${escHtml(fnStr(e, 'exerciseDate'))}" placeholder="Exer Fn"><input data-tbl="d" data-idx="${i}" data-field="expirationDate" value="${escHtml(e.expirationDate)}" placeholder="Exp YYYY-MM-DD"><input data-tbl="d" data-idx="${i}" data-fn="expirationDate" value="${escHtml(fnStr(e, 'expirationDate'))}" placeholder="Exp Fn"></div></td>
      <td data-label="Underlying"><div class="cell-stack"><input data-tbl="d" data-idx="${i}" data-field="underlyingSecurityTitle" value="${escHtml(e.underlyingSecurityTitle)}" placeholder="Common Stock"><input data-tbl="d" data-idx="${i}" data-field="underlyingSecurityShares" value="${escHtml(e.underlyingSecurityShares)}" placeholder="Underlying Qty"></div></td>
      <td data-label="Post &amp; D/I"><div class="cell-stack">${fam === '3' ? '<span class="field-hint">Omitted on Form 3</span>' : `<input data-tbl="d" data-idx="${i}" data-field="sharesOwnedFollowingTransaction" value="${escHtml(e.sharesOwnedFollowingTransaction)}" placeholder="Post Qty">`}<select data-tbl="d" data-idx="${i}" data-field="directOrIndirectOwnership"><option value="D"${e.directOrIndirectOwnership === 'D' ? ' selected' : ''}>D</option><option value="I"${e.directOrIndirectOwnership === 'I' ? ' selected' : ''}>I</option></select><input data-tbl="d" data-idx="${i}" data-field="natureOfOwnership" value="${escHtml(e.natureOfOwnership)}" placeholder="If Indirect"${e.directOrIndirectOwnership === 'D' && !e.natureOfOwnership ? ' disabled' : ''}></div></td>
      <td data-label="Act"><button type="button" class="btn btn-sm btn-danger" data-act="del-d" data-idx="${i}">Del</button></td>
    </tr>`).join('');

  const fnRows = (filing.footnotes || []).map((fn, i) => `
    <div class="form-grid mt-12">
      <div class="field"><label>Footnote ID (F1..F99)</label><input data-fn-idx="${i}" data-field="id" value="${escHtml(fn.id)}" placeholder="F1"></div>
      <div class="field"><label>Footnote Text (<=1000 chars)</label><input data-fn-idx="${i}" data-field="text" value="${escHtml(fn.text)}"></div>
      <div class="field"><label>&nbsp;</label><button type="button" class="btn btn-sm btn-danger" data-act="del-fn" data-idx="${i}">Remove</button></div>
    </div>`).join('');

  container.innerHTML = `
    <div class="card">
      <div class="card-head">
        <h2>Batch CSV Import (Table I, Table II &amp; Footnotes)</h2>
        <div class="toolbar">
          <button type="button" class="btn btn-sm" id="btnDlCsvTpl">Download CSV Template</button>
          <label class="btn btn-sm file-label">Upload CSV File<input type="file" id="csvFileInput" accept=".csv,text/csv" class="sr-only"></label>
        </div>
      </div>
      <div class="field">
        <label for="csvPasteArea">Or Paste CSV Rows (table = T1 / T2 / FN; auto-rescues curly quotes, $, commas):</label>
        <textarea id="csvPasteArea" placeholder="table,kind,security_title,transaction_date,..."></textarea>
      </div>
      <div class="toolbar mt-12">
        <button type="button" class="btn btn-primary btn-sm" id="btnImportCsvPaste">Import Pasted CSV</button>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h2>Table I — Non-Derivative Securities (${filing.nonDerivativeEntries.length} / 30)</h2>
        <button type="button" class="btn btn-sm" id="btnAddNd"${filing.nonDerivativeEntries.length >= 30 ? ' disabled' : ''}>+ Add Table I Row</button>
      </div>
      <div class="table-wrap"><table class="stack-mobile"><thead><tr><th>Kind</th><th>Security Title</th><th>Tx Date</th><th>Code</th><th>Shares</th><th>Price / Fn</th><th>A/D</th><th>Post Shares</th><th>D/I &amp; Nature</th><th>Act</th></tr></thead><tbody>${ndRows || '<tr><td colspan="10">No Table I entries yet.</td></tr>'}</tbody></table></div>
    </div>

    <div class="card">
      <div class="card-head">
        <h2>Table II — Derivative Securities (${filing.derivativeEntries.length} / 30)</h2>
        <button type="button" class="btn btn-sm" id="btnAddD"${filing.derivativeEntries.length >= 30 ? ' disabled' : ''}>+ Add Table II Row</button>
      </div>
      <div class="table-wrap"><table class="stack-mobile"><thead><tr><th>Kind</th><th>Derivative Title</th><th>Conv Px / Fn</th><th>Tx Date / Code</th><th>Shares / A/D</th><th>Tx Px / Fn</th><th>Exer / Exp</th><th>Underlying</th><th>Post &amp; D/I</th><th>Act</th></tr></thead><tbody>${dRows || '<tr><td colspan="10">No Table II entries yet.</td></tr>'}</tbody></table></div>
    </div>

    <div class="card">
      <div class="card-head">
        <h2>Footnotes (${filing.footnotes.length} / 99) &amp; Remarks</h2>
        <button type="button" class="btn btn-sm" id="btnAddFn"${filing.footnotes.length >= 99 ? ' disabled' : ''}>+ Add Footnote</button>
      </div>
      ${fnRows || '<p class="field-hint">No footnotes defined. Reference F1..F99 on fields and define matching entries here.</p>'}
      <div class="field mt-12">
        <label for="remarksBox">Remarks (Optional, <=2000 chars)</label>
        <textarea id="remarksBox" data-root="remarks">${escHtml(filing.remarks)}</textarea>
      </div>
    </div>`;

  const applyCsv = (text) => {
    const res = importOwnershipCsv(text);
    if (!res.ok) { onNotify('err', res.error); return; }
    filing.nonDerivativeEntries = res.nonDerivativeEntries;
    filing.derivativeEntries = res.derivativeEntries;
    if (res.footnotes.length) filing.footnotes = res.footnotes;
    onNotify('ok', `Imported ${res.importedRows} CSV row(s) (${res.nonDerivativeEntries.length} Table I, ${res.derivativeEntries.length} Table II, ${res.footnotes.length} Footnotes). Click Validate & Auto-Rescue to unlock exports.`);
    onMutate(true);
  };

  container.oninput = (ev) => {
    const t = ev.target;
    if (t.tagName === 'SELECT') return;
    if (t.dataset.root === 'remarks') { filing.remarks = t.value; onMutate(false); }
    else if (t.dataset.tbl && t.dataset.field) {
      const list = t.dataset.tbl === 'nd' ? filing.nonDerivativeEntries : filing.derivativeEntries;
      list[Number(t.dataset.idx)][t.dataset.field] = t.value; onMutate(false);
    } else if (t.dataset.tbl && t.dataset.fn) {
      const list = t.dataset.tbl === 'nd' ? filing.nonDerivativeEntries : filing.derivativeEntries;
      const entry = list[Number(t.dataset.idx)];
      entry.footnotes = entry.footnotes || {};
      entry.footnotes[t.dataset.fn] = t.value.split(/[;,\s]+/).map((x) => x.trim()).filter(Boolean);
      onMutate(false);
    } else if (t.dataset.fnIdx !== undefined) {
      filing.footnotes[Number(t.dataset.fnIdx)][t.dataset.field] = t.value; onMutate(false);
    }
  };
  container.onchange = (ev) => {
    const t = ev.target;
    if (t.id === 'csvFileInput' && t.files?.[0]) {
      t.files[0].text().then(applyCsv).catch((err) => onNotify('err', `CSV read error: ${err.message}`));
    } else if (t.tagName === 'SELECT' && t.dataset.tbl && t.dataset.field) {
      const list = t.dataset.tbl === 'nd' ? filing.nonDerivativeEntries : filing.derivativeEntries;
      const entry = list[Number(t.dataset.idx)];
      entry[t.dataset.field] = t.value;
      if (t.dataset.field === 'directOrIndirectOwnership') {
        if (t.value === 'D') {
          entry.natureOfOwnership = '';
          if (entry.footnotes?.natureOfOwnership) delete entry.footnotes.natureOfOwnership;
        }
        onMutate(true);
      } else if (t.dataset.field === 'kind') {
        onMutate(true);
      } else {
        onMutate(false);
      }
    }
  };
  container.onclick = (ev) => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.id === 'btnDlCsvTpl') {
      const blob = new Blob([STARTER_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'form4sheet-starter-template.csv'; a.click(); URL.revokeObjectURL(a.href);
    } else if (btn.id === 'btnImportCsvPaste') {
      applyCsv(container.querySelector('#csvPasteArea')?.value || '');
    } else if (btn.id === 'btnAddNd') {
      filing.nonDerivativeEntries.push({ kind: fam === '3' ? 'holding' : 'transaction', securityTitle: 'Common Stock', transactionDate: filing.periodOfReport || '', deemedExecutionDate: '', transactionFormType: fam === '5' ? '5' : '4', transactionCode: 'P', equitySwapInvolved: false, transactionTimeliness: '', transactionShares: '', transactionPricePerShare: '', transactionAcquiredDisposedCode: 'A', sharesOwnedFollowingTransaction: '', valueOwnedFollowingTransaction: '', directOrIndirectOwnership: 'D', natureOfOwnership: '', footnotes: {} });
      onMutate(true);
    } else if (btn.id === 'btnAddD') {
      filing.derivativeEntries.push({ kind: fam === '3' ? 'holding' : 'transaction', securityTitle: 'Stock Option', conversionOrExercisePrice: '', transactionDate: filing.periodOfReport || '', deemedExecutionDate: '', transactionFormType: fam === '5' ? '5' : '4', transactionCode: 'A', equitySwapInvolved: false, transactionTimeliness: '', transactionShares: '', transactionTotalValue: '', transactionPricePerShare: '0', transactionAcquiredDisposedCode: 'A', exerciseDate: '', expirationDate: '', underlyingSecurityTitle: 'Common Stock', underlyingSecurityShares: '', underlyingSecurityValue: '', sharesOwnedFollowingTransaction: '', valueOwnedFollowingTransaction: '', directOrIndirectOwnership: 'D', natureOfOwnership: '', footnotes: {} });
      onMutate(true);
    } else if (btn.id === 'btnAddFn') {
      filing.footnotes.push({ id: `F${filing.footnotes.length + 1}`, text: '' }); onMutate(true);
    } else if (btn.dataset.act === 'del-nd') { filing.nonDerivativeEntries.splice(Number(btn.dataset.idx), 1); onMutate(true); }
    else if (btn.dataset.act === 'del-d') { filing.derivativeEntries.splice(Number(btn.dataset.idx), 1); onMutate(true); }
    else if (btn.dataset.act === 'del-fn') { filing.footnotes.splice(Number(btn.dataset.idx), 1); onMutate(true); }
  };
}
