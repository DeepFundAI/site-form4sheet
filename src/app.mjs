// Form4Sheet Local v1.0.1 — Main Browser Controller (Dirty Lock, Clear RAM, Pricing Modal, 0-pageerror Boundary).
import { PRESET_META, loadPreset, createEmptyFiling } from './samples.mjs';
import { rescueOwnershipFiling } from './ownership-rescue.mjs';
import { validateOwnershipFiling } from './ownership-validator.mjs';
import { buildOwnershipDocumentXml, buildEdgarSubmissionXml } from './ownership-xml.mjs';
import { buildRedactedAuditCsv } from './csv-codec.mjs';
import { buildForm4SheetAuditPdfBytes } from './pdf-form4sheet.mjs';
import { safeFilenameTag } from './ownership-math-pii.mjs';
import { renderSetupTab } from './ui-setup-tab.mjs';
import { renderTablesTab } from './ui-tables-tab.mjs';
import { renderAuditTab } from './ui-audit-tab.mjs';

const DEFAULT_CFG = Object.freeze({
  productSlug: 'form4sheet-local', productName: 'Form4Sheet Local', version: '1.0.1',
  launchPhase: 'free_preview', checkoutEnabled: false, salesEnabled: false, paymentsEnabled: false,
  checkoutUrl: '', supportEmail: 'support@deepfundai.com',
  plans: [
    { id: 'single-filing', name: 'Single-Filing Pack', priceUsd: 49, billing: 'one-time' },
    { id: 'firm-annual', name: 'Firm Annual', priceUsd: 129, billing: 'annual', seats: 'unlimited-ciks' }
  ]
});

const state = {
  activeTab: 'setup',
  filing: loadPreset('form4_full'),
  dirty: true,
  validation: null,
  lastXml: ''
};

function getConfig() {
  return window.FORM4SHEET_CHECKOUT_CONFIG || DEFAULT_CFG;
}

function triggerDownload(filename, content, mime) {
  const blob = content instanceof Uint8Array ? new Blob([content], { type: mime }) : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function showNotice(kind, msg) {
  const el = document.getElementById('globalNotice');
  if (!el) return;
  el.className = `notice ${kind === 'err' ? 'notice-err' : kind === 'warn' ? 'notice-warn' : 'notice-ok'}`;
  el.textContent = msg;
  el.hidden = false;
}

function clearNotice() {
  const el = document.getElementById('globalNotice');
  if (el) { el.hidden = true; el.textContent = ''; }
}

function updateStatusPill() {
  const pill = document.getElementById('statusPill');
  if (!pill) return;
  if (state.dirty || !state.validation) {
    pill.className = 'pill pill-warn';
    pill.textContent = 'DIRTY · LOCKED';
  } else if (state.validation.canExport) {
    pill.className = 'pill pill-ok';
    pill.textContent = `READY · 0 FATAL`;
  } else {
    pill.className = 'pill pill-err';
    pill.textContent = `BLOCKED · ${state.validation.fatalCount} FATAL`;
  }
}

function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('.tab-btn').forEach((b) => {
    const active = b.dataset.tab === tab;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });
  document.getElementById('panelSetup').hidden = tab !== 'setup';
  document.getElementById('panelTables').hidden = tab !== 'tables';
  document.getElementById('panelAudit').hidden = tab !== 'audit';
  renderAll();
}

function markDirty(rerender = false) {
  state.dirty = true;
  state.validation = null;
  state.lastXml = '';
  updateStatusPill();
  if (rerender) renderAll();
  else renderAuditTab(document.getElementById('panelAudit'), state, auditHandlers);
}

function runValidate() {
  try {
    const { statePatch, rescues } = rescueOwnershipFiling(state.filing);
    state.filing = statePatch;
    state.validation = validateOwnershipFiling(state.filing, { rescues });
    state.dirty = false;
    state.lastXml = state.validation.canExport ? buildOwnershipDocumentXml(state.filing) : '';
    updateStatusPill();
    renderAll();
    if (state.validation.canExport) {
      showNotice('ok', `READY: 0 FATAL findings (${state.validation.warnCount} warning(s), ${rescues.length} auto-rescue(s)). Exports unlocked.`);
    } else {
      showNotice('err', `BLOCKED: ${state.validation.fatalCount} FATAL finding(s) found. See Tab 3 for exact SEC XSD/SUSPENSE fix guidance.`);
    }
  } catch (err) {
    showNotice('err', `Validation error: ${err?.message || String(err)}`);
  }
}

