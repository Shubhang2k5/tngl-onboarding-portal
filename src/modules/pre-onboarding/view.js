(function (global) {
  'use strict';

  function renderCard(joinee) {
    const card = document.getElementById('preOnboardingCard');
    if (!card || !joinee) return;
    const operations = joinee.operations || {};
    const stage = global.TNGLLifecycle.getLifecycleStage(joinee);
    const milestones = global.TNGLLifecycle.getStatutoryMilestones(joinee);
    const doj = global.TNGLDomain.parseDojDate(joinee.doj);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const beforeDoj = !!doj && doj.getTime() > today.getTime();
    const routes = Array.from(new Set([
      ...(SITE_DATA.buses.to_plant || []),
      ...(SITE_DATA.buses.to_township || [])
    ].map(bus => bus.route)));
    card.innerHTML = `
      <div class="journey-stage-row">
        <span class="journey-stage-pill">${global.escapeHtml(stage)}</span>
        ${beforeDoj ? `<span class="journey-doj">DOJ · ${global.escapeHtml(global.TNGLClearanceReadiness.formatDate(doj))}</span>` : ''}
      </div>
      ${beforeDoj ? `
        <div class="pre-onboarding-controls">
          <div class="joining-confirmation">
            <span class="journey-control-label">Joining confirmation</span>
            <div class="joining-confirmation-options" role="group" aria-label="Joining confirmation">
              <button type="button" class="choice-button ${operations.joiningConfirmation === 'confirmed' ? 'selected' : ''}" aria-pressed="${operations.joiningConfirmation === 'confirmed'}" onclick="savePreOnboardingChoice('${global.escapeHtml(joinee.id)}','joiningConfirmation','confirmed')">Confirmed for DOJ</button>
              <button type="button" class="choice-button ${operations.joiningConfirmation === 'date_change' ? 'selected' : ''}" aria-pressed="${operations.joiningConfirmation === 'date_change'}" onclick="savePreOnboardingChoice('${global.escapeHtml(joinee.id)}','joiningConfirmation','date_change')">Need Date Change</button>
            </div>
          </div>
          <label class="logistics-toggle">
            <span>Shuttle Pickup Needed</span>
            <input type="checkbox" ${operations.shuttlePickupOptIn ? 'checked' : ''} onchange="savePreOnboardingChoice('${global.escapeHtml(joinee.id)}','shuttlePickupOptIn',this.checked)" />
          </label>
          ${operations.shuttlePickupOptIn ? `
            <label class="journey-route">
              <span class="journey-control-label">Pickup route</span>
              <select class="field-select" aria-label="Shuttle pickup route" onchange="savePreOnboardingChoice('${global.escapeHtml(joinee.id)}','shuttleRoute',this.value)">
                <option value="">Choose a route</option>
                ${routes.map(route => `<option value="${global.escapeHtml(route)}" ${operations.shuttleRoute === route ? 'selected' : ''}>${global.escapeHtml(route)}</option>`).join('')}
              </select>
            </label>
          ` : ''}
          <label class="logistics-toggle">
            <span>Township Quarters Needed</span>
            <input type="checkbox" ${operations.townshipQuartersOptIn ? 'checked' : ''} onchange="savePreOnboardingChoice('${global.escapeHtml(joinee.id)}','townshipQuartersOptIn',this.checked)" />
          </label>
          <button type="button" class="journey-verification-link" onclick="openPreOnboardingIntake('${global.escapeHtml(joinee.id)}')">Complete verification</button>
        </div>
      ` : ''}
      ${milestones.length ? `<div class="journey-milestones">${milestones.map(item =>
        `<span>${global.escapeHtml(item.label)} · ${global.escapeHtml(item.date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }))}</span>`
      ).join('')}</div>` : ''}
    `;
  }

  function renderFilterControls(scopeId, activeFilter, searchQuery, onFilterHandler, onSearchHandler) {
    const normalized = global.TNGLPreOnboardingService.normalizeFilterKey(activeFilter);
    const pills = [
      { key: 'all', label: 'All' },
      { key: 'pending', label: 'Pending' },
      { key: 'verified', label: 'Verified' },
      { key: 'action_needed', label: 'Action Needed' }
    ];
    return `
      <div class="doc-toolbar" data-doc-scope="${global.escapeHtml(scopeId)}">
        <div class="filter-pills" role="tablist" aria-label="Document status filter">
          ${pills.map(pill => `
            <button
              type="button"
              class="filter-pill ${normalized === pill.key ? 'active' : ''}"
              data-filter="${pill.key}"
              aria-pressed="${normalized === pill.key}"
              onclick="${onFilterHandler}('${pill.key}')">${pill.label}</button>
          `).join('')}
        </div>
        <input
          type="search"
          id="${global.escapeHtml(scopeId)}SearchInput"
          class="field-input doc-search-input"
          placeholder="Search documents or remarks..."
          value="${global.escapeHtml(searchQuery || '')}"
          oninput="${onSearchHandler}(this.value)" />
      </div>
    `;
  }

  function renderCandidateDocuments(joinee, options) {
    const opts = options || {};
    const service = global.TNGLPreOnboardingService;
    const docService = global.TNGLPreOnboardingDocumentService;
    const documents = (joinee && joinee.operations && joinee.operations.uploadedDocuments) || [];
    const completeness = service.computeMandatoryDocCompleteness(joinee);
    const activeFilter = opts.filter || 'all';
    const searchQuery = opts.search || '';
    const openResubmitForms = opts.openResubmitForms || {};
    const filtered = service.filterDocuments(documents, activeFilter, searchQuery);

    return `
      <div class="doc-summary-bar">
        <span class="doc-completeness-badge">${global.escapeHtml(completeness.label)}</span>
      </div>
      ${renderFilterControls('candidateDocs', activeFilter, searchQuery, 'setPreOnboardingDocFilter', 'setPreOnboardingDocSearch')}
      ${filtered.length ? filtered.map(record => {
        const badge = service.getStatusBadgeMeta(record.status);
        const isReupload = badge.label === 'Re-upload Required';
        const isResubmitOpen = !!openResubmitForms[record.fileId];
        return `
          <div class="uploaded-document-row" data-file-id="${global.escapeHtml(record.fileId)}">
            <div class="uploaded-document-main">
              <div class="uploaded-document-top">
                <span class="uploaded-document-title">${global.escapeHtml(docService.getTypeLabel(record.documentType))} · ${global.escapeHtml(record.fileName)}</span>
                <span class="${badge.className}">${global.escapeHtml(badge.label)}</span>
              </div>
              ${record.remarks ? `
                <div class="doc-remarks-box">
                  <strong>HR / Team Remarks:</strong> ${global.escapeHtml(record.remarks)}
                  ${record.reviewedBy ? `<span class="doc-remarks-meta"> · ${global.escapeHtml(record.reviewedBy)}</span>` : ''}
                </div>
              ` : ''}
              ${isReupload ? `
                <div class="doc-resubmit-actions">
                  <button type="button" class="teams-btn-secondary" onclick="toggleDocumentResubmitForm('${global.escapeHtml(joinee.id)}','${global.escapeHtml(record.fileId)}')">
                    ${isResubmitOpen ? 'Cancel Re-upload' : 'Re-upload / Resubmit'}
                  </button>
                </div>
                ${isResubmitOpen ? `
                  <div class="doc-resubmit-form">
                    <label class="field-group">Upload replacement file (PDF, JPEG, PNG)
                      <input id="resubmitFile-${global.escapeHtml(record.fileId)}" class="field-input" type="file" accept="application/pdf,image/jpeg,image/png" />
                    </label>
                    <label class="field-group">Or paste updated document URL
                      <input id="resubmitUrl-${global.escapeHtml(record.fileId)}" class="field-input" type="url" placeholder="https://..." />
                    </label>
                    <button type="button" class="teams-btn-primary" onclick="resubmitPreOnboardingDocument('${global.escapeHtml(joinee.id)}','${global.escapeHtml(record.fileId)}')">Submit Resubmission</button>
                  </div>
                ` : ''}
              ` : ''}
            </div>
          </div>
        `;
      }).join('') : '<div class="field-help">No documents match the selected filter.</div>'}
    `;
  }

  function renderHrDocumentReview(joinee, options) {
    const opts = options || {};
    const service = global.TNGLPreOnboardingService;
    const docService = global.TNGLPreOnboardingDocumentService;
    const documents = (joinee && joinee.operations && joinee.operations.uploadedDocuments) || [];
    const completeness = service.computeMandatoryDocCompleteness(joinee);
    const activeFilter = opts.filter || 'all';
    const searchQuery = opts.search || '';
    const filtered = service.filterDocuments(documents, activeFilter, searchQuery);

    return `
      <div class="doc-summary-bar">
        <div class="operations-section-title" style="margin:0;">Verification documents · ${documents.length}</div>
        <span class="doc-completeness-badge">${global.escapeHtml(completeness.label)}</span>
      </div>
      ${renderFilterControls(`hrDocs-${joinee.id}`, activeFilter, searchQuery, `setHrDocFilter_${joinee.id}`, `setHrDocSearch_${joinee.id}`)}
      <div class="uploaded-document-list">
        ${filtered.length ? filtered.map(record => {
          const badge = service.getStatusBadgeMeta(record.status);
          const docHref = record.fileUrl || `https://drive.google.com/file/d/${encodeURIComponent(record.fileId)}/view`;
          const sizeLabel = record.sizeBytes ? ` · ${Math.ceil(record.sizeBytes / 1024)} KB` : '';
          return `
            <div class="uploaded-document-row hr-doc-review-row" data-file-id="${global.escapeHtml(record.fileId)}">
              <div class="uploaded-document-meta">
                <div class="uploaded-document-top">
                  <strong>${global.escapeHtml(docService.getTypeLabel(record.documentType))}</strong>
                  <span class="${badge.className}">${global.escapeHtml(badge.label)}</span>
                </div>
                <span>${global.escapeHtml(record.fileName)}${sizeLabel}</span>
                <a href="${global.escapeHtml(docHref)}" target="_blank" rel="noopener noreferrer">Open document</a>
              </div>
              <div class="hr-doc-review-controls">
                <label class="field-group" style="margin:0;">
                  <span class="field-label">Concerned Team / HR Remarks</span>
                  <textarea id="docRemarks-${global.escapeHtml(joinee.id)}-${global.escapeHtml(record.fileId)}" class="field-input" rows="2" placeholder="Add verification remarks or reason for re-upload...">${global.escapeHtml(record.remarks || '')}</textarea>
                </label>
                <div class="hr-doc-review-buttons">
                  <button type="button" class="teams-btn-primary" onclick="reviewPreOnboardingDocument('${global.escapeHtml(joinee.id)}','${global.escapeHtml(record.fileId)}','Verified')">Approve</button>
                  <button type="button" class="teams-btn-secondary doc-flag-btn" onclick="reviewPreOnboardingDocument('${global.escapeHtml(joinee.id)}','${global.escapeHtml(record.fileId)}','Re-upload Required')">Flag Issue</button>
                </div>
              </div>
            </div>
          `;
        }).join('') : '<div class="field-help">No verification documents match the selected filter.</div>'}
      </div>
    `;
  }

  global.TNGLPreOnboardingView = Object.freeze({
    renderCard,
    renderCandidateDocuments,
    renderHrDocumentReview
  });
})(window);
