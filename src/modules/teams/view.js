function updateHrAppsScriptStatusBadge() {
  const badge = document.getElementById('hrAppsScriptStatusBadge');
  if (!badge) return;
  const diag = typeof TNGLAuthService !== 'undefined' && typeof TNGLAuthService.getAppsScriptDiagnostics === 'function'
    ? TNGLAuthService.getAppsScriptDiagnostics()
    : { isConfigured: !!googleSheetUrl };
  const connected = !!diag.isConfigured;
  badge.innerHTML = `<span style="width:7px;height:7px;border-radius:50%;background:${connected ? '#4ADE80' : '#F87171'};display:inline-block;"></span><span>Apps Script: ${connected ? 'Connected' : 'Not Connected'}</span>`;
}

// ==================== RENDER HR MICROSOFT TEAMS COMMAND CENTER ====================
function renderTeamsContent() {
  if (typeof checkHrAuthGate === 'function') checkHrAuthGate();
  if (typeof isCandidatePortalMode === 'function' && isCandidatePortalMode()) return;
  if (typeof TNGLAuthService !== 'undefined' && !TNGLAuthService.getHrSession()) return;
  updateHrAppsScriptStatusBadge();
  const area = document.getElementById('teamsContentArea');
  const openAlerts = teamsAlerts.filter(a => !a.resolved).length;
  document.getElementById('trackerCountPill').textContent = joinees.length;
  document.getElementById('alertCountPill').textContent = openAlerts;

  if (activeTeamsTab === 'tracker') {
    renderTeamsTracker(area);
  } else if (activeTeamsTab === 'alerts') {
    renderTeamsAlerts(area);
  } else if (activeTeamsTab === 'complaints') {
    renderComplaints(area);
  } else {
    renderTeamsMaster(area);
  }
}

