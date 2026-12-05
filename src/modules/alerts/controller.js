const DEFAULT_NOTICE_TTL_MS = 24 * 60 * 60 * 1000;
const BROADCAST_DURATION_MS = {
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '48h': 48 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000
};
const BROADCAST_SEVERITIES = ['Info', 'Safety', 'Urgent'];

function publishBroadcastAlert(options) {
  const opts = options || {};
  const rawTitle = String(opts.title || '').trim();
  const rawMsg = String(opts.message || '').trim();
  if (!rawMsg) {
    showToast('Enter a broadcast message before publishing.');
    return;
  }
  const severity = BROADCAST_SEVERITIES.includes(opts.severity) ? opts.severity : 'Safety';
  const audience = ['all', 'new_joinee', 'intern'].includes(opts.audience) ? opts.audience : 'all';
  const durationKey = Object.prototype.hasOwnProperty.call(BROADCAST_DURATION_MS, opts.durationKey)
    ? opts.durationKey
    : '24h';
  const createdAt = Date.now();
  const expiresAt = createdAt + BROADCAST_DURATION_MS[durationKey];
  const combinedRaw = rawTitle ? `${rawTitle}: ${rawMsg}` : rawMsg;

  broadcastLockUntil = createdAt + 7000;
  lastBroadcastRaw = combinedRaw;

  const parts = combinedRaw.split(':');
  const bodyHtml = parts.length > 1
    ? `<strong>${escapeHtml(parts[0])}:</strong>${escapeHtml(parts.slice(1).join(':'))}`
    : `<strong>${escapeHtml(severity)}:</strong> ${escapeHtml(combinedRaw)}`;
  activeBroadcastHtml = bodyHtml;
  broadcastDismissed = false;
  activeBroadcastMeta = { createdAt, expiresAt, severity, audience, durationKey, title: rawTitle };

  TNGLStorage.setItem('tngl_broadcast_text', combinedRaw);
  TNGLStorage.setJson('tngl_broadcast_meta', activeBroadcastMeta);
  if (typeof renderMobileApp === 'function') renderMobileApp();
  if (typeof renderTeamsContent === 'function') renderTeamsContent();
  postToGoogleSheet({
    action: 'setBroadcast',
    broadcast: combinedRaw,
    severity,
    audience,
    createdAt,
    expiresAt
  });
  showToast(`Alert published (${severity} · ${durationKey})`);
}

function expireBroadcastNow() {
  activeBroadcastMeta = {
    ...(activeBroadcastMeta || {}),
    createdAt: (activeBroadcastMeta && activeBroadcastMeta.createdAt) || Date.now(),
    expiresAt: Date.now() - 1000
  };
  TNGLStorage.setJson('tngl_broadcast_meta', activeBroadcastMeta);
  if (typeof renderMobileApp === 'function') renderMobileApp();
  if (typeof renderTeamsContent === 'function') renderTeamsContent();
  postToGoogleSheet({
    action: 'setBroadcast',
    broadcast: lastBroadcastRaw || '',
    expiresAt: activeBroadcastMeta.expiresAt
  });
  showToast('Site alert expired');
}

function publishBroadcastAlertFromUi() {
  const titleEl = document.getElementById('masterBroadcastTitle') || document.getElementById('alertsBroadcastTitle');
  const input = document.getElementById('masterBroadcastInput') || document.getElementById('alertsBroadcastMessage');
  const sevEl = document.getElementById('masterBroadcastSeverity') || document.getElementById('alertsBroadcastSeverity');
  const audEl = document.getElementById('masterBroadcastAudience') || document.getElementById('alertsBroadcastAudience');
  const expEl = document.getElementById('masterBroadcastExpiry') || document.getElementById('alertsBroadcastExpiry');
  publishBroadcastAlert({
    title: titleEl ? titleEl.value : '',
    message: input ? input.value : '',
    severity: sevEl ? sevEl.value : 'Safety',
    audience: audEl ? audEl.value : 'all',
    durationKey: expEl ? expEl.value : '24h'
  });
}

