let complaintsDepartmentFilter = 'all';
let complaintsStatusFilter = 'active'; // 'active' | 'dept' | 'resolved'

function setComplaintsDepartmentFilter(department) {
  complaintsDepartmentFilter = department;
  renderTeamsContent();
}

function setComplaintsStatusFilter(statusFilter) {
  if (statusFilter === 'dept' || statusFilter === 'resolved') {
    complaintsStatusFilter = statusFilter;
  } else {
    complaintsStatusFilter = 'active';
  }
  renderTeamsContent();
}

function renderComplaintRepliesThread(item) {
  const replies = Array.isArray(item && item.replies) ? item.replies : [];
  if (!replies.length) return '';
  return `
    <div class="complaint-replies-thread">
      ${replies.map(r => `
        <div class="complaint-reply-entry ${r.role === 'candidate' ? 'reply-candidate' : 'reply-hr'}">
          <div class="complaint-reply-meta">
            <strong>${escapeHtml(r.author || 'HR / Ops')}</strong>
            <span>${escapeHtml(r.timestamp ? new Date(r.timestamp).toLocaleString() : '')}</span>
          </div>
          <div class="complaint-reply-msg">${escapeHtml(r.message || '')}</div>
        </div>
      `).join('')}
    </div>
  `;
}

function getTicketStatusLabel(item) {
  if (!item) return 'Open';
  if (TNGLComplaintsService.isClosedStatus(item.status)) return 'Solved / Approved';
  if (item.departmentStatus === 'Pending Dept Action' && (item.assignedDepartment || item.department)) {
    return `Forwarded to ${item.assignedDepartment || item.department}`;
  }
  return item.status || 'Open';
}

