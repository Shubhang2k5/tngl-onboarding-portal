(function (global) {
  'use strict';

  function render(j) {
    const readiness = global.TNGLClearanceReadiness.getReadiness(j);
    const existing = j.operations && j.operations.departmentReadiness || {};
    const summaryClass = readiness.status.toLowerCase();
    return `
      <section class="clearance-readiness">
        <div class="clearance-readiness-head">
          <div>
            <div class="operations-section-title">Day-1 Readiness</div>
            <div class="operations-section-sub">Target sign-off: ${global.escapeHtml(global.TNGLClearanceReadiness.formatDate(readiness.deadline))}</div>
          </div>
          <span class="readiness-pill ${summaryClass}">${global.escapeHtml(readiness.status)}</span>
        </div>
        <label class="field-group readiness-operator">
          <span class="field-label">Operator label (not verified)</span>
          <input id="readinessOperator-${global.escapeHtml(j.id)}" class="field-input" type="text" maxlength="80" placeholder="Name or team label" />
        </label>
        <div class="clearance-signoff-list">
          ${readiness.statuses.map(item => {
            const record = existing[item.department] || {};
            const status = !item.required
              ? 'not_required'
              : ['ready', 'blocked'].includes(record.status) ? record.status : 'pending';
            return `<div class="clearance-signoff-row">
              <div><strong>${global.escapeHtml(item.department)}</strong><small>${!item.required ? 'Not requested' : record.updatedAt ? `Updated ${global.escapeHtml(new Date(record.updatedAt).toLocaleString())} · ${global.escapeHtml(record.operatorLabel || 'Unverified operator')}` : 'No sign-off yet'}</small></div>
              <select id="readinessStatus-${global.escapeHtml(j.id)}-${global.escapeHtml(item.department)}" class="field-select" aria-label="${global.escapeHtml(item.department)} readiness" ${!item.required ? 'disabled' : ''}>
                ${!item.required ? '<option value="not_required" selected>Not needed</option>' : ''}
                <option value="pending" ${status === 'pending' ? 'selected' : ''}>Pending</option>
                <option value="ready" ${status === 'ready' ? 'selected' : ''}>Ready</option>
                <option value="blocked" ${status === 'blocked' ? 'selected' : ''}>Blocked</option>
              </select>
              ${item.required ? `<button type="button" class="teams-btn-secondary" onclick="saveDepartmentReadiness('${global.escapeHtml(j.id)}','${global.escapeHtml(item.department)}')">Save</button>` : '<span class="readiness-not-required">Not needed</span>'}
            </div>`;
          }).join('')}
        </div>
        <div class="field-help">Green: all four ready. Amber: pending before DOJ-1. Red: any block or pending sign-off on/after DOJ-1.</div>
      </section>
    `;
  }

  async function save(joineeId, department) {
    const joinee = joinees.find(item => item.id === joineeId);
    if (!joinee) {
      global.showToast('Candidate profile was not found.');
      return;
    }
    const status = document.getElementById(`readinessStatus-${joineeId}-${department}`).value;
    const operatorLabel = document.getElementById(`readinessOperator-${joineeId}`).value.trim();
    if (!operatorLabel) {
      global.showToast('Enter an operator label; it is stored as unverified.');
      return;
    }
    if (!['pending', 'ready', 'blocked'].includes(status)) {
      global.showToast('Choose a valid department readiness status.');
      return;
    }

    joinee.operations = joinee.operations || {};
    joinee.operations.departmentReadiness = joinee.operations.departmentReadiness || {};
    joinee.operations.departmentReadiness[department] = {
      status,
      updatedAt: new Date().toISOString(),
      operatorLabel,
      operatorVerified: false
    };
    const syncResult = await global.syncJoineeToSheet(joinee, false);
    global.renderAll();
    global.openCandidateDetailsModal(joineeId);
    global.showToast(`${department} sign-off saved; Sheet sync ${syncResult.status}`);
  }

  global.TNGLClearanceController = Object.freeze({ render, save });
  global.saveDepartmentReadiness = save;
})(window);
