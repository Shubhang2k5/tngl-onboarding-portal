// ==================== CORE JOINEE & EVALUATION HELPERS ====================
function getActiveJoinee() {
  return joinees.find(j => j.id === activeJoineeId) || joinees[0];
}

function switchSupportSubTab(sub) {
  activeSupportSubTab = sub;
  const isFaq = sub === 'faqs';
  document.getElementById('subTabFaqBtn').classList.toggle('active', isFaq);
  document.getElementById('subTabDeskBtn').classList.toggle('active', !isFaq);
  document.getElementById('supportFaqsPane').style.display = isFaq ? 'flex' : 'none';
  document.getElementById('supportDesksPane').style.display = isFaq ? 'none' : 'flex';
  const mc = document.querySelector('.main-content');
  if (mc) mc.scrollTop = 0;
}

function generateToken() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'TNGL-';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function getInitials(name) {
  return (name || 'JS').split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}

function parseDojDate(dojStr) { return TNGLDomain.parseDojDate(dojStr); }
function formatCleanDoj(dojStr) { return TNGLDomain.formatCleanDoj(dojStr); }
function computeDaysSinceDoj(dojStr, fallbackDays) {
  return TNGLDomain.computeDaysSinceDoj(dojStr, fallbackDays);
}
function getStepDueDay(step) { return TNGLDomain.getStepDueDay(step); }
function formatNextStepLabel(step, currentDay) {
  return TNGLDomain.formatNextStepLabel(step, currentDay);
}
function getStepOwner(step) { return TNGLDomain.getStepOwner(step); }
function isChecklistOwner(owner) { return TNGLDomain.isChecklistOwner(owner); }
function getCandidateRole(joinee) { return TNGLDomain.getCandidateRole(joinee); }
function getCandidateRoleLabel(joinee) { return TNGLDomain.getCandidateRoleLabel(joinee); }
function getCandidateDepartment(joinee) {
  return TNGLDomain.getCandidateDepartment(joinee, SITE_DATA);
}

function renderStepOwnerBadge(step) {
  const owner = getStepOwner(step);
  const styles = {
    HR: 'background:#DBEAFE;color:#1D4ED8;',
    IT: 'background:#EDE9FE;color:#6D28D9;',
    'Security/Admin': 'background:#FEF3C7;color:#92400E;',
    Candidate: 'background:#F1F5F9;color:#475569;'
  };
  return `<span class="badge" style="${styles[owner]}">${escapeHtml(owner)}</span>`;
}

function getChecklistStepStatus(joinee, step) {
  return TNGLDomain.getChecklistStepStatus(joinee, step, SITE_DATA);
}
function getPendingOwnerSteps(joinee, ownerFilter = 'all') {
  return TNGLDomain.getPendingOwnerSteps(joinee, ownerFilter, SITE_DATA);
}
function evaluateJoinee(joinee) {
  return TNGLDomain.evaluateJoinee(joinee, SITE_DATA);
}
function getStepLockState(joinee, step) {
  return TNGLDomain.getStepLockState(joinee, step, SITE_DATA);
}

function computeTopBottleneck(ownerFilter = teamsOwnerFilter) {
  return TNGLDomain.computeTopBottleneck(joinees, ownerFilter, SITE_DATA);
}

// ==================== VIEW MODE & TAB SWITCHING ====================
function isExplicitHrWorkspaceMode() {
  const params = new URLSearchParams(window.location.search);
  const view = String(params.get('view') || '').trim().toLowerCase();
  if (view === 'portal') return false;
  if (view === 'teams' || view === 'hr' || view === 'split' || view === 'workspace') return true;
  if (typeof TNGLAuthService !== 'undefined' && TNGLAuthService.getHrSession()) return true;
  return false;
}

function isCandidatePortalMode() {
  const params = new URLSearchParams(window.location.search);
  const view = String(params.get('view') || '').trim().toLowerCase();
  if (view === 'portal') {
    try { sessionStorage.setItem('tngl_portal_mode', 'portal'); } catch (e) {}
    return true;
  }
  if (view === 'teams' || view === 'hr' || view === 'split' || view === 'workspace') {
    try { sessionStorage.removeItem('tngl_portal_mode'); } catch (e) {}
    return false;
  }
  try {
    if (sessionStorage.getItem('tngl_portal_mode') === 'portal') return true;
  } catch (e) {}
  if (typeof TNGLAuthService !== 'undefined') {
    const session = TNGLAuthService.getJoineeSession();
    if (session && session.role === 'candidate' && !TNGLAuthService.getHrSession()) {
      return true;
    }
  }
  return false;
}

function setViewMode(mode) {
  const portalOnly = isCandidatePortalMode();
  if (portalOnly || window.innerWidth < 768) {
    mode = 'mobile';
  }
  currentViewMode = mode;
  document.body.classList.toggle('candidate-portal-mode', portalOnly);
  const wrap = document.getElementById('workspaceWrap');
  if (wrap) {
    wrap.className = `workspace-wrap mode-${mode}${portalOnly ? ' candidate-portal-only' : ''}`;
  }

  document.getElementById('modeBtnMobile').classList.toggle('active', mode === 'mobile');
  document.getElementById('modeBtnTeams').classList.toggle('active', mode === 'teams');
  document.getElementById('modeBtnSplit').classList.toggle('active', mode === 'split');
  if (typeof checkHrAuthGate === 'function') checkHrAuthGate();
}

