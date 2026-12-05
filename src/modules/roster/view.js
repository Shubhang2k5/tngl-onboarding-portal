function renderRosterRows() {
  const tbody = document.getElementById('teamsTrackerTbody');
  if (!tbody) return;
  const filtered = getFilteredTeamsJoinees();

  tbody.innerHTML = filtered.length ? filtered.map(({ j, ev }) => {
    const nextStepData = ev.nextStep;
    const nextStepName = nextStepData
      ? String(nextStepData.title || '').replace(/^Day\s+\d+\s*[·-]\s*/i, '')
      : '';
    const nextStepOverdue = !!nextStepData && getStepDueDay(nextStepData) < ev.currentOnboardingDay;
    const stage = TNGLLifecycle.getLifecycleStage(j);
    const operations = j.operations || {};
    const nameMismatch = Object.values(operations.nameMatches || {})
      .some(status => status === 'mismatch');
    const lwdAfterDoj = TNGLRisk.isLwdAtOrAfterDoj(j);
    const explicitRisk = TNGLRisk.getDropOffRisk(j) === 'At Risk' && !lwdAfterDoj;
    const exceptions = [];
    if (lwdAfterDoj) exceptions.push('<span class="tracker-alert-pill attention">LWD >= DOJ</span>');
    else if (nameMismatch) exceptions.push('<span class="tracker-alert-pill mismatch">Name Mismatch</span>');
    else if (explicitRisk) exceptions.push('<span class="tracker-alert-pill attention">At Risk</span>');

    return `
      <tr class="${j.id === activeJoineeId ? 'active-sync-row' : ''}">
        <td>
          <div class="tracker-candidate-name">${escapeHtml(j.name)}</div>
          <div class="tracker-candidate-meta">
            <span class="candidate-role-dept" title="Department: ${escapeHtml(getCandidateDepartment(j))}">${escapeHtml(getCandidateRoleLabel(j))} · ${escapeHtml(getCandidateDepartment(j))}</span>
            <span>${escapeHtml(j.empId)}</span>
            ${j.syncStatus === 'unsynced' ? `<span class="badge badge-crimson" style="padding:1px 5px;font-size:8.5px;" title="${escapeHtml(j.emailStatus || 'Unsynced')}">Unsynced</span>` : ''}
            ${j.emailStatus ? `<span class="badge ${j.emailStatus === 'Sent' ? 'badge-emerald' : 'badge-amber'}" style="padding:1px 5px;font-size:8.5px;">Mail: ${escapeHtml(j.emailStatus === 'Sent' ? 'Sent' : (j.syncStatus === 'unsynced' ? 'Unsynced' : 'Pending'))}</span>` : ''}
          </div>
        </td>
        <td><span class="lifecycle-stage-pill" title="${escapeHtml(stage)}">${escapeHtml(stage)}</span></td>
        <td>
          <div class="tracker-progress-caption">${ev.doneCount}/${ev.totalCount} tasks · ${ev.pct}%</div>
          <div class="mini-bar-wrap" role="img" aria-label="${ev.doneCount} of ${ev.totalCount} steps completed (${ev.pct}%)">
            <div class="mini-bar-track" aria-hidden="true">
              <div class="mini-bar-fill" style="width:${ev.pct}%;"></div>
            </div>
          </div>
        </td>
        <td>
          <div class="tracker-alert-cell">
            <div class="tracker-next-cell ${nextStepOverdue ? 'overdue' : ''}">
              ${nextStepData
                ? `<span class="tracker-next-name" title="${escapeHtml(nextStepName)}">${escapeHtml(nextStepName)}</span>`
                : '<span class="tracker-next-complete">Clearance complete</span>'}
            </div>
            ${exceptions.length ? `<div class="tracker-alert-pills">${exceptions.slice(0, 2).join('')}</div>` : ''}
          </div>
        </td>
        <td>
          <div class="tracker-row-actions">
            <button class="teams-btn-primary tracker-view-action" onclick="openCandidateDetailsModal('${escapeHtml(j.id)}')">View</button>
            <details class="tracker-actions-menu">
              <summary aria-label="More actions for ${escapeHtml(j.name)}" title="More actions">…</summary>
              <div class="tracker-actions-panel">
                <button type="button" onclick="launchJoineePhone('${escapeHtml(j.id)}')">Open Joinee App</button>
                <button type="button" onclick="copyCandidateCredentials('${escapeHtml(j.id)}')">Copy Credentials</button>
                <button type="button" onclick="resetAndResendCandidatePasscode('${escapeHtml(j.id)}')">Reset &amp; Resend Email</button>
                <button type="button" onclick="openEditCandidateModal('${escapeHtml(j.id)}')">Edit candidate</button>
                ${!ev.isCleared ? `<button type="button" onclick="sendSingleNudge('${escapeHtml(j.id)}')">Send nudge</button>` : ''}
              </div>
            </details>
          </div>
        </td>
      </tr>
    `;
  }).join('') : '<tr><td colspan="5" class="tracker-empty-cell">No candidates match these filters.</td></tr>';
}