function parseNoticeTimestamp(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const trimmed = value.trim();
    if (/^\d+$/.test(trimmed)) return Number(trimmed);
    const parsed = Date.parse(trimmed);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return null;
}

function resolveNoticeExpiry(notice) {
  if (!notice || typeof notice !== 'object') return null;
  const createdAt = parseNoticeTimestamp(notice.createdAt);
  const rawExpiry = notice.expiresAt;
  if (rawExpiry !== undefined && rawExpiry !== null && rawExpiry !== '') {
    const parsedExpiry = parseNoticeTimestamp(rawExpiry);
    if (parsedExpiry !== null && parsedExpiry > 0) {
      if (parsedExpiry < 1e12) {
        return (createdAt !== null ? createdAt : Date.now()) + parsedExpiry;
      }
      return parsedExpiry;
    }
  }
  if (createdAt !== null) {
    return createdAt + DEFAULT_NOTICE_TTL_MS;
  }
  return null;
}

function isNoticeValid(notice, now = Date.now()) {
  if (!notice) return false;
  const expiresAt = resolveNoticeExpiry(notice);
  if (expiresAt === null) return true;
  return now < expiresAt;
}

function filterValidNotices(notices, now = Date.now()) {
  if (!Array.isArray(notices)) return [];
  return notices.filter(notice => isNoticeValid(notice, now));
}

function getOverdueNudgeCandidates() {
  return joinees
    .map(joinee => ({ j: joinee, ev: evaluateJoinee(joinee) }))
    .filter(({ ev }) => ev.isOverdue && !ev.isCleared);
}

function renderNudgeAudit(candidates) {
  const body = document.getElementById('nudgeAuditBody');
  if (!body) return;
  body.innerHTML = candidates.length ? `
    <div style="font-size:10.5px;color:#64748B;margin-bottom:8px;">
      ${candidates.length} candidate${candidates.length === 1 ? ' has' : 's have'} overdue steps.
      Email delivery remains subject to dry-run and Apps Script test-mode safeguards.
    </div>
    <div style="display:flex;flex-direction:column;gap:6px;max-height:42vh;overflow-y:auto;">
      ${candidates.map(({ j, ev }) => `
        <div style="padding:8px 10px;border:1px solid #E2E8F0;border-radius:8px;background:#F8FAFC;">
          <div style="font-size:11px;font-weight:700;color:#0F172A;">${escapeHtml(j.name)} · ${escapeHtml(getCandidateRoleLabel(j))}</div>
          <div style="font-size:10px;color:#64748B;">${escapeHtml(j.empId)} · ${escapeHtml(j.email || 'No email')}</div>
          <div style="font-size:10px;color:#B91C1C;margin-top:3px;">${escapeHtml(ev.missedSteps.map(step => step.title).join(', '))}</div>
        </div>
      `).join('')}
    </div>
    <div style="display:flex;justify-content:flex-end;margin-top:10px;">
      <button class="teams-btn-primary" onclick="dispatch6pmNudges(${candidates.length})">Queue ${candidates.length} Reminder${candidates.length === 1 ? '' : 's'}</button>
    </div>
  ` : '<div class="empty-state">No overdue candidates need a reminder.</div>';
}

function openNudgeAuditModal() {
  renderNudgeAudit(getOverdueNudgeCandidates());
  openOverlay('nudgeAuditOverlay');
}

async function dispatch6pmNudges(expectedCount) {
  const candidates = getOverdueNudgeCandidates();
  if (candidates.length !== expectedCount) {
    renderNudgeAudit(candidates);
    showToast('Roster changed; review the refreshed reminder list');
    return;
  }
  if (!candidates.length) {
    closeOverlay('nudgeAuditOverlay');
    showToast('No overdue candidates need a reminder');
    return;
  }
  const requests = candidates.map(({ j, ev }) => ({
    j,
    step: ev.nextStep
  }));
  await sendNudgeBatch(requests, '6:00 PM Nudge');
  closeOverlay('nudgeAuditOverlay');
}