function applyTheme(theme) {
  const resolved = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', resolved);
  localStorage.setItem('tngl_theme', resolved);
  const sun = document.getElementById('themeIconSun');
  const moon = document.getElementById('themeIconMoon');
  if (sun) sun.style.display = resolved === 'dark' ? 'block' : 'none';
  if (moon) moon.style.display = resolved === 'dark' ? 'none' : 'block';
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

function switchSiteSubTab(sub) {
  const map = {
    map: { btn: 'siteSubMapBtn', panel: 'siteSubMapPanel' },
    buses: { btn: 'siteSubBusBtn', panel: 'siteSubBusPanel' },
    township: { btn: 'siteSubTownshipBtn', panel: 'siteSubTownshipPanel' }
  };
  Object.keys(map).forEach(k => {
    const btn = document.getElementById(map[k].btn);
    const panel = document.getElementById(map[k].panel);
    if (btn) btn.classList.toggle('active', k === sub);
    if (panel) panel.classList.toggle('active', k === sub);
  });
}

function switchTab(tabName) {
  if (tabName === 'township') {
    tabName = 'site';
    switchSiteSubTab('township');
  }
  activeTab = tabName;
  ['checklist', 'site', 'helpdesk'].forEach(t => {
    const tabEl = document.getElementById('tab-' + t);
    const navEl = document.getElementById('nav-' + t);
    if (tabEl) tabEl.classList.toggle('active', t === tabName);
    if (navEl) navEl.classList.toggle('active', t === tabName);
  });
  document.querySelector('.main-content').scrollTop = 0;
}

function switchTeamsTab(tab) {
  activeTeamsTab = tab;
  document.getElementById('tTabTracker').classList.toggle('active', tab === 'tracker');
  document.getElementById('tTabAlerts').classList.toggle('active', tab === 'alerts');
  document.getElementById('tTabComplaints').classList.toggle('active', tab === 'complaints');
  document.getElementById('tTabMaster').classList.toggle('active', tab === 'master');
  renderTeamsContent();
}

function switchRole(role) {
  const hasCandidateSession = typeof TNGLAuthService !== 'undefined' && !!TNGLAuthService.getJoineeSession();
  if (isCandidatePortalMode() || hasCandidateSession) {
    return;
  }
  const target = joinees.find(x => x.role === role);
  if (!target) {
    showToast(`No ${role === 'intern' ? 'Intern' : 'New Joinee'} profile available`);
    return;
  }
  activeJoineeId = target.id;
  persistActiveJoineeSelection(target);
  renderAll();
  showToast(`Switched to ${role === 'intern' ? 'Interns' : 'New Joinees'}`);
}

function launchJoineePhone(id) {
  if (isCandidatePortalMode()) return;
  if (typeof TNGLAuthService === 'undefined' || !TNGLAuthService.getHrSession()) return;
  activeJoineeId = id;
  persistActiveJoineeSelection(getActiveJoinee());
  switchTab('checklist');
  renderAll();
  if (window.innerWidth < 760 && currentViewMode !== 'mobile') {
    setViewMode('mobile');
  }
  const j = getActiveJoinee();
  showToast(`Opened ${j.name} (${j.token})`);
}

// ==================== RENDER MOBILE APP ====================
function renderMobileApp() {
  checkJoineeAuthGate();
  checkHrAuthGate();
  const session = typeof TNGLAuthService !== 'undefined' ? TNGLAuthService.getJoineeSession() : null;
  if (typeof TNGLAuthService !== 'undefined' && !session) {
    return;
  }
  const j = getActiveJoinee();
  if (!j) return;
  const ev = evaluateJoinee(j);
  const isIntern = j.role === 'intern';
  const roleLabel = isIntern ? 'Intern' : 'New Joinee';

  const appShell = document.getElementById('appShell');
  if (appShell) appShell.classList.toggle('theme-intern', isIntern);
  const brandSub = document.getElementById('brandSubText');
  if (brandSub) brandSub.textContent = `TNGL · ${isIntern ? 'Interns' : 'New Joinees'}`;

  const unreadCount = (j.notifications || []).filter(n => n.unread).length;
  const bellBadge = document.getElementById('notifCountBadge');
  if (bellBadge) {
    bellBadge.textContent = unreadCount > 9 ? '9+' : unreadCount;
    bellBadge.classList.toggle('visible', unreadCount > 0);
  }

  document.getElementById('tokenAvatar').textContent = getInitials(j.name);
  document.getElementById('tokenProfileName').textContent = `${j.name} · ${j.empId}`;
  document.getElementById('tokenProfileMeta').textContent = `${roleLabel} · Joined ${j.doj} · Day ${ev.currentOnboardingDay}`;
  updateConnectivityBadge();

  const hasCandidateSession = !!(session && session.token);
  const roleWrap = document.getElementById('roleSwitcherWrap');
  if (roleWrap) roleWrap.style.display = (isLockedByTokenUrl || isCandidatePortalMode() || hasCandidateSession) ? 'none' : 'grid';

  const njBtn = document.getElementById('roleNewJoinee');
  const inBtn = document.getElementById('roleIntern');
  if (njBtn) {
    njBtn.textContent = 'New Joinees';
    njBtn.classList.toggle('active', !isIntern);
  }
  if (inBtn) {
    inBtn.textContent = 'Interns';
    inBtn.classList.toggle('active', isIntern);
  }

  const headerQrBtn = document.getElementById('headerQrBtn');
  if (headerQrBtn) headerQrBtn.style.display = ev.isCleared ? 'none' : 'inline-flex';

  const banner = document.getElementById('broadcastBanner');
  const bannerText = document.getElementById('broadcastBannerText');
  const audienceMatch = !activeBroadcastMeta || !activeBroadcastMeta.audience || activeBroadcastMeta.audience === 'all' || activeBroadcastMeta.audience === j.role;
  const isNoticeActive = !!activeBroadcastHtml && audienceMatch && (typeof isNoticeValid === 'function' ? isNoticeValid(activeBroadcastMeta) : true);
  if (bannerText) bannerText.innerHTML = isNoticeActive ? activeBroadcastHtml : '';
  if (banner) banner.classList.toggle('hidden', !isNoticeActive);

  document.getElementById('heroTitle').textContent = `${roleLabel} Checklist`;
  document.getElementById('heroSubtitle').textContent = `HR sync ${getSheetSyncStatusLabel()}`;
  document.getElementById('heroCount').textContent = `${ev.doneCount} of ${ev.totalCount} tasks done`;
  document.getElementById('heroProgressBar').style.width = `${ev.pct}%`;

  const nextTitle = document.getElementById('nextUpTitle');
  const nextBtn = document.getElementById('nextUpJumpBtn');
  if (ev.nextStep) {
    nextTitle.textContent = formatNextStepLabel(ev.nextStep, ev.currentOnboardingDay);
    nextBtn.textContent = 'Open →';
    nextBtn.onclick = jumpToNextStep;
  } else {
    nextTitle.textContent = `All ${ev.totalCount} tasks done`;
    nextBtn.textContent = 'FAQs →';
    nextBtn.onclick = () => switchTab('helpdesk');
  }

  renderDocList();
  renderPreOnboardingCard(j);
  renderChecklist();
  renderTownship();
  renderFaqs();
  renderHelpdesk();
  renderMyReportedIssues();
  checkJoineeAuthGate();
  checkHrAuthGate();
}

function checkJoineeAuthGate() {
  const gate = document.getElementById('joineeAuthGate');
  const appShell = document.getElementById('appShell');
  if (!gate || typeof TNGLAuthService === 'undefined') return;
  const session = TNGLAuthService.getJoineeSession();
  const isAuthed = !!(session && session.token);

  const portalOnly = isCandidatePortalMode();
  document.body.classList.toggle('candidate-portal-mode', portalOnly);
  const wrap = document.getElementById('workspaceWrap');
  if (wrap) {
    wrap.classList.toggle('candidate-portal-only', portalOnly);
  }
  if (appShell) {
    appShell.classList.toggle('auth-locked', !isAuthed);
    appShell.classList.toggle('candidate-portal-only', portalOnly || isAuthed);
  }
  gate.classList.toggle('open', !isAuthed);

  const devFillRow = document.getElementById('joineeDevFillRow');
  const isExplicitPortalQuery = new URLSearchParams(window.location.search).get('view') === 'portal';
  const allowDevFill = !portalOnly &&
    !isExplicitPortalQuery &&
    typeof SITE_DATA !== 'undefined' &&
    SITE_DATA.ENABLE_DEV_TEST_FILL === true &&
    TNGLAuthService.isLocalPreviewMode();
  if (devFillRow) {
    devFillRow.style.display = allowDevFill ? 'flex' : 'none';
    const devBtn = devFillRow.querySelector('button');
    if (devBtn) devBtn.disabled = !allowDevFill;
  }
  const demoBar = document.querySelector('.demo-mode-bar');
  const hrSession = TNGLAuthService.getHrSession();
  if (demoBar) {
    demoBar.classList.toggle('standalone-hidden', portalOnly || !(hrSession && hrSession.authenticated));
  }
  if (!isAuthed) {
    const tokenInput = document.getElementById('joineeLoginToken');
    if (tokenInput && !tokenInput.value) {
      tokenInput.value = '';
    }
  } else if (session && session.token) {
    const matched = joinees.find(x => String(x.token || '').trim().toUpperCase() === String(session.token).trim().toUpperCase());
    if (matched && matched.id !== activeJoineeId) {
      activeJoineeId = matched.id;
    }
  }
}

window.addEventListener('hashchange', () => {
  if (typeof TNGLAuthService !== 'undefined' && !TNGLAuthService.getJoineeSession()) {
    if (window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    checkJoineeAuthGate();
  }
});

function quickFillJoineeDemo() {
  if (isCandidatePortalMode()) return;
  if (typeof TNGLAuthService !== 'undefined' && !TNGLAuthService.isLocalPreviewMode()) return;
  const tokenEl = document.getElementById('joineeLoginToken');
  const codeEl = document.getElementById('joineeLoginPasscode');
  const errEl = document.getElementById('joineeLoginError');
  const demoAuth = (typeof SITE_DATA !== 'undefined' && SITE_DATA.demoAuth) || {};
  const demoToken = String(demoAuth.token || 'TNGL-7K9P2A').trim().toUpperCase();
  const demoCode = String(demoAuth.passcode || '123456').trim();
  if (tokenEl) tokenEl.value = demoToken;
  if (codeEl) codeEl.value = demoCode;
  if (errEl) {
    errEl.style.display = 'none';
    errEl.textContent = '';
  }
}

function continueInPreviewMode(target) {
  if (typeof TNGLAuthService === 'undefined') return;
  if (isCandidatePortalMode()) return;
  if (target === 'hr') {
    showToast('HR passcode authentication is required.', { scope: 'hr' });
    return;
  }
  const j = getActiveJoinee();
  if (j) TNGLAuthService.setJoineeSession(j.token, j.role, 'local');
  checkJoineeAuthGate();
  renderAll();
  showToast('Joinee Preview Mode active');
}

async function submitJoineeLogin(e) {
  e.preventDefault();
  const tokenEl = document.getElementById('joineeLoginToken');
  const codeEl = document.getElementById('joineeLoginPasscode');
  const errEl = document.getElementById('joineeLoginError');
  const submitBtn = e.target && e.target.querySelector('button[type="submit"]');
  if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Verifying...';
  }
  try {
    const candidate = await TNGLAuthService.verifyCandidateCredentials(
      tokenEl ? tokenEl.value : '',
      codeEl ? codeEl.value : '',
      joinees
    );
    activeJoineeId = candidate.id;
    if (typeof activeRole !== 'undefined') {
      activeRole = candidate.role === 'intern' ? 'intern' : 'new_joinee';
    }
    persistActiveJoineeSelection(candidate);
    if (codeEl) codeEl.value = '';
    setViewMode(currentViewMode);
    checkJoineeAuthGate();
    renderAll();
    showToast(`Signed in as ${candidate.name}`, { scope: 'joinee', duration: 1800 });
  } catch (error) {
    if (errEl) {
      errEl.textContent = error instanceof Error ? error.message : String(error);
      errEl.style.display = 'block';
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';
    }
  }
}

function toggleAccountProfileModal() {
  const overlay = document.getElementById('accountProfileOverlay');
  if (!overlay) return;
  const appShell = document.getElementById('appShell');
  if (appShell && overlay.parentElement !== appShell) {
    appShell.appendChild(overlay);
  }
  if (overlay.classList.contains('open')) {
    closeOverlay('accountProfileOverlay');
    return;
  }
  const j = getActiveJoinee();
  if (j) {
    const nameEl = document.getElementById('accountProfileName');
    const tokenEl = document.getElementById('accountProfileToken');
    const trackEl = document.getElementById('accountProfileTrack');
    const dojEl = document.getElementById('accountProfileDoj');
    if (nameEl) nameEl.textContent = j.name || 'Candidate';
    if (tokenEl) tokenEl.textContent = j.token || '—';
    if (trackEl) trackEl.textContent = j.role === 'intern' ? 'Intern' : 'New Joinee';
    if (dojEl) dojEl.textContent = j.doj || '—';
  }
  document.querySelectorAll('.overlay.open, .overlay.active').forEach(openEl => {
    if (openEl.id && openEl.id !== 'accountProfileOverlay') closeOverlay(openEl.id);
  });
  openOverlay('accountProfileOverlay');
}

function lockJoineeSession() {
  closeOverlay('accountProfileOverlay');
  if (typeof TNGLAuthService !== 'undefined') {
    TNGLAuthService.clearJoineeSession();
  }
  const codeEl = document.getElementById('joineeLoginPasscode');
  if (codeEl) codeEl.value = '';
  checkJoineeAuthGate();
  showToast('Signed out', { scope: 'joinee', duration: 1800 });
}

function checkHrAuthGate() {
  const gate = document.getElementById('hrAuthGate');
  const teamsShell = document.querySelector('.teams-shell');
  if (!gate || typeof TNGLAuthService === 'undefined') return;
  const portalOnly = isCandidatePortalMode();
  const session = TNGLAuthService.getHrSession();
  const isAuthed = !portalOnly && !!(session && session.authenticated);
  if (teamsShell) {
    teamsShell.classList.toggle('auth-locked', !isAuthed);
  }
  gate.classList.toggle('open', !portalOnly && !isAuthed);
  const demoBar = document.querySelector('.demo-mode-bar');
  if (demoBar) {
    demoBar.classList.toggle('standalone-hidden', portalOnly || !isAuthed);
  }
}

async function submitHrLogin(e) {
  e.preventDefault();
  const codeEl = document.getElementById('hrLoginPasscode');
  const errEl = document.getElementById('hrLoginError');
  const submitBtn = e.target && e.target.querySelector('button[type="submit"]');
  if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Verifying...';
  }
  try {
    await TNGLAuthService.verifyHrPasscode(codeEl ? codeEl.value : '');
    if (codeEl) codeEl.value = '';
    checkHrAuthGate();
    renderTeamsContent();
    showToast('HR Portal unlocked', { scope: 'hr' });
  } catch (error) {
    if (errEl) {
      errEl.textContent = error instanceof Error ? error.message : String(error);
      errEl.style.display = 'block';
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Unlock HR Portal';
    }
  }
}

