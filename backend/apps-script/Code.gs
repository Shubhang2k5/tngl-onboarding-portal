// ==================== JSW ENERGY TNGL · UNIFIED GOOGLE APPS SCRIPT BACKEND ====================
const ROSTER_SHEET_NAME_ = 'Roster';
const COMPLAINTS_SHEET_NAME_ = 'Complaints';
const ALERTS_SHEET_NAME_ = 'Alerts';
const DOCUMENTS_SHEET_NAME_ = 'Documents';

const BROADCAST_PROP_KEY_ = 'TNGL_BROADCAST_BANNER';
const HR_PASSCODE_PROP_KEY_ = 'TNGL_HR_PASSCODE';
const PORTAL_LOGIN_URL_ = 'https://shubhang2k5.github.io/tngl-onboarding-portal/?view=joinee';

const ROSTER_HEADERS_ = [
  'Token', 'Name', 'Email', 'Role', 'DOJ',
  'Passcode', 'PasscodeStatus', 'FailedAttempts', 'LastEmailSentAt', 'EmailStatus', 'CreatedAt',
  'EmpID', 'DaysSinceDoj', 'DocsJSON', 'StepsJSON', 'Status', 'LastUpdated',
  'NotificationsJSON', 'Department', 'OperationsJSON',
  'BGV_Status', 'Resignation_Status', 'HR_Verified', 'myJSW_Issued',
  'Portal_Status', 'Candidate_ID', 'Access_Code', 'Email_Sent_At'
];

function isMyJswIssued_(record) {
  if (!record || typeof record !== 'object') return false;
  const issued = record.myJSW_Issued !== undefined ? record.myJSW_Issued : record.myJswIssued;
  const issuedOk = issued === true || String(issued || '').trim().toLowerCase() === 'true' || String(issued || '').trim().toLowerCase() === 'yes';
  return issuedOk || !!String(record.myJSW_ID || '').trim() || !!String(record.myJSW_Email || '').trim();
}

function normalizeBgvStatus_(value) {
  const clean = String(value || '').trim();
  const lower = clean.toLowerCase();
  if (lower === 'ready' || lower === 'cleared') return 'Cleared';
  return clean;
}

function normalizeResignationStatus_(value, relievingReady, buyoutApproved) {
  if (relievingReady === true || buyoutApproved === true ||
      String(relievingReady || '').trim().toLowerCase() === 'true' ||
      String(buyoutApproved || '').trim().toLowerCase() === 'true') {
    return 'Approved';
  }
  const clean = String(value || '').trim();
  const lower = clean.toLowerCase();
  if (lower === 'approved' || lower === 'ready') return 'Approved';
  return clean;
}

function normalizeHrVerified_(value) {
  if (value === true) return true;
  const lower = String(value || '').trim().toLowerCase();
  return lower === 'true' || lower === 'yes' || lower === '1';
}

function extractRawBgv_(record) {
  if (!record || typeof record !== 'object') return '';
  if (record.bgvVerified === true || record.BGV_Verified === true ||
      String(record.bgvVerified || '').trim().toLowerCase() === 'true' ||
      String(record.BGV_Verified || '').trim().toLowerCase() === 'true') {
    return 'Cleared';
  }
  const ops = record.operations && typeof record.operations === 'object' ? record.operations : {};
  const intake = record.intake && typeof record.intake === 'object' ? record.intake : {};
  const pre = record.preOnboarding && typeof record.preOnboarding === 'object' ? record.preOnboarding : {};
  return String(
    record.BGV_Status ||
    record.bgvStatus ||
    record.backgroundVerification ||
    record.bgv ||
    ops.bgvStatus ||
    ops.backgroundVerification ||
    ops.bgv ||
    intake.backgroundVerification ||
    intake.bgvStatus ||
    pre.backgroundVerification ||
    pre.bgvStatus ||
    ''
  ).trim();
}

function isCandidateComplianceCleared_(record) {
  if (!record || typeof record !== 'object') return false;
  const rawBgv = extractRawBgv_(record).toLowerCase();
  // TODO: add additional pre-onboarding gates later
  return rawBgv === 'ready' || rawBgv === 'cleared' || rawBgv === 'true' || rawBgv === 'yes';
}

const COMPLAINTS_HEADERS_ = [
  'ID', 'CandidateToken', 'Category', 'Department', 'Route', 'Block', 'Details',
  'Priority', 'Status', 'CreatedAt', 'UpdatedAt', 'AuditJSON',
  'RepliesJSON', 'LastReplyAt', 'LastReplyBy', 'Escalated', 'EscalatedAt', 'EscalationNote',
  'assignedDepartment', 'forwardedAt', 'departmentStatus', 'approvedBy', 'approvedAt', 'resolvedAt'
];

const ALERTS_HEADERS_ = [
  'ID', 'Title', 'Message', 'Severity', 'Audience', 'Status',
  'CreatedAt', 'ExpiresAt', 'ExpiredAt'
];

const DOCUMENTS_HEADERS_ = [
  'token', 'fileId', 'documentType', 'fileName', 'mimeType', 'sizeBytes',
  'fileUrl', 'status', 'remarks', 'reviewedBy', 'updatedAt', 'uploadedAt'
];

const COMPLAINTS_DEPARTMENTS_ = [
  'Township Maintenance', 'Township Estate', 'Transport/Fleet', 'Security', 'HR'
];

// ==================== HTTP ENTRYPOINTS ====================
function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const action = String(params.action || '').trim();

    if (action === 'getRoster') {
      requireHrAuth_(params.hrPasscode || params.hrKey);
      return jsonOutput_({ ok: true, joinees: readRosterRows_(true) });
    }
    if (action === 'getComplaints') {
      return jsonOutput_({ ok: true, complaints: readComplaintRows_() });
    }
    if (action === 'getAlerts') {
      return jsonOutput_({
        ok: true,
        alerts: readAlertRows_(),
        broadcast: PropertiesService.getScriptProperties().getProperty(BROADCAST_PROP_KEY_) || ''
      });
    }

    return jsonOutput_({
      ok: true,
      joinees: readRosterRows_(false),
      broadcast: PropertiesService.getScriptProperties().getProperty(BROADCAST_PROP_KEY_) || '',
      alerts: readAlertRows_(),
      complaints: readComplaintRows_()
    });
  } catch (error) {
    return jsonOutput_({ ok: false, error: errorMessage_(error) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let lockAcquired = false;
  try {
    lock.waitLock(10000);
    lockAcquired = true;

    const rawPayload = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(rawPayload);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new Error('Request body must be a JSON object.');
    }

    const result = routeAction_(payload);
    return jsonOutput_(result || { ok: true });
  } catch (error) {
    return jsonOutput_({ ok: false, error: errorMessage_(error) });
  } finally {
    if (lockAcquired) lock.releaseLock();
  }
}

function routeAction_(payload) {
  switch (payload.action) {
    // Roster & Candidate Passcode Auth
    case 'addCandidate':
      return handleAddCandidateAction_(payload);
    case 'upsert':
      return handleUpsertAction_(payload);
    case 'syncAll':
      return handleSyncAllAction_(payload);
    case 'delete':
      return handleDeleteCandidateAction_(payload);
    case 'resetCandidatePasscode':
    case 'resetPasscode':
      return handleResetPasscodeAction_(payload);
    case 'verifyCandidate':
    case 'verifyCandidatePasscode':
      return handleVerifyCandidateAction_(payload);
    case 'checkSession':
      return handleCheckSessionAction_(payload);
    case 'getCandidateCredentials':
      return handleGetCandidateCredentialsAction_(payload);
    case 'verifyHr':
      requireHrAuth_(payload.hrPasscode || payload.hrKey);
      return { ok: true };
    case 'getRoster':
      requireHrAuth_(payload.hrPasscode || payload.hrKey);
      return { ok: true, joinees: readRosterRows_(true) };
    case 'nudge':
      return handleNudgeAction_(payload);

    // Complaints Lifecycle
    case 'submitComplaint':
    case 'createComplaint':
      return handleCreateComplaintAction_(payload);
    case 'getComplaints':
      return { ok: true, complaints: readComplaintRows_() };
    case 'replyComplaint':
      return handleReplyComplaintAction_(payload);
    case 'forwardComplaint':
      return handleForwardComplaintAction_(payload);
    case 'transferComplaint':
      return handleTransferComplaintAction_(payload);
    case 'approveDepartmentComplaint':
    case 'approveComplaint':
      return handleApproveComplaintAction_(payload);
    case 'resolveComplaint':
    case 'updateComplaintStatus':
      return handleUpdateComplaintStatusAction_(payload);
    case 'escalateComplaint':
      return handleEscalateComplaintAction_(payload);
    case 'deleteComplaint':
      return handleDeleteComplaintAction_(payload);

    // Alerts & Broadcasts
    case 'publishAlert':
    case 'setBroadcast':
      return handlePublishAlertAction_(payload);
    case 'getAlerts':
      return { ok: true, alerts: readAlertRows_() };
    case 'expireAlert':
      return handleExpireAlertAction_(payload);
    case 'syncAlerts':
      return handleSyncAlertsAction_(payload);
    case 'reportUpdate':
      return handleCreateComplaintAction_({
        complaint: {
          id: 'TNGL-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
          candidateToken: (payload.joinee && payload.joinee.token) || payload.token || 'CANDIDATE',
          category: payload.category || 'HR & Onboarding Docs',
          department: 'HR',
          details: payload.details || ''
        }
      });

    // Documents
    case 'uploadDocument':
      return handleUploadDocumentAction_(payload);
    case 'reviewDocument':
      return handleReviewDocumentAction_(payload);
    case 'resubmitDocument':
      return handleResubmitDocumentAction_(payload);

    default:
      throw new Error('Unsupported action: ' + String(payload.action || '(missing)'));
  }
}

// ==================== SHEET TAB INITIALIZATION ====================
function ensureSheetWithHeaders_(sheetName, requiredHeaders) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(requiredHeaders);
    sheet.getRange(1, 1, 1, requiredHeaders.length).setFontWeight('bold').setBackground('#EBF3FA');
    return { sheet: sheet, headers: requiredHeaders.slice() };
  }
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const existing = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function(h) {
    return String(h || '').trim();
  }).filter(Boolean);
  let added = false;
  requiredHeaders.forEach(function(colName) {
    if (existing.indexOf(colName) === -1) {
      existing.push(colName);
      added = true;
    }
  });
  if (added) {
    sheet.getRange(1, 1, 1, existing.length).setValues([existing]);
    sheet.getRange(1, 1, 1, existing.length).setFontWeight('bold').setBackground('#EBF3FA');
  }
  return { sheet: sheet, headers: existing };
}

