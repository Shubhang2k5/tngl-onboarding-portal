(function (global) {
  'use strict';

  function openForm(candidateId) {
    const select = document.getElementById('complaintCandidate');
    const selected = candidateId
      ? joinees.find(item => item.id === candidateId)
      : global.getActiveJoinee();
    select.innerHTML = joinees.map(joinee =>
      `<option value="${global.escapeHtml(joinee.token)}" ${selected && selected.token === joinee.token ? 'selected' : ''}>${global.escapeHtml(joinee.name)} · ${global.escapeHtml(joinee.token)}</option>`
    ).join('');
    select.disabled = new URLSearchParams(global.location.search).has('token');
    document.getElementById('complaintRoute').value = '';
    document.getElementById('complaintBlock').value = '';
    document.getElementById('complaintDetails').value = '';
    global.openOverlay('complaintCreateOverlay');
  }

  async function submit(event) {
    event.preventDefault();
    const values = {
      candidateToken: document.getElementById('complaintCandidate').value,
      department: document.getElementById('complaintDepartment').value,
      route: document.getElementById('complaintRoute').value,
      block: document.getElementById('complaintBlock').value,
      details: document.getElementById('complaintDetails').value
    };
    try {
      const { result } = await global.TNGLComplaintsRepository.create(values);
      global.closeOverlay('complaintCreateOverlay');
      event.target.reset();
      global.renderTeamsContent();
      global.showToast(result.status === 'confirmed'
        ? 'Complaint recorded; Apps Script confirmed the request'
        : `Complaint saved locally; sync ${result.status}`);
    } catch (error) {
      global.showToast(error instanceof Error ? error.message : String(error), { target: 'hr' });
    }
  }

  async function transfer(id) {
    const department = document.getElementById(`complaintTransferDepartment-${id}`).value;
    const reason = document.getElementById(`complaintTransferReason-${id}`).value;
    const operatorLabel = document.getElementById(`complaintOperator-${id}`).value;
    try {
      const { result } = await global.TNGLComplaintsRepository.transfer(
        id, department, reason, operatorLabel
      );
      global.renderTeamsContent();
      global.showToast(result.status === 'confirmed'
        ? 'Complaint transfer confirmed by Apps Script'
        : `Transfer saved locally; sync ${result.status}`);
    } catch (error) {
      global.showToast(error instanceof Error ? error.message : String(error), { target: 'hr' });
    }
  }

  async function advance(id, status) {
    const opInput = document.getElementById(`complaintOperator-${id}`);
    const operatorLabel = (opInput && opInput.value.trim()) || 'HR / Ops';
    try {
      const { result } = await global.TNGLComplaintsRepository.updateStatus(
        id, status, operatorLabel
      );
      global.renderTeamsContent();
      global.showToast(result.status === 'confirmed'
        ? `Complaint ${status.toLowerCase()}`
        : `Status saved locally; sync ${result.status}`);
    } catch (error) {
      global.showToast(error instanceof Error ? error.message : String(error), { target: 'hr' });
    }
  }

  async function forward(id) {
    const deptEl = document.getElementById(`complaintForwardDept-${id}`);
    const noteEl = document.getElementById(`complaintForwardNote-${id}`);
    const opEl = document.getElementById(`complaintOperator-${id}`);
    const department = deptEl ? deptEl.value : 'HR';
    const note = noteEl ? noteEl.value.trim() : '';
    const operatorLabel = (opEl && opEl.value.trim()) || 'Site HR';
    try {
      const { result } = await global.TNGLComplaintsRepository.forward(
        id, department, note, operatorLabel
      );
      global.renderTeamsContent();
      if (typeof global.renderMyReportedIssues === 'function') global.renderMyReportedIssues();
      global.showToast(result.status === 'confirmed'
        ? `Forwarded to ${department}`
        : `Forwarded locally; sync ${result.status}`);
    } catch (error) {
      global.showToast(error instanceof Error ? error.message : String(error), { target: 'hr' });
    }
  }

  async function approve(id) {
    const noteEl = document.getElementById(`complaintResolutionNote-${id}`);
    const opEl = document.getElementById(`complaintOperator-${id}`);
    const resolutionNote = noteEl ? noteEl.value.trim() : '';
    const approvedBy = (opEl && opEl.value.trim()) || 'Dept / HR Approver';
    if (!resolutionNote) {
      global.showToast('Enter a resolution note before approving.', { target: 'hr' });
      if (noteEl) noteEl.focus();
      return;
    }
    try {
      const { result } = await global.TNGLComplaintsRepository.approve(
        id, resolutionNote, approvedBy
      );
      global.renderTeamsContent();
      if (typeof global.renderMyReportedIssues === 'function') global.renderMyReportedIssues();
      global.showToast(result.status === 'confirmed'
        ? 'Ticket approved & moved to Resolved'
        : `Approved locally; sync ${result.status}`);
    } catch (error) {
      global.showToast(error instanceof Error ? error.message : String(error), { target: 'hr' });
    }
  }

  async function reply(id) {
    const input = document.getElementById(`complaintReplyInput-${id}`);
    const message = input ? input.value.trim() : '';
    const opInput = document.getElementById(`complaintOperator-${id}`);
    const author = (opInput && opInput.value.trim()) || 'HR / Site Ops';
    if (!message) {
      global.showToast('Enter a reply message before sending.', { target: 'hr' });
      return;
    }
    try {
      const { complaint, result } = await global.TNGLComplaintsRepository.reply(id, message, author, 'hr');
      if (input) input.value = '';
      if (complaint && typeof global.pushJoineeNotification === 'function') {
        const targetJoinee = joinees.find(j => j.token === complaint.candidateToken);
        if (targetJoinee) {
          global.pushJoineeNotification(
            targetJoinee.id,
            `Reply on ${complaint.id}`,
            `${author}: ${message}`,
            false
          );
        }
      }
      global.renderTeamsContent();
      if (typeof global.renderMyReportedIssues === 'function') global.renderMyReportedIssues();
      if (typeof global.renderMobileApp === 'function') global.renderMobileApp();
      global.showToast(result.status === 'confirmed'
        ? 'Reply sent to candidate'
        : `Reply saved locally; sync ${result.status}`);
    } catch (error) {
      global.showToast(error instanceof Error ? error.message : String(error), { target: 'hr' });
    }
  }

  async function escalate(id) {
    const opInput = document.getElementById(`complaintOperator-${id}`);
    const operatorLabel = (opInput && opInput.value.trim()) || 'HR / Ops';
    try {
      const { result } = await global.TNGLComplaintsRepository.escalate(
        id,
        'Escalated from HR / Ops queue',
        operatorLabel
      );
      global.renderTeamsContent();
      global.showToast(result.status === 'confirmed'
        ? 'Ticket escalated'
        : `Escalation saved locally; sync ${result.status}`);
    } catch (error) {
      global.showToast(error instanceof Error ? error.message : String(error), { target: 'hr' });
    }
  }

  async function remove(id) {
    if (typeof global.confirm === 'function' && !global.confirm('Delete this closed complaint record?')) {
      return;
    }
    try {
      const { result } = await global.TNGLComplaintsRepository.remove(id);
      global.renderTeamsContent();
      global.showToast(result.status === 'confirmed'
        ? 'Complaint deleted from sheet'
        : `Complaint deleted locally; sync ${result.status}`);
    } catch (error) {
      global.showToast(error instanceof Error ? error.message : String(error), { target: 'hr' });
    }
  }

  global.openComplaintFormForActiveCandidate = function () {
    openForm();
  };
  global.openComplaintFormForCandidate = openForm;
  global.submitSiteComplaint = submit;
  global.transferSiteComplaint = transfer;
  global.forwardSiteComplaint = forward;
  global.approveSiteComplaint = approve;
  global.advanceSiteComplaint = advance;
  global.replySiteComplaint = reply;
  global.escalateSiteComplaint = escalate;
  global.deleteSiteComplaint = remove;
})(window);