function renderComplaints(area) {
  const allComplaints = TNGLComplaintsRepository.getAll();
  const isClosed = s => TNGLComplaintsService.isClosedStatus(s);
  const openCount = allComplaints.filter(item => !isClosed(item.status)).length;
  const deptCount = allComplaints.filter(item => !isClosed(item.status) && item.departmentStatus === 'Pending Dept Action').length;
  const closedCount = allComplaints.filter(item => isClosed(item.status)).length;
  const count = document.getElementById('complaintCountPill');
  if (count) count.textContent = openCount;

  const byDept = complaintsDepartmentFilter === 'all'
    ? allComplaints
    : allComplaints.filter(item =>
      item.department === complaintsDepartmentFilter ||
      item.assignedDepartment === complaintsDepartmentFilter
    );

  const byStatus = byDept.filter(item => {
    if (complaintsStatusFilter === 'resolved') return isClosed(item.status);
    if (complaintsStatusFilter === 'dept') return !isClosed(item.status) && item.departmentStatus === 'Pending Dept Action';
    return !isClosed(item.status);
  });
  const filteredComplaints = TNGLComplaintsService.sortQueue(byStatus);
  const clusters = TNGLComplaintsService.getOpenClusterCounts(allComplaints);

  area.innerHTML = `
    <div class="complaints-toolbar">
      <div>
        <div class="complaints-title">Site operations &amp; HR tickets</div>
        <div class="complaints-subtitle">${openCount} active · ${deptCount} pending dept · ${closedCount} resolved</div>
      </div>
      <div class="complaints-toolbar-actions">
        <div class="filter-pills" role="tablist" aria-label="Filter complaints by queue">
          <button type="button" class="filter-pill ${complaintsStatusFilter === 'active' ? 'active' : ''}" onclick="setComplaintsStatusFilter('active')">Active (${openCount})</button>
          <button type="button" class="filter-pill ${complaintsStatusFilter === 'dept' ? 'active' : ''}" onclick="setComplaintsStatusFilter('dept')">Dept Queue (${deptCount})</button>
          <button type="button" class="filter-pill ${complaintsStatusFilter === 'resolved' ? 'active' : ''}" onclick="setComplaintsStatusFilter('resolved')">Resolved (${closedCount})</button>
        </div>
        <label class="teams-owner-control" for="complaintDepartmentFilter">
          <span>Department</span>
          <select id="complaintDepartmentFilter" class="field-select" aria-label="Filter complaints by department" onchange="setComplaintsDepartmentFilter(this.value)">
            <option value="all" ${complaintsDepartmentFilter === 'all' ? 'selected' : ''}>All departments</option>
            ${TNGLComplaintsService.departments.map(department => `<option value="${escapeHtml(department)}" ${complaintsDepartmentFilter === department ? 'selected' : ''}>${escapeHtml(department)}</option>`).join('')}
          </select>
        </label>
        <button class="teams-btn-primary" onclick="openComplaintFormForActiveCandidate()">New complaint</button>
      </div>
    </div>
    ${filteredComplaints.length ? filteredComplaints.map(item => {
      const clusterKey = TNGLComplaintsService.getClusterKey(item);
      const repeatCount = clusterKey ? clusters[clusterKey] || 0 : 0;
      const candidate = joinees.find(joinee => joinee.token === item.candidateToken);
      const candidateLabel = candidate ? `${candidate.name} (${candidate.empId || candidate.token})` : item.candidateToken;
      const closed = isClosed(item.status);
      const statusLabel = getTicketStatusLabel(item);
      return `
        <article class="teams-post-card complaint-card ${item.escalated && !closed ? 'complaint-escalated' : ''}">
          <div class="teams-post-head">
            <div class="complaint-badges">
              <span class="badge badge-teams">${escapeHtml(item.id)}</span>
              <span class="badge badge-blue">${escapeHtml(item.category || item.department)}</span>
              <span class="badge ${item.priority === 'fast-track' ? 'badge-crimson' : 'badge-amber'}">${item.priority === 'fast-track' ? 'Fast-track' : 'Standard'}</span>
              <span class="badge ${closed ? 'badge-emerald' : 'badge-teams'}">${escapeHtml(statusLabel)}</span>
              ${item.escalated ? '<span class="badge badge-crimson">Escalated</span>' : ''}
              ${repeatCount >= 2 ? `<span class="badge badge-crimson">Repeat · ${repeatCount} open</span>` : ''}
            </div>
            <span class="complaint-time">${escapeHtml(new Date(item.createdAt).toLocaleString())}</span>
          </div>
          <div class="complaint-meta">${escapeHtml(candidateLabel)}${item.assignedDepartment ? ` · Dept: ${escapeHtml(item.assignedDepartment)}` : ''}</div>
          <div class="complaint-details">${escapeHtml(item.details)}</div>
          ${renderComplaintRepliesThread(item)}
          <div class="complaint-reply-composer">
            <input id="complaintReplyInput-${escapeHtml(item.id)}" class="field-input" type="text" maxlength="1000" placeholder="Reply directly to candidate..." aria-label="Reply to complaint ${escapeHtml(item.id)}" />
            <button type="button" class="teams-btn-primary" onclick="replySiteComplaint('${escapeHtml(item.id)}')">Send Reply</button>
          </div>
          ${!closed ? `
            <div class="complaint-controls">
              <select id="complaintForwardDept-${escapeHtml(item.id)}" class="field-select" aria-label="Forward to department">
                ${TNGLComplaintsService.departments.map(department => `<option value="${escapeHtml(department)}" ${department === (item.assignedDepartment || item.department) ? 'selected' : ''}>${escapeHtml(department)}</option>`).join('')}
              </select>
              <input id="complaintForwardNote-${escapeHtml(item.id)}" class="field-input" type="text" maxlength="500" placeholder="Forwarding note (optional)" aria-label="Forwarding note" />
              <input id="complaintOperator-${escapeHtml(item.id)}" class="field-input" type="text" maxlength="80" placeholder="Reviewer name" aria-label="Reviewer name" />
              <button type="button" class="teams-btn-secondary" onclick="forwardSiteComplaint('${escapeHtml(item.id)}')">Forward to Dept</button>
              ${!item.escalated ? `<button type="button" class="teams-btn-secondary doc-flag-btn" onclick="escalateSiteComplaint('${escapeHtml(item.id)}')">Escalate</button>` : ''}
            </div>
            <div class="complaint-approval-gate">
              <input id="complaintResolutionNote-${escapeHtml(item.id)}" class="field-input" type="text" maxlength="500" placeholder="Mandatory resolution note to approve & close..." aria-label="Resolution note" />
              <button type="button" class="teams-btn-primary" onclick="approveSiteComplaint('${escapeHtml(item.id)}')">Approve (Issue Solved)</button>
            </div>
          ` : `
            <div class="complaint-closed-actions">
              <span class="complaint-approved-meta">${item.approvedBy ? `Approved by ${escapeHtml(item.approvedBy)}` : 'Closed'}${item.approvedAt ? ` · ${escapeHtml(new Date(item.approvedAt).toLocaleString())}` : ''}</span>
              <button type="button" class="teams-btn-secondary doc-flag-btn" onclick="deleteSiteComplaint('${escapeHtml(item.id)}')">Delete</button>
            </div>
          `}
          <details class="complaint-audit">
            <summary>Audit trail · ${(Array.isArray(item.auditLog) ? item.auditLog : []).length} events</summary>
            ${(Array.isArray(item.auditLog) ? item.auditLog : []).map(entry => `
              <div class="complaint-audit-entry">
                <strong>${escapeHtml(entry.type || 'update')}</strong> · ${escapeHtml(entry.status || '')}
                ${entry.toDepartment ? ` · → ${escapeHtml(entry.toDepartment)}` : ''}
                ${entry.reason ? ` · ${escapeHtml(entry.reason)}` : ''}
                · ${escapeHtml(entry.operatorLabel || 'HR / Ops')}
                · ${escapeHtml(entry.timestamp ? new Date(entry.timestamp).toLocaleString() : '')}
              </div>
            `).join('')}
          </details>
        </article>
      `;
    }).join('') : `<div class="empty-state">${allComplaints.length ? `No tickets in ${complaintsStatusFilter === 'dept' ? 'Dept Queue' : complaintsStatusFilter} match this filter.` : 'No site operations tickets yet.'}</div>`}
  `;
}