// ==================== ROSTER, PASSCODES & WELCOME EMAIL ====================
function generateToken_() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'TNGL-';
  for (let i = 0; i < 4; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
  return code;
}

function generateSixDigitPasscode_() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function requireHrAuth_(passcode) {
  const propRaw = PropertiesService.getScriptProperties().getProperty(HR_PASSCODE_PROP_KEY_);
  const configured = propRaw !== null && propRaw !== undefined ? String(propRaw).trim() : '';
  if (!configured) {
    throw new Error('HR passcode not configured in Apps Script Script Properties (TNGL_HR_PASSCODE).');
  }
  const clean = String(passcode || '').trim();
  if (!clean) {
    throw new Error('HR passcode is required.');
  }
  if (clean !== configured) {
    throw new Error('Invalid HR passcode. Access denied.');
  }
}

/**
 * Manual one-time setup helper to run from the Apps Script editor.
 * Sets Script Property TNGL_HR_PASSCODE without hardcoding secrets in Git.
 */
function setHrPasscode(newPasscode) {
  const clean = String(newPasscode || '').trim();
  if (!clean) {
    throw new Error('Passcode cannot be empty. Pass a non-empty string to setHrPasscode("your-passcode").');
  }
  PropertiesService.getScriptProperties().setProperty('TNGL_HR_PASSCODE', clean);
  return 'TNGL_HR_PASSCODE updated in Script Properties.';
}

function readRosterRows_(includePasscode) {
  const ensured = ensureSheetWithHeaders_(ROSTER_SHEET_NAME_, ROSTER_HEADERS_);
  const rows = ensured.sheet.getDataRange().getValues();
  if (rows.length < 2) return [];
  const headers = rows[0].map(function(h) { return String(h || '').trim(); });
  const result = [];
  for (let i = 1; i < rows.length; i++) {
    const map = rowToMap_(headers, rows[i]);
    if (!map.Token) continue;
    const portalStatus = String(map.Portal_Status || '').trim();
    if (includePasscode !== true && (isMyJswIssued_(map) || !isCandidateComplianceCleared_(map) || portalStatus !== 'ACTIVE')) {
      continue;
    }
    const role = String(map.Role) === 'intern' ? 'intern' : 'new_joinee';
    const cleanDoj = formatDojCell_(map.DOJ);
    const elapsedDays = computeElapsedDaysFromDoj_(map.DOJ, map.DaysSinceDoj);
    const steps = safeParse_(map.StepsJSON, {});
    const item = {
      token: String(map.Token),
      name: String(map.Name || ''),
      email: String(map.Email || ''),
      role: role,
      doj: cleanDoj,
      passcodeStatus: String(map.PasscodeStatus || 'Active'),
      failedAttempts: Number(map.FailedAttempts) || 0,
      lastEmailSentAt: toIsoString_(map.LastEmailSentAt),
      emailStatus: String(map.EmailStatus || ''),
      createdAt: toIsoString_(map.CreatedAt),
      empId: String(map.EmpID || ''),
      daysSinceDoj: elapsedDays,
      docs: safeParse_(map.DocsJSON, {}),
      steps: steps,
      status: computeStatusFromSteps_(role, steps, elapsedDays),
      notifications: safeParse_(map.NotificationsJSON, []),
      department: String(map.Department || ''),
      operations: safeParse_(map.OperationsJSON, {})
    };
    if (includePasscode === true) {
      item.passcode = String(map.Passcode || '');
    }
    result.push(item);
  }
  return result;
}

