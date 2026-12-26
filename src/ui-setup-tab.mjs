// Form4Sheet Local v1.0.1 — Tab 1 UI: Filing Header, Issuer, Reporting Owners (1..10), Signatures (1..10) & X0202 Envelope.
import { SUBMISSION_TYPES, getFormFamily, isAmendment } from './sec-ownership-spec.mjs';
import { US_STATE_LIST, US_STATE_LABELS, ACTIVE_COUNTRY_LIST, COMMON_COUNTRY_LABELS } from './sec-geo-codes.mjs';

export function escHtml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function optList(items, selected, labelMap = null) {
  return [`<option value="">-- Select --</option>`]
    .concat(items.map((v) => `<option value="${escHtml(v)}"${v === selected ? ' selected' : ''}>${escHtml(labelMap?.[v] || v)}</option>`))
    .join('');
}

export function renderSetupTab(container, filing, onMutate) {
  const fam = getFormFamily(filing.documentType);
  const amend = isAmendment(filing.documentType);
  const env = filing.envelope || {};

  const ownersHtml = (filing.reportingOwners || []).map((o, i) => `
    <div class="subcard" data-owner-idx="${i}">
      <div class="card-head">
        <h3>Reporting Owner #${i + 1}</h3>
        ${filing.reportingOwners.length > 1 ? `<button type="button" class="btn btn-sm btn-danger" data-act="del-owner" data-idx="${i}">Remove Owner</button>` : ''}
      </div>
      <div class="form-grid-4">
        <div class="field"><label for="oCik_${i}">Owner CIK (10 digits)</label><input id="oCik_${i}" data-owner="${i}" data-field="rptOwnerCik" value="${escHtml(o.rptOwnerCik)}" placeholder="0001999002"></div>
        <div class="field"><label for="oCcc_${i}">Owner CCC (8 chars, masked)</label><input id="oCcc_${i}" type="password" autocomplete="off" data-owner="${i}" data-field="rptOwnerCcc" value="${escHtml(o.rptOwnerCcc)}" placeholder="8-char CCC"></div>
        <div class="field"><label>Include Address Block</label><label class="toggle-label"><input type="checkbox" data-owner="${i}" data-bool="includeAddress"${o.includeAddress ? ' checked' : ''}> Emit Address</label></div>
        <div class="field"><label>Non-US Address (v5.6)</label><label class="toggle-label"><input type="checkbox" data-owner="${i}" data-bool="rptOwnerNonUSAddressFlag"${o.rptOwnerNonUSAddressFlag ? ' checked' : ''}> Non-US Flag</label></div>
      </div>
      ${o.includeAddress ? `
      <div class="form-grid-4 mt-12">
        <div class="field"><label>Street 1 (<=40)</label><input data-owner="${i}" data-field="rptOwnerStreet1" value="${escHtml(o.rptOwnerStreet1)}"></div>
        <div class="field"><label>Street 2 (<=40)</label><input data-owner="${i}" data-field="rptOwnerStreet2" value="${escHtml(o.rptOwnerStreet2)}"></div>
        <div class="field"><label>City (<=30)</label><input data-owner="${i}" data-field="rptOwnerCity" value="${escHtml(o.rptOwnerCity)}"></div>
        <div class="field"><label>ZIP / Postal (<=10)</label><input data-owner="${i}" data-field="rptOwnerZipCode" value="${escHtml(o.rptOwnerZipCode)}"></div>
        ${o.rptOwnerNonUSAddressFlag ? `
        <div class="field"><label>Non-US Country (252 active)</label><select data-owner="${i}" data-field="rptOwnerCountry">${optList(ACTIVE_COUNTRY_LIST, o.rptOwnerCountry, COMMON_COUNTRY_LABELS)}</select></div>
        <div class="field"><label>Non-US State/Terr (<=30 warn, <=40 max)</label><input data-owner="${i}" data-field="rptOwnerNonUSStateTerritory" value="${escHtml(o.rptOwnerNonUSStateTerritory)}"></div>
        ` : `
        <div class="field"><label>US State/Territory (57 codes)</label><select data-owner="${i}" data-field="rptOwnerState">${optList(US_STATE_LIST, o.rptOwnerState, US_STATE_LABELS)}</select></div>
        `}
      </div>` : ''}
      <div class="toolbar mt-12">
        <label class="toggle-label"><input type="checkbox" data-owner="${i}" data-bool="isDirector"${o.isDirector ? ' checked' : ''}> Director</label>
        <label class="toggle-label"><input type="checkbox" data-owner="${i}" data-bool="isOfficer"${o.isOfficer ? ' checked' : ''}> Officer</label>
        <label class="toggle-label"><input type="checkbox" data-owner="${i}" data-bool="isTenPercentOwner"${o.isTenPercentOwner ? ' checked' : ''}> 10% Owner</label>
        <label class="toggle-label"><input type="checkbox" data-owner="${i}" data-bool="isOther"${o.isOther ? ' checked' : ''}> Other</label>
      </div>
      <div class="form-grid-2 mt-12">
        <div class="field"><label>Officer Title (required if Officer, <=30)</label><input data-owner="${i}" data-field="officerTitle" value="${escHtml(o.officerTitle)}" placeholder="Chief Financial Officer"${!o.isOfficer && !o.officerTitle ? ' disabled' : ''}></div>
        <div class="field"><label>Other Text (required if Other, <=30)</label><input data-owner="${i}" data-field="otherText" value="${escHtml(o.otherText)}" placeholder="Former Director"${!o.isOther && !o.otherText ? ' disabled' : ''}></div>
      </div>
    </div>`).join('');

  const sigsHtml = (filing.signatures || []).map((s, i) => `
    <div class="form-grid mt-12">
      <div class="field"><label>Signature #${i + 1} Name (<=255)</label><input data-sig="${i}" data-field="signatureName" value="${escHtml(s.signatureName)}" placeholder="/s/ Alex Morgan"></div>
      <div class="field"><label>Signature Date (YYYY-MM-DD)</label><input data-sig="${i}" data-field="signatureDate" value="${escHtml(s.signatureDate)}" placeholder="2026-12-22"></div>
      <div class="field"><label>&nbsp;</label>${filing.signatures.length > 1 ? `<button type="button" class="btn btn-sm btn-danger" data-act="del-sig" data-idx="${i}">Remove</button>` : '<span class="field-hint">Min 1 signature required</span>'}</div>
    </div>`).join('');

  container.innerHTML = `
    <div class="card">
      <div class="card-head"><h2>Filing Header &amp; Issuer Identification (SEC Ownership v5.6)</h2></div>
      <div class="form-grid-4">
        <div class="field"><label for="docType">Document Type</label><select id="docType" data-root="documentType">${SUBMISSION_TYPES.map((t) => `<option value="${t}"${t === filing.documentType ? ' selected' : ''}>Form ${t}</option>`).join('')}</select></div>
        <div class="field"><label for="periodOfReport">Period of Report (YYYY-MM-DD)</label><input id="periodOfReport" data-root="periodOfReport" value="${escHtml(filing.periodOfReport)}" placeholder="2026-12-20"></div>
        <div class="field"><label for="origSubDate">Date of Original Submission${amend ? ' (Required)' : ' (Amendments Only)'}</label><input id="origSubDate" data-root="dateOfOriginalSubmission" value="${escHtml(filing.dateOfOriginalSubmission)}" placeholder="${amend ? 'YYYY-MM-DD' : 'Omitted on non-amendments'}"${amend ? '' : ' disabled'}></div>
        <div class="field"><label>Issuer CIK (10 digits)</label><input data-issuer="issuerCik" value="${escHtml(filing.issuer?.issuerCik)}" placeholder="0001999001"></div>
        <div class="field"><label>Trading Symbol (<=10)</label><input data-issuer="issuerTradingSymbol" value="${escHtml(filing.issuer?.issuerTradingSymbol)}" placeholder="EXMP"></div>
        <div class="field"><label>FPI Foreign Symbol (v5.5+, <=14)</label><input data-issuer="issuerForeignTradingSymbol" value="${escHtml(filing.issuer?.issuerForeignTradingSymbol)}" placeholder="EXMP.L"></div>
        ${fam !== '3' ? `
        <div class="field"><label>Rule 10b5-1(c) Plan</label><label class="toggle-label"><input type="checkbox" data-root-bool="aff10b5One"${filing.aff10b5One ? ' checked' : ''}> aff10b5One</label></div>
        <div class="field"><label>Section 16 Exit Box</label><label class="toggle-label"><input type="checkbox" data-root-bool="notSubjectToSection16"${filing.notSubjectToSection16 ? ' checked' : ''}> notSubjectToSection16</label></div>
        ` : '<div class="field"><label>Form 3 Note</label><span class="field-hint">aff10b5One &amp; exit flag omitted on Reduced Content Form 3/3A.</span></div>'}
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h2>Reporting Owners (${filing.reportingOwners.length} / 10)</h2>
        <button type="button" class="btn btn-sm" id="btnAddOwner"${filing.reportingOwners.length >= 10 ? ' disabled' : ''}>+ Add Owner</button>
      </div>
      ${ownersHtml}
    </div>

    <div class="card">
      <div class="card-head">
        <h2>Owner Signatures (${filing.signatures.length} / 10)</h2>
        <button type="button" class="btn btn-sm" id="btnAddSig"${filing.signatures.length >= 10 ? ' disabled' : ''}>+ Add Signature</button>
      </div>
      ${sigsHtml}
    </div>

    <div class="card">
      <div class="card-head">
        <h2>Optional X0202 edgarSubmission Base64 Envelope</h2>
        <label class="toggle-label"><input type="checkbox" data-env-bool="enabled"${env.enabled ? ' checked' : ''}> Enable X0202 Wrapper</label>
      </div>
      ${env.enabled ? `
      <div class="form-grid-4">
        <div class="field"><label>EDGAR Mode</label><select data-env="testOrLive"><option value="TEST"${env.testOrLive === 'TEST' ? ' selected' : ''}>TEST (Recommended)</option><option value="LIVE"${env.testOrLive === 'LIVE' ? ' selected' : ''}>LIVE</option></select></div>
        <div class="field"><label>Primary Doc Name (.xml, <=32)</label><input data-env="primaryDocName" value="${escHtml(env.primaryDocName)}" placeholder="ownership.xml"></div>
        <div class="field"><label>Contact Name (<=30)</label><input data-env="contactName" value="${escHtml(env.contactName)}"></div>
        <div class="field"><label>Contact Phone (<=20)</label><input data-env="contactPhoneNumber" value="${escHtml(env.contactPhoneNumber)}" placeholder="555-010-2026"></div>
        <div class="field"><label>Contact Email (<=80)</label><input data-env="contactEmailAddress" value="${escHtml(env.contactEmailAddress)}"></div>
        <div class="field"><label>Primary Doc Description (<=255)</label><input data-env="primaryDocDescription" value="${escHtml(env.primaryDocDescription)}" placeholder="Form 4 Primary Ownership Document"></div>
      </div>
      <div class="field mt-12">
        <label>Notification Emails (max 30, <=80 chars each, comma/newline-separated)</label>
        <textarea data-env-list="notificationEmails" placeholder="alerts@example.com">${escHtml((Array.isArray(env.notificationEmails) ? env.notificationEmails : []).join(', '))}</textarea>
      </div>` : '<p class="field-hint">Enable to wrap primary ownershipDocument XML in Base64 inside an official edgarSubmission (X0202) submission envelope.</p>'}
    </div>`;

  container.oninput = (ev) => {
    const t = ev.target;
    if (t.tagName === 'SELECT' || t.type === 'checkbox') return;
    if (t.dataset.root) { filing[t.dataset.root] = t.value; onMutate(false); }
    else if (t.dataset.issuer) { filing.issuer[t.dataset.issuer] = t.value; onMutate(false); }
    else if (t.dataset.owner !== undefined && t.dataset.field) { filing.reportingOwners[Number(t.dataset.owner)][t.dataset.field] = t.value; onMutate(false); }
    else if (t.dataset.sig !== undefined && t.dataset.field) { filing.signatures[Number(t.dataset.sig)][t.dataset.field] = t.value; onMutate(false); }
    else if (t.dataset.env) { filing.envelope[t.dataset.env] = t.value; onMutate(false); }
    else if (t.dataset.envList === 'notificationEmails') {
      filing.envelope.notificationEmails = t.value.split(/[\r\n,;]+/).map((x) => x.trim()).filter(Boolean);
      onMutate(false);
    }
  };
  container.onchange = (ev) => {
    const t = ev.target;
    if (t.dataset.root === 'documentType') {
      filing.documentType = t.value;
      if (!isAmendment(t.value)) {
        filing.dateOfOriginalSubmission = '';
        const origEl = container.querySelector('#origSubDate');
        if (origEl) { origEl.value = ''; origEl.disabled = true; }
      }
      onMutate(true);
    }
    else if (t.dataset.rootBool) { filing[t.dataset.rootBool] = t.checked; onMutate(false); }
    else if (t.dataset.owner !== undefined && t.dataset.bool) {
      const owner = filing.reportingOwners[Number(t.dataset.owner)];
      const key = t.dataset.bool;
      owner[key] = t.checked;
      if (key === 'includeAddress' && !t.checked) {
        owner.rptOwnerStreet1 = '';
        owner.rptOwnerStreet2 = '';
        owner.rptOwnerCity = '';
        owner.rptOwnerState = '';
        owner.rptOwnerNonUSStateTerritory = '';
        owner.rptOwnerCountry = '';
        owner.rptOwnerZipCode = '';
      } else if (key === 'rptOwnerNonUSAddressFlag') {
        if (t.checked) owner.rptOwnerState = '';
        else { owner.rptOwnerCountry = ''; owner.rptOwnerNonUSStateTerritory = ''; }
      } else if (key === 'isOfficer' && !t.checked) {
        owner.officerTitle = '';
      } else if (key === 'isOther' && !t.checked) {
        owner.otherText = '';
      }
      onMutate(true);
    }
    else if (t.dataset.envBool) { filing.envelope[t.dataset.envBool] = t.checked; onMutate(true); }
    else if (t.tagName === 'SELECT') {
      if (t.dataset.owner !== undefined && t.dataset.field) filing.reportingOwners[Number(t.dataset.owner)][t.dataset.field] = t.value;
      else if (t.dataset.env) filing.envelope[t.dataset.env] = t.value;
      onMutate(false);
    }
  };
  container.onclick = (ev) => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.id === 'btnAddOwner' && filing.reportingOwners.length < 10) {
      filing.reportingOwners.push({ rptOwnerCik: '', rptOwnerCcc: '', includeAddress: false, rptOwnerNonUSAddressFlag: false, rptOwnerStreet1: '', rptOwnerStreet2: '', rptOwnerCity: '', rptOwnerState: '', rptOwnerNonUSStateTerritory: '', rptOwnerCountry: '', rptOwnerZipCode: '', isDirector: false, isOfficer: false, isTenPercentOwner: false, isOther: false, officerTitle: '', otherText: '' });
      onMutate(true);
    } else if (btn.id === 'btnAddSig' && filing.signatures.length < 10) {
      filing.signatures.push({ signatureName: '', signatureDate: filing.periodOfReport || '' });
      onMutate(true);
    } else if (btn.dataset.act === 'del-owner') {
      filing.reportingOwners.splice(Number(btn.dataset.idx), 1); onMutate(true);
    } else if (btn.dataset.act === 'del-sig') {
      filing.signatures.splice(Number(btn.dataset.idx), 1); onMutate(true);
    }
  };
}
