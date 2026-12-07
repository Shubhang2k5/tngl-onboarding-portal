window.initializeApplication = async function () {
  applyTheme(localStorage.getItem('tngl_theme') || 'light');
  restoreSavedNotificationReadStates();
  const savedBanner = TNGLStorage.getItem('tngl_broadcast_text');
  if (savedBanner && savedBanner.trim()) {
    const cleanSaved = savedBanner.trim();
    lastBroadcastRaw = cleanSaved;
    const parts = cleanSaved.split(':');
    activeBroadcastHtml = parts.length > 1
      ? `<strong>${escapeHtml(parts[0])}:</strong>${escapeHtml(parts.slice(1).join(':'))}`
      : `<strong>Update:</strong> ${escapeHtml(cleanSaved)}`;
  }
  if (!activeBroadcastMeta || typeof activeBroadcastMeta !== 'object' || !activeBroadcastMeta.createdAt) {
    activeBroadcastMeta = { createdAt: Date.now(), expiresAt: null };
    TNGLStorage.setJson('tngl_broadcast_meta', activeBroadcastMeta);
  }
  parseUrlTokenOnBoot();
  setViewMode(currentViewMode);
  restoreActiveJoineeSelection();
  checkJoineeAuthGate();
  checkHrAuthGate();
  selectPin(activePin);
  setBusDir(activeBusDir);
  renderAll();
  updateSheetButtonUi();
  loadFromGoogleSheet(false).catch(() => {});

  setInterval(() => {
    if (googleSheetUrl && !document.hidden) {
      loadFromGoogleSheet(true);
    }
  }, 2500);

  async function enforceLiveSessionOrLock() {
    if (typeof TNGLAuthService === 'undefined' || typeof TNGLAuthService.verifyActiveSession !== 'function') return;
    if (!TNGLAuthService.getJoineeSession()) return;
    if (typeof loadFromGoogleSheet === 'function' && googleSheetUrl) {
      loadFromGoogleSheet(true).catch(() => {});
    }
    const res = await TNGLAuthService.verifyActiveSession();
    if (res && res.active === false) {
      TNGLAuthService.clearJoineeSession();
      document.querySelectorAll('.overlay.open, .overlay.active').forEach((el) => {
        if (typeof closeOverlay === 'function' && el.id) closeOverlay(el.id);
        else el.classList.remove('open', 'active');
      });
      if (typeof checkJoineeAuthGate === 'function') checkJoineeAuthGate();
      const errEl = document.getElementById('joineeLoginError');
      if (errEl) {
        errEl.textContent = res.error || 'Your portal access has been revoked or removed by HR. Please contact HR Desk if you believe this is an error.';
        errEl.style.display = 'block';
      }
    }
  }
  window.enforceLiveSessionOrLock = enforceLiveSessionOrLock;

  enforceLiveSessionOrLock();

  setInterval(() => {
    if (!document.hidden) enforceLiveSessionOrLock();
  }, 15000);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) enforceLiveSessionOrLock();
  });
};

window.addEventListener('online', () => {
  updateConnectivityBadge();
  showToast(hasUnconfirmedRosterEdits
    ? 'Back online; local edits retained in memory; Sheet sync unconfirmed'
    : 'Back online');
});

window.addEventListener('offline', () => {
  updateConnectivityBadge();
  showToast('Offline · edits are saved locally; Sheet sync is pending');
});

window.addEventListener('resize', () => {
  if (window.innerWidth < 760 && currentViewMode === 'split') {
    setViewMode('mobile');
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  document.querySelectorAll('.overlay.active, .modal.active').forEach((el) => {
    if (typeof closeOverlay === 'function' && el.id) {
      closeOverlay(el.id);
    } else {
      el.classList.remove('active');
    }
  });
});

document.addEventListener('click', (e) => {
  const target = e.target;
  if (!(target instanceof Element)) return;
  if ((target.classList.contains('overlay') || target.classList.contains('modal')) && target.classList.contains('active')) {
    if (typeof closeOverlay === 'function' && target.id) {
      closeOverlay(target.id);
    } else {
      target.classList.remove('active');
    }
  }
});
