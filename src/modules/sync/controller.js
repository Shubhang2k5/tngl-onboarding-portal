// ==================== GOOGLE SHEETS LIVE SYNC HELPERS ====================
let isSyncingFromSheet = false;
let activeSheetPostCount = 0;
let sheetSyncStatus = 'unconfirmed';

function beginSheetMutation() {
  activeSheetPostCount += 1;
  localEditLockUntil = Date.now() + 15000;
}

function endSheetMutation() {
  activeSheetPostCount = Math.max(0, activeSheetPostCount - 1);
  localEditLockUntil = Date.now() + 6000;
}
let sheetEmailStatus = 'unconfirmed';
let sheetConnectionVersion = 0;
let hasUnconfirmedRosterEdits =
  TNGLStorage.getItem(STORAGE_KEYS.rosterSyncPending) === 'true';

function getSheetSyncStatusLabel() {
  if (!googleSheetUrl) return 'not connected';
  return {
    syncing: 'syncing',
    confirmed: 'confirmed',
    unconfirmed: 'unconfirmed',
    failed: 'failed'
  }[sheetSyncStatus] || 'unconfirmed';
}

function updateSheetButtonUi() {
  const btn = document.getElementById('sheetSyncBtn');
  if (btn && googleSheetUrl) {
    const syncLabels = {
      syncing: '● Syncing…',
      confirmed: '● Sync Confirmed',
      unconfirmed: '● Sync Unconfirmed',
      failed: '● Sync Failed'
    };
    btn.textContent = syncLabels[sheetSyncStatus] || syncLabels.unconfirmed;
    btn.style.background = sheetSyncStatus === 'failed' ? '#C8102E'
      : sheetSyncStatus === 'confirmed' ? '#047857'
        : sheetSyncStatus === 'syncing' ? '#475569' : '#B45309';
    btn.style.color = '#FFFFFF';
  } else if (btn) {
    btn.textContent = 'Connect Sheet';
    btn.style.background = 'rgba(16,185,129,0.2)';
    btn.style.color = '#6EE7B7';
  }
  const subtitle = document.getElementById('heroSubtitle');
  if (subtitle) subtitle.textContent = `HR sync ${getSheetSyncStatusLabel()}`;
}

function setSheetEmailStatus(status, detail) {
  sheetEmailStatus = status;
  const statusText = {
    'dry-run': 'Email request held locally; no email was sent (dry-run enabled).',
    pending: 'Email request sent; awaiting Apps Script confirmation.',
    confirmed: 'Apps Script confirmed the email request; recipient mailbox delivery is not independently verified.',
    failed: 'Apps Script rejected the email request.',
    unconfirmed: 'Email request confirmation is unavailable.'
  };
  const el = document.getElementById('sheetEmailDeliveryStatus');
  if (el) {
    const suffix = detail ? ` ${detail}` : '';
    el.textContent = `${statusText[status] || statusText.unconfirmed}${suffix}`;
  }
}

function emailRequestNotice() {
  if (!emailDryRunEnabled && !googleSheetUrl) {
    return 'Email request not sent; no Apps Script endpoint is configured.';
  }
  if (sheetEmailStatus === 'dry-run') return 'Email request held in local dry-run; no email was sent.';
  if (sheetEmailStatus === 'pending') return 'Email request sent; awaiting Apps Script confirmation.';
  if (sheetEmailStatus === 'confirmed') return 'Apps Script confirmed the email request; recipient delivery is unconfirmed.';
  if (sheetEmailStatus === 'failed') return 'Apps Script rejected the email request.';
  return 'Email request confirmation is unavailable.';
}

function openSheetConnectModal() {
  if (typeof isCandidatePortalMode === 'function' && isCandidatePortalMode()) return;
  if (typeof TNGLAuthService === 'undefined' || !TNGLAuthService.getHrSession()) return;
  const workspace = document.getElementById('workspaceWrap');
  if (workspace && workspace.classList.contains('mode-mobile') && typeof setViewMode === 'function') {
    setViewMode('split');
  }
  document.getElementById('sheetWebAppInput').value = googleSheetUrl || '';
  document.getElementById('sheetEmailDryRunInput').checked = emailDryRunEnabled;
  setSheetEmailStatus(sheetEmailStatus);
  openOverlay('sheetConnectOverlay');
}