function upsertRosterRecord_(joinee, markCreated) {
  const ensured = ensureSheetWithHeaders_(ROSTER_SHEET_NAME_, ROSTER_HEADERS_);
  const sheet = ensured.sheet;
  const headers = ensured.headers;
  const rows = sheet.getDataRange().getValues();
  const tokenIdx = headers.indexOf('Token');
  const candidateIdIdx = headers.indexOf('Candidate_ID');
  const emailIdx = headers.indexOf('Email');
  const incomingToken = String(joinee.token || joinee.candidateId || joinee.Candidate_ID || '').trim().toUpperCase();
  const incomingEmail = String(joinee.email || '').trim().toLowerCase();

  let targetRow = -1;
  let existingMap = {};
  for (let i = 1; i < rows.length; i++) {
    const rowToken = tokenIdx >= 0 ? String(rows[i][tokenIdx] || '').trim().toUpperCase() : '';
    const rowCandidateId = candidateIdIdx >= 0 ? String(rows[i][candidateIdIdx] || '').trim().toUpperCase() : '';
    const rowEmail = emailIdx >= 0 ? String(rows[i][emailIdx] || '').trim().toLowerCase() : '';
    const tokenMatch = incomingToken && (rowToken === incomingToken || rowCandidateId === incomingToken);
    const emailMatch = !tokenMatch && !incomingToken && incomingEmail && rowEmail === incomingEmail;
    if (tokenMatch || emailMatch) {
      targetRow = i + 1;
      existingMap = rowToMap_(headers, rows[i]);
      break;
    }
  }

  const now = new Date().toISOString();
  const role = joinee.role === 'intern' ? 'intern' : 'new_joinee';
  const cleanDoj = formatDojCell_(joinee.doj || existingMap.DOJ || '');
  const elapsedDays = computeElapsedDaysFromDoj_(cleanDoj, joinee.daysSinceDoj);
  const steps = joinee.steps || safeParse_(existingMap.StepsJSON, {});
  const myJsw = isMyJswIssued_(joinee) || isMyJswIssued_(existingMap);
  const isRevoked = String(joinee.Portal_Status || existingMap.Portal_Status || '').trim() === 'REVOKED';
  const cleared = isCandidateComplianceCleared_(joinee) || isCandidateComplianceCleared_(existingMap);
  const existingEmailSentAt = String(existingMap.Email_Sent_At || '').trim();
  const nextPortalStatus = isRevoked
    ? 'REVOKED'
    : myJsw
      ? 'HANDED_OVER'
      : (cleared ? 'ACTIVE' : 'PENDING_COMPLIANCE');
  const passcode = (nextPortalStatus === 'ACTIVE')
    ? String(joinee.passcode || existingMap.Access_Code || existingMap.Passcode || generateSixDigitPasscode_()).trim()
    : '';

  const recordMap = {
    Token: joinee.token,
    Name: joinee.name || existingMap.Name || '',
    Email: joinee.email || existingMap.Email || '',
    Role: role,
    DOJ: cleanDoj,
    Passcode: passcode,
    PasscodeStatus: nextPortalStatus,
    FailedAttempts: joinee.failedAttempts !== undefined ? Number(joinee.failedAttempts) : (Number(existingMap.FailedAttempts) || 0),
    LastEmailSentAt: String(joinee.lastEmailSentAt || existingMap.LastEmailSentAt || ''),
    EmailStatus: String(joinee.emailStatus || existingMap.EmailStatus || ''),
    CreatedAt: String(existingMap.CreatedAt || (markCreated ? now : now)),
    EmpID: String(joinee.empId || existingMap.EmpID || ''),
    DaysSinceDoj: elapsedDays,
    DocsJSON: JSON.stringify(joinee.docs || safeParse_(existingMap.DocsJSON, {})),
    StepsJSON: JSON.stringify(steps),
    Status: computeStatusFromSteps_(role, steps, elapsedDays),
    LastUpdated: now,
    NotificationsJSON: JSON.stringify(Array.isArray(joinee.notifications) ? joinee.notifications : safeParse_(existingMap.NotificationsJSON, [])),
    Department: String(joinee.department || existingMap.Department || ''),
    OperationsJSON: JSON.stringify(joinee.operations !== undefined ? joinee.operations : safeParse_(existingMap.OperationsJSON, {})),
    BGV_Status: normalizeBgvStatus_(extractRawBgv_(joinee) || existingMap.BGV_Status || ''),
    Resignation_Status: normalizeResignationStatus_(
      joinee.Resignation_Status || joinee.resignationStatus || existingMap.Resignation_Status || '',
      joinee.relievingLetterReady,
      joinee.noticeBuyoutApproved
    ),
    HR_Verified: normalizeHrVerified_(joinee.HR_Verified !== undefined ? joinee.HR_Verified : (joinee.hrVerified !== undefined ? joinee.hrVerified : (existingMap.HR_Verified || false))),
    myJSW_Issued: myJsw,
    Portal_Status: nextPortalStatus,
    Candidate_ID: joinee.token,
    Access_Code: passcode,
    Email_Sent_At: existingEmailSentAt
  };

  const rowValues = headers.map(function(h) {
    return recordMap[h] !== undefined ? recordMap[h] : '';
  });
  if (targetRow > 0) {
    sheet.getRange(targetRow, 1, 1, rowValues.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }
  return { passcode: passcode, record: recordMap };
}

function handleAddCandidateAction_(payload) {
  const input = payload.candidate || payload.joinee || payload;
  if (!input || !input.name) throw new Error('Candidate name is required.');
  const token = String(input.token || generateToken_()).trim().toUpperCase();
  const candidate = Object.assign({}, input, {
    token: token,
    failedAttempts: 0
  });
  const saved = upsertRosterRecord_(candidate, true);
  if (saved.record.Portal_Status === 'REVOKED' || saved.record.Portal_Status === 'HANDED_OVER') {
    return {
      ok: true,
      candidate: {
        token: token,
        name: candidate.name,
        email: candidate.email || '',
        portalStatus: saved.record.Portal_Status
      },
      emailSent: false,
      emailStatus: saved.record.Portal_Status === 'HANDED_OVER'
        ? 'Revoked: myJSW credentials issued'
        : 'Blocked: portal access revoked'
    };
  }
  const emailRes = sendOnboardingCredentialsEmail_(Object.assign({}, candidate, {
    passcode: saved.passcode
  }));
  return {
    ok: true,
    candidate: {
      token: token,
      name: candidate.name,
      email: candidate.email || '',
      role: candidate.role === 'intern' ? 'intern' : 'new_joinee',
      doj: formatDojCell_(candidate.doj),
      passcodeStatus: 'Active',
      provisioningStatus: emailRes.emailSent ? 'INVITED' : saved.record.ProvisioningStatus,
      lastEmailSentAt: emailRes.lastEmailSentAt,
      emailStatus: emailRes.emailStatus
    },
    emailSent: emailRes.emailSent,
    emailStatus: emailRes.emailStatus,
    lastEmailSentAt: emailRes.lastEmailSentAt
  };
}

function handleUpsertAction_(payload) {
  const joinee = payload.joinee;
  if (!joinee || !joinee.token || !joinee.name) {
    throw new Error('upsert requires a joinee with token and name.');
  }
  const saved = upsertRosterRecord_(joinee, false);
  if (payload.sendWelcomeEmail === true) {
    if (saved.record.Portal_Status === 'REVOKED' || saved.record.Portal_Status === 'HANDED_OVER') {
      return {
        ok: true,
        synced: true,
        emailSent: false,
        emailStatus: saved.record.Portal_Status === 'HANDED_OVER'
          ? 'Revoked: myJSW credentials issued'
          : 'Blocked: portal access revoked'
      };
    }
    if (String(saved.record.Email_Sent_At || '').trim()) {
      return {
        ok: true,
        synced: true,
        emailSent: false,
        emailStatus: 'Already sent',
        lastEmailSentAt: saved.record.Email_Sent_At
      };
    }
    const emailRes = sendOnboardingCredentialsEmail_(Object.assign({}, joinee, {
      passcode: saved.passcode
    }));
    return {
      ok: true,
      synced: true,
      emailSent: emailRes.emailSent,
      emailStatus: emailRes.emailStatus,
      reason: emailRes.reason || '',
      receivedBgv: emailRes.receivedBgv !== undefined ? emailRes.receivedBgv : extractRawBgv_(joinee),
      lastEmailSentAt: emailRes.lastEmailSentAt
    };
  }
  return { ok: true, synced: true };
}

function handleSyncAllAction_(payload) {
  if (!Array.isArray(payload.joinees)) throw new Error('syncAll requires joinees array.');
  payload.joinees.forEach(function(j) {
    if (j && j.token && j.name) upsertRosterRecord_(j, false);
  });
  return { ok: true };
}

function handleDeleteCandidateAction_(payload) {
  const token = String(payload.token || '').trim();
  if (!token) throw new Error('delete requires a token.');
  const ensured = ensureSheetWithHeaders_(ROSTER_SHEET_NAME_, ROSTER_HEADERS_);
  const sheet = ensured.sheet;
  const rows = sheet.getDataRange().getValues();
  for (let i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][0] || '').trim() === token) sheet.deleteRow(i + 1);
  }
  return { ok: true };
}

function handleVerifyCandidateAction_(payload) {
  const identifier = String(payload.token || payload.identifier || '').trim().toUpperCase();
  const passcode = String(payload.passcode || '').trim();
  if (!identifier || !passcode) {
    throw new Error('Candidate ID and 6-digit access code are required.');
  }

  const ensured = ensureSheetWithHeaders_(ROSTER_SHEET_NAME_, ROSTER_HEADERS_);
  const sheet = ensured.sheet;
  const rows = sheet.getDataRange().getValues();
  const headers = rows[0].map(function(h) { return String(h || '').trim(); });
  const colStatus = headers.indexOf('PasscodeStatus') + 1;
  const colFails = headers.indexOf('FailedAttempts') + 1;

  for (let i = 1; i < rows.length; i++) {
    const map = rowToMap_(headers, rows[i]);
    const rowToken = String(map.Token || '').trim().toUpperCase();
    const rowEmpId = String(map.EmpID || '').trim().toUpperCase();
    if (rowToken !== identifier && rowEmpId !== identifier) continue;

    const rowIndex = i + 1;
    const storedPasscode = String(map.Access_Code || map.Passcode || '').trim();
    const portalStatus = String(map.Portal_Status || '').trim();

    if (portalStatus === 'REVOKED') {
      return {
        ok: false,
        portalStatus: 'REVOKED',
        error: 'Your portal access has been revoked or removed by HR. Please contact HR Desk if you believe this is an error.'
      };
    }

    if (isMyJswIssued_(map) || portalStatus === 'HANDED_OVER') {
      return {
        ok: false,
        portalStatus: 'HANDED_OVER',
        error: 'Your standalone onboarding access has concluded as your myJSW credentials have been issued.'
      };
    }

    if (!isCandidateComplianceCleared_(map) || portalStatus !== 'ACTIVE') {
      return {
        ok: false,
        portalStatus: 'PENDING_COMPLIANCE',
        error: 'Your onboarding verification is still in progress.'
      };
    }

    if (storedPasscode && storedPasscode === passcode) {
      if (colStatus > 0) sheet.getRange(rowIndex, colStatus).setValue('Active');
      if (colFails > 0) sheet.getRange(rowIndex, colFails).setValue(0);
      return {
        ok: true,
        token: rowToken,
        candidate: {
          token: rowToken,
          name: String(map.Name || ''),
          role: String(map.Role) === 'intern' ? 'intern' : 'new_joinee',
          doj: formatDojCell_(map.DOJ)
        }
      };
    }

    return {
      ok: false,
      error: 'Invalid Candidate ID or passcode. Please check your email and try again.'
    };
  }
  throw new Error('Your portal access has been revoked or removed by HR. Please contact HR Desk if you believe this is an error.');
}

