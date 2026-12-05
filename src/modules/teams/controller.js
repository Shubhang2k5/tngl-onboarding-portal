function setTeamsFilter(f) { teamsFilter = f; renderTeamsContent(); }
function setTeamsRoleFilter(role) { teamsRoleFilter = role; renderTeamsContent(); }
function setTeamsOwnerFilter(owner) { teamsOwnerFilter = owner; renderTeamsContent(); }
function filterToTopBottleneck(owner) {
  teamsFilter = 'overdue';
  teamsOwnerFilter = owner;
  renderTeamsContent();
}

function copyOwnerEscalationList() {
  if (!isChecklistOwner(teamsOwnerFilter)) return;
  const entries = getFilteredTeamsJoinees().map(({ j }) => {
    const steps = getPendingOwnerSteps(j, teamsOwnerFilter);
    if (!steps.length) return '';
    return `${j.name} (${j.empId}) · ${j.role === 'intern' ? 'Intern' : 'Joinee'}\n${steps.map(step =>
      `  - ${step.title} · ${getChecklistStepStatus(j, step)} · ${step.location}`
    ).join('\n')}`;
  }).filter(Boolean);
  const summary = `${teamsOwnerFilter} Escalation List\nCandidates: ${entries.length}\n\n${entries.join('\n\n') || 'No pending steps in the current filter.'}`;
  copyText(summary, `${teamsOwnerFilter} escalation list copied`);
}

function buildDailyHrDigest() {
  const filteredCandidates = getFilteredTeamsJoinees().map(({ j }) => j);
  const filteredTokens = new Set(filteredCandidates.map(j => String(j.token).toLowerCase()));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayLabel = today.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const todaysJoiners = filteredCandidates.filter(j => {
    const doj = parseDojDate(j.doj);
    return doj && doj.getTime() === today.getTime();
  });
  const roleSections = [
    { role: 'new_joinee', label: 'New Joinees' },
    { role: 'intern', label: 'Interns' }
  ].map(({ role, label }) => {
    const names = todaysJoiners.filter(j => j.role === role).map(j => `  - ${j.name} (${j.empId})`);
    return `${label}\n${names.join('\n') || '  - None'}`;
  });
  const owners = ['HR', 'IT', 'Security/Admin', 'Candidate'];
  const overdueSections = owners.map(owner => {
    const candidateLines = [];
    filteredCandidates.forEach(j => {
      const overdueSteps = getPendingOwnerSteps(j, owner).filter(step =>
        getChecklistStepStatus(j, step).startsWith('Overdue')
      );
      if (overdueSteps.length) {
        candidateLines.push(`  - ${j.name} (${j.empId})\n${overdueSteps.map(step =>
          `      - ${step.title} · ${step.location}`
        ).join('\n')}`);
      }
    });
    return `${owner}\n${candidateLines.join('\n') || '  - None'}`;
  });
  const openDoubts = teamsAlerts.filter(alert =>
    isReportAlert(alert) && !alert.resolved && !alert.replied && !alert.reply
  ).map(alert => {
    const j = getReportedJoinee(alert);
    if (j && !filteredTokens.has(String(j.token).toLowerCase())) return '';
    const candidate = j ? `${j.name} (${j.empId})` : 'Candidate unavailable';
    return `  - ${candidate} · ${alert.category || alert.title || 'Reported doubt'}\n    ${alert.body || ''}`;
  }).filter(Boolean);
  const dayOneItems = [];
  filteredCandidates.forEach(j => {
    const doj = parseDojDate(j.doj);
    if (!doj || doj.getTime() < today.getTime()) return;
    const steps = SITE_DATA.checklists[j.role] || SITE_DATA.checklists.new_joinee;
    steps.filter(step => getStepDueDay(step) === 1 && !(j.steps || {})[step.id]).forEach(step => {
      dayOneItems.push(`  - ${j.name} (${j.empId}) · ${formatCleanDoj(j.doj)}\n      ${step.title} · ${getStepOwner(step)} · ${step.location}`);
    });
  });

  return [
    `Daily HR Shift Handover Digest · ${todayLabel}`,
    `Filters · Role: ${teamsRoleFilter} · Department: ${teamsOwnerFilter} · Status: ${teamsFilter}`,
    '',
    "TODAY'S JOINERS",
    ...roleSections,
    '',
    'OVERDUE BLOCKERS BY OWNER',
    ...overdueSections,
    '',
    'OPEN DOUBTS AWAITING HR REPLY',
    openDoubts.join('\n') || '  - None',
    '',
    'UPCOMING DAY-1 ITEMS NEEDING ACTION',
    dayOneItems.join('\n') || '  - None'
  ].join('\n');
}

async function copyDailyHrDigest() {
  const digest = buildDailyHrDigest();
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('Clipboard API unavailable');
    await navigator.clipboard.writeText(digest);
    showToast('Daily HR digest copied');
  } catch (error) {
    const textarea = document.getElementById('dailyDigestFallbackText');
    if (textarea) {
      textarea.value = digest;
      openOverlay('dailyDigestFallbackOverlay');
      selectDailyHrDigestText();
    }
    showToast('Clipboard unavailable; digest selected for manual copy');
  }
}

function selectDailyHrDigestText() {
  const textarea = document.getElementById('dailyDigestFallbackText');
  if (!textarea) return;
  textarea.focus();
  textarea.select();
}

function onTeamsSearch(v) {
  teamsSearch = v;
  if (typeof renderRosterRows === 'function') {
    renderRosterRows();
  } else if (typeof renderTeamsContent === 'function') {
    renderTeamsContent();
  }
}

function publishBroadcastFromTeams(customExpiresAt) {
  const input = document.getElementById('masterBroadcastInput');
  const val = input ? input.value.trim() : '';
  if (!val) return;

  broadcastLockUntil = Date.now() + 7000;
  lastBroadcastRaw = val;

  const parts = val.split(':');
  activeBroadcastHtml = parts.length > 1
    ? `<strong>${escapeHtml(parts[0])}:</strong>${escapeHtml(parts.slice(1).join(':'))}`
    : `<strong>Update:</strong> ${escapeHtml(val)}`;
  broadcastDismissed = false;
  TNGLStorage.setItem('tngl_broadcast_text', val);
  activeBroadcastMeta = { createdAt: Date.now(), expiresAt: customExpiresAt || null };
  TNGLStorage.setJson('tngl_broadcast_meta', activeBroadcastMeta);
  renderMobileApp();
  postToGoogleSheet({ action: 'setBroadcast', broadcast: val });
  showToast('Banner updated locally; Sheet status is shown in the header');
}

function resetBroadcastDefault() {
  const defaultPlain = SITE_DATA.defaultBroadcast.replace(/<[^>]+>/g, '');
  broadcastLockUntil = Date.now() + 7000;
  lastBroadcastRaw = defaultPlain;

  activeBroadcastHtml = SITE_DATA.defaultBroadcast;
  broadcastDismissed = false;
  TNGLStorage.removeItem('tngl_broadcast_text');
  activeBroadcastMeta = { createdAt: Date.now(), expiresAt: null };
  TNGLStorage.setJson('tngl_broadcast_meta', activeBroadcastMeta);
  renderMobileApp();
  renderTeamsContent();
  postToGoogleSheet({ action: 'setBroadcast', broadcast: defaultPlain });
  showToast('Banner reset locally; Sheet status is shown in the header');
}