async function saveGoogleSheetUrl(e) {
  e.preventDefault();
  const val = document.getElementById('sheetWebAppInput').value.trim();
  if (!val) return;
  googleSheetUrl = val;
  emailDryRunEnabled = document.getElementById('sheetEmailDryRunInput').checked;
  sheetConnectionVersion++;
  localEditLockUntil = Date.now() + 8000;
  hasUnconfirmedRosterEdits = false;
  sheetSyncStatus = 'unconfirmed';
  TNGLStorage.setItem(STORAGE_KEYS.sheetUrl, val);
  TNGLStorage.setItem(STORAGE_KEYS.emailDryRun, String(emailDryRunEnabled));
  TNGLStorage.setItem(STORAGE_KEYS.rosterSyncPending, 'false');
  updateSheetButtonUi();
  closeOverlay('sheetConnectOverlay');
  const result = await postToGoogleSheet({ action: 'syncAll', joinees });
  showToast(result.status === 'confirmed'
    ? 'Sheet sync confirmed by Apps Script'
    : result.status === 'failed'
      ? 'Apps Script rejected the roster sync'
      : 'Sheet URL saved; sync confirmation unavailable');
}

function disconnectGoogleSheet() {
  googleSheetUrl = '';
  sheetConnectionVersion++;
  TNGLStorage.setItem(STORAGE_KEYS.sheetUrl, '');
  sheetSyncStatus = 'unconfirmed';
  updateSheetButtonUi();
  closeOverlay('sheetConnectOverlay');
  showToast('Disconnected sheet');
}

async function postToGoogleSheet(payload) {
  const prepared = TNGLEmailSafety.preparePayload(payload, emailDryRunEnabled);
  const { emailRequest, emailSuppressed, outgoingPayload, skipRequest } = prepared;
  const requestVersion = sheetConnectionVersion;
  const rosterWrite = ['upsert', 'delete', 'syncAll'].includes(payload.action);
  const wasRosterSyncPending = hasUnconfirmedRosterEdits;

  if (rosterWrite) {
    hasUnconfirmedRosterEdits = true;
    TNGLStorage.setItem(STORAGE_KEYS.rosterSyncPending, 'true');
  }

  if (emailSuppressed) {
    setSheetEmailStatus('dry-run');
    if (skipRequest) return { status: 'dry-run', emailStatus: 'dry-run' };
  } else if (emailRequest) {
    setSheetEmailStatus('pending');
  }

  if (!googleSheetUrl) {
    if (emailRequest && !emailSuppressed) setSheetEmailStatus('unconfirmed', 'No endpoint is configured.');
    return { status: 'unconfigured', emailStatus: emailRequest ? 'unconfirmed' : undefined };
  }

  if (!wasRosterSyncPending || payload.action === 'syncAll') {
    sheetSyncStatus = 'syncing';
  }
  updateSheetButtonUi();
  if (rosterWrite && !navigator.onLine) hasUnconfirmedRosterEdits = true;
  try {
    if (outgoingPayload && typeof outgoingPayload === 'object' && !outgoingPayload.hrPasscode && typeof sessionStorage !== 'undefined') {
      const hrPasscode = sessionStorage.getItem('tngl_hr_passcode');
      if (hrPasscode) outgoingPayload.hrPasscode = hrPasscode;
    }
    const { status, data: responseData, detail } =
      await TNGLAppsScriptClient.post(googleSheetUrl, outgoingPayload);

    if (requestVersion === sheetConnectionVersion) {
      sheetSyncStatus = status;
      if (rosterWrite) {
        hasUnconfirmedRosterEdits = status !== 'confirmed';
        TNGLStorage.setItem(
          STORAGE_KEYS.rosterSyncPending,
          String(hasUnconfirmedRosterEdits)
        );
      }
      updateSheetButtonUi();
      if (emailRequest && !emailSuppressed) setSheetEmailStatus(status, detail);
    }
    return { status, data: responseData, detail, emailStatus: emailRequest ? (emailSuppressed ? 'dry-run' : (responseData && responseData.emailStatus) || status) : undefined };
  } catch (error) {
    if (requestVersion === sheetConnectionVersion) {
      sheetSyncStatus = 'unconfirmed';
      if (rosterWrite) {
        hasUnconfirmedRosterEdits = true;
        TNGLStorage.setItem(STORAGE_KEYS.rosterSyncPending, 'true');
      }
      updateSheetButtonUi();
      if (emailRequest && !emailSuppressed) setSheetEmailStatus('unconfirmed', 'The response could not be read.');
      showToast('Sheet sync could not be confirmed; local changes are retained.');
    }
    return { status: 'unconfirmed', error };
  }
}