function lockHrSession() {
  if (typeof TNGLAuthService !== 'undefined') {
    TNGLAuthService.clearHrSession();
  }
  const codeEl = document.getElementById('hrLoginPasscode');
  if (codeEl) codeEl.value = '';
  checkHrAuthGate();
  showToast('HR Portal locked', { scope: 'hr' });
}

function renderMyReportedIssues() {
  const wrap = document.getElementById('myReportedIssuesSection');
  if (wrap) wrap.innerHTML = '';
}

function updateConnectivityBadge() {
  const pill = document.getElementById('connectivityPill');
  const txt = document.getElementById('connectivityText');
  if (!pill || !txt) return;
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
  pill.classList.toggle('offline', !online);
  txt.textContent = online ? 'Live' : 'Offline';
}

function renderDocList() {
  const listEl = document.getElementById('documentsToCarryList');
  if (!listEl) return;
  const docs = SITE_DATA.joiningDayDocuments;
  listEl.innerHTML = docs
    .map(document => `<li>${escapeHtml(document)}</li>`)
    .join('');
}

function renderChecklist() {
  const j = getActiveJoinee();
  const ev = evaluateJoinee(j);
  const steps = SITE_DATA.checklists[j.role] || SITE_DATA.checklists.new_joinee;
  const q = searchQuery.trim().toLowerCase();

  const filtered = steps.filter(s => {
    if (!q) return true;
    return [s.title, s.subtitle, s.location, s.docs, s.tag].some(v => v.toLowerCase().includes(q));
  });

  const container = document.getElementById('checklistContainer');
  if (!filtered.length) {
    container.innerHTML = `<div class="empty-state">No steps match "<strong>${escapeHtml(searchQuery)}</strong>".</div>`;
    return;
  }

  container.innerHTML = filtered.map(step => {
    const isDone = !!j.steps[step.id];
    const isOpen = !!expandedSteps[step.id];
    const dueDay = getStepDueDay(step);
    const lock = getStepLockState(j, step);
    const isMissedPastStep = !isDone && dueDay < ev.currentOnboardingDay;

    let statusPill = `<span class="badge ${step.tagStyle}">${step.tag}</span>`;
    if (isMissedPastStep) {
      statusPill = `<span class="badge badge-crimson">Missed · ${step.tag}</span>`;
    } else if (dueDay > ev.currentOnboardingDay) {
      statusPill = `<span class="badge badge-amber">Day ${dueDay}</span>`;
    } else if (isDone && dueDay < ev.currentOnboardingDay) {
      statusPill = `<span class="badge badge-emerald">Locked</span>`;
    }

    return `
      <div id="step-card-${step.id}" class="card">
        <div class="step-row-top">
          <button
            class="check-circle ${isDone ? 'checked' : ''} ${lock.locked ? 'locked' : ''}"
            ${lock.locked ? 'aria-disabled="true"' : ''}
            onclick="toggleStepDone('${step.id}')"
            aria-label="Mark ${step.title} complete">
            ${isDone ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
          </button>
          <button class="step-main" onclick="toggleStepDrawer('${step.id}')">
            <div class="step-title-row">
              <span class="step-title ${isDone ? 'completed' : ''}">${step.title}</span>
              ${statusPill}
            </div>
            <div class="step-meta-row">
              <span class="step-owner-meta">${escapeHtml(step.location)} · ${escapeHtml(getStepOwner(step))}${lock.locked ? ` · ${escapeHtml(lock.reason)}` : ''}</span>

            </div>
          </button>
          <button class="chevron ${isOpen ? 'rotated' : ''}" onclick="toggleStepDrawer('${step.id}')" aria-label="Expand step details">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
          </button>
        </div>
        <div class="step-drawer ${isOpen ? 'open' : ''}">

          <div class="detail-line"><strong>Hours:</strong> ${step.timings}</div>

          <div class="drawer-footer">
            <span>Ext. ${step.deskExt}</span>
            <div style="display:flex;align-items:center;gap:10px;">
              ${isMissedPastStep ? `<button class="issue-link" onclick="openMissedStepIssue('${step.id}')">Raise issue →</button>` : ''}
              <button class="help-link" onclick="jumpToHelpdesk('${step.helpdeskCat}')">Get help →</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function toggleStepDone(stepId) {
  const j = getActiveJoinee();
  const steps = SITE_DATA.checklists[j.role] || SITE_DATA.checklists.new_joinee;
  const step = steps.find(s => s.id === stepId);
  if (!step) return;

  const lock = getStepLockState(j, step);
  if (lock.locked) {
    showToast(lock.toastMsg);
    return;
  }

  localEditLockUntil = Date.now() + 8000;
  const nextVal = !j.steps[stepId];
  j.steps[stepId] = nextVal;
  persistActiveJoineeSelection(j);
  if (nextVal) expandedSteps[stepId] = false;
  syncJoineeToSheet(j, false);
  renderAll();
  showToast(nextVal
    ? `Marked complete (${j.name}); Sheet status is shown in the header`
    : `Marked pending (${j.name}); Sheet status is shown in the header`);
}

function openMissedStepIssue(stepId) {
  const j = getActiveJoinee();
  const steps = SITE_DATA.checklists[j.role] || SITE_DATA.checklists.new_joinee;
  const step = steps.find(s => s.id === stepId);
  const catSelect = document.getElementById('reportCategory');
  const detailsArea = document.getElementById('reportDetails');
  if (catSelect) catSelect.value = 'Missed Prior Step';
  if (detailsArea && step) {
    detailsArea.value = `Missed ${step.title} (${step.location}) — need assistance / rescheduling.`;
  }
  renderQuickCheckMatches();
  openOverlay('reportOverlay');
}

function toggleStepDrawer(stepId) {
  expandedSteps[stepId] = !expandedSteps[stepId];
  renderChecklist();
}

function jumpToNextStep() {
  const j = getActiveJoinee();
  const steps = SITE_DATA.checklists[j.role] || SITE_DATA.checklists.new_joinee;
  const next = steps.find(s => !j.steps[s.id]);
  if (!next) return;
  expandedSteps[next.id] = true;
  renderChecklist();
  const el = document.getElementById('step-card-' + next.id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function jumpToHelpdesk(cat) {
  setHelpdeskFilter(cat || 'all');
  switchSupportSubTab('desks');
  switchTab('helpdesk');
}

// ==================== SITE MAP & BUSES ====================
function selectPin(pinKey) {
  activePin = pinKey;
  Object.keys(SITE_DATA.mapPins).forEach(k => {
    const ring = document.getElementById('pin-ring-' + k);
    const lbl = document.getElementById('pin-label-' + k);
    if (ring) ring.setAttribute('opacity', k === pinKey ? '1' : '0');
    if (lbl) lbl.classList.toggle('active', k === pinKey);
  });
  document.querySelectorAll('#siteZoneSelector .zone-pill-btn').forEach(btn => {
    const isMatch = btn.dataset.pin === pinKey;
    btn.classList.toggle('active', isMatch);
    btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
  });

  const info = SITE_DATA.mapPins[pinKey];
  if (!info) return;
  const copyVal = escapeJs(info.copyText || info.title);
  const hoursLine = info.hours ? `${info.hours}${info.ext ? ` · Ext. ${info.ext}` : ''}` : info.meta;
  const waText = encodeURIComponent(`Hi, I'm at JSW TNGL ${info.title} for onboarding. Could you guide me on the next step?`);
  const mapUrl = info.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('JSW Energy Toranagallu ' + info.title)}`;
  const telHref = info.tel ? `tel:${info.tel}` : `tel:+91839525${info.ext || '2200'}`;
  const metaLine = `${info.hours || info.meta}${info.ext ? ` · Ext. ${info.ext}` : ''}`;
  document.getElementById('pinDetailCard').innerHTML = `<div class="info-card-head"><div class="info-card-title">${escapeHtml(info.title)}</div><span class="badge ${info.badgeClass}">${escapeHtml(info.badge)}</span></div><div class="survival-block"><div><strong>Expect:</strong> ${escapeHtml(info.expect || info.desc)}</div><div><strong>Carry:</strong> ${escapeHtml(info.carry || info.landmark || info.desc)}</div></div><div class="info-card-meta">${escapeHtml(metaLine)}</div><div class="compact-action-row"><a class="action-pill action-pill-primary" href="${escapeHtml(mapUrl)}" target="_blank" rel="noopener noreferrer">Navigate</a><a class="action-pill action-pill-danger" href="${escapeHtml(telHref)}">Call ${escapeHtml(info.ext || 'Desk')}</a></div>`;
  // Zone list handled by #siteZoneSelector pills above #pinDetailCard.


}

function setBusDir(dir) {
  activeBusDir = dir;
  document.getElementById('dirToPlant').classList.toggle('active', dir === 'to_plant');
  document.getElementById('dirToTownship').classList.toggle('active', dir === 'to_township');
  renderBuses();
}

function parseBusTimeMinutes(timeStr) {
  const m = String(timeStr || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return -1;
  let hours = parseInt(m[1], 10);
  const mins = parseInt(m[2], 10);
  const period = m[3].toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + mins;
}

function renderBuses() {
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const q = searchQuery.trim().toLowerCase();
  const list = (SITE_DATA.buses[activeBusDir] || []).filter(b => {
    if (!q) return true;
    return [b.time, b.route, b.stop, b.tag].some(v => v.toLowerCase().includes(q));
  });

  const allDirBuses = SITE_DATA.buses[activeBusDir] || [];
  const nextBus = allDirBuses.find(b => parseBusTimeMinutes(b.time) >= nowMinutes) || allDirBuses[0];
  const banner = document.getElementById('nextShuttleBanner');
  if (banner) {
    if (nextBus) {
      banner.innerHTML = `<div class="next-shuttle-label">Next Shuttle · ${escapeHtml(nextBus.tag)}</div><div class="next-shuttle-title">${escapeHtml(nextBus.route)} · ${escapeHtml(nextBus.time)}</div><div class="next-shuttle-sub">Boarding: ${escapeHtml(nextBus.stop)}</div>`;
      banner.style.display = 'flex';
    } else {
      banner.style.display = 'none';
    }
  }
  const card = document.getElementById('busListCard');
  if (!list.length) {
    card.innerHTML = `<div class="empty-state" style="border:none;">No buses match your search.</div>`;
    return;
  }

  card.innerHTML = list.map(b => { const depMins = parseBusTimeMinutes(b.time); const diffMins = depMins - nowMinutes; const isBoardingNow = depMins >= 0 && diffMins >= 0 && diffMins <= 15; const badgeHtml = isBoardingNow ? '<span class="badge badge-crimson" style="margin-left:4px;">Boarding Now</span>' : `<span class="badge badge-blue" style="margin-left:4px;">${escapeHtml(b.tag)}</span>`; return `<div class="bus-row"><div style="min-width:0;flex:1;"><div class="bus-time">${escapeHtml(b.time)} ${badgeHtml}</div><div class="bus-route">${escapeHtml(b.route)}</div><div class="bus-stop">Boarding: ${escapeHtml(b.stop)}</div></div></div>`; }).join('');

}

// ==================== TOWNSHIP & HELPDESK ====================
function setTownshipFilter(cat) {
  townshipCat = cat;
  document.querySelectorAll('#townshipFilters .filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cat === cat);
  });
  renderTownship();
}

function renderTownship() {
  const q = searchQuery.trim().toLowerCase();
  const list = SITE_DATA.township.filter(item => {
    const catMatch = townshipCat === 'all' || item.cat === townshipCat;
    const qMatch = !q || [item.title, item.desc, item.meta, item.badge].some(v => v.toLowerCase().includes(q));
    return catMatch && qMatch;
  });

  const wrap = document.getElementById('townshipList');
  if (!list.length) {
    wrap.innerHTML = `<div class="empty-state">Nothing here matches your filter.</div>`;
    return;
  }

  wrap.innerHTML = list.map(item => { const detailLine = `${item.location || 'Vidyanagar'} · ${item.hours || ''} · Ext. ${item.ext || '2500'}`; const mapHref = item.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Vidyanagar Township ' + item.title)}`; const telHref = item.tel ? `tel:${item.tel}` : `tel:+91839525${item.ext || '2500'}`; return `<div class="card card-pad township-compact-card"><div class="info-card-head"><div class="info-card-title">${escapeHtml(item.title)}</div><span class="badge ${item.badgeClass}">${escapeHtml(item.badge)}</span></div><div class="info-card-meta">${escapeHtml(detailLine)}</div><div class="compact-action-row"><a class="action-pill action-pill-primary" href="${escapeHtml(mapHref)}" target="_blank" rel="noopener noreferrer">Navigate</a><a class="action-pill action-pill-danger" href="${escapeHtml(telHref)}">Call Ext. ${escapeHtml(item.ext || '2500')}</a></div></div>`; }).join('');

}