function renderTeamsTracker(area) {
  const total = joinees.length;
  const evals = joinees.map(j => ({ j, ev: evaluateJoinee(j) }));
  const clearedCount = evals.filter(x => x.ev.isCleared).length;
  const overdueCount = evals.filter(x => x.ev.isOverdue).length;
  const avgPct = total ? Math.round(evals.reduce((acc, x) => acc + x.ev.pct, 0) / total) : 0;
  const topBottleneck = computeTopBottleneck(isChecklistOwner(teamsOwnerFilter) ? teamsOwnerFilter : 'all');
  const departmentOptions = Array.from(new Set([
    'HR', 'IT', 'Security/Admin', 'Candidate',
    ...joinees.map(getCandidateDepartment)
  ]));

  area.innerHTML = `
    <div class="teams-summary-bar">
      <div class="teams-summary-stat">
        <span class="teams-summary-label">Roster</span>
        <strong class="teams-summary-value">${total}</strong>
      </div>
      <div class="teams-summary-stat">
        <span class="teams-summary-label">Clearance progress</span>
        <strong class="teams-summary-value">${avgPct}%</strong>
        <span class="teams-summary-note">${clearedCount} cleared</span>
      </div>
      <button type="button" class="teams-summary-stat teams-summary-overdue ${teamsFilter === 'overdue' ? 'active' : ''}" aria-label="Toggle overdue filter" onclick="setTeamsFilter(teamsFilter === 'overdue' ? 'all' : 'overdue')">
        <span class="teams-summary-label">Overdue</span>
        <strong class="teams-summary-value ${overdueCount ? 'overdue' : ''}">${overdueCount}</strong>
      </button>
      <div class="teams-summary-bottleneck" title="${topBottleneck ? `${escapeHtml(topBottleneck.shortName)} · ${escapeHtml(topBottleneck.owner)}` : 'No active bottleneck'}">
        ${topBottleneck
          ? `<button type="button" class="teams-summary-bottleneck-copy" aria-label="Filter by top bottleneck: ${escapeHtml(topBottleneck.shortName)}" onclick="filterToTopBottleneck('${escapeHtml(topBottleneck.owner)}')"><span class="teams-summary-label">Top blocker</span><strong class="teams-summary-bottleneck-title">${escapeHtml(topBottleneck.shortName)}</strong><span class="teams-summary-bottleneck-meta">${topBottleneck.stuckJoinees.length} waiting · ${escapeHtml(topBottleneck.owner)}</span></button>`
          : `<div class="teams-summary-bottleneck-copy"><span class="teams-summary-label">Top blocker</span><strong class="teams-summary-bottleneck-title">None</strong><span class="teams-summary-bottleneck-meta">All moving on schedule</span></div>`}
        ${topBottleneck ? `<button class="teams-summary-nudge-pill" onclick="openBottleneckModal()">Review</button>` : ''}
      </div>
    </div>

    <div class="teams-toolbar">
      <div class="teams-toolbar-heading">
        <div class="teams-summary-label">Candidate roster</div>
        <span class="teams-toolbar-count">${getFilteredTeamsJoinees().length} shown</span>
      </div>
      <div class="teams-toolbar-actions">
        <details class="toolbar-dropdown">
          <summary class="teams-btn-secondary" aria-haspopup="menu">Export <span aria-hidden="true">⌄</span></summary>
          <div class="toolbar-dropdown-panel" role="menu" aria-label="Roster exports">
            <button type="button" role="menuitem" onclick="copyDailyHrDigest()">Copy Digest</button>
            <button type="button" role="menuitem" onclick="copyFilteredTeamsCsv()">Copy</button>
            <button type="button" role="menuitem" onclick="downloadFilteredTeamsCsv()">Download CSV</button>
          </div>
        </details>
        <details class="toolbar-dropdown">
          <summary class="teams-btn-secondary" aria-haspopup="menu">Escalation <span aria-hidden="true">⌄</span></summary>
          <div class="toolbar-dropdown-panel" role="menu" aria-label="Escalation actions">
            <button type="button" role="menuitem" onclick="openNudgeAuditModal()">Review overdue nudges</button>
            ${isChecklistOwner(teamsOwnerFilter) ? '<button type="button" role="menuitem" onclick="copyOwnerEscalationList()">Copy owner escalation list</button>' : ''}
          </div>
        </details>
        <button class="teams-btn-primary" onclick="openManageImportModal()">Edit / Import</button>
      </div>
    </div>

    <div class="teams-filter-strip" aria-label="Roster filters">
      <input id="teamsSearchInput" class="field-input" type="text" placeholder="Search candidates" aria-label="Search candidates" value="${escapeHtml(teamsSearch)}" oninput="onTeamsSearch(this.value)" />
      <label class="teams-owner-control role-control" for="teamsRoleFilterSelect">
        <span>Role</span>
        <select id="teamsRoleFilterSelect" class="field-select" aria-label="Filter by role" onchange="setTeamsRoleFilter(this.value)">
          <option value="all" ${teamsRoleFilter === 'all' ? 'selected' : ''}>All roles</option>
          <option value="new_joinee" ${teamsRoleFilter === 'new_joinee' ? 'selected' : ''}>Joinee</option>
          <option value="intern" ${teamsRoleFilter === 'intern' ? 'selected' : ''}>Intern</option>
        </select>
      </label>
      <label class="teams-owner-control" for="teamsOwnerFilterSelect">
        <span>Department</span>
        <select id="teamsOwnerFilterSelect" class="field-select" aria-label="Filter by department or checklist owner" onchange="setTeamsOwnerFilter(this.value)">
          <option value="all" ${teamsOwnerFilter === 'all' ? 'selected' : ''}>All departments</option>
          ${departmentOptions.map(department => `<option value="${escapeHtml(department)}" ${teamsOwnerFilter === department ? 'selected' : ''}>${escapeHtml(department)}</option>`).join('')}
        </select>
      </label>
      <div class="teams-toolbar-filters" role="group" aria-label="Filter by status">
        <button class="filter-pill ${teamsFilter === 'all' ? 'active' : ''}" onclick="setTeamsFilter('all')">All</button>
        <button class="filter-pill ${teamsFilter === 'overdue' ? 'active' : ''}" onclick="setTeamsFilter('overdue')">Overdue</button>
        <button class="filter-pill ${teamsFilter === 'cleared' ? 'active' : ''}" onclick="setTeamsFilter('cleared')">Cleared</button>
      </div>
    </div>

    <div class="ms-list-card">
      <table class="ms-list-table">
        <thead>
          <tr>
            <th>Candidate</th>
            <th>Lifecycle</th>
            <th>Progress</th>
            <th>Next action</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="teamsTrackerTbody"></tbody>
      </table>
    </div>
  `;

  renderRosterRows();
}

