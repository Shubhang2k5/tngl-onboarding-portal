function pushJoineeNotification(joineeId, title, body, urgent) {
  const j = joinees.find(x => x.id === joineeId);
  if (!j) return;
  if (!j.notifications) j.notifications = [];
  const notification = {
    id: 'n_' + Date.now() + '_' + Math.floor(Math.random() * 999),
    title,
    body,
    time: 'Just now · HR',
    unread: true,
    urgent: !!urgent
  };
  j.notifications.unshift(notification);
  persistLocalJoineeNotification(j, notification);

  if (joineeId === activeJoineeId) {
    document.getElementById('phoneNotifTitle').textContent = title;
    document.getElementById('phoneNotifBody').textContent = body;
    const pop = document.getElementById('phoneNotifPopup');
    pop.classList.add('visible');
    clearTimeout(phonePopupTimer);
    phonePopupTimer = setTimeout(() => pop.classList.remove('visible'), 6500);
  }
}

function dismissPhonePopup() {
  document.getElementById('phoneNotifPopup').classList.remove('visible');
}

function openNotifModal(forceOpen) {
  dismissPhonePopup();
  const appShell = document.getElementById('appShell');
  const overlay = document.getElementById('notifOverlay');
  if (appShell && overlay && overlay.parentElement !== appShell) {
    appShell.appendChild(overlay);
  }
  if (!forceOpen && overlay && (overlay.classList.contains('open') || overlay.classList.contains('active'))) {
    closeOverlay('notifOverlay');
    return;
  }
  document.querySelectorAll('.overlay.open, .overlay.active').forEach(openEl => {
    if (openEl.id && openEl.id !== 'notifOverlay') closeOverlay(openEl.id);
  });
  const j = getActiveJoinee();
  const list = j.notifications || [];
  const titleEl = overlay ? overlay.querySelector('.overlay-head .section-title') : null;
  if (titleEl) titleEl.textContent = 'Notifications';
  document.getElementById('notifModalSub').textContent = `${j.name} · ${j.token}`;

  const body = document.getElementById('notifModalBody');
  if (!list.length) {
    body.innerHTML = `<div class="notif-scroll-list"><div class="empty-state">No reminders yet.</div></div>`;
  } else {
    body.innerHTML = `
      <div class="notif-scroll-list">
        ${list.map(n => `
          <div class="notif-card ${n.unread ? 'unread' : ''}" onclick="markSingleNotifRead('${escapeHtml(String(n.id))}')" style="cursor:pointer;">
            <div class="notif-card-head">
              <strong style="font-size:12px;color:#0F172A;">${escapeHtml(n.title)}</strong>
              <span class="badge ${n.urgent ? 'badge-crimson' : 'badge-blue'}">${n.unread ? 'New' : 'Read'}</span>
            </div>
            <div style="font-size:11.5px;color:#475569;line-height:1.45;white-space:pre-line;">${escapeHtml(n.body)}</div>
            <div style="font-size:10px;color:#94A3B8;margin-top:5px;">${escapeHtml(n.time)}</div>
          </div>
        `).join('')}
      </div>
      <div class="notif-sticky-footer">
        <button class="btn-outline" style="width:100%;" onclick="markAllNotifsRead()">Mark all read</button>
      </div>
    `;
  }
  openOverlay('notifOverlay');
}

function markSingleNotifRead(notifId) {
  const j = getActiveJoinee();
  if (!j || !Array.isArray(j.notifications)) return;
  const item = j.notifications.find(n => String(n.id) === String(notifId));
  if (!item || !item.unread) return;
  item.unread = false;
  persistNotificationReadState(j);
  renderMobileApp();
  openNotifModal(true);
}

function markAllNotifsRead() {
  const j = getActiveJoinee();
  localEditLockUntil = Date.now() + 8000;
  (j.notifications || []).forEach(n => { n.unread = false; });
  persistNotificationReadState(j);
  syncJoineeToSheet(j, false);
  renderMobileApp();
  closeOverlay('notifOverlay');
  showToast('Marked as read');
}