async function sendNudgeBatch(requests, alertType) {
  localEditLockUntil = Date.now() + 8000;
  const results = await Promise.all(requests.map(async ({ j, step }) => {
    const stepTitle = step ? step.title : 'Site Clearance';
    const stepLocation = step
      ? `${step.location} (${step.timings})`
      : 'Site HR Desk';
    const stepDocs = step ? step.docs : 'Required ID & Offer Letter';
    pushJoineeNotification(
      j.id,
      `Reminder: ${stepTitle}`,
      `${stepLocation} · Carry: ${stepDocs}.`,
      true
    );
    const emailResult = await sendNudgeEmailViaSheet(
      j.email,
      `Action Required: ${stepTitle} — JSW Energy TNGL`,
      `Hello ${j.name},\n\nPending onboarding step: ${stepTitle}.\nPlease open the TNGL Onboarding Portal to view details and complete this step.\n\nPlease do not share your Candidate ID or Access Code with anyone.`
    );
    syncJoineeToSheet(j, false);
    return emailResult;
  }));
  const suppressedCount = results.filter(result => result.emailStatus === 'dry-run').length;
  const confirmedCount = results.filter(result => result.status === 'confirmed').length;
  const failedCount = results.filter(result =>
    result.status === 'failed' || result.emailStatus === 'failed'
  ).length;
  const unconfirmedCount = results.filter(result =>
    result.status === 'unconfirmed' ||
    result.status === 'unconfigured' ||
    result.emailStatus === 'unconfirmed'
  ).length;
  const outcomeSummary = [
    `${confirmedCount} confirmed`,
    `${suppressedCount} held in dry-run`,
    `${failedCount} failed`,
    `${unconfirmedCount} unconfirmed`
  ].join('; ');
  teamsAlerts.unshift({
    id: 'al_' + Date.now(),
    type: alertType,
    urgent: false,
    resolved: false,
    time: 'Just now',
    title: `Reminder requests for ${requests.length} candidate${requests.length === 1 ? '' : 's'}`,
    body: outcomeSummary
  });
  syncAlertsToSheet();
  renderAll();
  showToast(`Reminder requests recorded: ${outcomeSummary}`);
}

function openBottleneckModal() {
  const body = document.getElementById('bottleneckModalBody');
  if (!body) return;
  const bottleneck = computeTopBottleneck(
    isChecklistOwner(teamsOwnerFilter) ? teamsOwnerFilter : 'all'
  );
  if (!bottleneck) {
    body.innerHTML = '<div class="empty-state">No overdue bottleneck is active.</div>';
    openOverlay('bottleneckOverlay');
    return;
  }
  const history = bottleneckActionHistory[bottleneck.key];
  body.innerHTML = `
    <div style="font-size:11px;font-weight:700;color:#0F172A;">${escapeHtml(bottleneck.shortName)} · ${escapeHtml(bottleneck.owner)}</div>
    <div style="font-size:10.5px;color:#64748B;margin:3px 0 9px;">${bottleneck.stuckJoinees.length} candidate${bottleneck.stuckJoinees.length === 1 ? ' is' : 's are'} waiting on this step.</div>
    <div style="display:flex;flex-direction:column;gap:5px;max-height:32vh;overflow-y:auto;">
      ${bottleneck.stuckJoinees.map(({ joinee, step }) => `
        <div style="padding:7px 9px;border:1px solid #E2E8F0;border-radius:7px;">
          <div style="font-size:10.5px;font-weight:600;color:#1E293B;">${escapeHtml(joinee.name)} · ${escapeHtml(joinee.empId)}</div>
          <div style="font-size:10px;color:#64748B;">${escapeHtml(step.location)} · ${escapeHtml(getChecklistStepStatus(joinee, step))}</div>
        </div>
      `).join('')}
    </div>
    ${history && history.lastActionAt
      ? `<div style="font-size:10px;color:#64748B;margin-top:8px;">Last reminder request: ${new Date(history.lastActionAt).toLocaleString()}</div>`
      : ''}
    <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:10px;">
      ${history ? `<button class="teams-btn-secondary" onclick="resetBottleneckHistory('${escapeJs(bottleneck.key)}')">Reset History</button>` : ''}
      <button class="teams-btn-primary" onclick="executeBottleneckAction('nudge')">Nudge Stuck Candidates</button>
    </div>
  `;
  openOverlay('bottleneckOverlay');
}