function handleCheckSessionAction_(payload) {
  const identifier = String(payload.token || '').trim().toUpperCase();
  if (!identifier) {
    return { ok: false, active: false, error: 'Session token missing.' };
  }
  const ensured = ensureSheetWithHeaders_(ROSTER_SHEET_NAME_, ROSTER_HEADERS_);
  const rows = ensured.sheet.getDataRange().getValues();
  const headers = rows[0].map(function(h) { return String(h || '').trim(); });
  for (let i = 1; i < rows.length; i++) {
    const map = rowToMap_(headers, rows[i]);
    const rowToken = String(map.Token || '').trim().toUpperCase();
    if (rowToken !== identifier) continue;
    const portalStatus = String(map.Portal_Status || '').trim();
    if (portalStatus === 'REVOKED' || isMyJswIssued_(map) || portalStatus === 'HANDED_OVER' || !isCandidateComplianceCleared_(map) || portalStatus !== 'ACTIVE') {
      return {
        ok: false,
        active: false,
        portalStatus: portalStatus || 'REVOKED',
        error: 'Your portal access has been revoked or removed by HR. Please contact HR Desk if you believe this is an error.'
      };
    }
    return { ok: true, active: true, portalStatus: 'ACTIVE' };
  }
  return {
    ok: false,
    active: false,
    notFound: true,
    portalStatus: 'REVOKED',
    error: 'Your portal access has been revoked or removed by HR. Please contact HR Desk if you believe this is an error.'
  };
}

function handleGetCandidateCredentialsAction_(payload) {
  const token = String(payload.token || '').trim();
  const rows = readRosterRows_(true);
  const match = rows.find(function(r) { return r.token === token; });
  if (!match) throw new Error('Candidate was not found.');
  return {
    ok: true,
    token: match.token,
    passcode: match.passcode,
    passcodeStatus: match.passcodeStatus,
    failedAttempts: match.failedAttempts,
    lastEmailSentAt: match.lastEmailSentAt,
    emailStatus: match.emailStatus
  };
}

function handleResetPasscodeAction_(payload) {
  const token = String(payload.token || '').trim();
  if (!token) throw new Error('token is required.');
  const ensured = ensureSheetWithHeaders_(ROSTER_SHEET_NAME_, ROSTER_HEADERS_);
  const sheet = ensured.sheet;
  const rows = sheet.getDataRange().getValues();
  const headers = rows[0].map(function(h) { return String(h || '').trim(); });
  const colPass = headers.indexOf('Passcode') + 1;
  const colAccessCode = headers.indexOf('Access_Code') + 1;
  const colStatus = headers.indexOf('PasscodeStatus') + 1;
  const colFails = headers.indexOf('FailedAttempts') + 1;
  const colBgv = headers.indexOf('BGV_Status') + 1;
  const colPortal = headers.indexOf('Portal_Status') + 1;
  const colSentAt = headers.indexOf('Email_Sent_At') + 1;

  for (let i = 1; i < rows.length; i++) {
    const map = rowToMap_(headers, rows[i]);
    if (String(map.Token || '').trim().toUpperCase() !== token.toUpperCase()) continue;
    const rowIndex = i + 1;
    const newPasscode = String(payload.passcode || generateSixDigitPasscode_()).trim();
    const incomingBgv = extractRawBgv_(payload);
    const resolvedBgv = normalizeBgvStatus_(incomingBgv || map.BGV_Status || '');
    if (colPass > 0) sheet.getRange(rowIndex, colPass).setValue(newPasscode);
    if (colAccessCode > 0) sheet.getRange(rowIndex, colAccessCode).setValue(newPasscode);
    if (colStatus > 0) sheet.getRange(rowIndex, colStatus).setValue('Active');
    if (colFails > 0) sheet.getRange(rowIndex, colFails).setValue(0);
    if (colBgv > 0 && resolvedBgv) sheet.getRange(rowIndex, colBgv).setValue(resolvedBgv);
    if (colPortal > 0 && String(map.Portal_Status || '').trim() !== 'REVOKED' && !isMyJswIssued_(map)) {
      sheet.getRange(rowIndex, colPortal).setValue('ACTIVE');
    }
    if (colSentAt > 0) sheet.getRange(rowIndex, colSentAt).setValue('');
    SpreadsheetApp.flush();

    const candidate = {
      token: String(map.Token || token).trim(),
      name: String(map.Name || ''),
      email: String(map.Email || ''),
      role: String(map.Role) === 'intern' ? 'intern' : 'new_joinee',
      doj: formatDojCell_(map.DOJ),
      passcode: newPasscode,
      BGV_Status: resolvedBgv
    };
    const emailRes = sendOnboardingCredentialsEmail_(candidate);
    return {
      ok: true,
      candidate: {
        token: token,
        name: candidate.name,
        email: candidate.email,
        role: candidate.role,
        doj: candidate.doj
      },
      passcode: newPasscode,
      passcodeStatus: 'Active',
      failedAttempts: 0,
      lastEmailSentAt: emailRes.lastEmailSentAt,
      emailSent: emailRes.emailSent,
      emailStatus: emailRes.emailStatus
    };
  }
  throw new Error('Candidate was not found.');
}