function syncJoineeToSheet(j, sendWelcomeEmail) {
  if (!j) return;
  if (typeof TNGLAuthService !== 'undefined' && typeof TNGLAuthService.normalizeComplianceFields === 'function') {
    TNGLAuthService.normalizeComplianceFields(j);
  }
  return postToGoogleSheet({
    action: 'upsert',
    joinee: j,
    sendWelcomeEmail: !!sendWelcomeEmail,
    portalUrl: getPersonalQrUrl(j)
  });
}

function deleteJoineeFromSheet(token) {
  if (!token) return;
  postToGoogleSheet({ action: 'delete', token });
}

function sendNudgeEmailViaSheet(email, subject, body) {
  if (!email) {
    setSheetEmailStatus('unconfirmed', 'No recipient email is configured.');
    return { status: 'unconfirmed', emailStatus: 'unconfirmed' };
  }
  return postToGoogleSheet({ action: 'nudge', email, subject, body });
}

async function loadFromGoogleSheet(silent) {
  if (!googleSheetUrl || isSyncingFromSheet) return;
  const requestVersion = sheetConnectionVersion;
  let explicitFailure = false;
  const activeEl = document.activeElement;
  const isEditingInput = activeEl && ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName);
  const hasOpenOverlay = !!document.querySelector('.overlay.open, .overlay.active, .modal.active');
  if (silent && (activeSheetPostCount > 0 || Date.now() < localEditLockUntil || isEditingInput || hasOpenOverlay)) return;

  isSyncingFromSheet = true;
  if (!silent) {
    sheetSyncStatus = 'syncing';
    updateSheetButtonUi();
  }
  try {
    const cacheBustUrl = googleSheetUrl + (googleSheetUrl.includes('?') ? '&' : '?') + '_t=' + Date.now();
    const data = await TNGLAppsScriptClient.get(cacheBustUrl);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Invalid Sheet response');
    }
    if (data.ok === false) {
      explicitFailure = true;
      const errorMessage = typeof data.error === 'string' && data.error.trim()
        ? data.error.trim()
        : typeof data.message === 'string' && data.message.trim()
          ? data.message.trim()
          : 'Apps Script returned an error response';
      throw new Error(errorMessage);
    }
    if (requestVersion !== sheetConnectionVersion) return;
    if (!hasUnconfirmedRosterEdits) {
      sheetSyncStatus = data.ok === true ? 'confirmed' : 'unconfirmed';
      updateSheetButtonUi();
    }
    if (silent && (activeSheetPostCount > 0 || Date.now() < localEditLockUntil || isEditingInput || hasOpenOverlay)) return;

    let broadcastUpdated = false;
    const canApplyRemoteBroadcast = !silent || Date.now() >= broadcastLockUntil;
    if (canApplyRemoteBroadcast && data && typeof data.broadcast === 'string' && data.broadcast.trim()) {
      const rawMsg = data.broadcast.trim();
      if (rawMsg !== lastBroadcastRaw) {
        lastBroadcastRaw = rawMsg;
        const parts = rawMsg.split(':');
        const formatted = parts.length > 1
          ? `<strong>${escapeHtml(parts[0])}:</strong>${escapeHtml(parts.slice(1).join(':'))}`
          : `<strong>Update:</strong> ${escapeHtml(rawMsg)}`;
        if (formatted !== activeBroadcastHtml) {
          activeBroadcastHtml = formatted;
          broadcastDismissed = false;
          TNGLStorage.setItem('tngl_broadcast_text', rawMsg);
          activeBroadcastMeta = {
            createdAt: data.broadcastCreatedAt || Date.now(),
            expiresAt: data.broadcastExpiresAt || null
          };
          TNGLStorage.setJson('tngl_broadcast_meta', activeBroadcastMeta);
          broadcastUpdated = true;
        }
      }
    }

    let alertsUpdated = false;
    if (data && Array.isArray(data.alerts) && (!silent || Date.now() >= localEditLockUntil)) {
      const localAlerts = hasPersistedAlertState ? teamsAlerts : [];
      const localById = Object.fromEntries(localAlerts.map(a => [String(a.id), a]));
      const mergedRemoteAlerts = data.alerts
        .filter(remoteAl =>
          !deletedAlertIds.has(String(remoteAl.id)) &&
          remoteAl.id !== 'al_1' && remoteAl.id !== 'al_2'
        )
        .map(remoteAl => {
          const localAl = localById[String(remoteAl.id)];
          return {
            ...remoteAl,
            ...(localAl && localAl.replied ? {
              replied: true,
              reply: localAl.reply,
              repliedAt: localAl.repliedAt,
              joineeToken: localAl.joineeToken || remoteAl.joineeToken,
              category: localAl.category || remoteAl.category
            } : {}),
            resolved: localAl ? (localAl.resolved || !!remoteAl.resolved) : !!remoteAl.resolved
          };
        });
      const remoteIds = new Set(mergedRemoteAlerts.map(a => String(a.id)));
      const localOnlyAlerts = localAlerts.filter(a => !remoteIds.has(String(a.id)));
      const combinedAlerts = [...localOnlyAlerts, ...mergedRemoteAlerts].slice(0, 60);
      const alertStateChanged = JSON.stringify(combinedAlerts) !== JSON.stringify(teamsAlerts);

      if (alertStateChanged || !hasPersistedAlertState) {
        teamsAlerts = combinedAlerts;
        persistTeamsAlerts();
        alertsUpdated = alertStateChanged;
      }
    }

    if (window.TNGLComplaintsRepository && Array.isArray(data.complaints)) {
      const complaintsUpdated = TNGLComplaintsRepository.applyRemote(data.complaints);
      if (complaintsUpdated && activeTeamsTab === 'complaints') renderTeamsContent();

      // Feed answered HR replies into the matching candidate's Notification Panel
      let notifInjected = false;
      const readState = (typeof readStoredObject === 'function') ? readStoredObject('tngl_notif_read_ids') : {};
      data.complaints.forEach(c => {
        if (!c || !c.candidateToken) return;
        const tokUpper = String(c.candidateToken).trim().toUpperCase();
        const jMatch = joinees.find(x => String(x.token || '').trim().toUpperCase() === tokUpper);
        if (!jMatch) return;
        const replies = Array.isArray(c.replies) ? c.replies : [];
        const hrReplies = replies.filter(r => r && r.message && String(r.role || '').toLowerCase() !== 'candidate');
        if (!hrReplies.length) return;
        if (!Array.isArray(jMatch.notifications)) jMatch.notifications = [];
        const readKey = '$' + tokUpper.toLowerCase();
        const readIds = new Set(Array.isArray(readState[readKey]) ? readState[readKey].map(String) : []);
        hrReplies.forEach(r => {
          const notifId = `faq_reply_${c.id}_${r.at || c.lastReplyAt || 'hr'}`;
          if (!jMatch.notifications.some(n => String(n.id) === notifId)) {
            const qPreview = String(c.details || c.category || 'Your query').trim();
            jMatch.notifications.unshift({
              id: notifId,
              title: 'HR Reply to Your Query',
              body: `Q: ${qPreview}\nHR Reply: ${r.message}`,
              time: r.at ? new Date(r.at).toLocaleString() : 'HR Desk',
              unread: !readIds.has(notifId),
              urgent: false
            });
            notifInjected = true;
          }
        });
      });
      if (notifInjected && typeof renderMobileApp === 'function') {
        renderMobileApp();
      }
    }

    if (data.ok && Array.isArray(data.joinees) && data.joinees.length > 0 &&
        !hasUnconfirmedRosterEdits) {
      const remoteTokens = data.joinees.map(row =>
        row && typeof row.token === 'string' ? row.token : ''
      );
      const invalidTokens = remoteTokens.some(token => !token.trim() || token !== token.trim()) ||
        new Set(remoteTokens.map(token => token.toLowerCase())).size !== remoteTokens.length;
      const invalidJoinee = invalidTokens || data.joinees.some(row =>
        !row || typeof row.token !== 'string' || !row.token.trim() ||
        typeof row.name !== 'string' || !row.name.trim() ||
        (row.empId !== undefined && row.empId !== null && typeof row.empId !== 'string') ||
        (row.email !== undefined && row.email !== null && typeof row.email !== 'string') ||
        (row.department !== undefined && row.department !== null && typeof row.department !== 'string') ||
        !TNGLRosterSchema.validateOperations(row.operations) ||
        (row.docs !== undefined && row.docs !== null && (typeof row.docs !== 'object' || Array.isArray(row.docs))) ||
        (row.steps !== undefined && row.steps !== null && (typeof row.steps !== 'object' || Array.isArray(row.steps))) ||
        (Array.isArray(row.notifications) && row.notifications.some(notification =>
          !notification || typeof notification !== 'object' || Array.isArray(notification)
        )) ||
        (row.doj !== undefined && row.doj !== null && row.doj !== '' &&
          (typeof row.doj !== 'string' || !parseDojDate(row.doj)))
      );
      if (invalidJoinee) {
        sheetSyncStatus = 'failed';
        updateSheetButtonUi();
        if (!silent) showToast('Sheet data has invalid candidate fields; roster not updated');
        return;
      }

      const sessionToken = typeof TNGLAuthService !== 'undefined' && TNGLAuthService.getJoineeSession()
        ? TNGLAuthService.getJoineeSession().token
        : '';
      const urlToken = new URLSearchParams(window.location.search).get('token');
      const prevActiveToken = sessionToken || urlToken || TNGLStorage.getItem('tngl_active_joinee_token') || (getActiveJoinee() || {}).token;
      const activeFallbackCandidate = sessionToken
        ? joinees.find(x => String(x.token || '').trim().toUpperCase() === String(sessionToken).trim().toUpperCase())
        : null;
      const prevSnapshot = JSON.stringify(joinees.map(x => ({
        t: x.token, d: x.docs, s: x.steps, r: x.role, n: x.name, e: x.empId, doj: x.doj, email: x.email, dept: x.department, ops: x.operations || {}, nt: x.notifications || []
      })));

      const nowMs = Date.now();
      const unsyncedLocal = joinees.filter(localItem => {
        if (!localItem || !localItem.token) return false;
        const inRemote = data.joinees.some(remoteRow => String(remoteRow.token || '').toLowerCase() === String(localItem.token || '').toLowerCase());
        if (inRemote) return false;
        if (localItem.syncStatus === 'unsynced') return true;
        const idMatch = String(localItem.id || '').match(/^j_(\d{13})$/);
        const createdMs = localItem.createdAt ? Date.parse(localItem.createdAt) : (idMatch ? Number(idMatch[1]) : 0);
        const updatedMs = localItem.updatedAt ? Date.parse(localItem.updatedAt) : 0;
        const newestMs = Math.max(createdMs || 0, updatedMs || 0);
        return newestMs > 0 && (nowMs - newestMs) < 60000;
      });

      joinees = data.joinees.map((row, idx) => {
        const existing = joinees.find(x => x.token.toLowerCase() === row.token.toLowerCase());
        const prevNotifs = existing ? (existing.notifications || []) : [];
        const sheetNotifs = Array.isArray(row.notifications) ? row.notifications : [];
        const mergedNotifs = mergeSavedNotificationState(
          row.token,
          sheetNotifs.length ? sheetNotifs : prevNotifs
        );

        const newestNotificationChanged = mergedNotifs.length > 0 &&
          JSON.stringify(mergedNotifs[0]) !== JSON.stringify(prevNotifs[0]);
        if (silent && existing && existing.id === activeJoineeId && newestNotificationChanged) {
          const newest = mergedNotifs[0];
          if (newest && newest.unread) {
            document.getElementById('phoneNotifTitle').textContent = newest.title;
            document.getElementById('phoneNotifBody').textContent = newest.body;
            const pop = document.getElementById('phoneNotifPopup');
            pop.classList.add('visible');
            clearTimeout(phonePopupTimer);
            phonePopupTimer = setTimeout(() => pop.classList.remove('visible'), 6500);
          }
        }

        const cleanDoj = row.doj ? formatCleanDoj(row.doj) : (existing ? existing.doj : '03 Dec 2026');

        return {
          id: existing ? existing.id : ('j_gs_' + Date.now() + '_' + idx),
          token: row.token,
          name: row.name,
          empId: row.empId || (existing ? existing.empId : 'TNGL'),
          email: row.email || (existing ? existing.email : ''),
          department: row.department || (existing ? existing.department : ''),
          operations: row.operations || (existing ? existing.operations : {}),
          role: row.role === 'intern' ? 'intern' : 'new_joinee',
          doj: cleanDoj,
          daysSinceDoj: computeDaysSinceDoj(cleanDoj, existing ? existing.daysSinceDoj : row.daysSinceDoj),
          docs: row.docs || (existing ? existing.docs : {}),
          steps: row.steps || (existing ? existing.steps : {}),
          notifications: mergedNotifs,
          emailStatus: row.emailStatus || (existing ? existing.emailStatus : undefined),
          lastEmailSentAt: row.lastEmailSentAt || (existing ? existing.lastEmailSentAt : undefined),
          bgvVerified: row.bgvVerified !== undefined ? row.bgvVerified : (existing ? existing.bgvVerified : undefined),
          bgvStatus: row.bgvStatus || (existing ? existing.bgvStatus : undefined),
          BGV_Status: row.BGV_Status || (existing ? existing.BGV_Status : undefined),
          backgroundVerification: row.backgroundVerification || (existing ? existing.backgroundVerification : undefined),
          syncStatus: 'synced'
        };
      });
      if (unsyncedLocal.length) {
        joinees = [...unsyncedLocal, ...joinees];
      }
      const currentSession = typeof TNGLAuthService !== 'undefined' ? TNGLAuthService.getJoineeSession() : null;
      if (currentSession && currentSession.authSource === 'sheet' && currentSession.token) {
        const stillActive = data.joinees.some(row => String(row.token || '').trim().toUpperCase() === String(currentSession.token).trim().toUpperCase());
        if (!stillActive && typeof window.enforceLiveSessionOrLock === 'function') {
          window.enforceLiveSessionOrLock();
        }
      }
      if (activeFallbackCandidate && !joinees.some(x => String(x.token || '').trim().toUpperCase() === String(activeFallbackCandidate.token || '').trim().toUpperCase())) {
        joinees.unshift(activeFallbackCandidate);
      }

      const restored = prevActiveToken && joinees.find(x => x.token.toLowerCase() === prevActiveToken.toLowerCase());
      if (restored) {
        activeJoineeId = restored.id;
      } else if (!joinees.find(x => x.id === activeJoineeId)) {
        activeJoineeId = joinees[0].id;
      }
      persistActiveJoineeSelection(getActiveJoinee());

      const nextSnapshot = JSON.stringify(joinees.map(x => ({
        t: x.token, d: x.docs, s: x.steps, r: x.role, n: x.name, e: x.empId, doj: x.doj, email: x.email, dept: x.department, ops: x.operations || {}, nt: x.notifications || []
      })));
      if (!silent || prevSnapshot !== nextSnapshot || broadcastUpdated || alertsUpdated) {
        renderAll();
      }
    } else if (broadcastUpdated || alertsUpdated) {
      if (broadcastUpdated) renderMobileApp();
      if (alertsUpdated) renderTeamsContent();
    }
  } catch (err) {
    if (requestVersion !== sheetConnectionVersion) return;
    explicitFailure = explicitFailure || !!(err && err.explicitFailure);
    sheetSyncStatus = explicitFailure ? 'failed' : 'unconfirmed';
    updateSheetButtonUi();
    if (!silent) {
      const detail = err instanceof Error ? `: ${err.message}` : '';
      showToast(`Sheet sync failed${detail}; displayed data may be stale`);
    }
  } finally {
    isSyncingFromSheet = false;
  }
}