function renderTeamsAlerts(area) {
  const isNoticeActive = typeof isNoticeValid === 'function' ? isNoticeValid(activeBroadcastMeta) : true;
  const meta = activeBroadcastMeta || {};
  const sev = meta.severity || 'Safety';
  const aud = meta.audience || 'all';
  const dur = meta.durationKey || '24h';
  const expText = meta.expiresAt ? new Date(meta.expiresAt).toLocaleString() : '24h from creation';

  area.innerHTML = `
    <div class="teams-toolbar">
      <div>
        <div style="font-size:12.5px;font-weight:700;">One-Way HR Broadcasts</div>
        <div style="font-size:10.5px;color:#64748B;">Publish site-wide plant &amp; batch notices to Joinee screens</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="teams-btn-secondary" onclick="expireBroadcastNow()">Expire Now</button>
      </div>
    </div>

    <div class="teams-post-card">
      <div class="teams-post-head">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="teams-bot-badge">Active Banner</span>
          <span class="badge ${sev === 'Urgent' ? 'badge-crimson' : sev === 'Safety' ? 'badge-amber' : 'badge-blue'}">${escapeHtml(sev)}</span>
          <span class="badge badge-teams">${aud === 'intern' ? 'Interns' : aud === 'new_joinee' ? 'New Joinees' : 'All Candidates'}</span>
          <span class="badge ${isNoticeActive ? 'badge-emerald' : 'badge-crimson'}">${isNoticeActive ? 'Live' : 'Expired'}</span>
        </div>
        <span style="font-size:10px;color:#64748B;">Expires: ${escapeHtml(expText)}</span>
      </div>
      <div style="font-size:11.5px;line-height:1.45;margin-top:4px;">${isNoticeActive ? activeBroadcastHtml : '<em>No active notice on Joinee screens.</em>'}</div>
    </div>

    <div class="teams-post-card">
      <div style="font-size:12px;font-weight:700;margin-bottom:8px;">Publish Site Notice</div>
      <div class="field-group">
        <label class="field-label" for="alertsBroadcastTitle">Title</label>
        <input id="alertsBroadcastTitle" class="field-input" type="text" placeholder="e.g., Safety Induction" value="${escapeHtml(meta.title || '')}" />
      </div>
      <div class="field-group">
        <label class="field-label" for="alertsBroadcastMessage">Message</label>
        <textarea id="alertsBroadcastMessage" class="field-textarea" rows="2" placeholder="Tomorrow 9:30 AM · Safety Center">${escapeHtml(activeBroadcastHtml.replace(/<[^>]+>/g, ''))}</textarea>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px;">
        <label class="field-group" style="margin:0;">
          <span class="field-label">Severity</span>
          <select id="alertsBroadcastSeverity" class="field-select">
            <option value="Info" ${sev === 'Info' ? 'selected' : ''}>Info</option>
            <option value="Safety" ${sev === 'Safety' ? 'selected' : ''}>Safety</option>
            <option value="Urgent" ${sev === 'Urgent' ? 'selected' : ''}>Urgent</option>
          </select>
        </label>
        <label class="field-group" style="margin:0;">
          <span class="field-label">Audience</span>
          <select id="alertsBroadcastAudience" class="field-select">
            <option value="all" ${aud === 'all' ? 'selected' : ''}>All</option>
            <option value="new_joinee" ${aud === 'new_joinee' ? 'selected' : ''}>New Joinees</option>
            <option value="intern" ${aud === 'intern' ? 'selected' : ''}>Interns</option>
          </select>
        </label>
        <label class="field-group" style="margin:0;">
          <span class="field-label">Expiry</span>
          <select id="alertsBroadcastExpiry" class="field-select">
            <option value="6h" ${dur === '6h' ? 'selected' : ''}>6h</option>
            <option value="24h" ${dur === '24h' ? 'selected' : ''}>24h (Default)</option>
            <option value="48h" ${dur === '48h' ? 'selected' : ''}>48h</option>
            <option value="7d" ${dur === '7d' ? 'selected' : ''}>7d</option>
          </select>
        </label>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="teams-btn-primary" onclick="publishBroadcastAlertFromUi()">Publish Notice</button>
        <button type="button" class="teams-btn-secondary" onclick="resetBroadcastDefault()">Reset Default</button>
      </div>
    </div>
  `;
}