function setHelpdeskFilter(cat) {
  helpdeskCat = cat;
  document.querySelectorAll('#helpdeskFilters .filter-pill').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cat === cat);
  });
  renderHelpdesk();
  renderMyReportedIssues();
  checkJoineeAuthGate();
  checkHrAuthGate();
}








function renderMyReportedIssues() {
  const wrap = document.getElementById('myReportedIssuesSection');
  if (wrap) wrap.innerHTML = '';
}

function renderHelpdesk() {
  const q = searchQuery.trim().toLowerCase();
  const list = SITE_DATA.helpdesk.filter(item => {
    const catMatch = helpdeskCat === 'all' || item.cat === helpdeskCat;
    const qMatch = !q || [item.title, item.desc, item.meta, item.ext].some(v => v.toLowerCase().includes(q));
    return catMatch && qMatch;
  });

  const helpdeskWrap = document.getElementById('helpdeskList');
  if (!list.length) {
    helpdeskWrap.innerHTML = `<div class="empty-state">No desks match your filter.</div>`;
    return;
  }

  helpdeskWrap.innerHTML = list.map(item => `
    <div class="card card-pad">
      <div class="info-card-head">
        <div class="info-card-title">${item.title}</div>
        <span class="badge ${item.badgeClass}">${item.badge}</span>
      </div>
      <div class="info-card-desc">${item.desc}</div>
      <div class="info-card-meta">${item.meta}</div>
      <div class="card-actions">
        <a class="btn-primary" style="text-decoration:none;" href="tel:+91839525${escapeHtml(item.ext)}">Call Ext. ${escapeHtml(item.ext)}</a>
        <button type="button" class="btn-soft" onclick="openReportModal('${escapeJs(item.reportCat || 'HR & Onboarding Docs')}')">Raise Ticket</button>
      </div>
    </div>
  `).join('');
}