function resetBottleneckHistory(stateKey) {
  if (stateKey) {
    delete bottleneckActionHistory[stateKey];
  } else {
    bottleneckActionHistory = {};
  }
  TNGLStorage.setJson('tngl_bottleneck_action_history', bottleneckActionHistory);
  showToast('Bottleneck reminder history reset');
  openBottleneckModal();
}

async function executeBottleneckAction(actionType) {
  if (actionType !== 'nudge') {
    showToast('Unsupported bottleneck action');
    return;
  }
  const bottleneck = computeTopBottleneck(
    isChecklistOwner(teamsOwnerFilter) ? teamsOwnerFilter : 'all'
  );
  if (!bottleneck) {
    closeOverlay('bottleneckOverlay');
    showToast('No overdue bottleneck is active');
    return;
  }
  const requests = bottleneck.stuckJoinees.map(({ joinee, step }) => ({ j: joinee, step }));
  bottleneckActionHistory[bottleneck.key] = {
    lastActionAt: Date.now(),
    candidateCount: requests.length
  };
  TNGLStorage.setJson('tngl_bottleneck_action_history', bottleneckActionHistory);
  await sendNudgeBatch(requests, 'Bottleneck Nudge');
  closeOverlay('bottleneckOverlay');
}

function syncAlertsToSheet() {
  localEditLockUntil = Date.now() + 8000;
  persistTeamsAlerts();
  postToGoogleSheet({ action: 'syncAlerts', alerts: teamsAlerts });
}

function markAllAlertsResolved() {
  teamsAlerts.forEach(a => { a.resolved = true; });
  syncAlertsToSheet();
  renderTeamsContent();
  showToast('Cleared all alerts');
}

function resolveSingleAlert(id) {
  const al = teamsAlerts.find(a => a.id === id);
  if (!al) return;
  al.resolved = true;
  syncAlertsToSheet();
  renderTeamsContent();
  showToast('Cleared');
}

function deleteSingleAlert(id) {
  deletedAlertIds.add(String(id));
  teamsAlerts = teamsAlerts.filter(a => String(a.id) !== String(id));
  persistDeletedAlertIds();
  syncAlertsToSheet();
  renderTeamsContent();
  showToast('Deleted');
}

function clearResolvedAlerts() {
  const before = teamsAlerts.length;
  teamsAlerts.filter(a => a.resolved).forEach(a => deletedAlertIds.add(String(a.id)));
  teamsAlerts = teamsAlerts.filter(a => !a.resolved);
  if (before === teamsAlerts.length) {
    showToast('Nothing cleared to remove');
    return;
  }
  persistDeletedAlertIds();
  syncAlertsToSheet();
  renderTeamsContent();
  showToast('Removed cleared alerts');
}

function openReportModal(preselectedCategory) {
  const appShell = document.getElementById('appShell');
  const overlay = document.getElementById('reportOverlay');
  if (appShell && overlay && overlay.parentElement !== appShell) {
    appShell.appendChild(overlay);
  }
  if (!preselectedCategory && overlay && (overlay.classList.contains('open') || overlay.classList.contains('active'))) {
    closeOverlay('reportOverlay');
    return;
  }
  document.querySelectorAll('.overlay.open, .overlay.active').forEach(openEl => {
    if (openEl.id && openEl.id !== 'reportOverlay') closeOverlay(openEl.id);
  });
  const catSelect = document.getElementById('reportCategory');
  const detailsArea = document.getElementById('reportDetails');
  if (catSelect) {
    if (preselectedCategory) {
      catSelect.value = preselectedCategory;
    } else if (!catSelect.value) {
      catSelect.value = 'Township Facility';
    }
  }
  if (detailsArea && !preselectedCategory) detailsArea.value = '';
  updateReportRouting();
  renderQuickCheckMatches();
  openOverlay('reportOverlay');
}