const auditHandlers = {
  onValidate: runValidate,
  onDownloadXml() {
    if (state.dirty || !state.validation?.canExport) return;
    const tag = `${safeFilenameTag(state.filing.documentType, 'form4')}_${safeFilenameTag(state.filing.issuer?.issuerCik, 'draft')}`;
    triggerDownload(`form4sheet_${tag}.xml`, state.lastXml, 'application/xml;charset=utf-8');
  },
  onDownloadEnvelope() {
    if (state.dirty || !state.validation?.canExport || !state.filing.envelope?.enabled) return;
    const envXml = buildEdgarSubmissionXml(state.filing, state.lastXml);
    const tag = `${safeFilenameTag(state.filing.documentType, 'form4')}_${safeFilenameTag(state.filing.issuer?.issuerCik, 'draft')}`;
    triggerDownload(`edgarSubmission_${tag}.xml`, envXml, 'application/xml;charset=utf-8');
  },
  onDownloadCsv() {
    if (state.dirty || !state.validation?.canExport) return;
    const csv = buildRedactedAuditCsv(state.validation);
    triggerDownload(`form4sheet_audit_${safeFilenameTag(state.filing.issuer?.issuerCik, 'draft')}.csv`, csv, 'text/csv;charset=utf-8');
  },
  onDownloadPdf() {
    if (state.dirty || !state.validation?.canExport) return;
    const bytes = buildForm4SheetAuditPdfBytes(state.validation);
    triggerDownload(`form4sheet_audit_${safeFilenameTag(state.filing.issuer?.issuerCik, 'draft')}.pdf`, bytes, 'application/pdf');
  }
};

function renderAll() {
  renderSetupTab(document.getElementById('panelSetup'), state.filing, markDirty);
  renderTablesTab(document.getElementById('panelTables'), state.filing, markDirty, showNotice);
  renderAuditTab(document.getElementById('panelAudit'), state, auditHandlers);
  updateStatusPill();
}

export function buildInquiryMailtoHref(cfg = DEFAULT_CFG) {
  const email = String(cfg?.supportEmail || DEFAULT_CFG.supportEmail).trim();
  const version = String(cfg?.version || DEFAULT_CFG.version).trim();
  const subject = `Form4Sheet Local v${version} License Inquiry`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`;
}

function initPricingModal() {
  const modal = document.getElementById('pricingModal');
  const cfg = getConfig();
  const mailto = document.getElementById('btnInquiryMailto');
  if (mailto) mailto.href = buildInquiryMailtoHref(cfg);

  const openModal = () => { modal.hidden = false; };
  const closeModal = () => { modal.hidden = true; };

  document.getElementById('btnPricing')?.addEventListener('click', openModal);
  document.getElementById('btnClosePricing')?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (ev) => { if (ev.target === modal) closeModal(); });
  window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !modal.hidden) closeModal(); });

  document.getElementById('btnCopyInquiry')?.addEventListener('click', async () => {
    const tpl = `To: ${cfg.supportEmail}\nSubject: Form4Sheet Local v${cfg.version} License Inquiry\n\nPlan of interest: [Single-Filing Pack $49 / Firm Annual $129/yr]\nTeam size / estimated Section 16 filings per quarter:\nNotes:`;
    const st = document.getElementById('copyInquiryStatus');
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(tpl);
      if (st) st.textContent = 'License inquiry template copied locally to clipboard (zero network call).';
    } catch {
      if (st) st.textContent = `Copy manually: email ${cfg.supportEmail} with your plan choice ($49 Single-Filing or $129/yr Firm Annual).`;
    }
  });
}

function init() {
  try {
    const sel = document.getElementById('presetSelect');
    if (sel) {
      sel.innerHTML = PRESET_META.map((p) => `<option value="${p.id}">${p.label}</option>`).join('');
    }
    document.getElementById('btnLoadPreset')?.addEventListener('click', () => {
      const loaded = loadPreset(sel.value);
      for (const o of (loaded.reportingOwners || [])) {
        if (o.rptOwnerStreet1 || o.rptOwnerStreet2 || o.rptOwnerCity || o.rptOwnerState || o.rptOwnerCountry || o.rptOwnerNonUSStateTerritory || o.rptOwnerZipCode) {
          o.includeAddress = true;
        }
      }
      state.filing = loaded;
      clearNotice();
      markDirty(true);
      showNotice('warn', `Loaded synthetic preset "${sel.value}". Click Validate & Auto-Rescue to inspect and unlock exports.`);
    });
    document.getElementById('btnValidateTop')?.addEventListener('click', () => {
      runValidate();
      switchTab('audit');
    });
    document.getElementById('btnClearRam')?.addEventListener('click', () => {
      state.filing = createEmptyFiling();
      state.dirty = true;
      state.validation = null;
      state.lastXml = '';
      renderAll();
      showNotice('ok', 'RAM cleared: all issuer, owner, CCC credentials, table rows, and XML buffers wiped from memory; exports locked.');
    });
    document.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    initPricingModal();
    renderAll();
  } catch (err) {
    showNotice('err', `Initialization error: ${err?.message || String(err)}`);
  }
}

if (typeof document !== 'undefined') init();