function renderFaqs() {
  const j = getActiveJoinee();
  const roleFaqs = SITE_DATA.faqs[j.role] || SITE_DATA.faqs.new_joinee;
  const q = searchQuery.trim().toLowerCase();

  const tabLabel = document.getElementById('faqTabLabel');
  const tabCount = document.getElementById('faqTabCount');
  if (tabLabel) tabLabel.textContent = j.role === 'intern' ? 'Intern FAQs' : 'Joinee FAQs';
  if (tabCount) tabCount.textContent = roleFaqs.length;

  const titleEl = document.getElementById('faqSectionTitle');
  const subEl = document.getElementById('faqSectionSub');
  if (titleEl && subEl) {
    if (j.role === 'intern') {
      titleEl.textContent = 'Intern FAQs';
      subEl.textContent = 'Stipend, mentor, workstation, hours & stay';
    } else {
      titleEl.textContent = 'New Joinee FAQs';
      subEl.textContent = 'Probation, access, salary, holidays, laptop & relocation';
    }
  }

  const filtered = roleFaqs.filter(f => {
    if (!q) return true;
    return f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q);
  });

  const wrap = document.getElementById('faqList');
  if (!wrap) return;
  if (!filtered.length) {
    wrap.innerHTML = `<div class="empty-state">No FAQs match "<strong>${escapeHtml(searchQuery)}</strong>".</div>`;
    return;
  }

  wrap.innerHTML = filtered.map(f => {
    const isOpen = !!expandedFaqs[f.id] || (q.length > 1);
    return `
      <div class="card">
        <button class="faq-header" onclick="toggleFaq('${f.id}')" aria-expanded="${isOpen}">
          <span class="faq-q">${escapeHtml(f.q)}</span>
          <span class="chevron ${isOpen ? 'rotated' : ''}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
          </span>
        </button>
        <div class="faq-a ${isOpen ? 'open' : ''}">${escapeHtml(f.a)}</div>
      </div>
    `;
  }).join('');
}

