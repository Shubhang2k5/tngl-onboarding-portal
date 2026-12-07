// ==================== MANAGE / EDIT / REMOVE / IMPORT JOINEES & ALERTS ====================
function toggleCandidatePasscodeReveal(id) {
  const el = document.getElementById(`hrPasscodeVal-${id}`);
  if (!el) return;
  const revealed = el.dataset.revealed === 'true';
  el.dataset.revealed = revealed ? 'false' : 'true';
  el.textContent = revealed ? '••••••' : (el.dataset.code || '••••••');
  const btn = el.closest('.hr-cred-row')?.querySelector('button');
  if (btn) btn.textContent = revealed ? 'Show' : 'Hide';
}

function copyCandidateCredentials(id) {
  const j = joinees.find(x => x.id === id);
  if (!j || typeof TNGLAuthService === 'undefined') return;
  const meta = TNGLAuthService.getCandidateCredentialMeta(j);
  copyText(`Token: ${j.token} | Passcode: ${meta.passcode}`, `Copied credentials for ${j.name}`);
}

async function resetAndResendCandidatePasscode(id) {
  const j = joinees.find(x => x.id === id);
  if (!j || typeof TNGLAuthService === 'undefined') return;
  if (typeof beginSheetMutation === 'function') beginSheetMutation();
  try {
    const portalUrl = typeof getPersonalQrUrl === 'function' ? getPersonalQrUrl(j) : '';
    const res = await TNGLAuthService.resetCandidatePasscode(j, portalUrl);
    const detailsOverlay = document.getElementById('candidateDetailsOverlay');
    if (detailsOverlay && detailsOverlay.classList.contains('open')) {
      openCandidateDetailsModal(id);
    }
    renderRosterRows();
    if (res.ok === true && res.emailSent === true) {
      showToast(`Credentials emailed to ${j.email}`, { target: 'hr' });
    } else {
      const errMsg = res?.syncResult?.data?.error || res?.syncResult?.data?.emailStatus || res?.emailStatus || res?.syncResult?.detail || 'Unable to reach Apps Script';
      copyCandidateCredentials(id);
      showToast(`Sync failed: ${errMsg} · ID: ${j.token} | Passcode: ${res.passcode}`, { target: 'hr' });
    }
  } catch (err) {
    const errMsg = err?.message || 'Unable to reach Apps Script';
    showToast(`Sync failed: ${errMsg}`, { target: 'hr' });
  } finally {
    if (typeof endSheetMutation === 'function') endSheetMutation();
  }
}

function openManageImportModal() {
  renderManageRosterList();
  openOverlay('addJoineeOverlay');
}

function renderManageRosterList() {
  const box = document.getElementById('manageRosterList');
  if (!box) return;
  if (!joinees.length) {
    box.innerHTML = `<div class="empty-state" style="padding:12px;">No candidates yet.</div>`;
    return;
  }
  box.innerHTML = joinees.map(j => `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;">
      <div style="min-width:0;">
        <div style="font-size:11.5px;font-weight:700;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(j.name)} <span style="font-weight:500;color:#64748B;">(${escapeHtml(j.empId)})</span></div>
        <div style="font-size:10px;color:#64748B;">${j.role === 'intern' ? 'Intern' : 'New Joinee'} · ${escapeHtml(j.department || 'Unassigned')} · ${escapeHtml(j.doj)}</div>
      </div>
      <div style="display:flex;gap:4px;flex-shrink:0;">
        <button type="button" class="teams-btn-secondary" style="height:24px;font-size:10px;padding:0 7px;" onclick="closeOverlay('addJoineeOverlay');openEditCandidateModal('${j.id}')">Edit</button>
        <button type="button" class="btn-danger-soft" style="height:24px;font-size:10px;padding:0 7px;" onclick="removeCandidateById('${j.id}')">Remove</button>
      </div>
    </div>
  `).join('');
}