function updateReportRouting() {
  const catEl = document.getElementById('reportCategory');
  const category = catEl ? catEl.value : 'Township Facility';
  const submitButton = document.querySelector('#reportOverlay form button[type="submit"]');
  const routingHint = document.getElementById('reportRoutingHint');
  if (submitButton) submitButton.textContent = 'Submit Issue';
  if (routingHint) {
    routingHint.textContent = category === 'HR & Onboarding Docs'
      ? 'Sent to Site HR for onboarding assistance.'
      : 'Logged to Site Operations & HR queue automatically.';
  }
}

function renderQuickCheckMatches() {
  const panel = document.getElementById('quickCheckMatches');
  if (!panel) return;

  const joinee = getActiveJoinee();
  const category = document.getElementById('reportCategory').value;
  const details = document.getElementById('reportDetails').value.trim();
  const stopWords = new Set(['about', 'and', 'are', 'can', 'does', 'for', 'from', 'have', 'help', 'how', 'in', 'into', 'is', 'it', 'me', 'my', 'need', 'of', 'on', 'or', 'please', 'question', 'the', 'to', 'what', 'when', 'where', 'which', 'with']);
  const termsFrom = value => String(value || '').toLowerCase().match(/[a-z0-9]+/g) || [];
  const detailTerms = [...new Set(termsFrom(details).filter(term =>
    !stopWords.has(term) && (term.length > 2 || /^\d{2,}$/.test(term))
  ))];
  if (!details || details.length < 3 || !detailTerms.length) {
    panel.style.display = 'none';
    panel.innerHTML = '';
    return;
  }
  const categoryTerms = {
    'Shuttle Timing': ['bus', 'shuttle', 'route', 'timing', 'stop', 'township'],
    'Desk / Room Number': ['desk', 'room', 'office', 'contact', 'extension', 'hr', 'id', 'biometric'],
    'Document / Clearance Rule': ['document', 'clearance', 'rule', 'pass', 'id', 'safety', 'proof', 'offer'],
    'Missed Prior Step': ['missed', 'step', 'pending', 'overdue', 'day', 'checklist'],
    'Township Facility': ['township', 'facility', 'housing', 'dining', 'medical', 'sports', 'bus']
  }[category] || [];
  const specificDetailTerms = detailTerms.filter(term => !categoryTerms.includes(term));
  const matches = [];
  const addMatch = (source, title, answer, searchable, canMarkAnswered = true, historyPriority = 0) => {
    const searchText = String(searchable || `${title} ${answer}`).toLowerCase();
    const matchedDetailTerms = detailTerms.filter(term => searchText.includes(term));
    const matchedSpecificTerms = specificDetailTerms.filter(term => searchText.includes(term));
    const detailScore = matchedDetailTerms.length * 3;
    const categoryScore = categoryTerms.filter(term => searchText.includes(term)).length;
    const score = detailScore + categoryScore + historyPriority;
    const hasRelevantDetailMatch = specificDetailTerms.length
      ? matchedSpecificTerms.length > 0
      : matchedDetailTerms.length > 0;
    if (detailTerms.length ? hasRelevantDetailMatch : categoryScore >= 2) {
      matches.push({ source, title, answer, score, canMarkAnswered });
    }
  };

  const state = evaluateJoinee(joinee);
  (SITE_DATA.checklists[joinee.role] || SITE_DATA.checklists.new_joinee).forEach(step => {
    const done = !!(joinee.steps || {})[step.id];
    const dueDay = getStepDueDay(step);
    const status = done ? 'Completed' : dueDay < state.currentOnboardingDay
      ? 'Missed · Overdue'
      : dueDay > state.currentOnboardingDay
        ? `Upcoming · Unlocks Day ${dueDay}`
        : `Pending · Day ${dueDay}`;
    addMatch('Checklist', step.title,
      `Status: ${status}. Day: ${step.tag}. Location: ${step.location}. Timing: ${step.timings}. Bring: ${step.docs}. Contact: Ext. ${step.deskExt}.`,
      `${step.title} ${step.subtitle} ${step.tag} ${step.location} ${step.timings} ${step.docs} ${step.deskExt} ${status}`);
  });

  Object.keys(SITE_DATA.mapPins).forEach(key => {
    const pin = SITE_DATA.mapPins[key];
    addMatch('Site & Campus', pin.title, `${pin.desc} ${pin.meta}`, `${pin.title} ${pin.badge} ${pin.desc} ${pin.meta}`);
  });
  Object.keys(SITE_DATA.buses).forEach(direction => {
    SITE_DATA.buses[direction].forEach(bus => {
      const label = direction === 'to_plant' ? 'To plant' : 'To township';
      addMatch('Bus Schedule', `${bus.time} · ${bus.route}`,
        `${label}. ${bus.time}; ${bus.route}; stops: ${bus.stop}; ${bus.tag} service.`,
        `bus shuttle schedule timing route stop ${label} ${bus.time} ${bus.route} ${bus.stop} ${bus.tag}`);
    });
  });
  SITE_DATA.township.forEach(item => {
    addMatch('Township', item.title, `${item.desc} ${item.meta}`, `${item.title} ${item.badge} ${item.desc} ${item.meta}`);
  });
  SITE_DATA.helpdesk.forEach(item => {
    addMatch('Contact', item.title, `${item.desc} ${item.meta}${item.email ? ` · ${item.email}` : ''}`,
      `${item.title} ${item.badge} ${item.desc} ${item.meta} ${item.ext} ${item.email}`);
  });
  (SITE_DATA.faqs[joinee.role] || SITE_DATA.faqs.new_joinee).forEach(faq => {
    addMatch('FAQ', faq.q, faq.a, `${faq.q} ${faq.a}`);
  });

  teamsAlerts.filter(alert => {
    if (!isReportAlert(alert)) return false;
    const reportedJoinee = getReportedJoinee(alert);
    return reportedJoinee && reportedJoinee.id === joinee.id;
  }).forEach(alert => {
    const answer = alert.reply
      ? `Prior HR reply: ${alert.reply}`
      : `Previously reported: ${alert.body}${alert.resolved ? ' (cleared)' : ' (awaiting HR reply)'}`;
    addMatch('Past Doubt', alert.title, answer,
      `${alert.title} ${alert.category} ${alert.body} ${alert.reply}`, !!alert.reply, alert.reply ? 8 : 4);
  });
  (joinee.notifications || []).forEach(notification => {
    addMatch('Notification', notification.title, notification.body,
      `${notification.title} ${notification.body}`, true, 2);
  });
  if (typeof TNGLComplaintsRepository !== 'undefined') {
    TNGLComplaintsRepository.getAll()
      .filter(c => c.candidateToken === joinee.token && Array.isArray(c.replies) && c.replies.length)
      .forEach(c => {
        const latest = c.replies[c.replies.length - 1];
        addMatch('Complaint Reply', `${c.department} (${c.id})`,
          `${latest.author}: ${latest.message}`,
          `${c.department} ${c.details} ${latest.message}`, true, 9);
      });
  }

  const uniqueMatches = [];
  const seen = new Set();
  matches.sort((a, b) => b.score - a.score).forEach(match => {
    const key = `${match.title}|${match.answer}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueMatches.push(match);
    }
  });
  const shown = uniqueMatches.slice(0, 2);
  if (!shown.length) {
    panel.style.display = 'none';
    panel.innerHTML = '';
    return;
  }
  panel.style.display = 'block';
  panel.innerHTML = `
    <div class="quick-check-title">Quick-Check Matches</div>
    ${shown.map(match => `
      <details class="quick-check-item">
        <summary>${escapeHtml(match.title)} <span>· ${escapeHtml(match.source)}</span></summary>
        <div class="quick-check-answer">${escapeHtml(match.answer)}</div>
        ${match.canMarkAnswered ? `<button type="button" class="btn-soft" style="padding:4px 8px;font-size:10px;" onclick="markQuickCheckAnswered()">Answered by Quick-Check</button>` : ''}
      </details>
    `).join('')}
  `;
}

function markQuickCheckAnswered() {
  const form = document.querySelector('#reportOverlay form');
  if (form) form.reset();
  const panel = document.getElementById('quickCheckMatches');
  if (panel) {
    panel.innerHTML = '';
    panel.style.display = 'none';
  }
  closeOverlay('reportOverlay');
  showToast('Answered by Quick-Check; no report sent');
}

let phoneReportToastTimer = null;
function showPhoneReportToast(message) {
  const toastEl = document.getElementById('phoneReportToast');
  if (!toastEl) {
    showToast(message);
    return;
  }
  toastEl.textContent = message;
  toastEl.classList.add('visible');
  clearTimeout(phoneReportToastTimer);
  phoneReportToastTimer = setTimeout(() => {
    toastEl.classList.remove('visible');
  }, 2500);
}

async function submitReport(e) {
  e.preventDefault();
  const j = getActiveJoinee();
  const cat = document.getElementById('reportCategory').value;
  const details = document.getElementById('reportDetails').value.trim();
  if (!details) return;

  const submitBtn = e.target.querySelector('button[type="submit"]');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';
  }

  localEditLockUntil = Date.now() + 8000;
  const assignedTeam = TNGLComplaintsService.defaultTeamForCategory(cat);
  const ticketId = `TNGL-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  try {
    const syncPromise = TNGLComplaintsRepository.create({
      id: ticketId,
      candidateToken: j.token,
      category: cat,
      department: assignedTeam,
      route: '',
      block: '',
      details
    });

    closeOverlay('reportOverlay');
    e.target.reset();
    updateReportRouting();
    if (typeof renderMyReportedIssues === 'function') renderMyReportedIssues();
    renderTeamsContent();
    showPhoneReportToast('Issue Submitted — Sent to HR');

    syncPromise.then(({ result }) => {
      if (result.status === 'failed') {
        showToast('Ticket saved locally; Apps Script sync failed');
      }
    }).catch(() => {
      showToast('Ticket saved locally; sync pending');
    });
  } catch (error) {
    showToast(error instanceof Error ? error.message : String(error));
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Issue';
    }
  }
}

function isReportAlert(alertItem) {
  return !!alertItem && (
    alertItem.type === 'Update' ||
    alertItem.type === 'Missed Step' ||
    !!(alertItem.category && alertItem.joineeToken)
  );
}

function getReportedJoinee(alertItem) {
  const bodyToken = String(alertItem.body || '').match(/\(([^()]*)\)\s*$/);
  const token = alertItem.joineeToken || (bodyToken ? bodyToken[1].trim() : '');
  return token
    ? joinees.find(j => j.token.toLowerCase() === String(token).toLowerCase())
    : null;
}

function openReportReplyModal(alertId) {
  const alertItem = teamsAlerts.find(a => String(a.id) === String(alertId));
  const joinee = alertItem && getReportedJoinee(alertItem);
  if (!alertItem || alertItem.resolved || !isReportAlert(alertItem) || !joinee) {
    showToast('This report is no longer available to reply to');
    return;
  }
  document.getElementById('reportReplyAlertId').value = alertItem.id;
  document.getElementById('reportReplyContext').textContent = `${joinee.name} · ${alertItem.title}`;
  document.getElementById('reportReplyText').value = '';
  openOverlay('reportReplyOverlay');
}

function sendPersonalReportReply(e) {
  e.preventDefault();
  const alertId = document.getElementById('reportReplyAlertId').value;
  const alertItem = teamsAlerts.find(a => String(a.id) === String(alertId));
  const joinee = alertItem && getReportedJoinee(alertItem);
  const reply = document.getElementById('reportReplyText').value.trim();
  if (!reply) return;
  if (!alertItem || alertItem.resolved || !isReportAlert(alertItem) || !joinee) {
    closeOverlay('reportReplyOverlay');
    showToast('This report is no longer available to reply to');
    return;
  }

  localEditLockUntil = Date.now() + 8000;
  pushJoineeNotification(joinee.id, 'Personal reply from HR', reply, false);
  alertItem.reply = reply;
  alertItem.replied = true;
  alertItem.repliedAt = 'Just now';
  alertItem.resolved = true;
  syncJoineeToSheet(joinee, false);
  syncAlertsToSheet();
  closeOverlay('reportReplyOverlay');
  renderAll();
  showToast('Reply recorded locally; Sheet status is shown in the header');
}

// ==================== PHONE NOTIFICATIONS & REAL SCANNABLE QR ====================