function toggleFaq(faqId) {
  expandedFaqs[faqId] = !expandedFaqs[faqId];
  renderFaqs();
}

// ==================== SEARCH & BROADCAST ====================
function onSearch(val) {
  searchQuery = val;
  document.getElementById('searchClearBtn').classList.toggle('visible', val.length > 0);
  renderGlobalSearchResults();
  renderChecklist();
  renderBuses();
  renderTownship();
  renderFaqs();
  renderHelpdesk();
  renderMyReportedIssues();
  checkJoineeAuthGate();
  checkHrAuthGate();
}







function renderGlobalSearchResults() {
  const container = document.getElementById('globalSearchResults');
  if (!container) return;
  const q = searchQuery.trim().toLowerCase();
  const tabPanels = ['checklist', 'site', 'helpdesk']
    .map(t => document.getElementById('tab-' + t))
    .filter(Boolean);

  if (!q) {
    container.style.display = 'none';
    container.innerHTML = '';
    tabPanels.forEach(p => { p.style.display = ''; });
    return;
  }

  tabPanels.forEach(p => { p.style.display = 'none'; });
  const j = getActiveJoinee();
  const groups = [];

  const steps = (SITE_DATA.checklists[j.role] || SITE_DATA.checklists.new_joinee).filter(s =>
    [s.title, s.subtitle, s.location, s.timings, s.docs, s.tag].some(v => String(v || '').toLowerCase().includes(q))
  );
  if (steps.length) {
    groups.push({
      label: 'Onboarding Steps',
      items: steps.map(s => ({
        badge: 'Step',
        badgeClass: 'badge-blue',
        title: s.title,
        snippet: `${s.location} · ${s.timings}`,
        action: `jumpFromSearch('step', '${escapeJs(s.id)}')`
      }))
    });
  }

  const roleFaqs = SITE_DATA.faqs[j.role] || SITE_DATA.faqs.new_joinee;
  const faqs = roleFaqs.filter(f =>
    f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
  );
  if (faqs.length) {
    groups.push({
      label: 'FAQs',
      items: faqs.map(f => ({
        badge: 'FAQ',
        badgeClass: 'badge-teams',
        title: f.q,
        snippet: f.a.length > 110 ? f.a.slice(0, 107) + '...' : f.a,
        action: `jumpFromSearch('faq', '${escapeJs(f.id)}')`
      }))
    });
  }

  const zones = ['gate1', 'safety', 'hr'].map(k => ({ key: k, ...SITE_DATA.mapPins[k] })).filter(z =>
    [z.title, z.expect, z.carry, z.landmark, z.desc, z.hours, z.badge].some(v => String(v || '').toLowerCase().includes(q))
  );
  if (zones.length) {
    groups.push({
      label: 'Site Guide',
      items: zones.map(z => ({
        badge: 'Site Guide',
        badgeClass: 'badge-emerald',
        title: z.title,
        snippet: `${z.expect || z.desc} · Ext. ${z.ext || ''}`,
        action: `jumpFromSearch('zone', '${escapeJs(z.key)}')`
      }))
    });
  }

  const busMatches = [];
  ['to_plant', 'to_township'].forEach(dir => {
    (SITE_DATA.buses[dir] || []).forEach(b => {
      if ([b.time, b.route, b.stop, b.tag].some(v => String(v || '').toLowerCase().includes(q))) {
        busMatches.push({
          badge: 'Bus',
          badgeClass: 'badge-blue',
          title: `${b.time} · ${b.route}`,
          snippet: `Boarding: ${b.stop} · ${b.tag}`,
          action: `jumpFromSearch('bus', '${dir}')`
        });
      }
    });
  });
  if (busMatches.length) {
    groups.push({ label: 'Bus Routes', items: busMatches });
  }

  const townshipMatches = SITE_DATA.township.filter(item =>
    [item.title, item.desc, item.location, item.hours, item.badge].some(v => String(v || '').toLowerCase().includes(q))
  );
  if (townshipMatches.length) {
    groups.push({
      label: 'Township Facilities',
      items: townshipMatches.map(item => ({
        badge: 'Township',
        badgeClass: 'badge-emerald',
        title: item.title,
        snippet: `${item.location} · ${item.hours} · Ext. ${item.ext}`,
        action: `jumpFromSearch('township', '${escapeJs(item.cat)}')`
      }))
    });
  }

  const deskMatches = SITE_DATA.helpdesk.filter(item =>
    [item.title, item.desc, item.meta, item.ext, item.email].some(v => String(v || '').toLowerCase().includes(q))
  );
  if (deskMatches.length) {
    groups.push({
      label: 'Support Desks',
      items: deskMatches.map(item => ({
        badge: 'Help Desk',
        badgeClass: 'badge-amber',
        title: item.title,
        snippet: `${item.desc} · ${item.meta}`,
        action: `jumpFromSearch('desk', '${escapeJs(item.cat)}')`
      }))
    });
  }

  const totalMatches = groups.reduce((sum, g) => sum + g.items.length, 0);
  container.style.display = 'flex';
  container.innerHTML = `
    <div class="search-results-header">
      <div class="section-title">Search Results (${totalMatches})</div>
      <button type="button" class="btn-soft" style="padding:4px 8px;font-size:10px;" onclick="clearSearch()">Clear</button>
    </div>
    ${totalMatches ? groups.map(g => `
      <div class="search-result-group">
        <div class="search-result-group-title">${escapeHtml(g.label)}</div>
        ${g.items.map(it => `
          <button type="button" class="search-result-item" onclick="${it.action}">
            <div class="search-result-top">
              <span class="search-result-title">${escapeHtml(it.title)}</span>
              <span class="badge ${it.badgeClass}">${escapeHtml(it.badge)}</span>
            </div>
            <div class="search-result-snippet">${escapeHtml(it.snippet)}</div>
          </button>
        `).join('')}
      </div>
    `).join('') : `<div class="empty-state">No results match "<strong>${escapeHtml(searchQuery)}</strong>".</div>`}
  `;
}