function sanitizeEmailText_(value) {
  return String(value || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function sendOnboardingCredentialsEmail_(candidate) {
  const ensured = ensureSheetWithHeaders_(ROSTER_SHEET_NAME_, ROSTER_HEADERS_);
  const sheet = ensured.sheet;
  const rows = sheet.getDataRange().getValues();
  const headers = rows[0].map(function(h) { return String(h || '').trim(); });
  const tokenIdx = headers.indexOf('Token');
  const colLastEmail = headers.indexOf('LastEmailSentAt') + 1;
  const colEmailStatus = headers.indexOf('EmailStatus') + 1;

  let rowIndex = -1;
  let rowMap = null;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][tokenIdx] || '').trim() === String(candidate.token || '').trim()) {
      rowIndex = i + 1;
      rowMap = rowToMap_(headers, rows[i]);
      break;
    }
  }

  const now = new Date().toISOString();
  const recipient = String(candidate.email || '').trim();
  const passcode = String(candidate.passcode || '').trim();

  const gateRecord = rowMap || candidate;
  const receivedBgv = extractRawBgv_(gateRecord);
  const complianceCleared = isCandidateComplianceCleared_(gateRecord);
  const myJswIssued = isMyJswIssued_(gateRecord);
  const portalRevoked = String(gateRecord.Portal_Status || '').trim() === 'REVOKED';
  if (!complianceCleared || myJswIssued || portalRevoked) {
    const blockedStatus = portalRevoked
      ? 'Blocked: portal access revoked'
      : myJswIssued
        ? 'Revoked: myJSW credentials issued'
        : 'Mail: Pending BGV';
    const reason = portalRevoked
      ? 'Portal_Status is REVOKED'
      : myJswIssued
        ? 'myJSW_Issued is true'
        : 'bgvStatus received: "' + receivedBgv + '"';
    return {
      ok: true,
      emailSent: false,
      emailStatus: blockedStatus,
      reason: reason,
      receivedBgv: receivedBgv,
      lastEmailSentAt: String(gateRecord.Email_Sent_At || '')
    };
  }

  let emailSent = false;
  let emailStatus = '';

  try {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      throw new Error('Invalid recipient email address.');
    }
    if (!passcode) {
      throw new Error('Missing 6-digit access code.');
    }
    if (MailApp.getRemainingDailyQuota() <= 0) {
      throw new Error('Daily MailApp quota exhausted.');
    }

    const replyTo = String(
      Session.getActiveUser().getEmail() ||
      PropertiesService.getScriptProperties().getProperty('HR_REPLY_TO_EMAIL') ||
      'hr.tngl@jsw.in'
    ).trim();

    const subject = `JSW Energy Toranagallu — Onboarding Portal Access for ${candidate.name}`;
    const plainBody = [
      `Hi ${candidate.name},`,
      '',
      'Your JSW Energy (Toranagallu) onboarding portal is ready. Use the details below to sign in and complete your joining steps:',
      '',
      `Candidate ID: ${candidate.token}`,
      `Login PIN: ${passcode}`,
      '',
      'Please keep these sign-in details private. If you need any assistance, simply reply to this email.',
      'JSW Energy · Vijayanagar (Toranagallu) Site Onboarding Team'
    ].join('\n');

    const htmlBody = [
      '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">',
      '  <tr><td align="center">',
      '    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:500px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:10px;">',
      '      <tr><td style="padding:20px 22px;font-size:13.5px;line-height:1.55;color:#1e293b;">',
      `        <p style="margin:0 0 8px 0;">Hi <strong>${escapeHtml_(candidate.name)}</strong>,</p>`,
      '        <p style="margin:0 0 16px 0;">Your JSW Energy (Toranagallu) onboarding portal is ready. Use the details below to sign in and complete your joining steps:</p>',
      '        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:18px;font-size:13px;">',
      `          <tr><td style="color:#64748b;width:42%;padding:9px 12px;">Candidate ID</td><td style="font-weight:bold;color:#0f172a;padding:9px 12px;">${escapeHtml_(candidate.token)}</td></tr>`,
      `          <tr><td style="color:#64748b;padding:9px 12px;border-top:1px solid #e2e8f0;">Login PIN</td><td style="font-weight:bold;font-size:15px;letter-spacing:2px;color:#0055a4;padding:9px 12px;border-top:1px solid #e2e8f0;">${escapeHtml_(passcode)}</td></tr>`,
      '        </table>',
      '        <div style="margin:0 0 18px 0;">',
      '          <a href="https://shubhang2k5.github.io/tngl-onboarding-portal/?view=joinee" style="display:inline-block;padding:10px 20px;background-color:#0055a4;color:#ffffff;font-size:13px;font-weight:bold;text-decoration:none;border-radius:8px;">Open Portal</a>',
      '        </div>',
      '        <p style="margin:0 0 8px 0;color:#475569;font-size:12px;">Please keep these sign-in details private. If you need any assistance, simply reply to this email.</p>',
      '        <p style="margin:0;color:#64748b;font-size:11.5px;">JSW Energy · Vijayanagar (Toranagallu) Site Onboarding Team</p>',
      '      </td></tr>',
      '    </table>',
      '  </td></tr>',
      '</table>'
    ].join('');

    if (rowIndex > 0) {
      const colPortal = headers.indexOf('Portal_Status') + 1;
      const colSentAt = headers.indexOf('Email_Sent_At') + 1;
      if (colPortal > 0) sheet.getRange(rowIndex, colPortal).setValue('ACTIVE');
      if (colSentAt > 0) sheet.getRange(rowIndex, colSentAt).setValue(now);
      if (colLastEmail > 0) sheet.getRange(rowIndex, colLastEmail).setValue(now);
      if (colEmailStatus > 0) sheet.getRange(rowIndex, colEmailStatus).setValue('Sending');
      SpreadsheetApp.flush();
    }

    GmailApp.sendEmail(recipient, subject, plainBody, {
      name: 'JSW Energy TNGL Onboarding',
      htmlBody: htmlBody,
      replyTo: replyTo
    });

    emailSent = true;
    emailStatus = 'Sent';
  } catch (error) {
    emailSent = false;
    emailStatus = 'Failed: ' + errorMessage_(error);
    if (rowIndex > 0) {
      const colSentAt = headers.indexOf('Email_Sent_At') + 1;
      if (colSentAt > 0) sheet.getRange(rowIndex, colSentAt).setValue('');
    }
  }

  if (rowIndex > 0) {
    if (colLastEmail > 0) sheet.getRange(rowIndex, colLastEmail).setValue(now);
    if (colEmailStatus > 0) sheet.getRange(rowIndex, colEmailStatus).setValue(emailStatus);
    SpreadsheetApp.flush();
  }

  return {
    ok: true,
    emailSent: emailSent,
    emailStatus: emailStatus,
    lastEmailSentAt: now
  };
}