function openCandidateDetailsModal(id) {
  const j = joinees.find(x => x.id === id);
  if (!j) return;
  const ev = evaluateJoinee(j);
  const docs = SITE_DATA.preArrivalDocs[j.role] || SITE_DATA.preArrivalDocs.new_joinee;
  const steps = SITE_DATA.checklists[j.role] || SITE_DATA.checklists.new_joinee;
  document.getElementById('candidateDetailsTitle').textContent = j.name;
  document.getElementById('candidateDetailsSub').textContent =
    `${j.role === 'intern' ? 'Intern' : 'New Joinee'} · ${j.department || 'Unassigned'} · ${j.empId} · ${j.doj}`;
  const operations = j.operations || {};
  const milestones = TNGLLifecycle.getStatutoryMilestones(j);
  const uploadedDocuments = operations.uploadedDocuments || [];
  const credMeta = typeof TNGLAuthService !== 'undefined' ? TNGLAuthService.getCandidateCredentialMeta(j) : null;
  document.getElementById('candidateDetailsContent').innerHTML = `
    ${credMeta ? `
      <div class="hr-credentials-box">
        <div class="hr-cred-head">
          <div>
            <div class="operations-section-title" style="margin:0;">Onboarding Credentials</div>
            <div class="operations-section-sub">Standalone TNGL access · Status: <strong>${escapeHtml(credMeta.passcodeStatus)}</strong></div>
          </div>
          <span class="badge badge-teams">${escapeHtml(j.token)}</span>
        </div>
        <div class="hr-cred-row">
          <span>6-Digit Passcode: <strong id="hrPasscodeVal-${escapeHtml(j.id)}" data-revealed="false" data-code="${escapeHtml(credMeta.passcode)}">••••••</strong></span>
          <div class="hr-cred-actions">
            <button type="button" class="teams-btn-secondary" onclick="toggleCandidatePasscodeReveal('${escapeHtml(j.id)}')">Show</button>
            <button type="button" class="teams-btn-secondary" onclick="copyCandidateCredentials('${escapeHtml(j.id)}')">Copy Token &amp; Passcode</button>
            <button type="button" class="teams-btn-primary" onclick="resetAndResendCandidatePasscode('${escapeHtml(j.id)}')">Reset &amp; Resend Email</button>
          </div>
        </div>
        ${credMeta.lastEmailSentAt || credMeta.emailStatus ? `<div class="operations-section-sub" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><span class="badge ${credMeta.emailStatus === 'Sent' ? 'badge-emerald' : String(credMeta.emailStatus || '').startsWith('Failed') ? 'badge-crimson' : 'badge-amber'}">${escapeHtml(credMeta.emailStatus || 'Pending')}</span>${credMeta.lastEmailSentAt ? `<span>${escapeHtml(new Date(credMeta.lastEmailSentAt).toLocaleString())}</span>` : ''}</div>` : ''}
        ${credMeta.emailStatus && credMeta.emailStatus !== 'Sent' ? `<div class="auth-error-msg" style="margin-top:4px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;"><span>Email not confirmed (${escapeHtml(credMeta.emailStatus)}). Share manually:</span><button type="button" class="teams-btn-secondary" style="height:24px;font-size:10px;padding:0 8px;" onclick="copyCandidateCredentials('${escapeHtml(j.id)}')">Copy Credentials</button></div>` : ''}
      </div>
    ` : ''}
    <div class="operations-summary">
      <span><strong>Lifecycle:</strong> ${escapeHtml(TNGLLifecycle.getLifecycleStage(j))}</span>
      <span><strong>Intake:</strong> ${escapeHtml(operations.intakeSource || 'Portal')}</span>
      <span><strong>Drop-Off Risk:</strong> ${escapeHtml(TNGLRisk.getDropOffRisk(j))}</span>
    </div>
    <div class="operations-milestones">
      ${milestones.map(item => `<span>${escapeHtml(item.label)} · ${escapeHtml(item.date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }))}</span>`).join('')}
    </div>
    ${TNGLClearanceController.render(j)}
    <div class="pre-onboarding-details">
      <div class="operations-section-title">Pre-Onboarding</div>
      <div class="operations-section-sub">Offer accepted · Intake: ${escapeHtml(operations.intakeSource || 'Portal')}</div>
      <div class="operations-section-sub">Resignation: ${operations.resignationAccepted ? 'Accepted' : 'Not confirmed'} · LWD: ${escapeHtml(operations.lwd || 'Not confirmed')} · Buyout: ${operations.buyout ? 'Approved' : 'No'}</div>
      <div class="operations-section-sub">Relieving letter: ${escapeHtml(operations.relievingLetterStatus || 'missing')} · BGV: ${escapeHtml(operations.bgvStatus || 'pending')}</div>
      <div class="operations-section-sub">Candidate activity: ${escapeHtml(formatCandidateActivity(operations.candidateActivityAt || operations.offerAcceptedAt))}</div>
      <div class="operations-section-sub">Name check: ${escapeHtml(operations.nameMatchCheckedAt ? new Date(operations.nameMatchCheckedAt).toLocaleString() : 'Not completed')} · raw names are not stored</div>
      <button type="button" class="teams-btn-secondary" style="margin-top:7px;" onclick="openPreOnboardingIntake('${escapeHtml(j.id)}')">Update intake / opt-ins</button>
    </div>
    <div id="hrDocumentReviewWrap-${escapeHtml(j.id)}"></div>
    <div style="display:none;">
    <div class="uploaded-document-list">
      ${uploadedDocuments.length ? uploadedDocuments.map(record => `
        <div class="uploaded-document-row">
          <div class="uploaded-document-meta">
            <strong>${escapeHtml(TNGLPreOnboardingDocumentService.getTypeLabel(record.documentType))}</strong>
            <span>${escapeHtml(record.fileName)} · ${Math.ceil(record.sizeBytes / 1024)} KB</span>
            <a href="https://drive.google.com/file/d/${encodeURIComponent(record.fileId)}/view" target="_blank" rel="noopener noreferrer">Open restricted Drive file</a>
          </div>
          <select class="field-select uploaded-document-status" aria-label="Verification status for ${escapeHtml(record.fileName)}" onchange="updateUploadedDocumentStatus('${escapeHtml(j.id)}','${escapeHtml(record.fileId)}',this.value)">
            <option value="pending" ${record.status === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="verified" ${record.status === 'verified' ? 'selected' : ''}>Verified</option>
            <option value="reupload" ${record.status === 'reupload' ? 'selected' : ''}>Re-upload</option>
          </select>
        </div>
      `).join('') : '<div class="field-help">No verification documents uploaded.</div>'}
    </div>
    </div>
    <div style="font-size:11px;font-weight:700;color:#334155;margin:12px 0 6px;">Joining checklist · ${ev.docDone}/${ev.docTotal} complete</div>
    <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:12px;">
      ${docs.map(doc => {
        const ready = !!(j.docs || {})[doc.id];
        return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border:1px solid #E2E8F0;border-radius:7px;"><span style="min-width:0;font-size:11px;color:#334155;">${escapeHtml(doc.label)}</span><span class="badge ${ready ? 'badge-emerald' : 'badge-amber'}">${ready ? 'Ready' : 'Pending'}</span></div>`;
      }).join('')}
    </div>
    <div style="font-size:11px;font-weight:700;color:#334155;margin:4px 0 6px;">Clearance · ${ev.doneCount}/${ev.totalCount} completed</div>
    <div style="display:flex;flex-direction:column;gap:5px;max-height:38vh;overflow-y:auto;">
      ${steps.map(step => {
        const status = getChecklistStepStatus(j, step);
        const statusClass = status === 'Completed' ? 'badge-emerald' : status.startsWith('Overdue') ? 'badge-crimson' : 'badge-amber';
        return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border:1px solid #E2E8F0;border-radius:7px;"><div style="min-width:0;"><div style="font-size:11px;font-weight:600;color:#1E293B;">${escapeHtml(step.title)}</div><div style="font-size:9.5px;color:#64748B;">${escapeHtml(step.location)} · ${escapeHtml(getStepOwner(step))}</div></div><span class="badge ${statusClass}">${escapeHtml(status)}</span></div>`;
      }).join('')}
    </div>
  `;
  document.getElementById('candidateDetailsOpenApp').onclick = () => {
    closeOverlay('candidateDetailsOverlay');
    launchJoineePhone(id);
  };
  document.getElementById('candidateDetailsEdit').onclick = () => {
    closeOverlay('candidateDetailsOverlay');
    openEditCandidateModal(id);
  };
  if (typeof renderHrDocumentReviewSection === 'function') renderHrDocumentReviewSection(j);
  openOverlay('candidateDetailsOverlay');
}

function formatCandidateActivity(value) {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : 'Not recorded';
}

async function updateUploadedDocumentStatus(joineeId, fileId, status) {
  if (!['pending', 'verified', 'reupload'].includes(status)) {
    showToast('Choose a valid document verification status.', { target: 'hr' });
    return;
  }
  const joinee = joinees.find(item => item.id === joineeId);
  const record = joinee && joinee.operations && joinee.operations.uploadedDocuments
    ? joinee.operations.uploadedDocuments.find(item => item.fileId === fileId)
    : null;
  if (!record) {
    showToast('Uploaded document record was not found.', { target: 'hr' });
    return;
  }

  record.status = status;
  if (status === 'verified') record.verifiedAt = new Date().toISOString();
  else delete record.verifiedAt;
  persistActiveJoineeSelection(joinee);
  const result = await syncJoineeToSheet(joinee, false);
  openCandidateDetailsModal(joineeId);
  showToast(`Document status saved; Sheet sync ${result.status}`, { target: 'hr' });
}

function openEditCandidateModal(id) {
  const j = joinees.find(x => x.id === id);
  if (!j) return;
  document.getElementById('editCandId').value = j.id;
  document.getElementById('editCandName').value = j.name;
  document.getElementById('editCandEmail').value = j.email;
  document.getElementById('editCandRole').value = j.role;
  document.getElementById('editCandDoj').value = j.doj;
  document.getElementById('editCandDepartment').value = j.department || '';
  document.getElementById('editCandIntakeSource').value =
    (j.operations && j.operations.intakeSource) || 'Portal';
  document.getElementById('editCandidateSub').textContent = `${j.empId} · ${j.token}`;
  openOverlay('editCandidateOverlay');
}

function saveEditedCandidate(e) {
  e.preventDefault();
  const id = document.getElementById('editCandId').value;
  const j = joinees.find(x => x.id === id);
  if (!j) return;
  const dojInput = document.getElementById('editCandDoj').value.trim();
  const updatedName = document.getElementById('editCandName').value.trim();
  if (!parseDojDate(dojInput)) {
    showToast('Enter a valid DOJ (e.g. 03 Dec 2026)', { target: 'hr' });
    return;
  }
  localEditLockUntil = Date.now() + 8000;
  if (updatedName !== j.name && j.operations && j.operations.nameMatches) {
    j.operations.nameMatches = {
      aadhaar: 'missing',
      pan: 'missing',
      bank: 'missing',
      uan: 'missing',
      ecr: 'missing'
    };
    j.operations.nameMatchCheckedAt = '';
  }
  j.name = updatedName;
  j.email = document.getElementById('editCandEmail').value.trim();
  j.role = document.getElementById('editCandRole').value;
  j.department = document.getElementById('editCandDepartment').value.trim();
  j.operations = j.operations || {};
  j.operations.intakeSource = document.getElementById('editCandIntakeSource').value;
  j.doj = formatCleanDoj(dojInput);
  j.daysSinceDoj = computeDaysSinceDoj(j.doj, j.daysSinceDoj);
  persistActiveJoineeSelection(j);
  syncJoineeToSheet(j, false);
  closeOverlay('editCandidateOverlay');
  renderAll();
  showToast(`Saved ${j.name}`, { target: 'hr' });
}

function openQrFromEdit() {
  const id = document.getElementById('editCandId').value;
  closeOverlay('editCandidateOverlay');
  openQrModal(id);
}

function deleteCandidateFromEdit() {
  const id = document.getElementById('editCandId').value;
  closeOverlay('editCandidateOverlay');
  removeCandidateById(id);
}

function removeCandidateById(id) {
  if (joinees.length <= 1) {
    showToast('Keep at least one record', { target: 'hr' });
    return;
  }
  const idx = joinees.findIndex(x => x.id === id);
  if (idx === -1) return;
  localEditLockUntil = Date.now() + 8000;
  const removed = joinees[idx];
  joinees.splice(idx, 1);
  deleteJoineeFromSheet(removed.token);
  if (activeJoineeId === id) {
    activeJoineeId = joinees[0].id;
  }
  persistActiveJoineeSelection(getActiveJoinee());
  renderManageRosterList();
  renderAll();
  showToast(`Removed ${removed.name}`, { target: 'hr' });
}

function addNewJoineeFromTeams(e) {
  e.preventDefault();
  const name = document.getElementById('newJoineeName').value.trim();
  const email = document.getElementById('newJoineeEmail').value.trim();
  const role = document.getElementById('newJoineeRole').value;
  const dojInput = document.getElementById('newJoineeDoj').value.trim();
  const department = document.getElementById('newJoineeDepartment').value.trim();
  const intakeSource = document.getElementById('newJoineeIntakeSource').value;
  const bgvVerified = !!(document.getElementById('newJoineeBgvVerified') && document.getElementById('newJoineeBgvVerified').checked);
  if (!parseDojDate(dojInput)) {
    showToast('Enter a valid DOJ (e.g. 03 Dec 2026)', { target: 'hr' });
    return;
  }
  const doj = formatCleanDoj(dojInput);
  const token = generateToken();
  const empId = (role === 'intern' ? 'INT-' : 'GET-') + Math.floor(4200 + Math.random() * 700);

  localEditLockUntil = Date.now() + 8000;

  const passcode = typeof TNGLAuthService !== 'undefined' ? TNGLAuthService.generatePasscode() : String(Math.floor(100000 + Math.random() * 900000));
  const newJ = {
    id: 'j_' + Date.now(),
    token,
    passcode,
    passcodeStatus: 'Active',
    failedAttempts: 0,
    lastEmailSentAt: new Date().toISOString(),
    name,
    empId,
    email,
    role,
    department,
    operations: {
      intakeSource,
      bgvStatus: bgvVerified ? 'ready' : 'pending',
      offerAcceptedAt: new Date().toISOString(),
      candidateActivityAt: new Date().toISOString()
    },
    bgvVerified,
    bgvStatus: bgvVerified ? 'Cleared' : 'pending',
    BGV_Status: bgvVerified ? 'Cleared' : 'pending',
    backgroundVerification: bgvVerified ? 'Ready' : 'pending',
    doj,
    daysSinceDoj: computeDaysSinceDoj(doj, 0),
    docs: {},
    steps: {},
    notifications: [
      { id: 'n_' + Date.now(), title: 'Welcome to JSW TNGL', body: 'Complete your documents before Gate 1.', time: 'Just now', unread: true, urgent: false }
    ]
  };
  if (typeof TNGLAuthService !== 'undefined') {
    TNGLAuthService.setStoredCredentialMeta(token, { passcode, passcodeStatus: 'Active', failedAttempts: 0, lastEmailSentAt: newJ.lastEmailSentAt });
  }
  joinees.unshift(newJ);
  activeJoineeId = newJ.id;
  persistActiveJoineeSelection(newJ);
  const diag = typeof TNGLAuthService !== 'undefined' ? TNGLAuthService.getAppsScriptDiagnostics() : { isConfigured: !!googleSheetUrl, dryRun: !!emailDryRunEnabled };
  const portalUrl = (typeof TNGLAuthService !== 'undefined' && typeof TNGLAuthService.getPortalUrl === 'function')
    ? TNGLAuthService.getPortalUrl(token)
    : (typeof getPersonalQrUrl === 'function' ? getPersonalQrUrl(newJ) : '');
  if (typeof beginSheetMutation === 'function') beginSheetMutation();
  const syncPromise = (typeof TNGLAuthService !== 'undefined' && typeof TNGLAuthService.postAppsScript === 'function' && diag.isConfigured)
    ? TNGLAuthService.postAppsScript({
        action: 'addCandidate',
        joinee: newJ,
        passcode,
        portalUrl,
        sendWelcomeEmail: bgvVerified
      })
    : syncJoineeToSheet(newJ, bgvVerified);
  if (syncPromise && typeof syncPromise.then === 'function') {
    syncPromise.then(res => {
      const data = res && res.data ? res.data : null;
      if (res && res.status === 'confirmed' && data && data.ok === true) {
        newJ.syncStatus = 'synced';
        if (data.emailSent === true) {
          newJ.emailStatus = data.emailStatus || 'Sent';
          newJ.lastEmailSentAt = data.lastEmailSentAt || newJ.lastEmailSentAt;
          if (typeof TNGLAuthService !== 'undefined') {
            TNGLAuthService.setStoredCredentialMeta(token, { emailStatus: newJ.emailStatus, lastEmailSentAt: newJ.lastEmailSentAt });
          }
          persistRosterLocally();
          renderRosterRows();
          showToast(`Credentials emailed to ${email}`, { target: 'hr' });
        } else {
          newJ.emailStatus = data.emailStatus || 'Pending BGV';
          if (typeof TNGLAuthService !== 'undefined') {
            TNGLAuthService.setStoredCredentialMeta(token, { emailStatus: newJ.emailStatus });
          }
          persistRosterLocally();
          renderRosterRows();
          showToast(`Candidate synced · ${newJ.emailStatus}`, { target: 'hr' });
        }
      } else {
        const errMsg = data?.error || data?.emailStatus || res?.detail || (!diag.isConfigured ? 'APPS_SCRIPT_URL not configured' : 'Unable to reach Apps Script');
        console.warn('[TNGL Add Candidate] Welcome email / sync failed:', { res, diag, token, passcode });
        newJ.syncStatus = 'unsynced';
        newJ.emailStatus = `Unsynced: ${errMsg}`;
        if (typeof TNGLAuthService !== 'undefined') {
          TNGLAuthService.setStoredCredentialMeta(token, { emailStatus: newJ.emailStatus });
        }
        persistRosterLocally();
        renderRosterRows();
        showToast(`Sync failed: ${errMsg}`, { target: 'hr' });
      }
    }).catch(err => {
      const errMsg = err?.message || 'Unable to reach Apps Script';
      console.error('[TNGL Add Candidate] Apps Script POST failed:', err);
      newJ.syncStatus = 'unsynced';
      newJ.emailStatus = `Unsynced: ${errMsg}`;
      if (typeof TNGLAuthService !== 'undefined') {
        TNGLAuthService.setStoredCredentialMeta(token, { emailStatus: newJ.emailStatus });
      }
      persistRosterLocally();
      renderRosterRows();
      showToast(`Sync failed: ${errMsg}`, { target: 'hr' });
    }).finally(() => {
      if (typeof endSheetMutation === 'function') endSheetMutation();
    });
  } else if (typeof endSheetMutation === 'function') {
    endSheetMutation();
  }

  teamsAlerts.unshift({
    id: 'al_' + Date.now(),
    type: 'Welcome Link Request',
    urgent: false,
    resolved: false,
    time: 'Just now',
    title: `Link prepared for ${name}`,
    body: `Token ${token} (${empId}) created; ${emailRequestNotice()} Recipient: ${email}.`
  });
  syncAlertsToSheet();

  closeOverlay('addJoineeOverlay');
  e.target.reset();
  document.getElementById('newJoineeDoj').value = '03 Dec 2026';
  document.getElementById('newJoineeDepartment').value = '';
  document.getElementById('newJoineeIntakeSource').value = 'Portal';
  renderAll();
  showToast(`Added ${name}`, { target: 'hr' });
}

function downloadImportTemplateCsv() {
  const rows = [
    ['Name', 'Email', 'Role', 'DOJ', 'Department', 'Intake Source'],
    ['Vikram Rao', 'vikram.rao@jsw.in', 'new_joinee', '03 Dec 2026', 'Operations', 'Referral'],
    ['Neha Joshi', 'neha.joshi@college.edu', 'intern', '03 Dec 2026', 'IT', 'Campus']
  ];

  const csv = rows
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'TNGL_Onboarding_Import_Template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  showToast('Template downloaded', { target: 'hr' });
}

function parseImportRow(line) {
  return TNGLDomain.parseImportRow(line);
}

function importBulkExcel() {
  const textarea = document.getElementById('bulkExcelInput');
  const raw = textarea ? textarea.value.trim() : '';
  if (!raw) {
    showToast('Paste at least one row', { target: 'hr' });
    return;
  }
  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  let count = 0;
  let skippedRows = 0;
  const importedCandidates = new Set(joinees.map(j => JSON.stringify([
    String(j.name || '').trim().toLowerCase(),
    String(j.email || '').trim().toLowerCase(),
    j.role,
    formatCleanDoj(j.doj),
    j.department || '',
    j.operations && j.operations.intakeSource || 'Portal'
  ])));

  localEditLockUntil = Date.now() + 8000;

  lines.forEach((line, i) => {
    const parts = parseImportRow(line);
    if (!parts || parts.length < 2 || !parts[0]) {
      skippedRows++;
      return;
    }
    if (parts[0].toLowerCase() === 'name' && parts[1].toLowerCase().includes('email')) {
      if (i > 0) skippedRows++;
      return;
    }

    const name = parts[0];
    const email = parts[1];
    const roleRaw = (parts[2] || '').toLowerCase();
    const role = roleRaw.includes('intern')
      ? 'intern'
      : ['new_joinee', 'new joinee', 'joinee'].includes(roleRaw)
        ? 'new_joinee'
        : '';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !role) {
      skippedRows++;
      return;
    }
    const dojInput = parts[3] || '03 Dec 2026';
    if (!parseDojDate(dojInput)) {
      skippedRows++;
      return;
    }
    const doj = formatCleanDoj(dojInput);
    const department = (parts[4] || '').trim();
    const intakeSource = window.TNGLConfig.policy.intakeSources.includes(parts[5])
      ? parts[5]
      : 'Portal';
    const importKey = JSON.stringify([name.toLowerCase(), email.toLowerCase(), role, doj, department, intakeSource]);
    if (importedCandidates.has(importKey)) {
      skippedRows++;
      return;
    }
    importedCandidates.add(importKey);
    const token = generateToken();
    const empId = (role === 'intern' ? 'INT-' : 'GET-') + Math.floor(4200 + Math.random() * 700);
    const passcode = typeof TNGLAuthService !== 'undefined' ? TNGLAuthService.generatePasscode() : String(Math.floor(100000 + Math.random() * 900000));
    const created = {
      id: 'j_' + Date.now() + '_' + count,
      token,
      passcode,
      passcodeStatus: 'Active',
      failedAttempts: 0,
      lastEmailSentAt: new Date().toISOString(),
      name,
      empId,
      email,
      role,
      department,
      operations: {
        intakeSource,
        offerAcceptedAt: new Date().toISOString(),
        candidateActivityAt: new Date().toISOString()
      },
      doj,
      daysSinceDoj: computeDaysSinceDoj(doj, 0),
      docs: {},
      steps: {},
      notifications: [
        { id: 'n_' + Date.now() + '_' + count, title: 'Welcome to JSW TNGL', body: 'Your link is ready.', time: 'Just now', unread: true, urgent: false }
      ]
    };
    if (typeof TNGLAuthService !== 'undefined') {
      TNGLAuthService.setStoredCredentialMeta(token, { passcode, passcodeStatus: 'Active', failedAttempts: 0, lastEmailSentAt: created.lastEmailSentAt });
    }
    joinees.unshift(created);
    syncJoineeToSheet(created, true);
    count++;
  });

  if (!count) {
    showToast(skippedRows ? 'No valid rows; check CSV format and DOJ dates' : 'Format: Name, Email, intern/new_joinee, DOJ', { target: 'hr' });
    return;
  }

  teamsAlerts.unshift({
    id: 'al_' + Date.now(),
    type: 'Import',
    urgent: false,
    resolved: false,
    time: 'Just now',
    title: `Imported ${count}`,
    body: `Added ${count} candidates; ${emailRequestNotice()}`
  });
  syncAlertsToSheet();

  textarea.value = '';
  closeOverlay('addJoineeOverlay');
  renderAll();
  showToast(skippedRows ? `Imported ${count}; skipped ${skippedRows} invalid row(s)` : `Imported ${count}`, { target: 'hr' });
}

function run8amGateRoster() {
  const names = joinees.map(j => `${j.name} (${j.empId})`).join(', ');
  sendNudgeEmailViaSheet(
    SITE_DATA.securityRosterEmail,
    `8:00 AM Security Roster Request (${joinees.length}) — JSW Energy TNGL`,
    `Please review the security roster for today:\n\n${names}\n\nSite HR · JSW Energy TNGL`
  );
  teamsAlerts.unshift({
    id: 'al_' + Date.now(),
    type: '8:00 AM Roster',
    urgent: false,
    resolved: false,
    time: 'Just now',
    title: `Gate 1 Roster Request (${joinees.length})`,
    body: `Roster prepared for ${SITE_DATA.securityRosterEmail}: ${names}. ${emailRequestNotice()}`
  });
  syncAlertsToSheet();
  switchTeamsTab('alerts');
  renderAll();
  showToast(`Roster request recorded; ${emailRequestNotice()}`, { target: 'hr' });
}

function sendSingleNudge(id) {
  const j = joinees.find(x => x.id === id);
  if (!j) return;
  const ev = evaluateJoinee(j);
  const stepTitle = ev.nextStep ? ev.nextStep.title : 'Site Clearance';
  const stepLoc = ev.nextStep ? `${ev.nextStep.location} (${ev.nextStep.timings})` : 'Site HR Desk';
  const stepDocs = ev.nextStep ? ev.nextStep.docs : 'Required ID & Offer Letter';

  localEditLockUntil = Date.now() + 8000;

  pushJoineeNotification(
    j.id,
    `Reminder: ${stepTitle}`,
    `${stepLoc} · Carry: ${stepDocs}.`,
    true
  );
  sendNudgeEmailViaSheet(
    j.email,
    `Action Required: ${stepTitle} — JSW Energy TNGL`,
    `Hello ${j.name},\n\nPending onboarding step: ${stepTitle}.\nPlease open the TNGL Onboarding Portal to view details and complete this step.\n\nPlease do not share your Candidate ID or Access Code with anyone.`
  );
  syncJoineeToSheet(j, false);

  teamsAlerts.unshift({
    id: 'al_' + Date.now(),
    type: 'Nudge Request',
    urgent: false,
    resolved: false,
    time: 'Just now',
    title: `Reminder recorded for ${j.name}`,
    body: `Local alert created for "${stepTitle}"; ${emailRequestNotice()}`
  });
  syncAlertsToSheet();
  renderAll();
  showToast(`Reminder recorded; ${emailRequestNotice()}`, { target: 'hr' });
}
