(function (global) {
  'use strict';

  const JOINEE_SESSION_KEY = 'tngl_joinee_session';
  const HR_SESSION_KEY = 'tngl_hr_session';
  const JOINEE_LOCKED_KEY = 'tngl_joinee_locked';
  const HR_LOCKED_KEY = 'tngl_hr_locked';
  const HR_CREDENTIALS_KEY = 'tngl_hr_credentials';

  function isLocalPreviewMode() {
    if (typeof window === 'undefined' || !window.location) return true;
    const host = String(window.location.hostname || '').toLowerCase();
    return window.location.protocol === 'file:' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '';
  }

  function generatePasscode() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function readCredentialsMap() {
    return global.TNGLStorage ? global.TNGLStorage.readObject(HR_CREDENTIALS_KEY) : {};
  }

  function writeCredentialsMap(map) {
    if (global.TNGLStorage) {
      global.TNGLStorage.setJson(HR_CREDENTIALS_KEY, map);
    }
  }

  function getStoredPasscode(token) {
    const key = String(token || '').trim();
    if (!key) return '';
    const map = readCredentialsMap();
    if (map[key] && /^\d{6}$/.test(String(map[key].passcode || ''))) {
      return String(map[key].passcode);
    }
    const defaultDemo = (global.SITE_DATA && global.SITE_DATA.demoAuth && global.SITE_DATA.demoAuth.passcode) || '123456';
    const generated = isLocalPreviewMode() ? defaultDemo : generatePasscode();
    map[key] = {
      passcode: generated,
      passcodeStatus: 'Active',
      failedAttempts: 0,
      lastEmailSentAt: ''
    };
    writeCredentialsMap(map);
    return generated;
  }

  function setStoredCredentialMeta(token, updates) {
    const key = String(token || '').trim();
    if (!key) return;
    const map = readCredentialsMap();
    map[key] = {
      ...(map[key] || { passcode: getStoredPasscode(key), passcodeStatus: 'Active', failedAttempts: 0 }),
      ...(updates || {})
    };
    writeCredentialsMap(map);
    return map[key];
  }

  function getCandidateCredentialMeta(joinee) {
    if (!joinee || !joinee.token) return null;
    const passcode = getStoredPasscode(joinee.token);
    const map = readCredentialsMap();
    const localMeta = map[joinee.token] || {};
    return {
      token: joinee.token,
      passcode,
      passcodeStatus: joinee.passcodeStatus || localMeta.passcodeStatus || 'Active',
      failedAttempts: joinee.failedAttempts !== undefined ? joinee.failedAttempts : (localMeta.failedAttempts || 0),
      lastEmailSentAt: joinee.lastEmailSentAt || localMeta.lastEmailSentAt || '',
      emailStatus: joinee.emailStatus || localMeta.emailStatus || ''
    };
  }

  function getJoineeSession() {
    try {
      const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(JOINEE_SESSION_KEY) : null;
      const session = raw ? JSON.parse(raw) : null;
      return session && session.token && session.status === 'ACTIVE' ? session : null;
    } catch (e) {
      return null;
    }
  }

  function setJoineeSession(token, track, authSource) {
    const payload = {
      token: String(token || '').trim().toUpperCase(),
      role: 'candidate',
      track: track === 'intern' ? 'Intern' : 'New Joinee',
      authSource: authSource || 'sheet',
      authenticatedAt: new Date().toISOString(),
      status: 'ACTIVE',
      scope: 'tngl_standalone'
    };
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(JOINEE_SESSION_KEY, JSON.stringify(payload));
    }
    if (global.TNGLStorage) {
      global.TNGLStorage.removeItem(JOINEE_LOCKED_KEY);
    }
    return payload;
  }

  function clearJoineeSession() {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(JOINEE_SESSION_KEY);
    }
    if (global.TNGLStorage) {
      global.TNGLStorage.setItem(JOINEE_LOCKED_KEY, 'true');
    }
  }

  function isJoineeExplicitlyLocked() {
    return !!(global.TNGLStorage && global.TNGLStorage.getItem(JOINEE_LOCKED_KEY) === 'true');
  }

  function getHrSession() {
    try {
      if (typeof sessionStorage !== 'undefined') {
        const verified = sessionStorage.getItem('tngl_hr_verified') === 'true';
        const passcode = sessionStorage.getItem('tngl_hr_passcode');
        if (verified && passcode) {
          return { authenticated: true, scope: 'tngl_standalone_hr', hrPasscode: passcode };
        }
      }
    } catch (_) {}
    return null;
  }

  function setHrSession(passcode) {
    const payload = {
      authenticated: true,
      authenticatedAt: new Date().toISOString(),
      scope: 'tngl_standalone_hr'
    };
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('tngl_hr_verified', 'true');
        if (passcode) sessionStorage.setItem('tngl_hr_passcode', String(passcode).trim());
      }
    } catch (_) {}
    if (global.TNGLStorage) {
      global.TNGLStorage.removeItem(HR_LOCKED_KEY);
    }
    return payload;
  }

  function clearHrSession() {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem('tngl_hr_verified');
        sessionStorage.removeItem('tngl_hr_passcode');
      }
    } catch (_) {}
    if (global.TNGLStorage) {
      global.TNGLStorage.removeItem(HR_SESSION_KEY);
      global.TNGLStorage.setItem(HR_LOCKED_KEY, 'true');
    }
  }

  function isHrExplicitlyLocked() {
    return !!(global.TNGLStorage && global.TNGLStorage.getItem(HR_LOCKED_KEY) === 'true');
  }

  function getFallbackCandidateCredentials() {
    const demoAuth = (global.SITE_DATA && global.SITE_DATA.demoAuth) || {};
    const demoToken = String(demoAuth.token || 'TNGL-7K9P2A').trim().toUpperCase();
    const demoCode = String(demoAuth.passcode || '123456').trim();
    return [
      {
        token: 'TNGL-4AS2GD',
        passcode: '605329',
        name: 'Candidate (TNGL-4AS2GD)',
        empId: 'TNGL-4AS2GD',
        role: 'new_joinee',
        doj: 'Today'
      },
      {
        token: demoToken,
        passcode: demoCode,
        name: 'Shubhang Jha',
        empId: 'INT-2026',
        role: 'intern',
        doj: '01 Dec 2026'
      }
    ];
  }

  function matchFallbackCandidateCredential(idClean, codeClean) {
    return getFallbackCandidateCredentials().find(entry =>
      entry.token === idClean && entry.passcode === codeClean
    ) || null;
  }

  async function verifyHrPasscode(passcode) {
    const clean = String(passcode || '').trim();
    if (!clean) throw new Error('Enter the standalone HR & Ops passcode.');
    const diag = getAppsScriptDiagnostics();
    if (!diag.isConfigured) {
      throw new Error('HR verification requires a configured Apps Script endpoint with TNGL_HR_PASSCODE.');
    }
    const remote = await postAppsScript({
      action: 'verifyHr',
      hrPasscode: clean
    }, { timeoutMs: 8000 });
    if (remote.status === 'confirmed' && remote.data && remote.data.ok === true) {
      return setHrSession(clean);
    }
    throw new Error((remote.data && remote.data.error) || remote.detail || 'Incorrect HR & Ops passcode.');
  }

  async function verifyCandidateCredentials(identifier, passcode, joineesList) {
    const idClean = String(identifier || '').trim().toUpperCase();
    const codeClean = String(passcode || '').trim();
    if (!idClean || !/^\d{6}$/.test(codeClean)) {
      throw new Error('Enter a valid Candidate ID and 6-digit access code.');
    }

    const list = Array.isArray(joineesList) ? joineesList : [];
    let candidate = list.find(j =>
      String(j.token || '').trim().toUpperCase() === idClean ||
      String(j.empId || '').trim().toUpperCase() === idClean
    );

    const diag = getAppsScriptDiagnostics();
    const fallbackMatch = matchFallbackCandidateCredential(idClean, codeClean);
    if (fallbackMatch) {
      if (!candidate) {
        candidate = {
          id: 'j_fb_' + Date.now(),
          token: fallbackMatch.token,
          name: fallbackMatch.name,
          empId: fallbackMatch.empId,
          role: fallbackMatch.role,
          doj: fallbackMatch.doj,
          daysSinceDoj: fallbackMatch.role === 'intern' ? 2 : 0,
          docs: {},
          steps: {},
          notifications: []
        };
        list.unshift(candidate);
      }
      let authSource = 'fallback';
      const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;
      if (diag.isConfigured && isOnline) {
        try {
          const remote = await postAppsScript({
            action: 'verifyCandidate',
            token: candidate.token,
            passcode: codeClean
          }, { timeoutMs: 2000 });
          if (remote.status === 'confirmed' && remote.data && remote.data.ok === true) {
            if (remote.data.candidate) {
              if (remote.data.candidate.name) candidate.name = remote.data.candidate.name;
              if (remote.data.candidate.role) candidate.role = remote.data.candidate.role === 'intern' ? 'intern' : 'new_joinee';
              if (remote.data.candidate.doj) candidate.doj = remote.data.candidate.doj;
            }
            authSource = 'sheet';
          } else if (remote.data && (remote.data.portalStatus === 'REVOKED' || remote.data.portalStatus === 'HANDED_OVER')) {
            throw new Error(remote.data.error || 'Portal access is no longer active.');
          }
        } catch (err) {
          if (err && /revoked|handed_over|no longer active|myJSW/i.test(err.message) && !/timeout|abort|network|reach|fetch/i.test(err.message)) {
            throw err;
          }
        }
      }
      candidate.passcodeStatus = 'Active';
      candidate.failedAttempts = 0;
      setStoredCredentialMeta(candidate.token, { passcode: codeClean, passcodeStatus: 'Active', failedAttempts: 0 });
      setJoineeSession(candidate.token, candidate.role, authSource);
      return candidate;
    }

    if (diag.isConfigured) {
      const remote = await postAppsScript({
        action: 'verifyCandidate',
        token: candidate ? candidate.token : idClean,
        passcode: codeClean
      }, { timeoutMs: 6000 });
      if (remote.status === 'confirmed' && remote.data) {
        if (remote.data.ok === true) {
          if (!candidate && remote.data.candidate) {
            candidate = {
              id: 'j_gs_' + Date.now(),
              token: remote.data.candidate.token || idClean,
              name: remote.data.candidate.name || 'TNGL Candidate',
              role: remote.data.candidate.role === 'intern' ? 'intern' : 'new_joinee',
              doj: remote.data.candidate.doj || 'Today',
              daysSinceDoj: 0,
              docs: {},
              steps: {},
              notifications: []
            };
            list.unshift(candidate);
          } else if (candidate && remote.data.candidate) {
            if (remote.data.candidate.name) candidate.name = remote.data.candidate.name;
            if (remote.data.candidate.role) candidate.role = remote.data.candidate.role === 'intern' ? 'intern' : 'new_joinee';
            if (remote.data.candidate.doj) candidate.doj = remote.data.candidate.doj;
          }
          if (candidate) {
            candidate.passcodeStatus = 'Active';
            candidate.failedAttempts = 0;
            setStoredCredentialMeta(candidate.token, { passcode: codeClean, passcodeStatus: 'Active', failedAttempts: 0 });
            setJoineeSession(candidate.token, candidate.role, 'sheet');
            return candidate;
          }
        }
        throw new Error(remote.data.error || 'Invalid Candidate ID or access code. Please check your email and try again.');
      }
      if (remote.data && remote.data.ok === false && remote.data.error) {
        throw new Error(remote.data.error);
      }
    }

    if (!candidate) {
      throw new Error('Invalid Candidate ID or access code. Please check your email and try again.');
    }

    const meta = getCandidateCredentialMeta(candidate);
    if (meta && meta.passcode === codeClean) {
      candidate.passcodeStatus = 'Active';
      candidate.failedAttempts = 0;
      setStoredCredentialMeta(candidate.token, { passcodeStatus: 'Active', failedAttempts: 0 });
      setJoineeSession(candidate.token, candidate.role, 'local');
      return candidate;
    }

    throw new Error('Invalid Candidate ID or access code. Please check your email and try again.');
  }

  function getAppsScriptUrl() {
    const siteUrl = String(
      (global.SITE_DATA && global.SITE_DATA.APPS_SCRIPT_URL) ||
      (global.TNGLConfig && global.TNGLConfig.endpoints && global.TNGLConfig.endpoints.appsScript) ||
      ''
    ).trim();
    const isValidSiteExec = /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/i.test(siteUrl);
    if (isValidSiteExec) {
      if (global.TNGLStorage && global.STORAGE_KEYS && global.STORAGE_KEYS.sheetUrl) {
        const stale = global.TNGLStorage.getItem(global.STORAGE_KEYS.sheetUrl);
        if (stale !== null && stale !== siteUrl) {
          global.TNGLStorage.removeItem(global.STORAGE_KEYS.sheetUrl);
        }
      }
      return siteUrl;
    }
    return String(global.googleSheetUrl || siteUrl || '').trim();
  }

  async function postAppsScript(payload, options) {
    const url = getAppsScriptUrl();
    if (!url || /YOUR_SCRIPT_ID|PLACEHOLDER|EXAMPLE/i.test(url)) {
      if (typeof global.showToast === 'function') {
        global.showToast('APPS_SCRIPT_URL is not configured in site-data.js', { target: 'hr' });
      }
      return { status: 'unconfigured', data: null, detail: 'APPS_SCRIPT_URL is not configured in site-data.js' };
    }
    const cacheBustedUrl = url + (url.includes('?') ? '&' : '?') + '_t=' + Date.now();
    const timeoutMs = options && Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 0;
    const controller = timeoutMs && typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const enrichedPayload = (payload && typeof payload === 'object') ? Object.assign({}, payload) : payload;
    try {
      if (enrichedPayload && typeof enrichedPayload === 'object' && !enrichedPayload.hrPasscode && typeof sessionStorage !== 'undefined') {
        const storedHrPasscode = sessionStorage.getItem('tngl_hr_passcode');
        if (storedHrPasscode) enrichedPayload.hrPasscode = storedHrPasscode;
      }
    } catch (_) {}
    console.log('[TNGL Sync] POST ->', cacheBustedUrl);
    try {
      const fetchOpts = {
        method: 'POST',
        redirect: 'follow',
        cache: 'no-store',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(enrichedPayload)
      };
      if (controller) fetchOpts.signal = controller.signal;
      const res = await fetch(cacheBustedUrl, fetchOpts);
      const rawText = await res.text();
      console.log('[TNGL Sync] Response:', rawText);
      if (rawText && rawText.trim().startsWith('<')) {
        throw new Error('Apps Script returned HTML instead of JSON — check that deployment access is set to Anyone and URL ends in /exec');
      }
      let data = null;
      let parseFailed = false;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch (e) {
        data = null;
        parseFailed = !!String(rawText || '').trim();
      }
      const status = !res.ok || parseFailed || (data && data.ok === false)
        ? 'failed'
        : data && data.ok === true
          ? 'confirmed'
          : 'unconfirmed';
      const errMsg = status === 'failed'
        ? (parseFailed ? 'Invalid JSON response from Apps Script' : (data?.error || data?.emailStatus || `HTTP ${res.status}` || 'Unable to reach Apps Script'))
        : (data?.error || '');
      return { status, data, detail: errMsg };
    } catch (err) {
      const errMsg = err && err.name === 'AbortError'
        ? 'Request timed out'
        : (err?.message || 'Unable to reach Apps Script');
      return { status: 'failed', data: null, detail: errMsg };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function getAppsScriptDiagnostics() {
    const url = getAppsScriptUrl();
    const isPlaceholder = !url || /YOUR_SCRIPT_ID|PLACEHOLDER|EXAMPLE/i.test(url);
    const isValidExecUrl = /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/i.test(url);
    const dryRun = !!global.emailDryRunEnabled;
    if (isPlaceholder || !isValidExecUrl) {
      console.warn('[TNGL Auth/Mail] APPS_SCRIPT_URL is missing, placeholder, or not a /exec URL:', url || '(empty)');
    } else if (dryRun) {
      console.warn('[TNGL Auth/Mail] Email dry-run mode is enabled; welcome emails are suppressed locally.');
    }
    return { url, isConfigured: !isPlaceholder && isValidExecUrl, isValidExecUrl, dryRun };
  }

  function getPortalUrl(token) {
    const loc = typeof window !== 'undefined' ? window.location : null;
    const isHostedHttps = !!(
      loc &&
      loc.protocol === 'https:' &&
      loc.hostname !== '127.0.0.1' &&
      loc.hostname !== 'localhost'
    );
    const base = isHostedHttps
      ? (loc.origin + loc.pathname)
      : ((global.SITE_DATA && global.SITE_DATA.PORTAL_BASE_URL) || 'https://shubhang2k5.github.io/tngl-onboarding-portal/');
    const cleanBase = String(base || '').split('?')[0];
    if (!cleanBase) return 'https://shubhang2k5.github.io/tngl-onboarding-portal/?view=joinee';
    return `${cleanBase}?view=joinee`;
  }

  async function resetCandidatePasscode(joinee, portalUrl) {
    if (!joinee || !joinee.token) throw new Error('Candidate profile is required.');
    const newPasscode = generatePasscode();
    const now = new Date().toISOString();
    joinee.passcodeStatus = 'Active';
    joinee.failedAttempts = 0;
    joinee.lastEmailSentAt = now;
    setStoredCredentialMeta(joinee.token, {
      passcode: newPasscode,
      passcodeStatus: 'Active',
      failedAttempts: 0,
      lastEmailSentAt: now
    });

    const diag = getAppsScriptDiagnostics();
    let syncResult = { status: 'local-only' };
    let emailSent = false;
    let emailStatus = !diag.isConfigured
      ? 'Saved locally — live Apps Script email not connected'
      : 'Pending (Offline / Local)';
    let sentAt = now;
    if (diag.isConfigured) {
      try {
        normalizeComplianceFields(joinee);
        const fallbackUrl = getPortalUrl(joinee.token) ||
          (typeof global.getPersonalQrUrl === 'function' ? global.getPersonalQrUrl(joinee) : '');
        syncResult = await postAppsScript({
          action: 'resetCandidatePasscode',
          token: joinee.token,
          passcode: newPasscode,
          portalUrl: portalUrl || fallbackUrl,
          bgvStatus: joinee.bgvStatus || (joinee.operations && joinee.operations.bgvStatus) || '',
          BGV_Status: joinee.BGV_Status || '',
          backgroundVerification: joinee.backgroundVerification || ''
        });
        if (syncResult.status === 'confirmed' && syncResult.data) {
          emailSent = syncResult.data.ok === true && syncResult.data.emailSent === true;
          emailStatus = syncResult.data.emailStatus || (emailSent ? 'Sent' : 'Failed: backend did not confirm emailSent');
          sentAt = syncResult.data.lastEmailSentAt || now;
        } else {
          const errMsg = syncResult?.data?.error || syncResult?.data?.emailStatus || syncResult?.detail || 'Unable to reach Apps Script';
          emailStatus = `Failed: ${errMsg}`;
          console.error('[TNGL Auth/Mail] resetPasscode failed:', syncResult);
        }
      } catch (err) {
        const errMsg = err?.message || 'Unable to reach Apps Script';
        emailStatus = `Failed: ${errMsg}`;
        console.error('[TNGL Auth/Mail] resetPasscode network/CORS error:', err);
      }
    }
    joinee.emailStatus = emailStatus;
    joinee.lastEmailSentAt = sentAt;
    setStoredCredentialMeta(joinee.token, {
      emailStatus,
      lastEmailSentAt: sentAt
    });
    return {
      ok: syncResult.status === 'confirmed' && syncResult.data?.ok === true,
      passcode: newPasscode,
      passcodeStatus: 'Active',
      failedAttempts: 0,
      lastEmailSentAt: sentAt,
      emailSent,
      emailStatus,
      syncResult
    };
  }

  async function verifyActiveSession() {
    const session = getJoineeSession();
    if (!session || !session.token) return { active: false };
    const diag = getAppsScriptDiagnostics();
    const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;
    if (!diag.isConfigured || !isOnline) {
      return { active: true };
    }
    const remote = await postAppsScript({
      action: 'checkSession',
      token: session.token
    }, { timeoutMs: 4000 });
    if (remote.status === 'confirmed' && remote.data && remote.data.active === true) {
      return { active: true };
    }
    if (remote.data && remote.data.active === false) {
      const isFallbackSession = session.authSource === 'fallback' || session.authSource === 'local';
      if (isFallbackSession && remote.data.notFound === true) {
        return { active: true };
      }
      return {
        active: false,
        error: remote.data.error || 'Your portal access has been revoked or removed by HR. Please contact HR Desk if you believe this is an error.'
      };
    }
    return { active: true };
  }

  function normalizeComplianceFields(joinee) {
    if (!joinee || typeof joinee !== 'object') return joinee;
    const ops = joinee.operations && typeof joinee.operations === 'object' ? joinee.operations : {};
    const bgvRaw = String(joinee.BGV_Status || joinee.bgvStatus || joinee.bgv || ops.bgvStatus || ops.bgv || '').trim();
    const bgvLower = bgvRaw.toLowerCase();
    const BGV_Status = (bgvLower === 'ready' || bgvLower === 'cleared') ? 'Cleared' : bgvRaw;

    const relievingReady = joinee.relievingLetterReady === true || ops.relievingLetterReady === true;
    const buyoutApproved = joinee.noticeBuyoutApproved === true || ops.noticeBuyoutApproved === true;
    const resigRaw = String(joinee.Resignation_Status || joinee.resignationStatus || '').trim();
    const resigLower = resigRaw.toLowerCase();
    const Resignation_Status = (relievingReady || buyoutApproved || resigLower === 'approved' || resigLower === 'ready')
      ? 'Approved'
      : resigRaw;

    const hrRaw = joinee.HR_Verified !== undefined ? joinee.HR_Verified : joinee.hrVerified;
    const HR_Verified = hrRaw === true || String(hrRaw || '').trim().toLowerCase() === 'true' || String(hrRaw || '').trim().toLowerCase() === 'yes';

    joinee.bgvStatus = BGV_Status || bgvRaw;
    joinee.BGV_Status = BGV_Status;
    joinee.backgroundVerification = bgvRaw || BGV_Status;
    joinee.Resignation_Status = Resignation_Status;
    joinee.HR_Verified = HR_Verified;
    return joinee;
  }

  global.TNGLAuthService = Object.freeze({
    normalizeComplianceFields,
    JOINEE_SESSION_KEY,
    HR_SESSION_KEY,
    isLocalPreviewMode,
    getAppsScriptUrl,
    getPortalUrl,
    postAppsScript,
    getAppsScriptDiagnostics,
    verifyActiveSession,
    isJoineeExplicitlyLocked,
    isHrExplicitlyLocked,
    generatePasscode,
    getStoredPasscode,
    setStoredCredentialMeta,
    getCandidateCredentialMeta,
    getJoineeSession,
    setJoineeSession,
    clearJoineeSession,
    getHrSession,
    setHrSession,
    clearHrSession,
    verifyHrPasscode,
    verifyCandidateCredentials,
    resetCandidatePasscode
  });
})(window);