function sendComplaintNotificationEmail_(complaint, eventType, extraNote) {
  const token = String((complaint && complaint.candidateToken) || '').trim();
  const now = new Date().toISOString();
  if (!token) {
    return { emailSent: false, emailStatus: 'Skipped: no candidate token', lastEmailSentAt: now };
  }

  const ensured = ensureSheetWithHeaders_(ROSTER_SHEET_NAME_, ROSTER_HEADERS_);
  const sheet = ensured.sheet;
  const rows = sheet.getDataRange().getValues();
  const headers = rows[0].map(function(h) { return String(h || '').trim(); });
  const tokenIdx = headers.indexOf('Token');
  const nameIdx = headers.indexOf('Name');
  const emailIdx = headers.indexOf('Email');
  const colLastEmail = headers.indexOf('LastEmailSentAt') + 1;
  const colEmailStatus = headers.indexOf('EmailStatus') + 1;

  let rowIndex = -1;
  let candidateName = 'Candidate';
  let recipient = '';
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][tokenIdx] || '').trim() === token) {
      rowIndex = i + 1;
      candidateName = String(rows[i][nameIdx] || 'Candidate').trim();
      recipient = String(rows[i][emailIdx] || '').trim();
      break;
    }
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    return { emailSent: false, emailStatus: 'Skipped: candidate email not on file', lastEmailSentAt: now };
  }

  let emailSent = false;
  let emailStatus = '';
  try {
    if (MailApp.getRemainingDailyQuota() <= 0) {
      throw new Error('Daily MailApp quota exhausted.');
    }

    const replyTo = String(
      PropertiesService.getScriptProperties().getProperty('HR_REPLY_TO_EMAIL') ||
      Session.getActiveUser().getEmail() ||
      'hr.tngl@jsw.in'
    ).trim();

    const dispatchRef = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss');
    let subject = `TNGL Site Onboarding: Issue Update (${complaint.id}) [${dispatchRef}]`;
    let headline = 'Site Issue Update';
    let summaryText = 'There is an update on your reported site issue.';
    if (eventType === 'logged') {
      subject = `TNGL Site Onboarding: Issue Logged (${complaint.id}) [${dispatchRef}]`;
      headline = 'Site Issue Received';
      summaryText = 'Your issue has been logged and routed to the Site Operations & HR desk.';
    } else if (eventType === 'replied') {
      subject = `TNGL Site Onboarding: Reply on Issue ${complaint.id} [${dispatchRef}]`;
      headline = 'New Reply from Site Operations / HR';
      summaryText = 'Our team has posted a response to your reported issue.';
    } else if (eventType === 'resolved') {
      subject = `TNGL Site Onboarding: Issue Resolved (${complaint.id}) [${dispatchRef}]`;
      headline = 'Site Issue Resolved';
      summaryText = 'Your reported site issue has been marked as resolved.';
    }

    const noteLine = extraNote ? sanitizeEmailText_(extraNote) : '';
    const cleanDetails = sanitizeEmailText_(complaint.details || '');
    const plainBody = [
      'TNGL Site Onboarding Desk · Toranagallu',
      '',
      `Hello ${candidateName},`,
      '',
      summaryText,
      `Ticket ID: ${complaint.id}`,
      `Department: ${complaint.department || 'HR'}`,
      `Status: ${complaint.status || 'Open'}`,
      cleanDetails ? `Details: ${cleanDetails}` : '',
      noteLine ? `Note / Reply: ${noteLine}` : '',
      '',
      'Sent by TNGL Site Onboarding Desk · Toranagallu'
    ].filter(Boolean).join('\n');

    const htmlBody = [
      '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;padding:20px 12px;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">',
      '  <tr><td align="center">',
      '    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:10px;">',
      '      <tr><td style="padding:18px 20px 12px 20px;border-bottom:1px solid #e2e8f0;">',
      '        <div style="font-size:11px;letter-spacing:0.04em;text-transform:uppercase;color:#64748b;font-weight:bold;">Toranagallu Site Onboarding</div>',
      `        <div style="font-size:16px;font-weight:bold;color:#0f172a;margin-top:4px;">${escapeHtml_(headline)}</div>`,
      '      </td></tr>',
      '      <tr><td style="padding:18px 20px;font-size:13px;line-height:1.55;color:#1e293b;">',
      `        <p style="margin:0 0 12px 0;">Hello <strong>${escapeHtml_(candidateName)}</strong>,</p>`,
      `        <p style="margin:0 0 14px 0;">${escapeHtml_(summaryText)}</p>`,
      '        <table width="100%" cellpadding="8" cellspacing="0" border="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:14px;font-size:12.5px;">',
      `          <tr><td style="color:#64748b;width:36%;">Ticket ID</td><td style="font-weight:bold;color:#0f172a;">${escapeHtml_(complaint.id)}</td></tr>`,
      `          <tr><td style="color:#64748b;">Department</td><td style="font-weight:bold;color:#0f172a;">${escapeHtml_(complaint.department || 'HR')}</td></tr>`,
      `          <tr><td style="color:#64748b;">Status</td><td style="font-weight:bold;color:#0055a4;">${escapeHtml_(complaint.status || 'Open')}</td></tr>`,
      noteLine ? `          <tr><td style="color:#64748b;">Message</td><td style="color:#0f172a;">${escapeHtml_(noteLine)}</td></tr>` : '',
      '        </table>',
      '        <p style="margin:0;color:#64748b;font-size:11.5px;">Sent by TNGL Site Onboarding Desk · Toranagallu</p>',
      '      </td></tr>',
      '    </table>',
      '  </td></tr>',
      '</table>'
    ].join('');

    if (rowIndex > 0) {
      const colProv = headers.indexOf('ProvisioningStatus') + 1;
      const colSentAt = headers.indexOf('Email_Sent_At') + 1;
      if (colProv > 0) sheet.getRange(rowIndex, colProv).setValue('INVITED');
      if (colSentAt > 0) sheet.getRange(rowIndex, colSentAt).setValue(now);
      if (colLastEmail > 0) sheet.getRange(rowIndex, colLastEmail).setValue(now);
      if (colEmailStatus > 0) sheet.getRange(rowIndex, colEmailStatus).setValue('Sending');
      SpreadsheetApp.flush();
    }

    MailApp.sendEmail({
      to: recipient,
      replyTo: replyTo,
      name: 'TNGL Site Onboarding Desk',
      subject: subject,
      body: plainBody,
      htmlBody: htmlBody
    });

    emailSent = true;
    emailStatus = 'Sent';
  } catch (error) {
    emailSent = false;
    emailStatus = 'Failed: ' + errorMessage_(error);
    if (rowIndex > 0) {
      const colProv = headers.indexOf('ProvisioningStatus') + 1;
      const colSentAt = headers.indexOf('Email_Sent_At') + 1;
      if (colProv > 0) sheet.getRange(rowIndex, colProv).setValue('READY_FOR_PROVISIONING');
      if (colSentAt > 0) sheet.getRange(rowIndex, colSentAt).setValue('');
    }
  }

  if (rowIndex > 0) {
    if (colLastEmail > 0) sheet.getRange(rowIndex, colLastEmail).setValue(now);
    if (colEmailStatus > 0) sheet.getRange(rowIndex, colEmailStatus).setValue(emailStatus);
    SpreadsheetApp.flush();
  }

  return {
    emailSent: emailSent,
    emailStatus: emailStatus,
    lastEmailSentAt: now
  };
}

function handleNudgeAction_(payload) {
  const email = String(payload.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Valid recipient email is required.');
  }
  const dispatchRef = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss');
  const subjectBase = sanitizeEmailText_(payload.subject || 'TNGL Onboarding: Pending Step Reminder');
  const cleanBody = sanitizeEmailText_(payload.body || 'Please complete your pending onboarding step.');
  const htmlBody = [
    '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">',
    '  <tr><td align="center">',
    '    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:500px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:10px;">',
    '      <tr><td style="padding:20px 22px;font-size:13.5px;line-height:1.55;color:#1e293b;">',
    `        <p style="margin:0 0 16px 0;white-space:pre-line;">${escapeHtml_(cleanBody)}</p>`,
    '        <div style="margin:0 0 16px 0;">',
    `          <a href="${PORTAL_LOGIN_URL_}" style="display:inline-block;padding:10px 20px;background-color:#0055a4;color:#ffffff;font-size:13px;font-weight:bold;text-decoration:none;border-radius:8px;">Open Portal</a>`,
    '        </div>',
    '        <p style="margin:0;color:#64748b;font-size:12px;">Please do not share your Candidate ID or Access Code with anyone.</p>',
    '      </td></tr>',
    '    </table>',
    '  </td></tr>',
    '</table>'
  ].join('');
  MailApp.sendEmail({
    to: email,
    name: 'TNGL Onboarding Desk',
    subject: `${subjectBase} [${dispatchRef}]`,
    body: cleanBody,
    htmlBody: htmlBody
  });
  return { ok: true, emailSent: true };
}

// ==================== COMPLAINTS LIFECYCLE ====================
function readComplaintRows_() {
  const ensured = ensureSheetWithHeaders_(COMPLAINTS_SHEET_NAME_, COMPLAINTS_HEADERS_);
  const rows = ensured.sheet.getDataRange().getValues();
  if (rows.length < 2) return [];
  const headers = rows[0].map(function(h) { return String(h || '').trim(); });
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const map = rowToMap_(headers, rows[i]);
    if (!map.ID) continue;
    list.push({
      id: String(map.ID),
      candidateToken: String(map.CandidateToken || ''),
      category: String(map.Category || map.Department || ''),
      department: String(map.Department || 'HR'),
      route: String(map.Route || ''),
      block: String(map.Block || ''),
      details: String(map.Details || ''),
      priority: String(map.Priority || 'standard'),
      status: String(map.Status || 'Open'),
      createdAt: toIsoString_(map.CreatedAt),
      updatedAt: toIsoString_(map.UpdatedAt),
      auditLog: safeParse_(map.AuditJSON, []),
      replies: safeParse_(map.RepliesJSON, []),
      lastReplyAt: toIsoString_(map.LastReplyAt),
      lastReplyBy: String(map.LastReplyBy || ''),
      escalated: map.Escalated === true || String(map.Escalated).toLowerCase() === 'true',
      escalatedAt: toIsoString_(map.EscalatedAt),
      escalationNote: String(map.EscalationNote || ''),
      assignedDepartment: String(map.assignedDepartment || ''),
      forwardedAt: toIsoString_(map.forwardedAt),
      departmentStatus: String(map.departmentStatus || 'Pending HR Review'),
      approvedBy: String(map.approvedBy || ''),
      approvedAt: toIsoString_(map.approvedAt),
      resolvedAt: toIsoString_(map.resolvedAt)
    });
  }
  return list;
}

function findComplaintEntry_(id) {
  const ensured = ensureSheetWithHeaders_(COMPLAINTS_SHEET_NAME_, COMPLAINTS_HEADERS_);
  const rows = ensured.sheet.getDataRange().getValues();
  const headers = rows[0].map(function(h) { return String(h || '').trim(); });
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0] || '').trim() !== id) continue;
    const all = readComplaintRows_();
    const found = all.find(function(c) { return c.id === id; });
    return { sheet: ensured.sheet, headers: headers, row: i + 1, complaint: found };
  }
  return null;
}

