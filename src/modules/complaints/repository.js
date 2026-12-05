(function (global) {
  'use strict';

  const storageKey = global.TNGLConfig.storageKeys.complaints;
  let complaints = global.TNGLStorage.readArray(storageKey) || [];

  function validateComplaint(item) {
    return item && typeof item === 'object' && !Array.isArray(item) &&
      typeof item.id === 'string' && typeof item.candidateToken === 'string' &&
      global.TNGLComplaintsService.departments.includes(item.department) &&
      global.TNGLComplaintsService.statuses.includes(item.status) &&
      typeof item.details === 'string' &&
      (!item.auditLog || Array.isArray(item.auditLog)) &&
      (!item.replies || Array.isArray(item.replies));
  }

  if (complaints.some(item => !validateComplaint(item))) {
    throw new Error('Stored complaint data has invalid fields and was not loaded.');
  }

  function persist() {
    global.TNGLStorage.setJson(storageKey, complaints);
  }

  function getAll() {
    return complaints.slice().sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );
  }

  function saveLocal(complaint) {
    const index = complaints.findIndex(item => String(item.id) === String(complaint.id));
    if (index === -1) complaints.unshift(complaint);
    else complaints[index] = complaint;
    persist();
  }

  function applyRemote(remote) {
    if (!Array.isArray(remote)) return false;
    const localById = new Map(complaints.map(item => [String(item.id), item]));
    const remoteIds = new Set();
    if (remote.some(item => !validateComplaint(item))) {
      throw new Error('Apps Script returned invalid complaint fields.');
    }
    const merged = remote.map(item => {
      const id = String(item.id);
      remoteIds.add(id);
      const local = localById.get(id);
      if (!local) return item;
      const remoteTime = Date.parse(item.updatedAt || item.createdAt || '');
      const localTime = Date.parse(local.updatedAt || local.createdAt || '');
      return Number.isFinite(localTime) && (!Number.isFinite(remoteTime) || localTime > remoteTime)
        ? local
        : item;
    });
    complaints.forEach(item => {
      if (!remoteIds.has(String(item.id))) merged.push(item);
    });
    const changed = JSON.stringify(merged) !== JSON.stringify(complaints);
    complaints = merged;
    persist();
    return changed;
  }

  async function send(payload) {
    if (typeof global.postToGoogleSheet !== 'function') {
      throw new Error('Apps Script transport is not available.');
    }
    return global.postToGoogleSheet(payload);
  }

  async function create(values) {
    const complaint = global.TNGLComplaintsService.create(values);
    saveLocal(complaint);
    const result = await send({ action: 'createComplaint', complaint });
    return { complaint, result };
  }

  async function transfer(id, department, reason, operatorLabel) {
    const complaint = complaints.find(item => String(item.id) === String(id));
    if (!complaint) throw new Error('Complaint was not found.');
    const updated = global.TNGLComplaintsService.transfer(
      complaint, department, reason, operatorLabel
    );
    saveLocal(updated);
    const result = await send({
      action: 'transferComplaint',
      id: updated.id,
      department,
      reason,
      operatorLabel,
      updatedAt: updated.updatedAt
    });
    return { complaint: updated, result };
  }

  async function updateStatus(id, status, operatorLabel) {
    const complaint = complaints.find(item => String(item.id) === String(id));
    if (!complaint) throw new Error('Complaint was not found.');
    const updated = global.TNGLComplaintsService.updateStatus(complaint, status, operatorLabel);
    saveLocal(updated);
    const result = await send({
      action: 'updateComplaintStatus',
      id: updated.id,
      status,
      operatorLabel,
      updatedAt: updated.updatedAt
    });
    return { complaint: updated, result };
  }

  async function reply(id, message, author, role) {
    const complaint = complaints.find(item => String(item.id) === String(id));
    if (!complaint) throw new Error('Complaint was not found.');
    const updated = global.TNGLComplaintsService.addReply(complaint, message, author, role);
    saveLocal(updated);
    const result = await send({
      action: 'replyComplaint',
      id: updated.id,
      message,
      author: updated.lastReplyBy,
      role: role || 'hr',
      updatedAt: updated.updatedAt
    });
    return { complaint: updated, result };
  }

  async function escalate(id, note, operatorLabel) {
    const complaint = complaints.find(item => String(item.id) === String(id));
    if (!complaint) throw new Error('Complaint was not found.');
    const updated = global.TNGLComplaintsService.escalate(complaint, note, operatorLabel);
    saveLocal(updated);
    const result = await send({
      action: 'escalateComplaint',
      id: updated.id,
      note: updated.escalationNote,
      operatorLabel: operatorLabel || 'HR / Ops',
      updatedAt: updated.updatedAt
    });
    return { complaint: updated, result };
  }

  async function forward(id, department, note, operatorLabel) {
    const complaint = complaints.find(item => String(item.id) === String(id));
    if (!complaint) throw new Error('Complaint was not found.');
    const updated = global.TNGLComplaintsService.forwardToDepartment(
      complaint, department, note, operatorLabel
    );
    saveLocal(updated);
    const result = await send({
      action: 'forwardComplaint',
      id: updated.id,
      assignedDepartment: updated.assignedDepartment,
      department: updated.department,
      note,
      operatorLabel: operatorLabel || 'Site HR',
      forwardedAt: updated.forwardedAt
    });
    return { complaint: updated, result };
  }

  async function approve(id, resolutionNote, approvedBy) {
    const complaint = complaints.find(item => String(item.id) === String(id));
    if (!complaint) throw new Error('Complaint was not found.');
    const updated = global.TNGLComplaintsService.approveDepartmentResolution(
      complaint, resolutionNote, approvedBy
    );
    saveLocal(updated);
    const result = await send({
      action: 'approveComplaint',
      id: updated.id,
      resolutionNote,
      approvedBy: updated.approvedBy,
      approvedAt: updated.approvedAt
    });
    return { complaint: updated, result };
  }

  async function remove(id) {
    const complaint = complaints.find(item => String(item.id) === String(id));
    if (!complaint) throw new Error('Complaint was not found.');
    if (!global.TNGLComplaintsService.isClosedStatus(complaint.status)) {
      throw new Error('Only Approved or Resolved complaints can be deleted.');
    }
    complaints = complaints.filter(item => String(item.id) !== String(id));
    persist();
    const result = await send({
      action: 'deleteComplaint',
      id: String(id)
    });
    return { deletedId: String(id), result };
  }

  global.TNGLComplaintsRepository = Object.freeze({
    getAll,
    applyRemote,
    create,
    transfer,
    updateStatus,
    forward,
    approve,
    reply,
    escalate,
    remove
  });
})(window);