function getPersonalQrUrl(j) {
  const isWebHosted = window.location.protocol === 'http:' || window.location.protocol === 'https:';
  const base = isWebHosted
    ? (window.location.origin + window.location.pathname)
    : ((typeof SITE_DATA !== 'undefined' && SITE_DATA.PORTAL_BASE_URL) ? SITE_DATA.PORTAL_BASE_URL : 'https://shubhang2k5.github.io/tngl-onboarding-portal/');
  return `${String(base).split('?')[0]}?view=joinee`;
}

function openQrModal(optionalJoineeId) {
  const appShell = document.getElementById('appShell');
  const overlay = document.getElementById('qrOverlay');
  if (appShell && overlay && overlay.parentElement !== appShell) {
    appShell.appendChild(overlay);
  }
  if (!optionalJoineeId && overlay && (overlay.classList.contains('open') || overlay.classList.contains('active'))) {
    closeOverlay('qrOverlay');
    return;
  }
  document.querySelectorAll('.overlay.open, .overlay.active').forEach(openEl => {
    if (openEl.id && openEl.id !== 'qrOverlay') closeOverlay(openEl.id);
  });
  const j = optionalJoineeId ? (joinees.find(x => x.id === optionalJoineeId) || getActiveJoinee()) : getActiveJoinee();
  activeQrJoineeId = j.id;
  const url = getPersonalQrUrl(j);
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&color=0B2239&data=${encodeURIComponent(url)}`;

  document.getElementById('qrTokenBadge').textContent = `Token: ${j.token}`;
  document.getElementById('qrOwnerText').textContent = `${j.name} · ${j.role === 'intern' ? 'Intern' : 'New Joinee'}`;
  document.getElementById('qrUrlText').textContent = url;
  document.getElementById('qrCodeImg').src = qrApiUrl;
  openOverlay('qrOverlay');
}

function copyActiveTokenUrl() {
  copyText(document.getElementById('qrUrlText').textContent, 'Link copied');
}

function downloadActiveQr() {
  const img = document.getElementById('qrCodeImg');
  if (!img || !img.src) return;
  const j = joinees.find(x => x.id === activeQrJoineeId) || getActiveJoinee();
  const a = document.createElement('a');
  a.href = img.src;
  a.target = '_blank';
  a.download = `TNGL_QR_${j.token}.png`;
  a.click();
  showToast(`Opened QR for ${j.name}`);
}

function simulateQrScan() {
  if (typeof isCandidatePortalMode === 'function' && isCandidatePortalMode()) return;
  if (typeof TNGLAuthService === 'undefined' || !TNGLAuthService.getHrSession()) return;
  const targetId = activeQrJoineeId || activeJoineeId;
  closeOverlay('qrOverlay');
  isLockedByTokenUrl = true;
  const exitBtn = document.getElementById('exitQrPreviewBtn');
  if (exitBtn) exitBtn.style.display = 'inline-block';
  launchJoineePhone(targetId);
  const j = getActiveJoinee();
  showToast(`Opened ${j.name}'s ${j.role === 'intern' ? 'Intern' : 'Joinee'} view`);
}

function exitSimulatedQrMode() {
  isLockedByTokenUrl = false;
  const exitBtn = document.getElementById('exitQrPreviewBtn');
  if (exitBtn) exitBtn.style.display = 'none';
  renderAll();
  showToast('Exited QR view');
}

document.addEventListener('click', (e) => {
  const target = e.target;
  if (!(target instanceof Element)) return;
  if (target.closest('#notifBellBtn, #headerQrBtn, #joineeAccountBtn, .sos-pill, [onclick*="openReportModal"]')) return;

  document.querySelectorAll('.overlay.open, .overlay.active').forEach((overlay) => {
    if (overlay.id === 'notifOverlay') {
      if (!overlay.contains(target)) closeOverlay('notifOverlay');
      return;
    }
    const content = overlay.firstElementChild;
    if (target === overlay || !content || !content.contains(target)) {
      if (overlay.id) closeOverlay(overlay.id);
      else overlay.classList.remove('open', 'active');
    }
  });
}, { capture: true });

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  document.querySelectorAll('.overlay.open, .overlay.active, .modal.active').forEach((overlay) => {
    if (overlay.id && typeof closeOverlay === 'function') closeOverlay(overlay.id);
    else overlay.classList.remove('open', 'active');
  });
});