function writeComplaintRecord_(sheet, headers, row, complaint) {
  const map = {
    ID: complaint.id,
    CandidateToken: complaint.candidateToken,
    Category: complaint.category || complaint.department || '',
    Department: complaint.department || 'HR',
    Route: complaint.route || '',
    Block: complaint.block || '',
    Details: complaint.details || '',
    Priority: complaint.priority || 'standard',
    Status: complaint.status || 'Open',
    CreatedAt: complaint.createdAt || '',
    UpdatedAt: complaint.updatedAt || '',
    AuditJSON: JSON.stringify(complaint.auditLog || []),
    RepliesJSON: JSON.stringify(complaint.replies || []),
    LastReplyAt: complaint.lastReplyAt || '',
    LastReplyBy: complaint.lastReplyBy || '',
    Escalated: !!complaint.escalated,
    EscalatedAt: complaint.escalatedAt || '',
    EscalationNote: complaint.escalationNote || '',
    assignedDepartment: complaint.assignedDepartment || '',
    forwardedAt: complaint.forwardedAt || '',
    departmentStatus: complaint.departmentStatus || 'Pending HR Review',
    approvedBy: complaint.approvedBy || '',
    approvedAt: complaint.approvedAt || '',
    resolvedAt: complaint.resolvedAt || ''
  };
  const values = headers.map(function(h) { return map[h] !== undefined ? map[h] : ''; });
  if (row > 0) sheet.getRange(row, 1, 1, values.length).setValues([values]);
  else sheet.appendRow(values);
}

function handleCreateComplaintAction_(payload) {
  const c = payload.complaint || payload;
  const id = String(c.id || ('TNGL-' + Math.random().toString(36).slice(2, 6).toUpperCase())).trim();
  const ensured = ensureSheetWithHeaders_(COMPLAINTS_SHEET_NAME_, COMPLAINTS_HEADERS_);
  const now = new Date().toISOString();
  const department = COMPLAINTS_DEPARTMENTS_.indexOf(c.department) !== -1 ? c.department : 'HR';
  const record = {
    id: id,
    candidateToken: String(c.candidateToken || '').trim(),
    category: String(c.category || department).trim(),
    department: department,
    route: String(c.route || '').trim(),
    block: String(c.block || '').trim(),
    details: String(c.details || '').trim(),
    priority: (department === 'Security' || /\b(safety|unsafe|injury|threat|emergency)\b/i.test(c.details || '')) ? 'fast-track' : 'standard',
    status: 'Open',
    createdAt: String(c.createdAt || now),
    updatedAt: now,
    auditLog: [{ timestamp: now, type: 'created', department: department, status: 'Open', operatorLabel: 'Candidate intake' }],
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
    resolvedAt: ''
  };
  writeComplaintRecord_(ensured.sheet, ensured.headers, 0, record);
  const emailRes = sendComplaintNotificationEmail_(record, 'logged', record.details);
  return {
    ok: true,
    complaint: record,
    emailSent: emailRes.emailSent,
    emailStatus: emailRes.emailStatus
  };
}

function handleReplyComplaintAction_(payload) {
  const entry = findComplaintEntry_(String(payload.id || '').trim());
  if (!entry) throw new Error('Complaint was not found.');
  const now = String(payload.updatedAt || new Date().toISOString());
  const reply = {
    id: 'rep_' + Date.now(),
    author: String(payload.author || 'HR / Ops').trim(),
    role: String(payload.role || 'hr').trim(),
    message: String(payload.message || '').trim(),
    timestamp: now
  };
  if (!reply.message) throw new Error('Reply message is required.');
  entry.complaint.replies = (entry.complaint.replies || []).concat([reply]);
  entry.complaint.lastReplyAt = now;
  entry.complaint.lastReplyBy = reply.author;
  entry.complaint.updatedAt = now;
  entry.complaint.auditLog = (entry.complaint.auditLog || []).concat([{ timestamp: now, type: 'reply', status: entry.complaint.status, reason: reply.message, operatorLabel: reply.author }]);
  writeComplaintRecord_(entry.sheet, entry.headers, entry.row, entry.complaint);
  const emailRes = sendComplaintNotificationEmail_(entry.complaint, 'replied', `${reply.author}: ${reply.message}`);
  return {
    ok: true,
    complaint: entry.complaint,
    emailSent: emailRes.emailSent,
    emailStatus: emailRes.emailStatus
  };
}

function handleForwardComplaintAction_(payload) {
  const entry = findComplaintEntry_(String(payload.id || '').trim());
  if (!entry) throw new Error('Complaint was not found.');
  const dept = String(payload.assignedDepartment || payload.department || 'HR').trim();
  const now = String(payload.forwardedAt || new Date().toISOString());
  entry.complaint.assignedDepartment = dept;
  entry.complaint.department = dept;
  entry.complaint.forwardedAt = now;
  entry.complaint.departmentStatus = 'Pending Dept Action';
  entry.complaint.status = 'Forwarded';
  entry.complaint.updatedAt = now;
  entry.complaint.auditLog = (entry.complaint.auditLog || []).concat([{ timestamp: now, type: 'forward', toDepartment: dept, reason: String(payload.note || 'Forwarded to department'), status: 'Forwarded', operatorLabel: String(payload.operatorLabel || 'Site HR') }]);
  writeComplaintRecord_(entry.sheet, entry.headers, entry.row, entry.complaint);
  return { ok: true, complaint: entry.complaint };
}

function handleTransferComplaintAction_(payload) {
  return handleForwardComplaintAction_(Object.assign({}, payload, { assignedDepartment: payload.department }));
}

function handleApproveComplaintAction_(payload) {
  const entry = findComplaintEntry_(String(payload.id || '').trim());
  if (!entry) throw new Error('Complaint was not found.');
  const resolutionNote = String(payload.resolutionNote || '').trim();
  if (!resolutionNote) throw new Error('Resolution note is required.');
  const approver = String(payload.approvedBy || 'Department Lead').trim();
  const now = String(payload.approvedAt || new Date().toISOString());
  entry.complaint.departmentStatus = 'Approved / Solved';
  entry.complaint.status = 'Approved';
  entry.complaint.approvedBy = approver;
  entry.complaint.approvedAt = now;
  entry.complaint.resolvedAt = now;
  entry.complaint.updatedAt = now;
  entry.complaint.auditLog = (entry.complaint.auditLog || []).concat([{ timestamp: now, type: 'approve', status: 'Approved', reason: resolutionNote, operatorLabel: approver }]);
  writeComplaintRecord_(entry.sheet, entry.headers, entry.row, entry.complaint);
  const emailRes = sendComplaintNotificationEmail_(entry.complaint, 'resolved', resolutionNote);
  return {
    ok: true,
    complaint: entry.complaint,
    emailSent: emailRes.emailSent,
    emailStatus: emailRes.emailStatus
  };
}

function handleUpdateComplaintStatusAction_(payload) {
  const entry = findComplaintEntry_(String(payload.id || '').trim());
  if (!entry) throw new Error('Complaint was not found.');
  const nextStatus = String(payload.status || 'Resolved').trim();
  const actor = String(payload.operatorLabel || 'HR / Ops').trim();
  const now = new Date().toISOString();
  entry.complaint.status = nextStatus;
  entry.complaint.updatedAt = now;
  if (nextStatus === 'Resolved' || nextStatus === 'Approved') {
    entry.complaint.departmentStatus = 'Approved / Solved';
    entry.complaint.approvedBy = actor;
    entry.complaint.approvedAt = now;
    entry.complaint.resolvedAt = now;
  }
  entry.complaint.auditLog = (entry.complaint.auditLog || []).concat([{ timestamp: now, type: 'status', status: nextStatus, operatorLabel: actor }]);
  writeComplaintRecord_(entry.sheet, entry.headers, entry.row, entry.complaint);
  const emailRes = (nextStatus === 'Resolved' || nextStatus === 'Approved')
    ? sendComplaintNotificationEmail_(entry.complaint, 'resolved', payload.resolutionNote || `Marked ${nextStatus} by ${actor}`)
    : { emailSent: false, emailStatus: 'Skipped: status update' };
  return {
    ok: true,
    complaint: entry.complaint,
    emailSent: emailRes.emailSent,
    emailStatus: emailRes.emailStatus
  };
}

