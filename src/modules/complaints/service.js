(function (global) {
  'use strict';

  const departments = global.TNGLConfig.policy.complaintDepartments;
  const statuses = ['Open', 'Forwarded', 'Transferred', 'In Progress', 'Approved', 'Resolved'];

  function isClosedStatus(status) {
    return status === 'Resolved' || status === 'Approved';
  }

  function normalizeKey(value) {
    return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function fastTrackFor(department, details, date) {
    const current = date || new Date();
    const hour = current.getHours();
    const nightShift = hour >= 22 || hour < 6;
    const safetyIssue = department === 'Security' ||
      /\b(safety|unsafe|injury|threat|emergency)\b/i.test(details);
    return nightShift || safetyIssue;
  }

  function defaultTeamForCategory(category) {
    const map = {
      'Township Facility': 'Township Maintenance',
      'Shuttle Timing': 'Transport/Fleet',
      'Gate Pass & Security': 'Security',
      'Safety / OHC & PPE': 'Security',
      'HR & Onboarding Docs': 'HR',
      'IT & Access': 'HR'
    };
    return map[String(category || '').trim()] || 'HR';
  }

  function create(values) {
    const category = String(values.category || '').trim();
    const department = String(values.department || '').trim() || defaultTeamForCategory(category);
    const details = String(values.details || '').trim();
    const candidateToken = String(values.candidateToken || '').trim();
    if (!departments.includes(department)) throw new Error('Choose a valid complaint department.');
    if (!candidateToken) throw new Error('Choose a candidate before submitting the complaint.');
    if (!details || details.length > 2000) throw new Error('Complaint details must be between 1 and 2000 characters.');

    const now = new Date();
    const route = String(values.route || '').trim().slice(0, 120);
    const block = String(values.block || '').trim().slice(0, 120);
    const complaint = {
      id: values.id || `TNGL-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      candidateToken,
      category: category || department,
      department,
      route,
      block,
      details,
      priority: fastTrackFor(department, details, now) ? 'fast-track' : 'standard',
      status: statuses[0],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      replies: [],
      lastReplyAt: '',
      lastReplyBy: '',
      escalated: false,
      escalatedAt: '',
      escalationNote: '',
      assignedDepartment: '',
      forwardedAt: '',
      departmentStatus: 'Pending HR Review',
      approvedBy: '',
      approvedAt: '',
      resolvedAt: '',
      auditLog: [{
        timestamp: now.toISOString(),
        type: 'created',
        department,
        status: statuses[0],
        operatorLabel: 'Candidate intake',
        operatorVerified: false
      }]
    };
    return complaint;
  }

  function transfer(complaint, targetDepartment, reason, operatorLabel) {
    const target = String(targetDepartment || '');
    const transferReason = String(reason || '').trim();
    const actor = String(operatorLabel || '').trim();
    if (!departments.includes(target)) throw new Error('Choose a valid destination department.');
    if (target === complaint.department) throw new Error('Choose a different destination department.');
    if (complaint.status === 'Resolved') throw new Error('Resolved complaints cannot be transferred.');
    if (!transferReason || transferReason.length > 500) throw new Error('Transfer reason must be between 1 and 500 characters.');
    if (!actor || actor.length > 80) throw new Error('Enter an operator label (up to 80 characters).');

    const now = new Date().toISOString();
    const transferred = {
      ...complaint,
      department: target,
      status: 'Transferred',
      updatedAt: now,
      auditLog: [
        ...(Array.isArray(complaint.auditLog) ? complaint.auditLog : []),
        {
          timestamp: now,
          type: 'transfer',
          fromDepartment: complaint.department,
          toDepartment: target,
          reason: transferReason,
          status: 'Transferred',
          operatorLabel: actor,
          operatorVerified: false
        }
      ]
    };
    return transferred;
  }

  function updateStatus(complaint, status, operatorLabel) {
    const actor = String(operatorLabel || '').trim() || 'HR / Ops';
    if (!statuses.includes(status)) throw new Error('Choose a valid complaint status.');
    if (actor.length > 80) throw new Error('Enter an operator label (up to 80 characters).');
    if (isClosedStatus(complaint.status)) {
      throw new Error('Closed complaints cannot change status.');
    }

    const now = new Date().toISOString();
    const closed = isClosedStatus(status);
    return {
      ...complaint,
      status,
      updatedAt: now,
      departmentStatus: closed ? 'Approved / Solved' : (complaint.departmentStatus || 'Pending HR Review'),
      approvedBy: closed ? actor : (complaint.approvedBy || ''),
      approvedAt: closed ? now : (complaint.approvedAt || ''),
      resolvedAt: closed ? now : (complaint.resolvedAt || ''),
      auditLog: [
        ...(Array.isArray(complaint.auditLog) ? complaint.auditLog : []),
        {
          timestamp: now,
          type: 'status',
          status,
          operatorLabel: actor,
          operatorVerified: false
        }
      ]
    };
  }

  function addReply(complaint, message, author, role) {
    const text = String(message || '').trim();
    const actor = String(author || '').trim() || 'HR / Ops';
    const actorRole = String(role || '').trim() || 'hr';
    if (!text || text.length > 1000) {
      throw new Error('Reply message must be between 1 and 1000 characters.');
    }
    const now = new Date().toISOString();
    const reply = {
      id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      author: actor,
      role: actorRole,
      message: text,
      timestamp: now
    };
    return {
      ...complaint,
      replies: [...(Array.isArray(complaint.replies) ? complaint.replies : []), reply],
      lastReplyAt: now,
      lastReplyBy: actor,
      updatedAt: now,
      auditLog: [
        ...(Array.isArray(complaint.auditLog) ? complaint.auditLog : []),
        {
          timestamp: now,
          type: 'reply',
          status: complaint.status,
          reason: text,
          operatorLabel: actor,
          operatorVerified: false
        }
      ]
    };
  }

  function escalate(complaint, note, operatorLabel) {
    if (isClosedStatus(complaint.status)) {
      throw new Error('Closed complaints cannot be escalated.');
    }
    const actor = String(operatorLabel || '').trim() || 'HR / Ops';
    const escalationNote = String(note || '').trim().slice(0, 500);
    const now = new Date().toISOString();
    return {
      ...complaint,
      escalated: true,
      escalatedAt: now,
      escalationNote,
      updatedAt: now,
      auditLog: [
        ...(Array.isArray(complaint.auditLog) ? complaint.auditLog : []),
        {
          timestamp: now,
          type: 'escalate',
          status: complaint.status,
          reason: escalationNote || 'Escalated for priority resolution',
          operatorLabel: actor,
          operatorVerified: false
        }
      ]
    };
  }

  function forwardToDepartment(complaint, targetDepartment, note, operatorLabel) {
    if (isClosedStatus(complaint.status)) {
      throw new Error('Closed complaints cannot be forwarded.');
    }
    const target = String(targetDepartment || '').trim();
    if (!departments.includes(target)) throw new Error('Choose a valid destination department.');
    const actor = String(operatorLabel || '').trim() || 'Site HR';
    const routingNote = String(note || '').trim().slice(0, 500);
    const now = new Date().toISOString();
    return {
      ...complaint,
      assignedDepartment: target,
      department: target,
      forwardedAt: now,
      departmentStatus: 'Pending Dept Action',
      status: 'Forwarded',
      updatedAt: now,
      auditLog: [
        ...(Array.isArray(complaint.auditLog) ? complaint.auditLog : []),
        {
          timestamp: now,
          type: 'forward',
          fromDepartment: complaint.department,
          toDepartment: target,
          reason: routingNote || 'Forwarded to concerned department',
          status: 'Forwarded',
          operatorLabel: actor,
          operatorVerified: false
        }
      ]
    };
  }

  function approveDepartmentResolution(complaint, resolutionNote, approvedBy) {
    if (isClosedStatus(complaint.status)) {
      throw new Error('This ticket is already closed.');
    }
    const note = String(resolutionNote || '').trim();
    if (!note || note.length > 500) {
      throw new Error('Enter a resolution note before approving (1–500 characters).');
    }
    const approver = String(approvedBy || '').trim() || 'Department Lead';
    const now = new Date().toISOString();
    return {
      ...complaint,
      departmentStatus: 'Approved / Solved',
      status: 'Approved',
      approvedBy: approver,
      approvedAt: now,
      resolvedAt: now,
      updatedAt: now,
      auditLog: [
        ...(Array.isArray(complaint.auditLog) ? complaint.auditLog : []),
        {
          timestamp: now,
          type: 'approve',
          status: 'Approved',
          reason: note,
          operatorLabel: approver,
          operatorVerified: false
        }
      ]
    };
  }

  function sortQueue(complaints) {
    return (Array.isArray(complaints) ? complaints : []).slice().sort((a, b) => {
      const aEsc = a && a.escalated && !isClosedStatus(a.status) ? 1 : 0;
      const bEsc = b && b.escalated && !isClosedStatus(b.status) ? 1 : 0;
      if (aEsc !== bEsc) return bEsc - aEsc;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
  }

  function getClusterKey(complaint) {
    if (!complaint.route || !complaint.block) return '';
    return [
      normalizeKey(complaint.route),
      normalizeKey(complaint.block),
      normalizeKey(complaint.department)
    ].join('|');
  }

  function getOpenClusterCounts(complaints) {
    return complaints.reduce((counts, complaint) => {
      if (isClosedStatus(complaint.status)) return counts;
      const key = getClusterKey(complaint);
      if (key) counts[key] = (counts[key] || 0) + 1;
      return counts;
    }, {});
  }

  async function postAppsScript(payload) {
    const url = String(
      global.googleSheetUrl ||
      (global.SITE_DATA && global.SITE_DATA.APPS_SCRIPT_URL) ||
      (global.TNGLConfig && global.TNGLConfig.endpoints && global.TNGLConfig.endpoints.appsScript) ||
      ''
    ).trim();
    if (!url || /YOUR_SCRIPT_ID|PLACEHOLDER|EXAMPLE/i.test(url)) {
      if (typeof global.showToast === 'function') {
        global.showToast('APPS_SCRIPT_URL is not configured in site-data.js');
      }
      return { status: 'unconfigured', data: null };
    }
    const response = await fetch(url, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    return {
      status: !response.ok || (data && data.ok === false) ? 'failed' : (data && data.ok === true ? 'confirmed' : 'unconfirmed'),
      data
    };
  }

  global.TNGLComplaintsService = Object.freeze({
    departments,
    statuses,
    isClosedStatus,
    defaultTeamForCategory,
    postAppsScript,
    create,
    transfer,
    updateStatus,
    forwardToDepartment,
    approveDepartmentResolution,
    addReply,
    escalate,
    sortQueue,
    getClusterKey,
    getOpenClusterCounts
  });
})(window);