function jumpFromSearch(kind, key) {
  clearSearch(false);
  if (kind === 'step') {
    switchTab('checklist');
    expandedSteps[key] = true;
    renderChecklist();
    const el = document.getElementById('step-card-' + key);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } else if (kind === 'faq') {
    expandedFaqs[key] = true;
    switchSupportSubTab('faqs');
    switchTab('helpdesk');
    renderFaqs();
  } else if (kind === 'zone') {
    switchSiteSubTab('map');
    switchTab('site');
    selectPin(key);
  } else if (kind === 'bus') {
    setBusDir(key);
    switchSiteSubTab('buses');
    switchTab('site');
  } else if (kind === 'township') {
    setTownshipFilter(key || 'all');
    switchSiteSubTab('township');
    switchTab('site');
  } else if (kind === 'desk') {
    setHelpdeskFilter(key || 'all');
    switchSupportSubTab('desks');
    switchTab('helpdesk');
  }
}


function renderMyReportedIssues() {
  const wrap = document.getElementById('myReportedIssuesSection');
  if (wrap) wrap.innerHTML = '';
}

function clearSearch(keepFocus = true) {
  const inp = document.getElementById('searchInput');
  if (inp) inp.value = '';
  onSearch('');
  if (keepFocus && inp) inp.focus();
}

function toggleOverlay(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const appShell = document.getElementById('appShell');
  if (appShell && (id === 'sosOverlay' || id === 'qrOverlay' || id === 'notifOverlay') && el.parentElement !== appShell) {
    appShell.appendChild(el);
  }
  if (el.classList.contains('open') || el.classList.contains('active')) {
    closeOverlay(id);
    return;
  }
  document.querySelectorAll('.overlay.open, .overlay.active').forEach(openEl => {
    if (openEl.id && openEl.id !== id) closeOverlay(openEl.id);
  });
  openOverlay(id);
}

function dismissBroadcast() {
  // Site notices are non-dismissible; visibility is controlled by expiry.

}