function renderTeamsMaster(area) {
  const plainNotice = activeBroadcastHtml.replace(/<[^>]+>/g, '');
  const masterSub = window._masterSubTab || 'broadcast';
  const roleFilter = window._masterFaqRole || 'new_joinee';
  const activeFaqs = SITE_DATA.faqs[roleFilter] || [];

  area.innerHTML = `
    <div class="teams-toolbar">
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button class="filter-pill ${masterSub === 'broadcast' ? 'active' : ''}" onclick="setMasterSubTab('broadcast')">Banner</button>
        <button class="filter-pill ${masterSub === 'faqs' ? 'active' : ''}" onclick="setMasterSubTab('faqs')">FAQs (${SITE_DATA.faqs.new_joinee.length + SITE_DATA.faqs.intern.length})</button>
      </div>
      ${masterSub === 'faqs' ? `<button class="teams-btn-primary" onclick="openFaqModal()">+ Add FAQ</button>` : ''}
    </div>

    ${masterSub === 'broadcast' ? `
      <div class="teams-post-card">
        <div style="font-size:12.5px;font-weight:700;color:#0F172A;margin-bottom:2px;">Top Banner</div>
        <div style="font-size:10.5px;color:#64748B;margin-bottom:10px;">Shown on joinee and intern screens.</div>
        <div class="field-group">
          <label class="field-label" for="masterBroadcastInput">Message</label>
          <input id="masterBroadcastInput" class="field-input" type="text" value="${escapeHtml(plainNotice)}" />
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <div style="grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;margin-bottom:4px;"><label class="field-group" style="margin:0;"><span class="field-label">Severity</span><select id="masterBroadcastSeverity" class="field-select"><option value="Info" ${(activeBroadcastMeta && activeBroadcastMeta.severity) === 'Info' ? 'selected' : ''}>Info</option><option value="Safety" ${!(activeBroadcastMeta && activeBroadcastMeta.severity) || activeBroadcastMeta.severity === 'Safety' ? 'selected' : ''}>Safety</option><option value="Urgent" ${(activeBroadcastMeta && activeBroadcastMeta.severity) === 'Urgent' ? 'selected' : ''}>Urgent</option></select></label><label class="field-group" style="margin:0;"><span class="field-label">Expiry Duration</span><select id="masterBroadcastExpiry" class="field-select"><option value="6h" ${(activeBroadcastMeta && activeBroadcastMeta.durationKey) === '6h' ? 'selected' : ''}>6 hours</option><option value="24h" ${!(activeBroadcastMeta && activeBroadcastMeta.durationKey) || activeBroadcastMeta.durationKey === '24h' ? 'selected' : ''}>24 hours (Default)</option><option value="48h" ${(activeBroadcastMeta && activeBroadcastMeta.durationKey) === '48h' ? 'selected' : ''}>48 hours</option><option value="7d" ${(activeBroadcastMeta && activeBroadcastMeta.durationKey) === '7d' ? 'selected' : ''}>7 days</option></select></label></div>
          <button class="teams-btn-primary" onclick="publishBroadcastAlertFromUi()">Publish</button>
          <button class="teams-btn-secondary" onclick="resetBroadcastDefault()">Reset</button>
        </div>
      </div>
    ` : `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <div style="display:flex;gap:5px;">
          <button class="filter-pill ${roleFilter === 'new_joinee' ? 'active' : ''}" onclick="setMasterFaqRole('new_joinee')">Joinees (${SITE_DATA.faqs.new_joinee.length})</button>
          <button class="filter-pill ${roleFilter === 'intern' ? 'active' : ''}" onclick="setMasterFaqRole('intern')">Interns (${SITE_DATA.faqs.intern.length})</button>
        </div>
        <span style="font-size:10.5px;color:#64748B;">Synced to mobile FAQs</span>
      </div>

      <div class="ms-list-card">
        <table class="ms-list-table" style="min-width:520px;">
          <thead>
            <tr>
              <th style="width:38%;">Question</th>
              <th>Answer</th>
              <th style="width:110px;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${activeFaqs.length ? activeFaqs.map((f, idx) => `
              <tr>
                <td style="font-weight:600;color:#0F172A;vertical-align:top;">${idx + 1}. ${escapeHtml(f.q)}</td>
                <td style="color:#475569;font-size:10.5px;line-height:1.4;vertical-align:top;">${escapeHtml(f.a)}</td>
                <td style="vertical-align:top;white-space:nowrap;">
                  <div style="display:flex;gap:4px;">
                    <button type="button" class="teams-btn-secondary" style="height:24px;font-size:10px;padding:0 7px;" onclick="openFaqModal('${roleFilter}', '${f.id}')">Edit</button>
                    <button type="button" class="btn-danger-soft" style="height:24px;font-size:10px;padding:0 7px;" onclick="deleteFaqFromTeams('${roleFilter}', '${f.id}')">Delete</button>
                  </div>
                </td>
              </tr>
            `).join('') : `<tr><td colspan="3" style="text-align:center;padding:18px;color:#64748B;">No FAQs here yet.</td></tr>`}
          </tbody>
        </table>
      </div>
    `}
  `;
}

function setMasterSubTab(sub) {
  window._masterSubTab = sub;
  renderTeamsContent();
}

function setMasterFaqRole(role) {
  window._masterFaqRole = role;
  renderTeamsContent();
}

function openFaqModal(role, faqId) {
  const roleFilter = role || window._masterFaqRole || 'new_joinee';
  const titleEl = document.getElementById('faqModalTitle');
  const idInput = document.getElementById('editFaqId');
  const origRoleInput = document.getElementById('editFaqOriginalRole');
  const targetSelect = document.getElementById('modalFaqTargetRole');
  const qInput = document.getElementById('modalFaqQuestion');
  const aInput = document.getElementById('modalFaqAnswer');

  if (faqId) {
    const existing = (SITE_DATA.faqs[roleFilter] || []).find(f => f.id === faqId);
    if (!existing) return;
    titleEl.textContent = 'Edit FAQ';
    idInput.value = faqId;
    origRoleInput.value = roleFilter;
    targetSelect.value = roleFilter;
    targetSelect.disabled = true;
    qInput.value = existing.q;
    aInput.value = existing.a;
  } else {
    titleEl.textContent = 'Add FAQ';
    idInput.value = '';
    origRoleInput.value = '';
    targetSelect.disabled = false;
    targetSelect.value = roleFilter;
    qInput.value = '';
    aInput.value = '';
  }
  openOverlay('faqEditorOverlay');
}

function saveFaqFromModal(e) {
  e.preventDefault();
  const faqId = document.getElementById('editFaqId').value;
  const origRole = document.getElementById('editFaqOriginalRole').value;
  const target = document.getElementById('modalFaqTargetRole').value;
  const q = document.getElementById('modalFaqQuestion').value.trim();
  const a = document.getElementById('modalFaqAnswer').value.trim();
  if (!q || !a) return;

  if (faqId && origRole) {
    const item = (SITE_DATA.faqs[origRole] || []).find(f => f.id === faqId);
    if (item) {
      item.q = q;
      item.a = a;
    }
    showToast('FAQ updated');
  } else {
    const stamp = Date.now();
    if (target === 'new_joinee' || target === 'both') {
      SITE_DATA.faqs.new_joinee.unshift({ id: 'faq_nj_' + stamp, q, a });
    }
    if (target === 'intern' || target === 'both') {
      SITE_DATA.faqs.intern.unshift({ id: 'faq_in_' + stamp, q, a });
    }
    if (target !== 'both') window._masterFaqRole = target;
    showToast('FAQ published');
  }

  closeOverlay('faqEditorOverlay');
  renderAll();
}

function deleteFaqFromTeams(role, faqId) {
  SITE_DATA.faqs[role] = (SITE_DATA.faqs[role] || []).filter(f => f.id !== faqId);
  renderAll();
  showToast('FAQ removed');
}

