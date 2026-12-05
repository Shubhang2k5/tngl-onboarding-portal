(function () {
  'use strict';

  const moduleScripts = [
    'src/config/endpoints.js',
    'src/config/storage-keys.js',
    'src/config/policy.js',
    'src/modules/sync/storage.js',
    'src/modules/onboarding/domain.js',
    'src/modules/roster/schema.js',
    'src/modules/pre-onboarding/name-match.js',
    'src/modules/pre-onboarding/service.js',
    'src/modules/pre-onboarding/document-service.js',
    'src/modules/roster/lifecycle.js',
    'src/modules/roster/risk.js',
    'src/modules/clearance/readiness.js',
    'src/modules/complaints/service.js',
    'src/modules/complaints/repository.js',
    'src/modules/sync/apps-script-client.js',
    'src/modules/email/safety.js',
    'src/config/site-data.js',
    'src/shared/state.js',
    'src/modules/pre-onboarding/view.js',
    'src/modules/pre-onboarding/controller.js',
    'src/modules/clearance/controller.js',
    'src/modules/complaints/view.js',
    'src/modules/complaints/controller.js',
    'src/modules/roster/view.js',
    'src/modules/roster/service.js',
    'src/modules/onboarding/packet.js',
    'src/modules/onboarding/controller.js',
    'src/modules/teams/view.js',
    'src/modules/teams/export.js',
    'src/modules/teams/controller.js',
    'src/modules/notifications/controller.js',
    'src/modules/alerts/controller.js',
    'src/modules/roster/controller.js',
    'src/shared/dom.js',
    'src/shared/utilities.js',
    'src/modules/sync/controller.js',
    'src/modules/app-init.js'
  ];

  function loadScript(path) {
    return new Promise(function (resolve, reject) {
      const script = document.createElement('script');
      script.async = false;
      script.src = path;
      script.onload = resolve;
      script.onerror = function () {
        reject(new Error(`Could not load application module: ${path}`));
      };
      document.head.appendChild(script);
    });
  }

  function showStartupError(error) {
    console.error('Application startup failed:', error);

    const panel = document.createElement('main');
    panel.setAttribute('role', 'alert');
    panel.style.cssText = 'max-width:640px;margin:12vh auto;padding:24px;color:#991B1B;background:#FEF2F2;border:1px solid #FECACA;border-radius:12px;font:14px/1.5 sans-serif;';

    const heading = document.createElement('h1');
    heading.textContent = 'The onboarding companion could not start.';
    const detail = document.createElement('p');
    detail.textContent = error instanceof Error ? error.message : String(error);
    panel.append(heading, detail);
    document.body.replaceChildren(panel);
  }

  async function start() {
    await loadScript('src/modules/onboarding/view.js');
    if (typeof window.TNGLAppView !== 'string') {
      throw new Error('The onboarding view module did not provide its template.');
    }

    document.body.innerHTML = window.TNGLAppView;

    // Enforce instant portal lock & auth box before loading modules or syncing sheets
    (function applyInstantBootGates() {
      const params = new URLSearchParams(window.location.search);
      const viewParam = String(params.get('view') || '').trim().toLowerCase();
      let isPortal = viewParam === 'portal';
      if (isPortal) {
        try { sessionStorage.setItem('tngl_portal_mode', 'portal'); } catch (e) {}
      } else if (viewParam === 'teams' || viewParam === 'hr' || viewParam === 'split' || viewParam === 'workspace') {
        try { sessionStorage.removeItem('tngl_portal_mode'); } catch (e) {}
      } else {
        try {
          isPortal = sessionStorage.getItem('tngl_portal_mode') === 'portal';
          if (!isPortal) {
            const rawJ = sessionStorage.getItem('tngl_joinee_session');
            const rawH = localStorage.getItem('tngl_hr_session');
            if (rawJ && !rawH) isPortal = true;
          }
        } catch (e) {}
      }
      const wrap = document.getElementById('workspaceWrap');
      const shell = document.getElementById('appShell');
      if (isPortal) {
        document.body.classList.add('candidate-portal-mode');
        if (wrap) wrap.className = 'workspace-wrap mode-mobile candidate-portal-only';
        if (shell) shell.classList.add('candidate-portal-only');
        const devFill = document.getElementById('joineeDevFillRow');
        if (devFill) devFill.style.display = 'none';
      } else if (viewParam === 'teams' || viewParam === 'hr') {
        if (wrap) wrap.className = 'workspace-wrap mode-teams';
      }
    })();

    for (const path of moduleScripts) {
      await loadScript(path);
    }

    if (typeof window.initializeApplication !== 'function') {
      throw new Error('The application initializer was not registered.');
    }
    await window.initializeApplication();
  }

  start().catch(showStartupError);
})();