function handleEscalateComplaintAction_(payload) {
  const entry = findComplaintEntry_(String(payload.id || '').trim());
  if (!entry) throw new Error('Complaint was not found.');
  const now = String(payload.updatedAt || new Date().toISOString());
  entry.complaint.escalated = true;
  entry.complaint.escalatedAt = now;
  entry.complaint.escalationNote = String(payload.note || 'Escalated').trim();
  entry.complaint.updatedAt = now;
  entry.complaint.auditLog = (entry.complaint.auditLog || []).concat([{ timestamp: now, type: 'escalate', status: entry.complaint.status, reason: entry.complaint.escalationNote, operatorLabel: String(payload.operatorLabel || 'HR / Ops') }]);
  writeComplaintRecord_(entry.sheet, entry.headers, entry.row, entry.complaint);
  return { ok: true, complaint: entry.complaint };
}

function handleDeleteComplaintAction_(payload) {
  const entry = findComplaintEntry_(String(payload.id || '').trim());
  if (!entry) throw new Error('Complaint was not found.');
  entry.sheet.deleteRow(entry.row);
  return { ok: true, deletedId: entry.complaint.id };
}

// ==================== ALERTS & BROADCASTS ====================
function readAlertRows_() {
  const ensured = ensureSheetWithHeaders_(ALERTS_SHEET_NAME_, ALERTS_HEADERS_);
  const rows = ensured.sheet.getDataRange().getValues();
  if (rows.length < 2) return [];
  const headers = rows[0].map(function(h) { return String(h || '').trim(); });
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const map = rowToMap_(headers, rows[i]);
    if (!map.ID) continue;
    list.push({
      id: String(map.ID),
      title: String(map.Title || ''),
      body: String(map.Message || ''),
      severity: String(map.Severity || 'Safety'),
      audience: String(map.Audience || 'all'),
      status: String(map.Status || 'Active'),
      createdAt: map.CreatedAt ? Number(map.CreatedAt) || toIsoString_(map.CreatedAt) : '',
      expiresAt: map.ExpiresAt ? Number(map.ExpiresAt) || toIsoString_(map.ExpiresAt) : '',
      expiredAt: toIsoString_(map.ExpiredAt)
    });
  }
  return list;
}

function handlePublishAlertAction_(payload) {
  const msg = String(payload.broadcast || payload.message || '').trim();
  PropertiesService.getScriptProperties().setProperty(BROADCAST_PROP_KEY_, msg);
  if (msg) {
    const ensured = ensureSheetWithHeaders_(ALERTS_SHEET_NAME_, ALERTS_HEADERS_);
    const id = String(payload.id || ('al_' + Date.now()));
    const createdAt = payload.createdAt || Date.now();
    const expiresAt = payload.expiresAt || (Number(createdAt) + 24 * 60 * 60 * 1000);
    ensured.sheet.appendRow([
      id,
      String(payload.title || 'Site Notice'),
      msg,
      String(payload.severity || 'Safety'),
      String(payload.audience || 'all'),
      'Active',
      createdAt,
      expiresAt,
      ''
    ]);
  }
  return { ok: true };
}

function handleExpireAlertAction_(payload) {
  const now = new Date().toISOString();
  PropertiesService.getScriptProperties().setProperty(BROADCAST_PROP_KEY_, '');
  const ensured = ensureSheetWithHeaders_(ALERTS_SHEET_NAME_, ALERTS_HEADERS_);
  const rows = ensured.sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (!payload.id || String(rows[i][0]) === String(payload.id)) {
      ensured.sheet.getRange(i + 1, 6).setValue('Expired');
      ensured.sheet.getRange(i + 1, 9).setValue(now);
    }
  }
  return { ok: true, expiredAt: now };
}

function handleSyncAlertsAction_(payload) {
  return { ok: true };
}

// ==================== DOCUMENTS ====================
function handleUploadDocumentAction_(payload) {
  const token = String(payload.token || '').trim();
  const folderId = PropertiesService.getScriptProperties().getProperty('TNGL_DOCUMENT_FOLDER_ID');
  if (!folderId) throw new Error('Set TNGL_DOCUMENT_FOLDER_ID script property.');
  const bytes = Utilities.base64Decode(String(payload.contentBase64 || ''));
  const file = DriveApp.getFolderById(folderId).createFile(Utilities.newBlob(bytes, String(payload.mimeType), String(payload.fileName)));
  const now = new Date().toISOString();
  const doc = {
    fileId: file.getId(),
    documentType: String(payload.documentType || 'other'),
    fileName: String(payload.fileName || 'document'),
    mimeType: String(payload.mimeType || 'application/pdf'),
    sizeBytes: bytes.length,
    fileUrl: file.getUrl(),
    uploadedAt: now,
    updatedAt: now,
    status: 'Uploaded',
    remarks: '',
    reviewedBy: ''
  };
  const ensured = ensureSheetWithHeaders_(DOCUMENTS_SHEET_NAME_, DOCUMENTS_HEADERS_);
  ensured.sheet.appendRow([token, doc.fileId, doc.documentType, doc.fileName, doc.mimeType, doc.sizeBytes, doc.fileUrl, doc.status, '', '', now, now]);
  return { ok: true, document: doc };
}

function handleReviewDocumentAction_(payload) {
  const now = String(payload.updatedAt || new Date().toISOString());
  return { ok: true, review: { fileId: payload.fileId, status: payload.status, remarks: payload.remarks || '', reviewedBy: payload.reviewedBy || 'HR', updatedAt: now } };
}

function handleResubmitDocumentAction_(payload) {
  const now = String(payload.updatedAt || new Date().toISOString());
  return { ok: true, document: { fileId: payload.fileId, status: 'Under Review', fileUrl: payload.fileUrl || '', fileName: payload.fileName || 'Updated Document', updatedAt: now } };
}

// ==================== UTILITIES & ONE-CLICK MAIL TEST ====================
function rowToMap_(headers, row) {
  const map = {};
  headers.forEach(function(h, idx) { map[h] = row[idx]; });
  return map;
}

function formatDojCell_(dojValue) {
  if (dojValue instanceof Date && !isNaN(dojValue.getTime())) {
    return Utilities.formatDate(dojValue, Session.getScriptTimeZone(), 'dd MMM yyyy');
  }
  return String(dojValue || '');
}

function computeElapsedDaysFromDoj_(dojValue, fallbackDays) {
  if (!dojValue) return Math.max(0, Number(fallbackDays) || 0);
  const parsed = new Date(dojValue);
  if (isNaN(parsed.getTime())) return Math.max(0, Number(fallbackDays) || 0);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dojDay = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  return Math.max(0, Math.floor((today.getTime() - dojDay.getTime()) / (1000 * 60 * 60 * 24)));
}

function computeStatusFromSteps_(role, steps, elapsedDays) {
  const due = role === 'intern' ? { in_1: 1, in_2: 1, in_3: 2, in_4: 3 } : { nj_1: 1, nj_2: 1, nj_3: 2, nj_4: 3, nj_5: 4 };
  const keys = Object.keys(due);
  if (keys.filter(function(k) { return !!steps[k]; }).length >= keys.length) return 'Cleared';
  const day = elapsedDays + 1;
  return keys.some(function(k) { return !steps[k] && day > due[k]; }) ? 'Overdue' : 'On Track';
}

function toIsoString_(val) {
  if (val instanceof Date && !isNaN(val.getTime())) return val.toISOString();
  return String(val || '');
}

function safeParse_(value, fallback) {
  try {
    const parsed = JSON.parse(value || '');
    return parsed || fallback;
  } catch (e) {
    return fallback;
  }
}

function jsonOutput_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function errorMessage_(err) {
  return err && err.message ? String(err.message) : String(err);
}

function escapeHtml_(value) {
  return String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function testMailDispatch() {
  const activeEmail = Session.getActiveUser().getEmail();
  if (!activeEmail) {
    throw new Error('Could not resolve Session.getActiveUser().getEmail().');
  }
  const result = sendOnboardingCredentialsEmail_({
    token: 'TNGL-TEST01',
    name: 'Test Candidate',
    email: activeEmail,
    role: 'new_joinee',
    doj: '08 Dec 2026',
    passcode: generateSixDigitPasscode_(),
    BGV_Status: 'Cleared',
    Resignation_Status: 'Approved',
    HR_Verified: true,
    myJSW_Issued: false
  });
  Logger.log('testMailDispatch result: ' + JSON.stringify(result));
  return result;
}
